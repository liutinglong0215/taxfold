// Runs in an isolated context before the page loads. Only the update bridge is exposed to the page.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('taxfoldUpdate', {
  // Starts the download; the main process installs and restarts the app when it finishes.
  downloadAndInstall: (beta) => ipcRenderer.invoke('update:download', { beta: Boolean(beta) }),
  onProgress: (onEvent) => {
    const handler = (_event, payload) => onEvent(payload);
    ipcRenderer.on('update:progress', handler);
    return () => ipcRenderer.removeListener('update:progress', handler);
  },
});
