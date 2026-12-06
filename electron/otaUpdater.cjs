const { app, BrowserWindow, ipcMain, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const { spawn } = require('child_process');

const REPO_LATEST_URL = 'https://api.github.com/repos/cbladeOfficial/mark/releases/latest';
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

let configPath = '';
let otaConfig = {
  autoCheck: true,
  autoDownloadAndInstall: true,
  lastCheckedAt: null,
  lastInstalledDigest: null,
};

let currentState = {
  stage: 'idle',
  currentVersion: '1.0.0',
  builtAt: new Date().toISOString(),
  platform: process.platform,
  latestTag: undefined,
  assetName: undefined,
  assetSize: undefined,
  assetDigest: undefined,
  downloadUrl: undefined,
  releaseUrl: undefined,
  progress: undefined,
  message: undefined,
  lastCheckedAt: undefined,
};

let readyInstallerPath = null;
let readyDigest = null;
let pendingAsset = null;
let checkInFlight = null;
let downloadInFlight = null;
let installTriggered = false;
let autoTimer = null;

function readBuildInfo() {
  const candidates = [
    path.join(__dirname, '..', 'dist', 'build-info.json'),
    path.join(process.resourcesPath || '', 'app.asar', 'dist', 'build-info.json'),
  ];
  for (const p of candidates) {
    try {
      if (p && fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (parsed && parsed.version && parsed.builtAt) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
  }
  return {
    version: app.getVersion() || '1.0.0',
    builtAt: new Date(0).toISOString(),
  };
}

function loadConfig() {
  configPath = path.join(app.getPath('userData'), 'ota-config.json');
  try {
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      otaConfig = {
        autoCheck: typeof parsed.autoCheck === 'boolean' ? parsed.autoCheck : true,
        autoDownloadAndInstall:
          typeof parsed.autoDownloadAndInstall === 'boolean' ? parsed.autoDownloadAndInstall : true,
        lastCheckedAt: typeof parsed.lastCheckedAt === 'string' ? parsed.lastCheckedAt : null,
        lastInstalledDigest:
          typeof parsed.lastInstalledDigest === 'string' ? parsed.lastInstalledDigest : null,
      };
    }
  } catch {
    // ignore
  }
}

function saveConfig() {
  if (!configPath) return;
  try {
    fs.writeFileSync(configPath, JSON.stringify(otaConfig, null, 2));
  } catch {
    // ignore
  }
}

function broadcastState(patch) {
  currentState = { ...currentState, ...patch };
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send('mark:ota-status', currentState);
    }
  }
}

function parseSemver(tag) {
  return String(tag || '0.0.0')
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i += 1) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function selectDesktopAsset(assets) {
  if (!Array.isArray(assets)) return null;
  const list = assets.filter((a) => a && a.name && a.browser_download_url);

  if (process.platform === 'win32') {
    const isPortable = Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
    if (isPortable) {
      const portable = list.find(
        (a) => /\.exe$/i.test(a.name) && !/setup/i.test(a.name) && !/blockmap/i.test(a.name)
      );
      if (portable) return portable;
    }
    return (
      list.find((a) => /setup.*\.exe$/i.test(a.name) && !/blockmap/i.test(a.name)) ||
      list.find((a) => /\.exe$/i.test(a.name) && !/blockmap/i.test(a.name)) ||
      null
    );
  }

  if (process.platform === 'darwin') {
    if (process.arch === 'arm64') {
      return (
        list.find((a) => /arm64.*\.zip$/i.test(a.name)) ||
        list.find((a) => /-mac\.zip$/i.test(a.name)) ||
        list.find((a) => /\.dmg$/i.test(a.name)) ||
        null
      );
    }
    return (
      list.find((a) => /-mac\.zip$/i.test(a.name) && !/arm64/i.test(a.name)) ||
      list.find((a) => /\.dmg$/i.test(a.name)) ||
      null
    );
  }

  if (process.platform === 'linux') {
    return (
      list.find((a) => /\.AppImage$/i.test(a.name)) ||
      list.find((a) => /\.deb$/i.test(a.name)) ||
      null
    );
  }

  return null;
}

function httpGetJson(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 6) {
      reject(new Error('Too many redirects'));
      return;
    }
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Mark-Desktop-Updater',
          Accept: 'application/vnd.github+json',
        },
        timeout: 15000,
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          httpGetJson(res.headers.location, redirects + 1).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`GitHub Releases HTTP ${res.statusCode}`));
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Update check timed out'));
    });
    req.on('error', reject);
  });
}

