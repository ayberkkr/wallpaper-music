// Plak Mini: her zaman üstte duran küçük müzik kartı.
// Mac:     şarkı Spotify / Müzik uygulamasından AppleScript ile okunur. Ayrıca duvar kağıdı
//          (../index.html) masaüstünün arkasına yerleştirilir; Wallpaper Engine API'si taklit edilir.
// Windows: şarkı Windows medya oturumundan (gsmtc.ps1) okunur. Duvar kağıdı Wallpaper Engine'de kalır.
'use strict';
const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, screen } = require('electron');
const { execFile, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const IS_MAC = process.platform === 'darwin';
const IS_WIN = process.platform === 'win32';
if (process.env.PLAK_DATA) app.setPath('userData', process.env.PLAK_DATA);   // geliştirme: ayrı ayar klasörüyle ikinci kopya
// Windows'ta küçük şeffaf kart yazılımla çizilir: GPU kullanımı ~%10'dan ~%0,4'e, RAM ~40 MB iner.
// Mac'te tam ekran duvar kağıdı da çizildiği için GPU açık kalır. PLAK_GPU=1 ile Windows'ta da açılır.
if (IS_WIN && !process.env.PLAK_GPU) app.disableHardwareAcceleration();
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

/* ------------------------------------------------------------------ ayarlar */
const CFG_FILE = path.join(app.getPath('userData'), 'ayarlar.json');
const DEF = { corner: 'tr', x: null, y: null, growUp: false, size: 'm', lyrics: false, speed: 15, color: 'warm', mono: false, flowers: true, flColor: 'pastel', seed: 7, top: true, mini: true, wall: IS_MAC, hideFs: true };
let cfg = { ...DEF };
try { cfg = { ...DEF, ...JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')) }; } catch (e) {}
let saveT = null;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2)); } catch (e) {} }, 300); };

// Duvar kağıdı dosyası: pakette wallpaper/index.html, geliştirirken depodaki ../index.html
const WALL_HTML = [path.join(__dirname, 'wallpaper', 'index.html'), path.join(__dirname, '..', 'index.html')].find(p => fs.existsSync(p));

const SCALE = { s: 0.85, m: 1, l: 1.25 };
const MARGIN = 12;
let win = null, tray = null, walls = [], setWin = null, menuNoJs = false;
let content = { w: 356, h: 128 };   // CSS piksel; mini.html bildirir
let placing = 0;                    // programla taşırken 'moved' olayını yok say

/* ------------------------------------------------------------------ mini pencere */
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
  const SNAP = 48;                             // köşeye yakın bırakılırsa köşeye yapışır
  const nearL = b.x - wa.x < SNAP, nearR = wa.x + wa.width - (b.x + b.width) < SNAP;
  const nearT = b.y - wa.y < SNAP, nearB = wa.y + wa.height - (b.y + b.height) < SNAP;
  if ((nearL || nearR) && (nearT || nearB)) cfg.corner = (nearT ? 't' : 'b') + (nearL ? 'l' : 'r');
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
function showMini() { if (!win || fsHidden) return; win.showInactive(); applyTop(); buildMenu(); }
// Oyun ya da tam ekran video açıkken kart gizlenir; gizli pencerede çizim de durur
let fsHidden = false;
function setFs(on) {
  on = !!on && !!cfg.hideFs;
  if (on === fsHidden) return;
  fsHidden = on;
  if (!win) return;
  if (on) win.hide(); else if (cfg.mini) showMini();
}

const lockDown = w => {                       // dış bağlantı açılmasın, sayfa başka yere gitmesin
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('will-navigate', e => e.preventDefault());
};

