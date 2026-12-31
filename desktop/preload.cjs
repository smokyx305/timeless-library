const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('tts', (text, voice) => ipcRenderer.invoke('tts', text, voice));
