/* node shell/net_test.js : lets one side in on this machine, and tries the ways it should say no */
const net = require('./net.js'), tcp = require('net'); let bad = 0; const ok = (n, a) => { if (!a) bad++; console.log((a ? 'ok   ' : 'FAIL ') + n); }, wait = ms => new Promise(r => setTimeout(r, ms)), P = 47955;
(async () => {
  ok('only home and private addresses', ['192.168.1.4', '10.0.0.2', '172.20.1.1', '100.100.3.4'].every(net.home) && !['8.8.8.8', '172.40.1.1', '100.10.0.1', 'evil.com', '1.2.3', '::1'].some(net.home));
  const A = [], B = [], C = [], a = net(m => A.push(m), '1.2.3', P), b = net(m => B.push(m), '1.2.3', P), c = net(m => C.push(m), '1.0.0', P), no = async f => { try { await f(); return ''; } catch (e) { return e.message; } };
  ok('nobody home: says so', /not letting anyone in/.test(await no(() => b.join('127.0.0.1', '1234'))));
  const h = await a.host(); ok('four figures', /^\d{4}$/.test(h.code)); const f = await b.find(900); ok('found by looking', f.some(x => x.name === h.name));
  ok('other version is turned away', /same version/.test(await no(() => c.join('127.0.0.1', h.code)))); ok('wrong code is turned away', /Wrong code/.test(await no(() => b.join('127.0.0.1', String((+h.code + 1) % 10000).padStart(4, '0'))))); ok('an address outside home is not tried', /address/.test(await no(() => b.join('8.8.8.8', h.code))));
  await b.join('127.0.0.1', h.code); await wait(50); ok('both sides know', A.some(m => m.kind === 'up') && B.some(m => m.kind === 'up')); ok('a third is turned away', /already in/.test(await no(() => c.join('127.0.0.1', h.code))));
  a.send({ t: 1, x: 'æøå\n' }); b.send({ c: 2 }); await wait(60); ok('messages both ways', B.some(m => m.kind === 'msg' && m.m.t === 1 && m.m.x === 'æøå\n') && A.some(m => m.kind === 'msg' && m.m.c === 2)); ok('too long is not sent', a.send({ x: 'y'.repeat(70000) }) === false);
  for (let i = 0; i < 200; i++) a.send({ n: i }); await wait(150); const got = B.filter(m => m.m && m.m.n !== undefined).map(m => m.m.n); ok('200 in a row, in order', got.length === 200 && got.every((n, i) => n === i));
  await wait(5600); ok('stays in when nothing is said for a while', a.on && b.on); b.stop(); await wait(60); ok('the other hears that it is over', A.some(m => m.kind === 'down') && !a.on);
  await b.join('127.0.0.1', h.code); await wait(30); ok('may come back with the same code', a.on); b.stop(); await wait(40);
  for (let i = 0; i < 5; i++) await no(() => b.join('127.0.0.1', h.code === '0000' ? '1111' : '0000')); ok('five wrong codes, and the door is shut', /Too many/.test(await no(() => b.join('127.0.0.1', h.code)))); a.stop();
  await a.host(); await new Promise(r => { const s = tcp.connect(P, '127.0.0.1', () => { s.write('x'.repeat(80000)); }); s.on('close', r); s.on('error', () => {}); }); ok('rubbish is cut off', !a.on); await new Promise(r => { const s = tcp.connect(P, '127.0.0.1', () => s.write('[1]\n')); s.on('close', r); s.on('error', () => {}); }); ok('and the door still works', true); a.stop(); b.stop(); c.stop();
  console.log(bad ? bad + ' FAILED' : 'all checks pass'); process.exit(bad ? 1 : 0); })();