function createMini() {
  const { w, h } = winSize();
  win = new BrowserWindow({
    width: w, height: h, show: false,
    frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    hasShadow: false, skipTaskbar: true, backgroundColor: '#00000000',
    ...(IS_MAC ? { type: 'panel' } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'mini.html'));
  win.on('moved', onMoved);
  win.webContents.on('did-finish-load', () => win.webContents.setZoomFactor(SCALE[cfg.size] || 1));
  lockDown(win);
}

function sendCfg() { if (win) win.webContents.send('cfg', { speed: cfg.speed, color: cfg.color, lyrics: cfg.lyrics, mono: cfg.mono, flowers: cfg.flowers, flColor: cfg.flColor, seed: cfg.seed }); }
function set(k, v) {
  cfg[k] = v; save(); sendCfg();
  if (k === 'size') { win.webContents.setZoomFactor(SCALE[v]); place(); }
  if (k === 'top') applyTop();
  if (k === 'mini') { if (v) showMini(); else win.hide(); }
  if (k === 'hideFs' && !v) setFs(false);
  if (k === 'wall') { if (v) createWalls(); else closeWalls(); }
  buildMenu();
}

/* ------------------------------------------------------------------ duvar kağıdı (Mac) */
const wallPrefs = () => ({ preload: path.join(__dirname, 'wall-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true });

function closeWalls() { walls.forEach(w => { if (!w.isDestroyed()) w.destroy(); }); walls = []; }
function createWalls() {
  closeWalls();
  if (!IS_MAC || !cfg.wall || !WALL_HTML) return;
  for (const d of screen.getAllDisplays()) {
    const w = new BrowserWindow({
      ...d.bounds, type: 'desktop', show: false, frame: false, hasShadow: false, resizable: false, movable: false,
      enableLargerThanScreen: true, skipTaskbar: true, focusable: false, backgroundColor: '#000000',
      webPreferences: wallPrefs(),
    });
    w.loadFile(WALL_HTML);
    w.setVisibleOnAllWorkspaces(true, { skipTransformProcessType: true });
    w.once('ready-to-show', () => w.showInactive());
    lockDown(w);
    walls.push(w);
  }
}

// Masaüstü penceresine tıklanamadığı için ayarlar ayrı bir pencerede açılır; değişiklik anında duvar kağıdına geçer.
function openWallSettings() {
  if (setWin && !setWin.isDestroyed()) { setWin.show(); setWin.focus(); return; }
  const d = screen.getPrimaryDisplay(), k = 0.72;
  setWin = new BrowserWindow({
    width: Math.round(d.bounds.width * k), height: Math.round(d.bounds.height * k), center: true,
    title: 'Plak — Duvar kağıdı ayarları', backgroundColor: '#000000', resizable: false, fullscreenable: false,
    webPreferences: wallPrefs(),
  });
  setWin.loadFile(WALL_HTML, { hash: 'ayar' });
  lockDown(setWin);
  setWin.on('closed', () => { setWin = null; walls.forEach(w => !w.isDestroyed() && w.webContents.reload()); });
}

/* ------------------------------------------------------------------ menü */
function loginItem(open) {
  const opts = IS_WIN && process.env.PORTABLE_EXECUTABLE_FILE ? { path: process.env.PORTABLE_EXECUTABLE_FILE } : {};
  if (open === undefined) return app.getLoginItemSettings(opts).openAtLogin;
  app.setLoginItemSettings({ openAtLogin: open, ...opts });
}

function buildMenu() {
  const radio = (label, k, v) => ({ label, type: 'radio', checked: cfg[k] === v, click: () => { if (k === 'corner') { cfg.corner = v; save(); place(); buildMenu(); } else set(k, v); } });
  const check = (label, k) => ({ label, type: 'checkbox', checked: !!cfg[k], click: () => set(k, !cfg[k]) });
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
      { type: 'separator' }, check('Kapak siyah-beyaz', 'mono'),
    ]},
    { label: 'Çiçekler', submenu: [
      check('Panelde çiçekler', 'flowers'),
      { type: 'separator' },
      radio('Pastel', 'flColor', 'pastel'), radio('Krem', 'flColor', 'cream'), radio('Kapaktan', 'flColor', 'cover'),
      { type: 'separator' },
      { label: 'Yeniden diz', enabled: !!cfg.flowers, click: () => set('seed', (Math.random() * 1e6) | 0) },
    ]},
    check('Sözler', 'lyrics'),
    check('Her zaman üstte', 'top'),
    check('Mini oynatıcıyı göster', 'mini'),
    ...(IS_WIN ? [check('Oyun / tam ekranda gizle', 'hideFs')] : []),
    ...(IS_MAC ? [
      { type: 'separator' },
      check('Masaüstü duvar kağıdı', 'wall'),
      { label: 'Duvar kağıdı ayarları…', enabled: !!cfg.wall, click: openWallSettings },
    ] : []),
    ...(menuNoJs ? [
      { type: 'separator' },
      { label: 'YouTube: oynat/durdur ve süre için tarayıcıda', enabled: false },
      { label: '"Apple Events\'ten JavaScript\'e izin ver" ayarını aç', enabled: false },
    ] : []),
    { type: 'separator' },
    { label: 'Bilgisayar açılınca başlat', type: 'checkbox', checked: loginItem(), click: m => { loginItem(m.checked); buildMenu(); } },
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
    if (d <= 14.5) a = 255;
    if (d > 5 && d < 6.6) a = 0;
    if (d < 2) a = 0;
    if (d > 9.5 && d < 10.4) a = 90;
    const i = (y * px + x) * 4, v = IS_MAC ? 0 : 235;   // Mac'te şablon (siyah), Windows'ta açık renk
    buf[i] = v; buf[i + 1] = v; buf[i + 2] = v; buf[i + 3] = a;   // BGRA
  }
  const img = nativeImage.createFromBitmap(buf, { width: px, height: px, scaleFactor: 2 });
  if (IS_MAC) img.setTemplateImage(true);
  return img;
}

/* ------------------------------------------------------------------ medya: ortak */
let media = { source: null, title: '', artist: '', album: '', playing: false, pos: 0, dur: 0, art: null };
let artKey = '';
const EMPTY = () => ({ source: null, title: '', artist: '', album: '', playing: false, pos: 0, dur: 0, art: null });

function broadcast() {
  for (const w of [win, setWin, ...walls]) if (w && !w.isDestroyed()) w.webContents.send('media', media);
}

async function dataUrlFromUrl(u) {
  try {
    const r = await fetch(u); if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer());
    return `data:${r.headers.get('content-type') || 'image/jpeg'};base64,${b.toString('base64')}`;
  } catch (e) { return null; }
}
async function itunesArt(artist, title) {
  try {
    const q = new URLSearchParams({ term: `${artist} ${title}`.trim(), entity: 'song', limit: '1' });
    const j = await (await fetch('https://itunes.apple.com/search?' + q)).json();
    const u = j.results && j.results[0] && j.results[0].artworkUrl100;
    return u ? dataUrlFromUrl(u.replace('100x100', '600x600')) : null;
  } catch (e) { return null; }
}

