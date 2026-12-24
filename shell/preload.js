const { contextBridge, ipcRenderer: i } = require('electron');
contextBridge.exposeInMainWorld('SIM', { info: () => i.invoke('info'), ready: () => i.invoke('ready'), check: () => i.invoke('check'), install: () => i.invoke('install'), fromFile: () => i.invoke('fromFile') });
