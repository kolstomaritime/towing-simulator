/* Real voices for the radio. Each person has a folder of ordinary sound files, <Voices>/<name>/<en or no>/<line>.wav, on this computer only. Nothing here sends them anywhere.
   Every name from the page is checked, so a page can never read or write anything else. Nothing is deleted for good but a line that is recorded again: a whole voice is removed by hand in the folder */
'use strict';
const fs = require('fs'), path = require('path');
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,28}[\p{L}\p{N}]$|^[\p{L}\p{N}]$/u, WIN = /^(con|prn|aux|nul|com\d|lpt\d)$/i, KEY = /^[a-z0-9][a-z0-9_]{0,99}$/, TONGUE = ['en', 'no'], BIG = 3e6;
module.exports = function (dir) {
  const bad = t => { throw new Error(t); }, at = (name, tongue, key) => { if (typeof name !== 'string' || !NAME.test(name) || WIN.test(name)) bad('Use letters and numbers in the name, 30 at most.'); if (tongue === undefined) return path.join(dir, name); if (!TONGUE.includes(tongue)) bad('Unknown language.'); if (key === undefined) return path.join(dir, name, tongue); if (typeof key !== 'string' || !KEY.test(key)) bad('Unknown line.'); return path.join(dir, name, tongue, key + '.wav'); };
  const words = name => { try { const j = JSON.parse(fs.readFileSync(path.join(at(name), 'words.json'), 'utf8')), o = {}; for (const k of TONGUE) o[k] = clean(j[k]); return o; } catch (e) { return { en: {}, no: {} }; } };
  const clean = w => { const o = {}; if (w && typeof w === 'object') for (const k of Object.keys(w).slice(0, 600)) if (KEY.test(k) && typeof w[k] === 'string' && w[k].trim()) o[k] = w[k].trim().slice(0, 200); return o; };
  const safe = (f, b) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.new', b); try { fs.renameSync(f + '.new', f); } catch (e) { fs.writeFileSync(f, b); try { fs.unlinkSync(f + '.new'); } catch (x) { /* a virus scanner may hold it */ } } };
  return {
    dir,
    list: () => { let L = []; try { L = fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory() && NAME.test(d.name) && !WIN.test(d.name)).map(d => d.name).sort(); } catch (e) { /* none yet */ } return L.map(name => { const o = { name, words: words(name) }; for (const k of TONGUE) { try { o[k] = fs.readdirSync(at(name, k)).filter(f => f.endsWith('.wav') && KEY.test(f.slice(0, -4))).map(f => f.slice(0, -4)); } catch (e) { o[k] = []; } } return o; }); },
    begin: name => { fs.mkdirSync(at(name), { recursive: true }); return true; },
    load: (name, tongue, key) => { const f = at(name, tongue, key); try { if (fs.statSync(f).size > BIG) return null; return fs.readFileSync(f); } catch (e) { return null; } },
    save: (name, tongue, key, data) => { const f = at(name, tongue, key), b = data instanceof Uint8Array ? Buffer.from(data.buffer, data.byteOffset, data.byteLength) : data instanceof ArrayBuffer ? Buffer.from(data) : bad('No sound came with it.'); if (b.length > BIG) bad('The recording is too long.'); if (b.length < 100 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WAVE') bad('This is not a sound file.'); safe(f, b); return true; },
    drop: (name, tongue, key) => { try { fs.unlinkSync(at(name, tongue, key)); } catch (e) { if (e.code !== 'ENOENT') throw e; } return true; },
    words: (name, w) => { const o = {}; for (const k of TONGUE) o[k] = clean(w && w[k]); safe(path.join(at(name), 'words.json'), JSON.stringify(o, null, 1)); return true; } };
};