// Yeni durum geldiğinde: şarkı değiştiyse kapağı bul, herkese gönder
async function update(r, getArt) {
  if (!r) { if (media.title || media.source) { media = EMPTY(); artKey = ''; broadcast(); } return; }
  Object.assign(media, { source: r.app, title: r.title, artist: r.artist, album: r.album, playing: r.playing, pos: r.pos, dur: r.dur });
  const key = r.app + '|' + r.title + '|' + r.artist;
  if (key === artKey) return broadcast();
  artKey = key; media.art = null; broadcast();
  const art = (await getArt(r)) || (r.title ? await itunesArt(r.artist, r.title) : null);
  if (artKey === key) { media.art = art; broadcast(); }
}

/* ------------------------------------------------------------------ medya: Mac */
const SEP = '\u001f';
const run = (script, timeout = 3000) => new Promise(res => execFile('osascript', ['-e', script], { timeout }, (err, out) => res(err ? null : String(out).trim())));
const running = name => new Promise(res => execFile('pgrep', ['-x', name], err => res(!err)));
const num = s => { const v = parseFloat(String(s || '').replace(',', '.')); return isFinite(v) ? v : 0; };

// "tell application" yalnızca uygulama açıkken çalıştırılır; kapalı uygulamayı açmasın diye önce pgrep.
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
const MAC_CMD = { pp: 'playpause', next: 'next track', prev: 'previous track' };

async function readApp(name) {
  if (!(await running(name))) return null;
  const out = await run(Q[name]);
  if (!out || out === 'stopped') return { app: name, stopped: true };
  const p = out.split(SEP);
  return { app: name, playing: p[0] === 'playing', title: p[1] || '', artist: p[2] || '', album: p[3] || '', dur: num(p[4]), pos: num(p[5]), artUrl: p[6] || '' };
}
async function macArt(r) {
  if (r.url && r.artUrl) return dataUrlFromUrl(r.artUrl);
  if (r.app === 'Spotify' && r.artUrl) return dataUrlFromUrl(r.artUrl);
  if (r.app === 'Music') {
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
    if (ok === 'ok') {
      try { const b = fs.readFileSync(f); if (b.length > 100) return `data:${b[0] === 0x89 ? 'image/png' : 'image/jpeg'};base64,${b.toString('base64')}`; } catch (e) {}
    }
  }
  return null;
}

