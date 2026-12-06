import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { OtaUpdatePreferences, OtaUpdateState } from '../types/document';
import { isAndroidNative } from '../utils/androidZoom';

interface MarkUpdaterNativePlugin {
  canInstallPackages: () => Promise<{ allowed: boolean }>;
  openUnknownSourcesSettings: () => Promise<void>;
  downloadApk: (opts: { url: string; digest?: string }) => Promise<{ filePath: string; digest: string }>;
  installDownloadedApk: () => Promise<{ started: boolean; needsPermission: boolean }>;
  addListener: (
    eventName: 'downloadProgress',
    cb: (data: { progress: number }) => void
  ) => Promise<PluginListenerHandle>;
}

const MarkUpdaterNative = registerPlugin<MarkUpdaterNativePlugin>('MarkUpdater');
const GITHUB_LATEST_RELEASE_API = 'https://api.github.com/repos/cbladeOfficial/mark/releases/latest';

interface GitHubAsset {
  name: string;
  size: number;
  digest?: string;
  updated_at?: string;
  browser_download_url: string;
}

interface GitHubRelease {
  tag_name?: string;
  html_url?: string;
  published_at?: string;
  assets?: GitHubAsset[];
}

export function getAppVersion(): string {
  return typeof __MARK_APP_VERSION__ !== 'undefined' ? __MARK_APP_VERSION__ : '1.0.0';
}

export function getAppBuildTimestamp(): string {
  return typeof __MARK_BUILD_TIMESTAMP__ !== 'undefined'
    ? __MARK_BUILD_TIMESTAMP__
    : new Date(0).toISOString();
}

export function getCurrentPlatformLabel(): string {
  if (window.markDesktop?.isElectron) {
    const p = window.markDesktop.platform || 'desktop';
    if (p === 'win32') return 'Windows Desktop';
    if (p === 'darwin') return 'macOS Desktop';
    return 'Linux Desktop';
  }
  if (isAndroidNative()) return 'Android App';
  return 'Web Studio';
}

function parseSemver(tag: string): number[] {
  return String(tag || '0.0.0')
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
}

