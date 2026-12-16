// Plak Mini: her zaman üstte duran küçük müzik kartı.
// Mac: çalan şarkı Spotify ya da Müzik (Apple Music) uygulamasından AppleScript ile okunur.
// Diğer sistemler: şimdilik sahte veriyle önizleme.
'use strict';
const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, screen } = require('electron');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const IS_MAC = process.platform === 'darwin';
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

/* ------------------------------------------------------------------ ayarlar */
const CFG_FILE = path.join(app.getPath('userData'), 'ayarlar.json');
const DEF = { corner: 'tr', x: null, y: null, growUp: false, size: 'm', lyrics: false, speed: 15, color: 'warm', mono: false, top: true };
let cfg = { ...DEF };
try { cfg = { ...DEF, ...JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')) }; } catch (e) {}
let saveT = null;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2)); } catch (e) {} }, 300); };

const SCALE = { s: 0.85, m: 1, l: 1.25 };
const MARGIN = 12;
let win = null, tray = null;
let content = { w: 356, h: 128 };   // CSS piksel; mini.html bildirir
let placing = 0;                    // programla taşırken 'moved' olayını yok say

/* ------------------------------------------------------------------ pencere */
function winSize() { const k = SCALE[cfg.size] || 1; return { w: Math.round(content.w * k), h: Math.round(content.h * k) }; }

function place() {
  if (!win) return;
  const { w, h } = winSize();
  let x, y;
  if (cfg.corner === 'free' && cfg.x != null) {
    x = cfg.x;
    y = cfg.growUp ? cfg.y - h : cfg.y;        // alt yarıdaysa yukarı doğru büyür
    const wa = screen.getDisplayNearestPoint({ x, y }).workArea;
    x = Math.min(Math.max(x, wa.x), wa.x + wa.width - w);
    y = Math.min(Math.max(y, wa.y), wa.y + wa.height - h);
  } else {
    const wa = (win.isVisible() ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay()).workArea;
    x = cfg.corner[1] === 'l' ? wa.x + MARGIN : wa.x + wa.width - w - MARGIN;
    y = cfg.corner[0] === 't' ? wa.y + MARGIN : wa.y + wa.height - h - MARGIN;
  }
  placing = Date.now();
  win.setBounds({ x: Math.round(x), y: Math.round(y), width: w, height: h });
}

function onMoved() {
  if (Date.now() - placing < 600) return;
  const b = win.getBounds(), wa = screen.getDisplayMatching(b).workArea;
  // köşeye yakın bırakılırsa köşeye yapışır
  const SNAP = 48;
  const nearL = b.x - wa.x < SNAP, nearR = wa.x + wa.width - (b.x + b.width) < SNAP;
  const nearT = b.y - wa.y < SNAP, nearB = wa.y + wa.height - (b.y + b.height) < SNAP;
  if ((nearL || nearR) && (nearT || nearB)) { cfg.corner = (nearT ? 't' : 'b') + (nearL ? 'l' : 'r'); }
  else {
    cfg.corner = 'free';
    cfg.growUp = b.y + b.height / 2 > wa.y + wa.height / 2;
    cfg.x = b.x; cfg.y = cfg.growUp ? b.y + b.height : b.y;
  }
  save(); place(); buildMenu();
}

function applyTop() {
  if (!win) return;
  if (cfg.top) {
    win.setAlwaysOnTop(true, 'floating');
    // tam ekran uygulamaların ve tüm masaüstlerinin üstünde de görünsün
    if (IS_MAC) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
  } else {
    win.setAlwaysOnTop(false);
    if (IS_MAC) win.setVisibleOnAllWorkspaces(false, { skipTransformProcessType: true });
  }
}

