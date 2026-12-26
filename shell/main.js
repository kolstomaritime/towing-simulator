'use strict';
const { app, BrowserWindow, ipcMain, dialog, net, session, shell } = require('electron'), path = require('path'), fs = require('fs'), { pathToFileURL, fileURLToPath } = require('url');
const SHELL = 2, FEED = 'https://raw.githubusercontent.com/kolstomaritime/towing-simulator/main/updates/', TEST = process.argv.includes('--self-test');
// everything is kept in a "data" folder beside the program, so it can run from a USB stick. If that cannot be written to, Windows' own place is used
let voices = null; // the folder with real voices, beside the program where it is easy to find
{ const beside = path.join(app.isPackaged ? path.dirname(app.getPath('exe')) : path.join(__dirname, '..', '.data'), 'data'); try { fs.mkdirSync(beside, { recursive: true }); fs.writeFileSync(path.join(beside, '.write'), ''); fs.unlinkSync(path.join(beside, '.write')); app.setPath('userData', beside); voices = path.join(beside, '..', 'Voices'); } catch (e) { voices = path.join(app.getPath('userData'), 'Voices'); } }
app.commandLine.appendSwitch('disable-component-update');
if (!app.requestSingleInstanceLock()) app.quit();
const built = app.isPackaged ? path.join(process.resourcesPath, 'content') : path.join(__dirname, '..'), U = require('./update.js')(built, app.getPath('userData'), SHELL);
let root = U.pick(), win, found = null; const inside = u => { try { const p = path.normalize(fileURLToPath(u.split(/[?#]/)[0])); return p.startsWith(path.normalize(root) + path.sep); } catch (e) { return false; } }, home = () => win.loadFile(path.join(root, 'app', 'home.html'));
const get = async (f, max) => { const r = await net.fetch(FEED + f, { cache: 'no-store', signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error('GitHub answered ' + r.status); const b = Buffer.from(await r.arrayBuffer()); if (b.length > max) throw new Error('The file is too large.'); return b; };
const on = (n, f) => ipcMain.handle(n, (e, ...a) => { if (!inside(e.senderFrame.url)) throw new Error('Not allowed.'); return f(...a); });
on('info', () => ({ version: U.version(root).version, wentBack: U.wentBack })); on('ready', () => U.ready(U.version(root).version));
on('check', async () => { const j = JSON.parse(await get('latest.json', 1e5)); if (!/^\d+\.\d+\.\d+$/.test(j.version) || !/^[a-f0-9]{64}$/.test(j.sha256)) throw new Error('GitHub gave an unexpected answer.'); found = j; return { version: j.version, notes: String(j.notes || ''), newer: U.newer(j.version, U.version(root).version) && !(U.state().bad || []).includes(j.version) }; });
// real voices for the radio: see voices.js
const V = require('./voices.js')(voices); for (const n of ['list', 'begin', 'load', 'save', 'drop', 'words']) on('voices-' + n, (...a) => V[n](...a)); on('voices-folder', () => { fs.mkdirSync(V.dir, { recursive: true }); return shell.openPath(V.dir); }); on('voices-where', () => V.dir);
// two people on two computers: see net.js. Closed again as soon as the page is left
let N = null; const talk = () => N || (N = require('./net.js')(m => { if (win && !win.isDestroyed()) win.webContents.send('net', m); }, U.version(root).version)), quiet = () => { if (N) N.stop(); };
on('net-host', () => talk().host()); on('net-find', () => talk().find()); on('net-join', (a, c) => talk().join(a, c)); on('net-stop', quiet); ipcMain.on('net-send', (e, m) => { if (N && inside(e.senderFrame.url)) N.send(m); });
const restart = () => { quiet(); N = null; root = U.pick(); home(); };
on('install', async () => { if (!found) throw new Error('Look for updates first.'); U.install(await get(found.version + '.tsu', 6e7), U.version(root).version, found.sha256); restart(); });
on('fromFile', async () => { const r = await dialog.showOpenDialog(win, { title: 'Choose an update file', filters: [{ name: 'Towing Simulator update', extensions: ['tsu'] }], properties: ['openFile'] }); if (r.canceled) return 'none'; U.install(fs.readFileSync(r.filePaths[0]), U.version(root).version); restart(); });
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(() => {
  // the microphone only on the page where voices are recorded, and never a camera
  const mic = u => inside(u) && /\/lab\/voice\.html$/.test(u.split(/[?#]/)[0]); session.defaultSession.setPermissionRequestHandler((w, p, ok, d) => ok(p === 'fullscreen' || p === 'clipboard-sanitized-write' || p === 'media' && mic(w.getURL()) && !(d.mediaTypes || ['video']).includes('video')));
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 900, minHeight: 600, show: !TEST, backgroundColor: '#3f6f80', title: 'Towing Simulator', autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: !TEST } }); win.setMenu(null); if (!TEST) win.maximize();
  const w = win.webContents; w.setWindowOpenHandler(() => ({ action: 'deny' })); w.on('will-navigate', (e, u) => { if (!inside(u)) e.preventDefault(); });
  w.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument) quiet(); });
  w.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } if (k.key === 'F12' && k.control) w.toggleDevTools(); });
  w.on('did-finish-load', () => { if (w.getURL().includes('/lab/')) w.executeJavaScript("{const b=document.createElement('button');b.textContent='Main menu';b.id='simhome';b.style.cssText='position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9';const go=()=>location.href='../app/home.html';b.onclick=go;document.body.append(b);addEventListener('keydown',e=>{const m=document.getElementById('menu');if(e.key==='Escape'&&!e.defaultPrevented&&!(m&&!m.hidden))go()})}").catch(() => {}); });
  if (TEST) selfTest(w).catch(e => { console.log('FAIL ' + e.stack); app.exit(1); }); else home();
});
// opens every page, lets it run, and looks for errors. Used on GitHub's Windows machine
async function selfTest(w) { const errs = [], out = path.join(app.getPath('userData'), 'self-test'); fs.mkdirSync(out, { recursive: true }); let log = ''; const say = t => { log += t + '\n'; console.log(t); }; w.on('console-message', e => { if (e.level === 'error') errs.push(e.message); });
  for (const p of ['app/home.html', 'lab/tug.html', 'lab/approach.html', 'lab/tow.html', 'lab/harbour.html', 'lab/index.html', 'lab/voice.html']) { await w.loadFile(path.join(root, p)); await new Promise(r => setTimeout(r, 5000)); const ok = await w.executeJavaScript("({t:document.title,gl:!!document.querySelector('canvas'),with:(()=>{const c=document.getElementById('cv'),g=c&&c.getContext('webgl2'),x=g&&g.getExtension('WEBGL_debug_renderer_info');return x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):''})(),sim:!!window.SIM&&!!window.NET,home:!!document.getElementById('simhome')})"); fs.writeFileSync(path.join(out, p.replace(/\W/g, '_') + '.png'), (await w.capturePage()).toPNG()); if (!ok.gl && !p.includes('voice') || !ok.sim || (p.startsWith('lab') && !ok.home)) errs.push(p + ' did not open properly ' + JSON.stringify(ok)); say('opened ' + p + ': ' + ok.t + (ok.with ? ' (' + ok.with + ')' : '')); }
  errs.forEach(e => say('ERROR ' + e)); say(errs.length ? 'SELF-TEST FAILED' : 'SELF-TEST OK'); fs.writeFileSync(path.join(out, 'report.txt'), log); app.exit(errs.length ? 1 : 0); }