function downloadFileWithSha256(url, destPath, expectedDigest, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 6) {
      reject(new Error('Too many redirects'));
      return;
    }
    const req = https.get(
      url,
      {
        headers: { 'User-Agent': 'Mark-Desktop-Updater' },
        timeout: 60000,
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          downloadFileWithSha256(res.headers.location, destPath, expectedDigest, onProgress, redirects + 1).then(
            resolve,
            reject
          );
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`Download failed (HTTP ${res.statusCode})`));
          return;
        }
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        const fileStream = fs.createWriteStream(destPath);
        const hash = crypto.createHash('sha256');
        const total = parseInt(res.headers['content-length'] || '0', 10) || 0;
        let received = 0;
        let lastPct = -1;

        res.on('data', (chunk) => {
          received += chunk.length;
          hash.update(chunk);
          if (total > 0 && onProgress) {
            const pct = Math.min(99, Math.floor((received / total) * 100));
            if (pct !== lastPct) {
              lastPct = pct;
              onProgress(pct);
            }
          }
        });

        res.pipe(fileStream);
        fileStream.on('finish', () => {
          fileStream.close(() => {
            const actualHex = hash.digest('hex').toLowerCase();
            if (expectedDigest && expectedDigest.toLowerCase().startsWith('sha256:')) {
              const expectedHex = expectedDigest.slice(7).toLowerCase();
              if (actualHex !== expectedHex) {
                try {
                  fs.unlinkSync(destPath);
                } catch {
                  // ignore
                }
                reject(new Error('Downloaded package failed SHA-256 verification'));
                return;
              }
            }
            resolve(`sha256:${actualHex}`);
          });
        });
        fileStream.on('error', (err) => {
          try {
            fs.unlinkSync(destPath);
          } catch {
            // ignore
          }
          reject(err);
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Update download timed out'));
    });
    req.on('error', reject);
  });
}

async function downloadPendingUpdate() {
  if (downloadInFlight) return downloadInFlight;
  if (!pendingAsset || !pendingAsset.browser_download_url) {
    return currentState;
  }

  downloadInFlight = (async () => {
    try {
      const targetDir = path.join(app.getPath('temp'), 'mark-ota-updates');
      const targetPath = path.join(targetDir, pendingAsset.name);
      broadcastState({
        stage: 'downloading',
        progress: 0,
        message: `Downloading ${pendingAsset.name}...`,
      });

      const verifiedDigest = await downloadFileWithSha256(
        pendingAsset.browser_download_url,
        targetPath,
        pendingAsset.digest,
        (pct) => {
          broadcastState({
            stage: 'downloading',
            progress: pct,
            message: `Downloading ${pendingAsset.name} (${pct}%)...`,
          });
        }
      );

      readyInstallerPath = targetPath;
      readyDigest = pendingAsset.digest || verifiedDigest;

      broadcastState({
        stage: 'ready',
        progress: 100,
        assetDigest: readyDigest,
        message: `Update ${currentState.latestTag || ''} verified and ready to install.`,
      });
    } catch (err) {
      broadcastState({
        stage: 'error',
        progress: undefined,
        message: err && err.message ? err.message : 'Update download failed',
      });
    } finally {
      downloadInFlight = null;
    }
    return currentState;
  })();

  return downloadInFlight;
}

async function checkForUpdate(options = {}) {
  if (checkInFlight) return checkInFlight;

  const autoDownload =
    typeof options.autoDownload === 'boolean' ? options.autoDownload : otaConfig.autoDownloadAndInstall;

  checkInFlight = (async () => {
    const buildInfo = readBuildInfo();
    const nowIso = new Date().toISOString();
    broadcastState({
      stage: 'checking',
      currentVersion: buildInfo.version,
      builtAt: buildInfo.builtAt,
      message: 'Checking GitHub Releases for updates...',
    });

    try {
      const release = await httpGetJson(REPO_LATEST_URL);
      const asset = selectDesktopAsset(release.assets);
      otaConfig.lastCheckedAt = nowIso;
      saveConfig();

      if (!asset) {
        broadcastState({
          stage: 'up-to-date',
          lastCheckedAt: nowIso,
          message: 'No installer asset found for this OS on the latest release.',
        });
        return currentState;
      }

      const tag = release.tag_name || `v${buildInfo.version}`;
      const semverDiff = compareSemver(tag, buildInfo.version);
      const assetTime = Date.parse(asset.updated_at || release.published_at || '');
      const localTime = Date.parse(buildInfo.builtAt || '');
      const newerSameTag =
        semverDiff === 0 && Number.isFinite(assetTime) && Number.isFinite(localTime) && assetTime - localTime > 120000;
      const alreadyInstalled = Boolean(asset.digest && asset.digest === otaConfig.lastInstalledDigest);

      if ((semverDiff > 0 || newerSameTag) && !alreadyInstalled) {
        pendingAsset = asset;
        broadcastState({
          stage: 'available',
          latestTag: tag,
          assetName: asset.name,
          assetSize: asset.size,
          assetDigest: asset.digest,
          downloadUrl: asset.browser_download_url,
          releaseUrl: release.html_url,
          lastCheckedAt: nowIso,
          message: `Update ${tag} (${asset.name}) is available.`,
        });

        if (autoDownload && app.isPackaged) {
          await downloadPendingUpdate();
        }
      } else {
        pendingAsset = null;
        broadcastState({
          stage: 'up-to-date',
          latestTag: tag,
          lastCheckedAt: nowIso,
          message: `Mark ${buildInfo.version} is up to date.`,
        });
      }
    } catch (err) {
      otaConfig.lastCheckedAt = nowIso;
      saveConfig();
      broadcastState({
        stage: 'error',
        lastCheckedAt: nowIso,
        message: err && err.message ? err.message : 'Unable to check for updates.',
      });
    } finally {
      checkInFlight = null;
    }

    return currentState;
  })();

  return checkInFlight;
}

