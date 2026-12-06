const { app, BrowserWindow, ipcMain, dialog, shell, session, Menu, MenuItem } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const { initOtaUpdater } = require('./otaUpdater.cjs');

const devArg = process.argv.find((a) => a.startsWith('--dev-url='));
const devUrl = devArg ? devArg.slice('--dev-url='.length) : process.env.VITE_DEV_SERVER_URL;
const isDev = !app.isPackaged && Boolean(devUrl);

function resolveEnglishDictionary(requestedLocale) {
  const available = session.defaultSession.availableSpellCheckerLanguages || [];
  const rawSys = (requestedLocale || app.getLocale() || 'en-US').replace('_', '-');
  const lowerSys = rawSys.toLowerCase();

  // Exact match in available dictionaries
  const exact = available.find((l) => l.toLowerCase() === lowerSys);
  if (exact && exact.toLowerCase().startsWith('en')) return exact;

  // Regional English mapping
  if (lowerSys.startsWith('en-gb') || lowerSys.startsWith('en-nz') || lowerSys.startsWith('en-ie') || lowerSys.startsWith('en-za')) {
    return available.find((l) => l.toLowerCase() === 'en-gb') || available.find((l) => l.toLowerCase().startsWith('en')) || 'en-US';
  }
  if (lowerSys.startsWith('en-au')) {
    return available.find((l) => l.toLowerCase() === 'en-au') || available.find((l) => l.toLowerCase() === 'en-gb') || 'en-US';
  }
  if (lowerSys.startsWith('en-ca')) {
    return available.find((l) => l.toLowerCase() === 'en-ca') || available.find((l) => l.toLowerCase() === 'en-us') || 'en-US';
  }
  if (lowerSys.startsWith('en-in')) {
    return available.find((l) => l.toLowerCase() === 'en-in') || available.find((l) => l.toLowerCase() === 'en-gb') || 'en-US';
  }

  return available.find((l) => l.toLowerCase() === 'en-us') || available.find((l) => l.toLowerCase().startsWith('en')) || 'en-US';
}

function createMainWindow() {
  const iconPath = path.join(
    __dirname,
    process.platform === 'win32' ? '../build/icon.ico' : '../build/icon.png'
  );

  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 680,
    center: true,
    show: false,
    title: 'Mark',
    backgroundColor: '#14532D',
    autoHideMenuBar: true,
    icon: iconPath,
    titleBarStyle: 'hidden',
    ...(process.platform !== 'darwin'
      ? {
          titleBarOverlay: {
            color: '#00000000',
            symbolColor: '#FAF8F3',
            height: 38,
          },
        }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: true,
    },
  });

  win.once('ready-to-show', () => {
    win.webContents.setVisualZoomLevelLimits(1, 1).catch(() => {});
    win.center();
    win.maximize();
    win.show();
  });

  // Native spellcheck suggestions & edit context menu
  win.webContents.on('context-menu', (_event, params) => {
    const menu = new Menu();
    if (params.misspelledWord) {
      if (params.dictionarySuggestions.length > 0) {
        for (const suggestion of params.dictionarySuggestions.slice(0, 6)) {
          menu.append(
            new MenuItem({
              label: suggestion,
              click: () => win.webContents.replaceMisspelling(suggestion),
            })
          );
        }
      } else {
        menu.append(new MenuItem({ label: 'No spelling suggestions', enabled: false }));
      }
      menu.append(new MenuItem({ type: 'separator' }));
      menu.append(
        new MenuItem({
          label: `Add "${params.misspelledWord}" to Dictionary`,
          click: () => win.webContents.session.addWordToSpellCheckerDictionary(params.misspelledWord),
        })
      );
      menu.append(new MenuItem({ type: 'separator' }));
    }

    if (params.isEditable) {
      menu.append(new MenuItem({ role: 'cut', enabled: params.editFlags.canCut }));
      menu.append(new MenuItem({ role: 'copy', enabled: params.editFlags.canCopy }));
      menu.append(new MenuItem({ role: 'paste', enabled: params.editFlags.canPaste }));
      menu.append(new MenuItem({ role: 'pasteAndMatchStyle', label: 'Paste Plain Text', enabled: params.editFlags.canPaste }));
      menu.append(new MenuItem({ type: 'separator' }));
      menu.append(new MenuItem({ role: 'selectAll', enabled: params.editFlags.canSelectAll }));
    } else if (params.selectionText) {
      menu.append(new MenuItem({ role: 'copy' }));
    }

    if (menu.items.length > 0) {
      menu.popup({ window: win });
    }
  });

  if (isDev) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// Native Desktop Print, Printer Enumeration, PDF Preview & Vector PDF Export