/* ------------------------------------------------------------------ medya: Mac tarayıcıda YouTube */
// Tarayıcıda "Apple Events'ten JavaScript'e izin ver" açıksa sekmedeki videodan tam bilgi okunur
// (durum, süre, kapak, oynat/durdur). Kapalıysa yalnızca sekme başlığı kullanılır.
const BROWSERS = [
  { app: 'Google Chrome', kind: 'chrome' }, { app: 'Brave Browser', kind: 'chrome' },
  { app: 'Microsoft Edge', kind: 'chrome' }, { app: 'Arc', kind: 'chrome' }, { app: 'Safari', kind: 'safari' },
];
const RS = '\u001e';
const YT_READ = "(function(){var v=document.querySelector('video');if(!v)return '';var m=navigator.mediaSession&&navigator.mediaSession.metadata;var a=m&&m.artwork&&m.artwork.length?m.artwork[m.artwork.length-1].src:'';return [v.paused?'paused':'playing',m&&m.title?m.title:document.title,m&&m.artist?m.artist:'',m&&m.album?m.album:'',isFinite(v.duration)?v.duration:0,v.currentTime||0,a].join(String.fromCharCode(31));})()";
const YT_CMD = {
  pp: "(function(){var v=document.querySelector('video');if(v){if(v.paused)v.play();else v.pause();}return 'ok';})()",
  next: "(function(){var b=document.querySelector('ytmusic-player-bar .next-button, .ytp-next-button');if(b)b.click();return 'ok';})()",
  prev: "(function(){var b=document.querySelector('ytmusic-player-bar .previous-button');var v=document.querySelector('video');if(b)b.click();else if(v)v.currentTime=0;return 'ok';})()",
};
const isYT = "(u contains \"youtube.com/watch\" or u contains \"music.youtube.com/watch\")";
function browserReadScript(b) {
  const tabTitle = b.kind === 'safari' ? 'name of t' : 'title of t';
  const exec = b.kind === 'safari' ? `do JavaScript "${YT_READ}" in t` : `execute t javascript "${YT_READ}"`;
  return `tell application "${b.app}"
  set out to ""
  repeat with w in windows
    repeat with t in tabs of w
      set u to URL of t
      if ${isYT} then
        try
          set r to ${exec}
        on error
          set r to "nojs${SEP}" & (${tabTitle})
        end try
        set out to out & u & "${SEP}" & r & "${RS}"
      end if
    end repeat
  end repeat
  return out
end tell`;
}
function cleanYT(t, a) {
  t = (t || '').replace(/^\(\d+\)\s*/, '').replace(/\s*[-–]\s*YouTube( Music)?$/i, '');
  a = (a || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim();
  const m = t.match(/^(.+?)\s+[-–—]\s+(.+)$/);              // "Sanatçı - Şarkı" biçimi
  if (m) { a = m[1].trim(); t = m[2]; }
  t = t.replace(/\s*[\(\[][^\)\]]*(official|video|lyrics?|audio|visuali[sz]er|klip|resmi|hd|4k|mv)[^\)\]]*[\)\]]/ig, '').replace(/\s*\|.*$/, '').trim();
  return { title: t, artist: a };
}
let ytNoJs = false;
async function readBrowser(b) {
  if (!(await running(b.app))) return [];
  const out = await run(browserReadScript(b), 4000);
  if (!out) return [];
  return out.split(RS).filter(Boolean).map(row => {
    const [url, state, title, artist, album, dur, pos, art] = row.split(SEP);
    if (!state) return null;                                // video henüz yok
    const nojs = state === 'nojs', c = cleanYT(title, nojs ? '' : artist);
    if (nojs) ytNoJs = true;
    const id = (url.match(/[?&]v=([\w-]{6,})/) || [])[1];
    return { app: b.app, kind: b.kind, url, nojs, playing: nojs ? true : state === 'playing', title: c.title, artist: c.artist,
             album: nojs ? '' : (album || ''), dur: nojs ? 0 : num(dur), pos: nojs ? 0 : num(pos),
             artUrl: (!nojs && art) || (id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : '') };
  }).filter(Boolean);
}
async function browserCmd(r, c) {
  const b = BROWSERS.find(x => x.app === r.app); if (!b || r.nojs) return;
  const url = r.url.replace(/"/g, '%22');
  const exec = b.kind === 'safari' ? `do JavaScript "${YT_CMD[c]}" in t` : `execute t javascript "${YT_CMD[c]}"`;
  await run(`tell application "${b.app}"
  repeat with w in windows
    repeat with t in tabs of w
      if (URL of t) is "${url}" then
        ${exec}
        return "ok"
      end if
    end repeat
  end repeat
end tell`);
}
let pollT = null, lastPick = null;
async function macPoll() {
  clearTimeout(pollT);
  ytNoJs = false;
  const [sp, mu, ...br] = await Promise.all([readApp('Spotify'), readApp('Music'), ...BROWSERS.map(readBrowser)]);
  const apps = [sp, mu].filter(x => x && !x.stopped), tabs = br.flat();
  const same = x => lastPick && x.app === lastPick.app && (x.url || '') === (lastPick.url || '');
  // önce gerçekten çalan (uygulama ya da sekme), sonra son kullanılan, sonra duraklatılmış uygulama;
  // JavaScript izni olmayan sekmeler (durumu bilinmiyor) en sona kalır
  const r = apps.find(x => x.playing) || tabs.find(x => x.playing && !x.nojs) || apps.concat(tabs).find(same)
         || apps[0] || tabs.find(x => !x.nojs) || tabs[0] || null;
  lastPick = r;
  if (ytNoJs !== menuNoJs) { menuNoJs = ytNoJs; buildMenu(); }
  await update(r && r.url ? { ...r, app: r.app + ' ' + r.url } : r, macArt);
  pollT = setTimeout(macPoll, r ? 1000 : 2500);
}

/* ------------------------------------------------------------------ medya: Windows */
let ps = null;
function winStart() {
  const script = fs.readFileSync(path.join(__dirname, 'gsmtc.ps1'), 'utf8');
  ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { windowsHide: true });
  let buf = '';
  ps.stdout.setEncoding('utf8');
  ps.stdout.on('data', d => {
    buf += d; let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('{')) continue;
      try {
        const m = JSON.parse(line);
        if ('fs' in m) setFs(m.fs);
        update(m.none || !m.title ? null : { app: m.app || 'windows', title: m.title, artist: m.artist, album: m.album, playing: m.playing, pos: m.pos, dur: m.dur }, async () => null);
      } catch (e) {}
    }
  });
  ps.on('exit', () => { ps = null; if (!quitting) setTimeout(winStart, 3000); });
}