function createWindow() {
  const { w, h } = winSize();
  win = new BrowserWindow({
    width: w, height: h, show: false,
    frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    hasShadow: false, skipTaskbar: true, backgroundColor: '#00000000',
    ...(IS_MAC ? { type: 'panel' } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'mini.html'));
  win.webContents.setZoomFactor(SCALE[cfg.size] || 1);
  win.on('moved', onMoved);
  win.webContents.on('did-finish-load', () => win.webContents.setZoomFactor(SCALE[cfg.size] || 1));
  // dış bağlantılar uygulama içinde açılmasın
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
}

function sendCfg() { if (win) win.webContents.send('cfg', { speed: cfg.speed, color: cfg.color, lyrics: cfg.lyrics, mono: cfg.mono }); }
function set(k, v) { cfg[k] = v; save(); sendCfg(); if (k === 'size') { win.webContents.setZoomFactor(SCALE[v]); place(); } if (k === 'top') applyTop(); buildMenu(); }

/* ------------------------------------------------------------------ menü */
function buildMenu() {
  const radio = (label, k, v) => ({ label, type: 'radio', checked: cfg[k] === v, click: () => { if (k === 'corner') { cfg.corner = v; save(); place(); buildMenu(); } else set(k, v); } });
  const tpl = [
    { label: 'Konum', submenu: [
      radio('Sağ üst', 'corner', 'tr'), radio('Sol üst', 'corner', 'tl'), radio('Sağ alt', 'corner', 'br'), radio('Sol alt', 'corner', 'bl'),
      { label: 'Serbest (sürükleyerek)', type: 'radio', checked: cfg.corner === 'free', enabled: false },
    ]},
    { label: 'Boyut', submenu: [radio('Küçük', 'size', 's'), radio('Orta', 'size', 'm'), radio('Büyük', 'size', 'l')] },
    { label: 'Plak hızı', submenu: [radio('Yavaş (%15)', 'speed', 15), radio('Orta (%35)', 'speed', 35), radio('Hızlı (%60)', 'speed', 60), radio('Gerçek 33⅓ (%100)', 'speed', 100)] },
    { label: 'Panel rengi', submenu: [
      radio('Sıcak koyu', 'color', 'warm'), radio('Siyah', 'color', 'black'), radio('Kömür', 'color', 'charcoal'), radio('Lacivert', 'color', 'navy'),
      radio('Bordo', 'color', 'wine'), radio('Orman', 'color', 'forest'), radio('Kahve', 'color', 'coffee'), radio('Beyaz', 'color', 'white'),
      { type: 'separator' }, { label: 'Kapak siyah-beyaz', type: 'checkbox', checked: cfg.mono, click: () => set('mono', !cfg.mono) },
    ]},
    { label: 'Sözler', type: 'checkbox', checked: cfg.lyrics, click: () => set('lyrics', !cfg.lyrics) },
    { label: 'Her zaman üstte', type: 'checkbox', checked: cfg.top, click: () => set('top', !cfg.top) },
    { label: 'Bilgisayar açılınca başlat', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
      click: m => { app.setLoginItemSettings({ openAtLogin: m.checked }); buildMenu(); } },
    { type: 'separator' },
    { label: win && win.isVisible() ? 'Gizle' : 'Göster', click: () => { if (win.isVisible()) win.hide(); else { win.showInactive(); applyTop(); } buildMenu(); } },
    { label: 'Çıkış', click: () => app.quit() },
  ];
  const menu = Menu.buildFromTemplate(tpl);
  if (tray) tray.setContextMenu(menu);
  return menu;
}

// Menü çubuğu / görev çubuğu simgesi: kod içinde çizilen küçük plak
function trayIcon() {
  const px = 32, buf = Buffer.alloc(px * px * 4), c = (px - 1) / 2;
  for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    const d = Math.hypot(x - c, y - c);
    let a = 0;
    if (d <= 14.5) a = 255;                          // plak
    if (d > 5 && d < 6.6) a = 0;                     // etiket çevresi oluk
    if (d < 2) a = 0;                                // delik
    if (d > 9.5 && d < 10.4) a = 90;                 // oluk
    const i = (y * px + x) * 4;
    const v = IS_MAC ? 0 : 235;                      // Mac'te şablon (siyah), Windows'ta açık renk
    buf[i] = v; buf[i + 1] = v; buf[i + 2] = v; buf[i + 3] = a;   // BGRA
  }
  const img = nativeImage.createFromBitmap(buf, { width: px, height: px, scaleFactor: 2 });
  if (IS_MAC) img.setTemplateImage(true);
  return img;
}

