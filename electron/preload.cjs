const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('markDesktop', {
  isElectron: true,
  platform: process.platform,
  company: 'BladeWorks',
  appName: 'Mark',
  getPrinters: () => ipcRenderer.invoke('mark:get-printers'),
  print: (opts) => ipcRenderer.invoke('mark:print', opts),
  openPdfPreview: (title) => ipcRenderer.invoke('mark:open-pdf-preview', { title }),
  saveNativePdf: (title) => ipcRenderer.invoke('mark:save-native-pdf', { title }),
  getSystemFonts: () => ipcRenderer.invoke('mark:list-system-fonts'),
  getSpellcheckInfo: () => ipcRenderer.invoke('mark:get-spellcheck-info'),
  setSpellcheckConfig: (opts) => ipcRenderer.invoke('mark:set-spellcheck-config', opts),
  setTitleBarOverlay: (opts) => ipcRenderer.invoke('mark:set-titlebar-overlay', opts),
  openDocs: () => ipcRenderer.invoke('mark:open-docs'),
  getOtaInfo: () => ipcRenderer.invoke('mark:get-ota-info'),
  setOtaConfig: (opts) => ipcRenderer.invoke('mark:set-ota-config', opts),
  checkOtaUpdate: (opts) => ipcRenderer.invoke('mark:check-ota-update', opts),
  downloadOtaUpdate: () => ipcRenderer.invoke('mark:download-ota-update'),
  installOtaUpdate: () => ipcRenderer.invoke('mark:install-ota-update'),
  onOtaStatus: (callback) => {
    const handler = (_event, state) => callback(state);
    ipcRenderer.on('mark:ota-status', handler);
    return () => ipcRenderer.removeListener('mark:ota-status', handler);
  },
});