ipcMain.handle('mark:get-printers', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win || typeof win.webContents.getPrintersAsync !== 'function') return [];
  try {
    const printers = await win.webContents.getPrintersAsync();
    return printers.map((p) => ({
      name: p.name,
      displayName: p.displayName || p.name,
      isDefault: Boolean(p.isDefault),
      status: p.status,
    }));
  } catch {
    return [];
  }
});

ipcMain.handle('mark:print', async (event, opts) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { ok: false };
  const silent = typeof opts?.silent === 'boolean' ? opts.silent : false;
  const printOpts = {
    silent,
    printBackground: true,
    ...(opts?.deviceName ? { deviceName: String(opts.deviceName) } : {}),
    ...(typeof opts?.copies === 'number' && opts.copies > 1 ? { copies: Math.min(99, Math.floor(opts.copies)) } : {}),
    ...(typeof opts?.color === 'boolean' ? { color: opts.color } : {}),
    ...(typeof opts?.landscape === 'boolean' ? { landscape: opts.landscape } : {}),
    ...(Array.isArray(opts?.pageRanges) && opts.pageRanges.length > 0 ? { pageRanges: opts.pageRanges } : {}),
  };
  return new Promise((resolve) => {
    win.webContents.print(printOpts, (success, failureReason) => {
      resolve({ ok: success, reason: failureReason });
    });
  });
});

ipcMain.handle('mark:open-pdf-preview', async (event, options) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { ok: false };
  try {
    const safeTitle = (options?.title || 'document').replace(/[<>:"/\\|?*]+/g, '-');
    const pdfBuffer = await win.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
    });
    const outPath = path.join(app.getPath('temp'), `${safeTitle}-preview-${Date.now()}.pdf`);
    fs.writeFileSync(outPath, pdfBuffer);
    const err = await shell.openPath(outPath);
    if (err) {
      const pdfWin = new BrowserWindow({
        width: 1020,
        height: 800,
        title: `${safeTitle} — Print Preview`,
        autoHideMenuBar: true,
        webPreferences: {
          plugins: true,
          contextIsolation: true,
        },
      });
      await pdfWin.loadFile(outPath);
    }
    return { ok: true, filePath: outPath };
  } catch (e) {
    return { ok: false, reason: String(e) };
  }
});