/* ------------------------------------------------------------------ medya (Mac) */
const SEP = '\u001f';
const run = (script, timeout = 3000) => new Promise(res => execFile('osascript', ['-e', script], { timeout }, (err, out) => res(err ? null : String(out).trim())));
const running = name => new Promise(res => execFile('pgrep', ['-x', name], err => res(!err)));
const num = s => { const v = parseFloat(String(s || '').replace(',', '.')); return isFinite(v) ? v : 0; };

// Not: "tell application" yalnızca uygulama açıkken çalıştırılır; kapalı uygulamayı açmasın diye önce pgrep.
const Q = {
  Spotify: `tell application "Spotify"
  set s to (player state as string)
  if s is "stopped" then return "stopped"
  set t to current track
  return s & "${SEP}" & (name of t) & "${SEP}" & (artist of t) & "${SEP}" & (album of t) & "${SEP}" & ((duration of t) / 1000) & "${SEP}" & (player position) & "${SEP}" & (artwork url of t)
end tell`,
  Music: `tell application "Music"
  try
    set s to (player state as string)
    if s is "stopped" then return "stopped"
    set t to current track
    return s & "${SEP}" & (name of t) & "${SEP}" & (artist of t) & "${SEP}" & (album of t) & "${SEP}" & (duration of t) & "${SEP}" & (player position) & "${SEP}"
  on error
    return "stopped"
  end try
end tell`,
};
const CMD = {
  Spotify: { pp: 'playpause', next: 'next track', prev: 'previous track' },
  Music: { pp: 'playpause', next: 'next track', prev: 'previous track' },
};

let media = { source: null, title: '', artist: '', album: '', playing: false, pos: 0, dur: 0, art: null };
let artKey = '', pollT = null;

async function readApp(name) {
  if (!(await running(name))) return null;
  const out = await run(Q[name]);
  if (!out || out === "stopped") return { app: name, stopped: true };
  const p = out.split(SEP);
  return { app: name, playing: p[0] === 'playing', title: p[1] || '', artist: p[2] || '', album: p[3] || '', dur: num(p[4]), pos: num(p[5]), artUrl: p[6] || '' };
}

async function dataUrlFromUrl(u) {
  try {
    const r = await fetch(u); if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer());
    return `data:${r.headers.get('content-type') || 'image/jpeg'};base64,${b.toString('base64')}`;
  } catch (e) { return null; }
}
function sniff(b) { return b[0] === 0x89 && b[1] === 0x50 ? 'image/png' : 'image/jpeg'; }

async function fetchArt(r) {
  if (r.app === 'Spotify' && r.artUrl) return dataUrlFromUrl(r.artUrl);
  if (r.app === 'Music') {
    // önce yerel kapak, yoksa iTunes aramasından
    const f = path.join(os.tmpdir(), 'plak-mini-kapak');
    const ok = await run(`tell application "Music"
  try
    set d to raw data of artwork 1 of current track
  on error
    return ""
  end try
end tell
set f to open for access (POSIX file "${f}") with write permission
set eof of f to 0
write d to f
close access f
return "ok"`, 5000);
    if (ok === 'ok') { try { const b = fs.readFileSync(f); if (b.length > 100) return `data:${sniff(b)};base64,${b.toString('base64')}`; } catch (e) {} }
    try {
      const q = new URLSearchParams({ term: `${r.artist} ${r.title}`, entity: 'song', limit: '1' });
      const j = await (await fetch('https://itunes.apple.com/search?' + q)).json();
      const u = j.results && j.results[0] && j.results[0].artworkUrl100;
      if (u) return dataUrlFromUrl(u.replace('100x100', '600x600'));
    } catch (e) {}
  }
  return null;
}