/* ------------------------------------------------------------------ komutlar */
async function control(c) {
  if (IS_WIN) { if (ps) ps.stdin.write(c + '\n'); return; }
  if (IS_MAC && lastPick) {
    if (lastPick.url) await browserCmd(lastPick, c);
    else if (MAC_CMD[c]) await run(`tell application "${lastPick.app}" to ${MAC_CMD[c]}`);
    setTimeout(macPoll, 300);
  }
}

/* ------------------------------------------------------------------ başlat */
let quitting = false, started = false;
function startMedia() {
  if (started) return; started = true;
  if (IS_MAC) macPoll(); else if (IS_WIN) winStart();
}
ipcMain.on('ready', e => { if (win && e.sender === win.webContents) sendCfg(); e.sender.send('media', media); startMedia(); });
ipcMain.on('cmd', (e, c) => control(c));
ipcMain.on('set', (e, o) => { if ('lyrics' in o) cfg.lyrics = !!o.lyrics; save(); buildMenu(); });
ipcMain.on('menu', () => buildMenu().popup({ window: win }));
ipcMain.on('size', (e, w, h) => {
  if (!(w > 50 && h > 50) || (w === content.w && h === content.h)) return;
  content = { w, h }; place();
  if (!win.isVisible() && cfg.mini) showMini();
});

app.on('second-instance', () => { if (!cfg.mini) set('mini', true); else showMini(); });
app.on('before-quit', () => { quitting = true; if (ps) ps.kill(); });
app.whenReady().then(() => {
  if (IS_MAC && app.dock) app.dock.hide();     // Dock'ta görünmez, menü çubuğunda durur
  createMini();
  createWalls();
  tray = new Tray(trayIcon());
  tray.setToolTip('Plak Mini');
  if (!IS_MAC) tray.on('click', () => set('mini', !(cfg.mini && win.isVisible())));
  buildMenu();
  place();
  setTimeout(() => { if (cfg.mini && win && !win.isVisible()) { place(); showMini(); } }, 1500);
  if (process.env.PLAK_TEST_WALL && WALL_HTML) openWallSettings();   // geliştirme: duvar kağıdı köprüsünü Mac'siz denemek için
  const redo = () => {
    place();
    if (!IS_MAC || !cfg.wall) return;
    const ds = screen.getAllDisplays();      // ekran sayısı aynıysa yalnızca boyutla, değiştiyse yeniden kur
    if (ds.length === walls.length) ds.forEach((d, i) => walls[i].setBounds(d.bounds)); else createWalls();
  };
  screen.on('display-metrics-changed', redo);
  screen.on('display-added', redo);
  screen.on('display-removed', redo);
});
app.on('window-all-closed', () => {});        // ayar penceresi kapanınca uygulama kapanmasın
