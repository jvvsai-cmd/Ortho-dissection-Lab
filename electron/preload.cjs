const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('orthoDesktop', {
  isDesktop: true,
  selectPacksFolder: () => ipcRenderer.invoke('ortho:selectPacksFolder'),
  getSavedPacksFolder: () => ipcRenderer.invoke('ortho:getSavedPacksFolder'),
  readPackFile: (fileName) => ipcRenderer.invoke('ortho:readPackFile', fileName),
  saveBlenderScript: (scriptContent) =>
    ipcRenderer.invoke('ortho:saveBlenderScript', scriptContent),
});
