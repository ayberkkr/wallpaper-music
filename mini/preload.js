'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('plak', {
  ready: () => ipcRenderer.send('ready'),
  cmd: c => ipcRenderer.send('cmd', c),
  set: o => ipcRenderer.send('set', o),
  menu: () => ipcRenderer.send('menu'),
  size: (w, h) => ipcRenderer.send('size', w, h),
  onMedia: cb => ipcRenderer.on('media', (e, m) => cb(m)),
  onConfig: cb => ipcRenderer.on('cfg', (e, c) => cb(c)),
});
