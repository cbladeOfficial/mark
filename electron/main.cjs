const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

const devArg = process.argv.find((a) => a.startsWith('--dev-url='));
const devUrl = devArg ? devArg.slice('--dev-url='.length) : process.env.VITE_DEV_SERVER_URL;
const isDev = !app.isPackaged && Boolean(devUrl);

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 980,
    minHeight: 680,
    title: 'Mark',
    backgroundColor: '#E6E1D6',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '../public/favicon.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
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

// Native Desktop Print & Vector PDF Export via Electron webContents
ipcMain.handle('mark:print', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { ok: false };
  return new Promise((resolve) => {
    win.webContents.print({ silent: false, printBackground: true }, (success, failureReason) => {
      resolve({ ok: success, reason: failureReason });
    });
  });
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

app.whenReady().then(() => {
  app.setAppUserModelId('com.bladeworks.mark');
  createMainWindow();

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
