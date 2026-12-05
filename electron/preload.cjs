const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('markDesktop', {
  isElectron: true,
  platform: process.platform,
  company: 'BladeWorks',
  appName: 'Mark',
  print: () => ipcRenderer.invoke('mark:print'),
  saveNativePdf: (title) => ipcRenderer.invoke('mark:save-native-pdf', { title }),
  getSystemFonts: () => ipcRenderer.invoke('mark:list-system-fonts'),
  getSpellcheckInfo: () => ipcRenderer.invoke('mark:get-spellcheck-info'),
  setSpellcheckConfig: (opts) => ipcRenderer.invoke('mark:set-spellcheck-config', opts),
  setTitleBarOverlay: (opts) => ipcRenderer.invoke('mark:set-titlebar-overlay', opts),
  openDocs: () => ipcRenderer.invoke('mark:open-docs'),
});
