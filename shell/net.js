/* Two computers on the same home network. One lets the other in, and the world is worked out on the one that lets in.
   Nothing is open until someone presses "Let someone in", and it takes the four figures shown there to get in. Only addresses on a home or private network are used.
   Messages are lines of JSON over TCP. tell(message) gives everything that happens to the page: {kind: 'up', name} | {kind: 'msg', m} | {kind: 'down', why} */
'use strict';
const tcp = require('net'), udp = require('dgram'), os = require('os'), crypto = require('crypto');
const PORT = 47855, ASK = 'TOWSIM-FIND-1', LONGEST = 65536, QUIET = 5000, TRIES = 5;
// home networks, and the private range that Tailscale uses
const home = a => { if (!tcp.isIPv4(a)) return false; const [x, y] = a.split('.').map(Number); return x === 10 || x === 127 || (x === 172 && y > 15 && y < 32) || (x === 192 && y === 168) || (x === 169 && y === 254) || (x === 100 && y > 63 && y < 128); };
const clean = a => String(a || '').replace(/^::ffff:/, ''), mine = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal && home(i.address)), word = s => String(s || '').replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 40) || 'the other computer';
module.exports = function (tell, version, port = PORT) {
  let srv = null, ear = null, peer = null, code = '', wrong = 0; const name = word(os.hostname());
  // one line in, one message out. A line that is too long or not JSON ends the talk
  function lines(s, got) { let rest = ''; s.setEncoding('utf8'); s.setNoDelay(true); s.setTimeout(QUIET); s.on('data', d => { rest += d; let i; while ((i = rest.indexOf('\n')) >= 0) { const l = rest.slice(0, i); rest = rest.slice(i + 1); if (!l) continue; let m; try { m = JSON.parse(l); } catch (e) { return s.destroy(); } if (!m || typeof m !== 'object' || Array.isArray(m)) return s.destroy(); got(m); } if (rest.length > LONGEST) s.destroy(); }); s.on('timeout', () => s.destroy(new Error('quiet'))); s.on('error', () => {}); }
  const say = (s, m) => s.write(JSON.stringify(m) + '\n');
  function up(s, who) { peer = s; tell({ kind: 'up', name: who }); s.on('close', () => { if (peer === s) { peer = null; tell({ kind: 'down', why: 'The other computer is gone.' }); } }); }
  function stop() { const p = peer; peer = null; if (p) p.destroy(); if (srv) srv.close(); if (ear) try { ear.close(); } catch (e) { /* closed */ } srv = ear = null; code = ''; }
  async function host() { stop(); code = String(crypto.randomInt(0, 10000)).padStart(4, '0'); wrong = 0;
    srv = tcp.createServer(s => { if (!home(clean(s.remoteAddress)) || peer) { if (peer) say(s, { no: 'Someone is already in.' }); return s.end(); } let inn = false;
      lines(s, m => { if (inn) { if (peer === s && !m.alive) tell({ kind: 'msg', m }); return; } if (wrong >= TRIES || !srv) { say(s, { no: 'Too many wrong codes. Let them in again on the other computer.' }); return s.end(); }
        if (m.version !== version) { say(s, { no: `Both must have the same version. That one has ${version}.` }); return s.end(); } if (String(m.code) !== code) { wrong++; say(s, { no: 'Wrong code.' }); return s.end(); } if (peer) { say(s, { no: 'Someone is already in.' }); return s.end(); } inn = true; say(s, { yes: 1, name }); up(s, word(m.name)); }); });
    await new Promise((ok, no) => { srv.once('error', e => { srv = null; no(new Error(e.code === 'EADDRINUSE' ? 'The simulator is already letting someone in on this computer.' : 'Could not open for others: ' + e.code)); }); srv.listen(port, '0.0.0.0', ok); }); srv.on('error', () => {});
    // answers those who look for a simulator that lets someone in
    ear = udp.createSocket({ type: 'udp4', reuseAddr: true }); ear.on('error', () => {}); ear.on('message', (b, r) => { if (srv && !peer && home(r.address) && b.toString() === ASK) ear.send(JSON.stringify({ towsim: 1, name, version }), r.port, r.address); }); ear.bind(port);
    return { code, name, addresses: mine().map(i => i.address) }; }
  function find(ms = 1500) { return new Promise(ok => { const s = udp.createSocket('udp4'), got = new Map(), end = () => { try { s.close(); } catch (e) { /* closed */ } ok([...got.values()].slice(0, 8)); }; s.on('error', end); s.on('message', (b, r) => { if (!home(r.address) || b.length > 500) return; try { const m = JSON.parse(b); if (m.towsim) got.set(r.address, { name: word(m.name), address: r.address, version: String(m.version).slice(0, 12) }); } catch (e) { /* not ours */ } });
    s.bind(0, () => { s.setBroadcast(true); const to = new Set(['255.255.255.255', '127.0.0.1', ...mine().map(i => { const m = i.netmask.split('.'); return i.address.split('.').map((x, k) => (+x & +m[k]) | (~m[k] & 255)).join('.'); })]), ask = () => to.forEach(a => s.send(ASK, port, a, () => {})); ask(); setTimeout(ask, 400); setTimeout(end, ms); }); }); }
  function join(address, c) { stop(); address = String(address).trim(); if (!home(address)) return Promise.reject(new Error('Write the address as it stands on the other computer, like 192.168.1.20.')); if (!/^\d{4}$/.test(String(c))) return Promise.reject(new Error('The code is four figures, and stands on the other computer.'));
    return new Promise((ok, no) => { let done = false; const s = tcp.connect({ host: address, port }), fail = t => { if (!done) { done = true; s.destroy(); no(new Error(t)); } }, late = setTimeout(() => fail('No answer. Is it the right address, and did Windows let the simulator through on that computer?'), 6000);
      s.on('connect', () => say(s, { code: String(c), version, name })); s.on('error', e => { clearTimeout(late); fail(e.code === 'ECONNREFUSED' ? 'That computer answers, but the simulator there is not letting anyone in.' : 'Could not reach it: ' + (e.code || e.message)); }); s.on('close', () => { clearTimeout(late); fail('The other computer closed the door.'); });
      lines(s, m => { if (done) { if (peer === s && !m.alive) tell({ kind: 'msg', m }); return; } clearTimeout(late); if (m.yes) { done = true; up(s, word(m.name)); ok({ name: word(m.name) }); } else fail(String(m.no || 'It said no.').slice(0, 120)); }); }); }
  // state that comes too fast for the network is skipped, never queued
  const send = m => { if (!peer || peer.writableLength > 2e5) return false; const l = JSON.stringify(m); if (l.length > LONGEST) return false; peer.write(l + '\n'); return true; };
  const beat = setInterval(() => { if (peer) say(peer, { alive: 1 }); }, 1000); if (beat.unref) beat.unref();
  return { host, find, join, send, stop, get on() { return !!peer; } }; };
module.exports.home = home;
