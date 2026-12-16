// Mac'te duvar kağıdı için Wallpaper Engine'in medya API'sini taklit eder.
// index.html değişmeden çalışır: aynı wallpaperRegister... fonksiyonlarını görür.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const L = { props: [], thumb: [], play: [], time: [] };
let last = { title: null, artist: null, art: undefined, playing: null };
const fire = (list, v) => list.forEach(cb => { try { cb(v); } catch (e) {} });

ipcRenderer.on('media', (e, m) => {
  if (m.title !== last.title || m.artist !== last.artist) fire(L.props, { title: m.title || '', artist: m.artist || '', albumTitle: m.album || '' });
  if (m.art !== last.art) fire(L.thumb, { thumbnail: m.art || null });
  if (m.playing !== last.playing) fire(L.play, { state: m.playing ? 1 : 2 });
  fire(L.time, { position: m.pos || 0, duration: m.dur || 0 });
  last = { title: m.title, artist: m.artist, art: m.art, playing: m.playing };
});

let asked = false;
const reg = list => cb => { list.push(cb); if (!asked) { asked = true; setTimeout(() => ipcRenderer.send('ready'), 0); } };

contextBridge.exposeInMainWorld('plakHost', { audio: false });
contextBridge.exposeInMainWorld('wallpaperMediaIntegration', { PLAYBACK_PLAYING: 1 });
contextBridge.exposeInMainWorld('wallpaperRegisterAudioListener', () => {});   // Mac'te sistem sesi yok
contextBridge.exposeInMainWorld('wallpaperRegisterMediaPropertiesListener', reg(L.props));
contextBridge.exposeInMainWorld('wallpaperRegisterMediaThumbnailListener', reg(L.thumb));
contextBridge.exposeInMainWorld('wallpaperRegisterMediaPlaybackListener', reg(L.play));
contextBridge.exposeInMainWorld('wallpaperRegisterMediaTimelineListener', reg(L.time));
