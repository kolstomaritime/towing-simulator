/* Versions of the simulator live in <data>/versions/<number>. The one that came with the program is the fallback.
   A new version must show its main menu once, or the next start goes back to the one before. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const num = v => String(v).split('.').map(Number), newer = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const sha = b => crypto.createHash('sha256').update(b).digest('hex'), VER = /^\d+\.\d+\.\d+$/, MAX = 60e6;
/* OneDrive, virus scanners and the like can hold a file or a folder for a moment (EPERM, EBUSY). So: try again for a while, never move whole folders, and never stop because something old could not be deleted */
const HELD = ['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'], rest = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms), again = (f, n = 15) => { for (let i = 1; ; i++) try { return f(); } catch (e) { if (i >= n || !HELD.includes(e.code)) throw e; rest(40 * i); } }, away = d => { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); } catch (e) { /* next time */ } };
module.exports = function (builtIn, data, SHELL) {
  const dir = path.join(data, 'versions'), stFile = path.join(data, 'versions.json'), read = f => JSON.parse(fs.readFileSync(f, 'utf8')), ver = d => read(path.join(d, 'app', 'version.json'));
  const state = () => { try { return read(stFile); } catch (e) { return {}; } }, save = s => { fs.mkdirSync(data, { recursive: true }); try { fs.writeFileSync(stFile + '.new', JSON.stringify(s)); again(() => fs.renameSync(stFile + '.new', stFile), 6); } catch (e) { again(() => fs.writeFileSync(stFile, JSON.stringify(s))); } };
  let wentBack = false;
  // which folder to run
  function pick() { const s = state(), own = ver(builtIn).version; if (s.trying) { if (s.started) { s.bad = [...(s.bad || []), s.trying]; delete s.trying; delete s.started; wentBack = true; } else { s.started = true; } save(s); }
    for (const v of [s.trying, s.good]) if (v && VER.test(v) && newer(v, own)) { const d = path.join(dir, v); try { if (ver(d).version === v) return d; } catch (e) { /* damaged: use the next */ } } return builtIn; }
  // the main menu came up
  function ready(running) { const s = state(); if (s.trying && s.trying === running) { s.good = running; delete s.trying; delete s.started; save(s); for (const v of fs.existsSync(dir) ? fs.readdirSync(dir) : []) if (v !== running) away(path.join(dir, v)); } }
  // buf: a .tsu file. want: its sha256 when we know it
  function install(buf, running, want) {
    if (want && sha(buf) !== want) throw new Error('The file is damaged or not the right one.'); let p; try { p = JSON.parse(zlib.gunzipSync(buf, { maxOutputLength: MAX })); } catch (e) { throw new Error('This is not a Towing Simulator update file.'); }
    if (p.kind !== 'towing-simulator' || !VER.test(p.version) || !p.files) throw new Error('This is not a Towing Simulator update file.'); if (p.shell > SHELL) throw new Error('This version needs the full program downloaded again from GitHub.'); if (!newer(p.version, running)) throw new Error('Version ' + p.version + ' is not newer than the one you have.');
    const to = path.join(dir, p.version), last = path.join('app', 'version.json'), put = (n, b) => { const o = path.join(to, n); again(() => fs.mkdirSync(path.dirname(o), { recursive: true })); again(() => fs.writeFileSync(o, b)); if (!again(() => fs.readFileSync(o)).equals(b)) throw new Error('Could not write the new version. Is the disk full?'); }, all = [];
    for (const [n, f] of Object.entries(p.files)) { if (!/^(app|lab)\/[A-Za-z0-9_\-./]+$/.test(n) || n.includes('..')) throw new Error('The update file has a file in a place it should not be.'); const b = Buffer.from(f.data, 'base64'); if (sha(b) !== f.sha256) throw new Error('The file is damaged.'); all.push([path.normalize(n), b]); }
    const V = all.find(f => f[0] === last); let is = ''; try { is = JSON.parse(V[1]).version; } catch (e) { /* not complete */ } if (is !== p.version || !all.some(f => f[0] === path.join('app', 'home.html'))) throw new Error('The update file is not complete.');
    // written straight into its place. app/version.json comes last: without it the folder is not a version, and is never used
    away(to + '.new'); try { away(to); if (fs.existsSync(path.join(to, last))) again(() => fs.rmSync(path.join(to, last))); for (const [n, b] of all) if (n !== last) put(n, b); put(last, V[1]); } catch (e) { if (HELD.includes(e.code)) throw new Error('Windows would not let the simulator write in its own folder.' + (/onedrive/i.test(data) ? ' It lies in OneDrive. Move the whole Towing Simulator folder to a place outside OneDrive, and try again.' : ' Try again in a moment, or move the whole Towing Simulator folder to another place.')); throw e; }
    const s = state(); s.bad = (s.bad || []).filter(v => v !== p.version); s.trying = p.version; delete s.started; save(s); return p.version;
  }
  return { pick, ready, install, newer, state, version: d => ver(d), get wentBack() { return wentBack; } };
};
module.exports.sha = sha;
