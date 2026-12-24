/* Versions of the simulator live in <data>/versions/<number>. The one that came with the program is the fallback.
   A new version must show its main menu once, or the next start goes back to the one before. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const num = v => String(v).split('.').map(Number), newer = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const sha = b => crypto.createHash('sha256').update(b).digest('hex'), VER = /^\d+\.\d+\.\d+$/, MAX = 60e6;
module.exports = function (builtIn, data, SHELL) {
  const dir = path.join(data, 'versions'), stFile = path.join(data, 'versions.json'), read = f => JSON.parse(fs.readFileSync(f, 'utf8')), ver = d => read(path.join(d, 'app', 'version.json'));
  const state = () => { try { return read(stFile); } catch (e) { return {}; } }, save = s => { fs.mkdirSync(data, { recursive: true }); fs.writeFileSync(stFile + '.new', JSON.stringify(s)); fs.renameSync(stFile + '.new', stFile); };
  let wentBack = false;
  // which folder to run
  function pick() { const s = state(), own = ver(builtIn).version; if (s.trying) { if (s.started) { s.bad = [...(s.bad || []), s.trying]; delete s.trying; delete s.started; wentBack = true; } else { s.started = true; } save(s); }
    for (const v of [s.trying, s.good]) if (v && VER.test(v) && newer(v, own)) { const d = path.join(dir, v); try { if (ver(d).version === v) return d; } catch (e) { /* damaged: use the next */ } } return builtIn; }
  // the main menu came up
  function ready(running) { const s = state(); if (s.trying && s.trying === running) { s.good = running; delete s.trying; delete s.started; save(s); for (const v of fs.existsSync(dir) ? fs.readdirSync(dir) : []) if (v !== running) fs.rmSync(path.join(dir, v), { recursive: true, force: true }); } }
  // buf: a .tsu file. want: its sha256 when we know it
  function install(buf, running, want) {
    if (want && sha(buf) !== want) throw new Error('The file is damaged or not the right one.'); let p; try { p = JSON.parse(zlib.gunzipSync(buf, { maxOutputLength: MAX })); } catch (e) { throw new Error('This is not a Towing Simulator update file.'); }
    if (p.kind !== 'towing-simulator' || !VER.test(p.version) || !p.files) throw new Error('This is not a Towing Simulator update file.'); if (p.shell > SHELL) throw new Error('This version needs the full program downloaded again from GitHub.'); if (!newer(p.version, running)) throw new Error('Version ' + p.version + ' is not newer than the one you have.');
    const to = path.join(dir, p.version), tmp = to + '.new'; fs.rmSync(tmp, { recursive: true, force: true });
    for (const [n, f] of Object.entries(p.files)) { if (!/^(app|lab)\/[A-Za-z0-9_\-./]+$/.test(n) || n.includes('..')) throw new Error('The update file has a file in a place it should not be.'); const b = Buffer.from(f.data, 'base64'); if (sha(b) !== f.sha256) throw new Error('The file is damaged.'); const o = path.join(tmp, n); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, b); }
    if (ver(tmp).version !== p.version || !fs.existsSync(path.join(tmp, 'app', 'home.html'))) throw new Error('The update file is not complete.'); fs.rmSync(to, { recursive: true, force: true }); fs.renameSync(tmp, to); const s = state(); s.bad = (s.bad || []).filter(v => v !== p.version); s.trying = p.version; delete s.started; save(s); return p.version;
  }
  return { pick, ready, install, newer, state, version: d => ver(d), get wentBack() { return wentBack; } };
};
module.exports.sha = sha;
