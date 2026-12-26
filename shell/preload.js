const { contextBridge, ipcRenderer: i } = require('electron');
// two computers on the same home network
contextBridge.exposeInMainWorld('NET', { host: () => i.invoke('net-host'), find: () => i.invoke('net-find'), join: (address, code) => i.invoke('net-join', String(address), String(code)), stop: () => i.invoke('net-stop'), send: m => i.send('net-send', m), on: f => { i.removeAllListeners('net'); i.on('net', (e, m) => f(m)); } });
// real voices for the radio, kept as files on this computer
contextBridge.exposeInMainWorld('VOICE', { list: () => i.invoke('voices-list'), begin: n => i.invoke('voices-begin', n), load: (n, t, k) => i.invoke('voices-load', n, t, k), save: (n, t, k, b) => i.invoke('voices-save', n, t, k, b), drop: (n, t, k) => i.invoke('voices-drop', n, t, k), words: (n, w) => i.invoke('voices-words', n, w), folder: () => i.invoke('voices-folder'), where: () => i.invoke('voices-where') });
contextBridge.exposeInMainWorld('SIM', { info: () => i.invoke('info'), ready: () => i.invoke('ready'), check: () => i.invoke('check'), install: () => i.invoke('install'), fromFile: () => i.invoke('fromFile') });