ipcMain.handle('mark:save-native-pdf', async (event, options) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { canceled: true };
  const safeTitle = (options?.title || 'document').replace(/[<>:"/\\|?*]+/g, '-');
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Save Vector PDF — Mark',
    defaultPath: `${safeTitle}.pdf`,
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return { canceled: true };

  const pdfBuffer = await win.webContents.printToPDF({
    printBackground: true,
    preferCSSPageSize: true,
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
  });
  fs.writeFileSync(filePath, pdfBuffer);
  return { canceled: false, filePath };
});

ipcMain.handle('mark:list-system-fonts', async () => {
  const families = new Set();
  const runCmd = (cmd) =>
    new Promise((resolve) => {
      exec(cmd, { maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => {
        resolve(err ? '' : stdout || '');
      });
    });

  if (process.platform === 'win32') {
    const out1 = await runCmd('reg query "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts"');
    const out2 = await runCmd('reg query "HKCU\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts"');
    const combined = `${out1}\n${out2}`;
    for (const line of combined.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s+REG_SZ\s+/);
      if (!m) continue;
      let name = m[1]
        .replace(/\s*\((TrueType|OpenType|All res)\)\s*$/i, '')
        .replace(/\s+(Regular|Bold|Italic|Oblique|Light|Medium|SemiBold|ExtraBold|Black|Thin|Condensed|Narrow)(\s+(Italic|Oblique))?$/i, '')
        .trim();
      if (name && !name.startsWith('@')) {
        families.add(name);
      }
    }
  } else if (process.platform === 'darwin') {
    const fc = await runCmd('fc-list : family');
    if (fc) {
      fc.split(/\r?\n/).forEach((l) => {
        l.split(',').forEach((p) => {
          const t = p.trim();
          if (t) families.add(t);
        });
      });
    } else {
      for (const dir of ['/System/Library/Fonts', '/Library/Fonts', path.join(os.homedir?.() || '', 'Library/Fonts')]) {
        try {
          if (fs.existsSync(dir)) {
            for (const f of fs.readdirSync(dir)) {
              const clean = f.replace(/\.(ttf|otf|ttc|dfont)$/i, '').replace(/[-_].*$/, '').trim();
              if (clean) families.add(clean);
            }
          }
        } catch {
          // ignore
        }
      }
    }
  } else {
    const fc = await runCmd('fc-list : family');
    fc.split(/\r?\n/).forEach((l) => {
      l.split(',').forEach((p) => {
        const t = p.trim();
        if (t) families.add(t);
      });
    });
  }

  return Array.from(families).sort((a, b) => a.localeCompare(b));
});

ipcMain.handle('mark:get-spellcheck-info', () => {
  const systemLocale = app.getLocale() || 'en-US';
  const active = session.defaultSession.getSpellCheckerLanguages();
  return {
    enabled: session.defaultSession.isSpellCheckerEnabled(),
    activeLocales: active,
    systemLocale,
    resolvedLocale: resolveEnglishDictionary(systemLocale),
    availableEnglishLocales: (session.defaultSession.availableSpellCheckerLanguages || []).filter((l) =>
      l.toLowerCase().startsWith('en')
    ),
  };
});

ipcMain.handle('mark:set-spellcheck-config', (_event, opts) => {
  const enabled = typeof opts?.enabled === 'boolean' ? opts.enabled : true;
  const dict = resolveEnglishDictionary(opts?.locale);
  session.defaultSession.setSpellCheckerEnabled(enabled);
  if (dict) {
    session.defaultSession.setSpellCheckerLanguages([dict]);
  }
  return { enabled, activeLocale: dict };
});

ipcMain.handle('mark:set-titlebar-overlay', (event, opts) => {
  if (process.platform === 'darwin') return { ok: false };
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win || typeof win.setTitleBarOverlay !== 'function') return { ok: false };
  try {
    win.setTitleBarOverlay({
      color: opts?.color || '#00000000',
      symbolColor: opts?.symbolColor || '#FAF8F3',
      height: 38,
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
});

ipcMain.handle('mark:open-docs', async () => {
  const candidates = [
    path.join(process.resourcesPath || '', 'docs', 'index.html'),
    path.join(__dirname, '..', 'docs', 'index.html'),
    path.join(__dirname, '..', 'dist', 'docs', 'index.html'),
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) {
      const err = await shell.openPath(p);
      return !err;
    }
  }
  return false;
});

app.whenReady().then(() => {
  app.setAppUserModelId('com.bladeworks.mark');
  createMainWindow();
  initOtaUpdater();
  setImmediate(() => {
    const defaultDict = resolveEnglishDictionary(app.getLocale());
    session.defaultSession.setSpellCheckerEnabled(true);
    session.defaultSession.setSpellCheckerLanguages([defaultDict]);
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
