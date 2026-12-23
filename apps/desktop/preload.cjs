const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('knaultDesktop', {
  isDesktop: true,
  platform: process.platform,
  setTitleBarTheme: (theme) => ipcRenderer.send('theme:changed', theme),
});