function compareSemver(a: string, b: string): number {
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

function selectAssetForClient(assets: GitHubAsset[] | undefined): GitHubAsset | null {
  if (!Array.isArray(assets)) return null;
  if (isAndroidNative()) {
    return assets.find((a) => /android.*\.apk$/i.test(a.name) || /\.apk$/i.test(a.name)) || null;
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  if (ua.includes('mac')) {
    return assets.find((a) => /\.dmg$/i.test(a.name)) || null;
  }
  if (ua.includes('linux')) {
    return assets.find((a) => /\.AppImage$/i.test(a.name)) || null;
  }
  return assets.find((a) => /setup.*\.exe$/i.test(a.name) && !/blockmap/i.test(a.name)) || null;
}

export function getInitialOtaState(prefs: OtaUpdatePreferences): OtaUpdateState {
  return {
    stage: 'idle',
    currentVersion: getAppVersion(),
    builtAt: getAppBuildTimestamp(),
    platform: getCurrentPlatformLabel(),
    lastCheckedAt: prefs.lastCheckedAt,
    message: prefs.autoCheck
      ? 'Automatic OTA updates are enabled.'
      : 'Automatic OTA updates are disabled.',
  };
}

/**
 * Checks for updates across Electron Desktop, Android Capacitor, or Web.
 */
export async function checkForOtaUpdates(
  prefs: OtaUpdatePreferences,
  onState: (state: OtaUpdateState) => void,
  onPrefsPatch?: (patch: Partial<OtaUpdatePreferences>) => void
): Promise<OtaUpdateState> {
  if (window.markDesktop?.checkOtaUpdate) {
    const res = await window.markDesktop.checkOtaUpdate({
      autoDownload: prefs.autoDownloadAndInstall,
    });
    onState(res);
    if (res.lastCheckedAt) {
      onPrefsPatch?.({ lastCheckedAt: res.lastCheckedAt });
    }
    return res;
  }

  const currentVersion = getAppVersion();
  const builtAt = getAppBuildTimestamp();
  const platform = getCurrentPlatformLabel();
  const nowIso = new Date().toISOString();

  const checkingState: OtaUpdateState = {
    stage: 'checking',
    currentVersion,
    builtAt,
    platform,
    message: 'Checking GitHub Releases for updates...',
  };
  onState(checkingState);

  try {
    const resp = await fetch(GITHUB_LATEST_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!resp.ok) {
      throw new Error(`Release check returned HTTP ${resp.status}`);
    }
    const release = (await resp.json()) as GitHubRelease;
    const asset = selectAssetForClient(release.assets);
    onPrefsPatch?.({ lastCheckedAt: nowIso });

    const tag = release.tag_name || `v${currentVersion}`;
    if (!asset) {
      const upToDate: OtaUpdateState = {
        stage: 'up-to-date',
        currentVersion,
        builtAt,
        platform,
        latestTag: tag,
        releaseUrl: release.html_url,
        lastCheckedAt: nowIso,
        message: `Mark ${currentVersion} is up to date.`,
      };
      onState(upToDate);
      return upToDate;
    }

    const semverDiff = compareSemver(tag, currentVersion);
    const assetTime = Date.parse(asset.updated_at || release.published_at || '');
    const localTime = Date.parse(builtAt);
    const newerSameTag =
      semverDiff === 0 &&
      Number.isFinite(assetTime) &&
      Number.isFinite(localTime) &&
      assetTime - localTime > 120_000;
    const alreadyInstalled = Boolean(asset.digest && asset.digest === prefs.lastInstalledDigest);

    if ((semverDiff > 0 || newerSameTag) && !alreadyInstalled) {
      const availableState: OtaUpdateState = {
        stage: 'available',
        currentVersion,
        builtAt,
        platform,
        latestTag: tag,
        assetName: asset.name,
        assetSize: asset.size,
        assetDigest: asset.digest,
        downloadUrl: asset.browser_download_url,
        releaseUrl: release.html_url,
        lastCheckedAt: nowIso,
        message: `Update ${tag} (${asset.name}) is available.`,
      };
      onState(availableState);

      if (isAndroidNative() && prefs.autoDownloadAndInstall) {
        return downloadAndStageAndroidOta(availableState, onState, onPrefsPatch);
      }
      return availableState;
    }

    const upToDate: OtaUpdateState = {
      stage: 'up-to-date',
      currentVersion,
      builtAt,
      platform,
      latestTag: tag,
      releaseUrl: release.html_url,
      lastCheckedAt: nowIso,
      message: `Mark ${currentVersion} is up to date.`,
    };
    onState(upToDate);
    return upToDate;
  } catch (err) {
    const errState: OtaUpdateState = {
      stage: 'error',
      currentVersion,
      builtAt,
      platform,
      lastCheckedAt: nowIso,
      message: err instanceof Error ? err.message : 'Unable to check for updates.',
    };
    onState(errState);
    return errState;
  }
}

/**
 * Downloads & verifies the Android APK in background cache and prepares installation.
 */
export async function downloadAndStageAndroidOta(
  state: OtaUpdateState,
  onState: (state: OtaUpdateState) => void,
  onPrefsPatch?: (patch: Partial<OtaUpdatePreferences>) => void
): Promise<OtaUpdateState> {
  if (!isAndroidNative() || !state.downloadUrl) {
    return state;
  }

  let listenerHandle: PluginListenerHandle | null = null;
  try {
    onState({
      ...state,
      stage: 'downloading',
      progress: 0,
      message: `Downloading ${state.assetName || 'Android APK'}...`,
    });

    listenerHandle = await MarkUpdaterNative.addListener('downloadProgress', (evt) => {
      onState({
        ...state,
        stage: 'downloading',
        progress: evt.progress,
        message: `Downloading ${state.assetName || 'Android APK'} (${evt.progress}%)...`,
      });
    });

    const dl = await MarkUpdaterNative.downloadApk({
      url: state.downloadUrl,
      digest: state.assetDigest,
    });
    const perm = await MarkUpdaterNative.canInstallPackages();
    onPrefsPatch?.({ lastInstalledDigest: dl.digest });

    const readyState: OtaUpdateState = {
      ...state,
      stage: 'ready',
      progress: 100,
      assetDigest: dl.digest,
      needsAndroidPermission: !perm.allowed,
      message: perm.allowed
        ? `Update ${state.latestTag || ''} verified and ready to install.`
        : 'APK downloaded & verified. Allow unknown app installs to apply update.',
    };
    onState(readyState);
    return readyState;
  } catch (err) {
    const errState: OtaUpdateState = {
      ...state,
      stage: 'error',
      progress: undefined,
      message: err instanceof Error ? err.message : 'APK download failed.',
    };
    onState(errState);
    return errState;
  } finally {
    if (listenerHandle) {
      await listenerHandle.remove().catch(() => {});
    }
  }
}

export async function triggerOtaInstallOrDownload(
  state: OtaUpdateState,
  onState: (state: OtaUpdateState) => void,
  onPrefsPatch?: (patch: Partial<OtaUpdatePreferences>) => void
): Promise<void> {
  if (window.markDesktop?.isElectron) {
    if (state.stage === 'ready' && window.markDesktop.installOtaUpdate) {
      await window.markDesktop.installOtaUpdate();
      return;
    }
    if (state.stage === 'available' && window.markDesktop.downloadOtaUpdate) {
      const next = await window.markDesktop.downloadOtaUpdate();
      onState(next);
      return;
    }
  }

  if (isAndroidNative()) {
    if (state.stage === 'available') {
      const ready = await downloadAndStageAndroidOta(state, onState, onPrefsPatch);
      if (ready.stage === 'ready') {
        const res = await MarkUpdaterNative.installDownloadedApk();
        if (res.needsPermission) {
          await MarkUpdaterNative.openUnknownSourcesSettings();
        }
      }
      return;
    }
    if (state.stage === 'ready') {
      const res = await MarkUpdaterNative.installDownloadedApk();
      if (res.needsPermission) {
        onState({ ...state, needsAndroidPermission: true });
        await MarkUpdaterNative.openUnknownSourcesSettings();
      }
      return;
    }
  }

  const targetUrl = state.downloadUrl || state.releaseUrl || 'https://github.com/cbladeOfficial/mark/releases/latest';
  window.open(targetUrl, '_blank', 'noopener,noreferrer');
}