function push(extra) { if (win) win.webContents.send('media', { ...media, ...extra }); }

async function poll() {
  clearTimeout(pollT);
  const [sp, mu] = await Promise.all([readApp('Spotify'), readApp('Music')]);
  const list = [sp, mu].filter(x => x && !x.stopped);
  // çalan uygulama önce; ikisi de duruyorsa son kullanılan
  const r = list.find(x => x.playing) || list.find(x => x.app === media.source) || list[0] || null;
  if (!r) {
    if (media.title || media.source) { media = { source: null, title: '', artist: '', album: '', playing: false, pos: 0, dur: 0, art: null }; artKey = ''; push(); }
  } else {
    media.source = r.app; media.title = r.title; media.artist = r.artist; media.album = r.album;
    media.playing = r.playing; media.pos = r.pos; media.dur = r.dur;
    const key = r.app + '|' + r.title + '|' + r.artist;
    if (key !== artKey) {
      artKey = key; media.art = null; push();
      const art = await fetchArt(r);
      if (artKey === key) { media.art = art; push(); }
    } else push();
  }
  pollT = setTimeout(poll, r ? 1000 : 2500);
}

async function control(c) {
  if (!IS_MAC) return demo.cmd(c);
  const appName = media.source;
  if (!appName || !CMD[appName][c]) return;
  await run(`tell application "${appName}" to ${CMD[appName][c]}`);
  setTimeout(poll, 250);
}

/* ------------------------------------------------------------------ önizleme (Mac dışı) */
const demo = {
  list: [['Sonbahar Işıkları', 'Örnek Sanatçı', 214], ['Gece Treni', 'Başka Sanatçı', 187], ['Kıyı', 'Üçüncü Sanatçı', 241]],
  i: 0, playing: true, pos: 12, at: Date.now(),
  now() { return this.playing ? this.pos + (Date.now() - this.at) / 1000 : this.pos; },
  send() {
    const [title, artist, dur] = this.list[this.i];
    media = { source: 'demo', title, artist, album: '', playing: this.playing, pos: this.now(), dur, art: null };
    push();
  },
  cmd(c) {
    if (c === 'pp') { this.pos = this.now(); this.at = Date.now(); this.playing = !this.playing; }
    else { this.i = (this.i + (c === 'next' ? 1 : this.list.length - 1)) % this.list.length; this.pos = 0; this.at = Date.now(); }
    this.send();
  },
};

/* ------------------------------------------------------------------ başlat */
ipcMain.on('ready', () => { sendCfg(); if (IS_MAC) poll(); else demo.send(); });
ipcMain.on('cmd', (e, c) => control(c));
ipcMain.on('set', (e, o) => { for (const k of ['lyrics']) if (k in o) cfg[k] = !!o[k]; save(); buildMenu(); });
ipcMain.on('menu', () => buildMenu().popup({ window: win }));
ipcMain.on('size', (e, w, h) => {
  if (!(w > 50 && h > 50) || (w === content.w && h === content.h)) return;
  content = { w, h }; place();
  if (!win.isVisible()) { win.showInactive(); applyTop(); buildMenu(); }
});

app.on('second-instance', () => { if (win) { win.showInactive(); applyTop(); } });
app.whenReady().then(() => {
  if (IS_MAC && app.dock) app.dock.hide();     // Dock'ta görünmez, menü çubuğunda durur
  createWindow();
  tray = new Tray(trayIcon());
  tray.setToolTip('Plak Mini');
  if (!IS_MAC) tray.on('click', () => { if (win.isVisible()) win.hide(); else { win.showInactive(); applyTop(); } buildMenu(); });
  buildMenu();
  place();
  // içerik boyutu gelmezse yine de göster
  setTimeout(() => { if (win && !win.isVisible()) { place(); win.showInactive(); applyTop(); buildMenu(); } }, 1500);
  screen.on('display-metrics-changed', place);
  screen.on('display-removed', place);
});
app.on('window-all-closed', () => app.quit());
