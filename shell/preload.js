const { contextBridge, ipcRenderer: i } = require('electron');
// two computers on the same home network
contextBridge.exposeInMainWorld('NET', { host: () => i.invoke('net-host'), find: () => i.invoke('net-find'), join: (address, code) => i.invoke('net-join', String(address), String(code)), stop: () => i.invoke('net-stop'), send: m => i.send('net-send', m), on: f => { i.removeAllListeners('net'); i.on('net', (e, m) => f(m)); } });
contextBridge.exposeInMainWorld('SIM', { info: () => i.invoke('info'), ready: () => i.invoke('ready'), check: () => i.invoke('check'), install: () => i.invoke('install'), fromFile: () => i.invoke('fromFile') });
