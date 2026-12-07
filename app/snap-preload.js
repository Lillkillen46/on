const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('snapApi', { image: () => ipcRenderer.invoke('snap:image'), done: r => ipcRenderer.send('snap:done', r) });