function installReadyUpdate(relaunch = true) {
  if (!readyInstallerPath || !fs.existsSync(readyInstallerPath) || installTriggered) {
    return { ok: false, reason: 'No verified update package ready.' };
  }
  installTriggered = true;

  if (readyDigest) {
    otaConfig.lastInstalledDigest = readyDigest;
    saveConfig();
  }

  broadcastState({
    stage: 'installing',
    message: 'Applying verified update...',
  });

  if (process.platform === 'win32') {
    const isSetup = /setup/i.test(path.basename(readyInstallerPath));
    if (isSetup) {
      const cmdPath = path.join(app.getPath('temp'), `mark-ota-apply-${Date.now()}.cmd`);
      const script = [
        '@echo off',
        'timeout /t 1 /nobreak >nul',
        `"${readyInstallerPath}" /S`,
        ...(relaunch ? [`start "" "${process.execPath}"`] : []),
        'del "%~f0"',
      ].join('\r\n');
      fs.writeFileSync(cmdPath, script, 'utf8');
      spawn('cmd.exe', ['/c', cmdPath], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      }).unref();
      if (relaunch) {
        setTimeout(() => app.quit(), 150);
      }
      return { ok: true };
    }
  }

  void shell.openPath(readyInstallerPath);
  if (relaunch) {
    setTimeout(() => app.quit(), 250);
  }
  return { ok: true };
}

function scheduleAutoChecks() {
  if (autoTimer) {
    clearInterval(autoTimer);
    autoTimer = null;
  }
  if (!otaConfig.autoCheck || !app.isPackaged) return;

  setTimeout(() => {
    if (otaConfig.autoCheck) {
      void checkForUpdate({ autoDownload: otaConfig.autoDownloadAndInstall });
    }
  }, 4500);

  autoTimer = setInterval(() => {
    if (otaConfig.autoCheck) {
      void checkForUpdate({ autoDownload: otaConfig.autoDownloadAndInstall });
    }
  }, CHECK_INTERVAL_MS);
}

function initOtaUpdater() {
  const buildInfo = readBuildInfo();
  loadConfig();
  currentState = {
    ...currentState,
    currentVersion: buildInfo.version,
    builtAt: buildInfo.builtAt,
    platform: process.platform,
    lastCheckedAt: otaConfig.lastCheckedAt || undefined,
  };

  ipcMain.handle('mark:get-ota-info', () => ({
    config: otaConfig,
    state: currentState,
    isPackaged: app.isPackaged,
  }));

  ipcMain.handle('mark:set-ota-config', (_event, next) => {
    if (typeof next?.autoCheck === 'boolean') {
      otaConfig.autoCheck = next.autoCheck;
    }
    if (typeof next?.autoDownloadAndInstall === 'boolean') {
      otaConfig.autoDownloadAndInstall = next.autoDownloadAndInstall;
    }
    saveConfig();
    scheduleAutoChecks();
    return { config: otaConfig, state: currentState };
  });

  ipcMain.handle('mark:check-ota-update', async (_event, opts) => {
    return checkForUpdate(opts || {});
  });

  ipcMain.handle('mark:download-ota-update', async () => {
    if (!app.isPackaged && pendingAsset?.browser_download_url) {
      await shell.openExternal(pendingAsset.browser_download_url);
      return currentState;
    }
    return downloadPendingUpdate();
  });

  ipcMain.handle('mark:install-ota-update', () => {
    return installReadyUpdate(true);
  });

  app.on('will-quit', () => {
    if (readyInstallerPath && otaConfig.autoDownloadAndInstall && !installTriggered) {
      installReadyUpdate(false);
    }
  });

  scheduleAutoChecks();
}

module.exports = { initOtaUpdater };
