/* node lab/gamepad_answers.js */
const P = require('../app/gamepad.js'); let bad = 0; const ok = (n, v, w) => { const p = Math.abs(v - w) < .02; if (!p) bad++; console.log((p ? 'ok   ' : 'FAIL ') + n + ': ' + (+v.toFixed(3)) + ' (want ' + w + ')'); };
const pad = (o = {}) => ({ mapping: 'standard', axes: o.axes || [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: (o.b || []).includes(i), value: (o.b || []).includes(i) ? 1 : 0 })) }), H = () => ({ port: { a: 0, f: 0 }, stbd: { a: 0, f: 0 }, bow: 0 });
const run = (st, g, c, way, sec) => { for (let i = 0; i < Math.round(sec * 60); i++) c = P.read(st, g, c, way, 1 / 60).c; return c; }, deg = a => a * 180 / Math.PI;
let st = P.make(), c = run(st, pad({ axes: [1, 0, 0, 0] }), H(), 1, .1); ok('forward: left stick to the right turns port handle to starboard', deg(c.port.a), 90); ok('  starboard handle does not move', c.stbd.a, 0);
c = run(st, pad({ axes: [.3, 0, 0, 0] }), c, 1, .5); ok('  stick let go: direction stays', deg(c.port.a), 90);
c = run(P.make(), pad({ axes: [0, 0, 0, -1] }), H(), -1, .1); ok('aft: right stick pushed away points port handle at the stern', Math.abs(deg(c.port.a)), 180); ok('  starboard handle does not move', c.stbd.a, 0);
c = run(P.make(), pad({ axes: [0, 0, 1, 0] }), H(), -1, .1); ok('aft: right stick to the right is towards port', deg(c.port.a), -90);
st = P.make(); c = run(st, pad({ b: [4] }), H(), 1, 1); ok('L1 for one second: pitch up on port', c.port.f, .45); c = run(st, pad(), c, 1, 2); ok('  stays when let go', c.port.f, .45); c = run(st, pad({ b: [6] }), c, 1, 3); ok('  L2 held: stops at neutral', c.port.f, 0); c = run(st, pad(), c, 1, .1); c = run(st, pad({ b: [6] }), c, 1, 1); ok('  L2 again: goes astern', c.port.f, -.45);
c = run(st, pad({ b: [0] }), c, 1, .1); ok('cross: neutral', c.port.f, 0);
st = P.make(); c = run(st, pad({ b: [15] }), H(), 1, 2); ok('arrow right, facing forward: bow to starboard', c.bow, 1); c = run(st, pad(), c, 1, 2); ok('  off when let go', c.bow, 0); c = run(st, pad({ b: [15] }), c, -1, 2); ok('arrow right, facing aft: bow to port', c.bow, -1);
let n = 0; st = P.make(); for (let i = 0; i < 60; i++) if (P.read(st, pad({ b: [1] }), H(), 1, 1 / 60).press.circle) n++; ok('a held button counts once', n, 1);
console.log(bad ? bad + ' FAILED' : 'all checks pass'); process.exit(bad ? 1 : 0);
