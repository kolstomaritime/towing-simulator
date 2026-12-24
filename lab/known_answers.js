'use strict';
const P = require('./physics_core.js'); let bad = 0; const ok = (n, got, want, tol) => { const e = Math.abs(got - want), p = e <= tol; if (!p) bad++; console.log((p ? 'ok   ' : 'FAIL ') + n + ': ' + (+got.toPrecision(5)) + ' (want ' + want + ')'); };
const W = 94.6404;
for (const [L, H, span, sag] of [[200, 150, 200.098, 3.155], [600, 150, 597.166, 28.175], [600, 300, 600.493, 14.197], [600, 618, 602.641, 6.92], [1000, 300, 998.207, 39.282]]) { const c = P.catenary(H * 1e3, L, W, 1.3e8); ok(`hang ${L} m ${H} kN, span`, c.span, span, .02); ok('  sag', c.sag, sag, .01); }
for (const [hs, tp] of [[1, 6], [2, 7], [2.5, 12], [4, 9], [6, 12]]) { const s = P.torsethaugen(hs, tp); let m = 0; for (let f = .0005; f < 3; f += .001) m += s.S(f) * .001; ok(`Torsethaugen Hs ${hs} Tp ${tp}, energy gives Hs`, 4 * Math.sqrt(m), hs, hs * .015); }
{ const s = P.torsethaugen(2.5, 12); ok('  swell part Hs', s.parts[0].hs, 2.17, .02); ok('  wind sea part Hs', s.parts[1].hs, 1.24, .02); }
{ const s = P.torsethaugen(3, 9), sea = [...P.components(s.parts[0], 40, { seed: 1 }), ...P.components(s.parts[1], 16, { seed: 2, s: 13 })]; let q = 0, n = 0, worst = 0; for (let t = 0; t < 14400; t += .7) { let y = 0; for (const c of sea) y += c.a * Math.cos(c.ph - c.w * t); q += y * y; n++; } ok('4 h of waves at one point, 4 x standard deviation', 4 * Math.sqrt(q / n), 3, .15);
  for (let i = 0; i < 200; i++) worst = Math.max(worst, Math.abs(P.height(sea, i * 7, i * 3, i, 3) - P.height(sea, i * 7, i * 3, i, 9))); ok('height search, 3 rounds against 9', worst, 0, .01); }
{ const c = P.components(P.jonswap(2, 6), 200, { seed: 3 }); let e = 0; for (const q of c) e += q.a * q.a / 2; ok('JONSWAP Hs 2, energy gives Hs', 4 * Math.sqrt(e), 2, .03); const l = P.components(P.jonswap(2, 6), 200, { seed: 3, minLength: 8 }); ok('  waves under 8 m left out: shortest', Math.min(...l.map(q => 2 * Math.PI / q.k)) >= 8 ? 8 : 0, 8, 0); }
ok('depth 10 m, 8 s wave length', 2 * Math.PI / P.wavenumber(2 * Math.PI / 8, 10), 70.9, .3);
// one end moved +-amp metres; returns half the tension swing in kN at the still end over the last periods
function swing(H, T, amp, hz, n, opt = {}) { const k = new P.Wire({ H: H * 1e3, n, ...opt }), h = 1 / hz, x1 = k.x[n], y1 = k.y[n], w = 2 * Math.PI / T; let lo = 1e12, hi = -1e12; const end = Math.max(6 * T, 60), from = end - 2 * T; for (let i = 1; i * h <= end; i++) { const t = i * h, g = Math.min(1, t / (2 * T)); k.step(h, { x: 0, y: 0, u: 0, v: 0 }, { x: x1 + amp * g * Math.sin(w * t), y: y1, u: amp * g * w * Math.cos(w * t), v: 0 }); if (t > from) { lo = Math.min(lo, k.T[0]); hi = Math.max(hi, k.T[0]); } if (!isFinite(k.T[0])) return NaN; } return { half: (hi - lo) / 2e3, hi: hi / 1e3, lo: lo / 1e3 }; }
ok('600 m, 300 kN, slow 100 s: half swing kN', swing(300, 100, 1, 60, 40).half, 97, 3);
ok('600 m, 300 kN, 8 s: half swing kN', swing(300, 8, 1, 240, 40).half, 200, 4);
ok('600 m, 150 kN, 8 s: half swing kN', swing(150, 8, 1, 240, 40).half, 143, 4);
ok('600 m, 150 kN, slow 100 s', swing(150, 100, 1, 60, 40).half, 20, 2);
{ const q = swing(300, 8, 1, 240, 40, { Cd: 0, Ct: 0 }).half, p = q < 120; if (!p) bad++; console.log((p ? 'ok   ' : 'FAIL ') + '  water drag is what makes it stiff: without drag only ' + q.toFixed(0) + ' kN (never settles, so no exact answer)'); }
ok('1000 m, 300 kN, 8 s', swing(300, 8, 1, 240, 60, { L: 1000 }).half, 121, 4);
{ const a = swing(300, 8, 1, 240, 40).half; ok('half the time step changes it by', swing(300, 8, 1, 480, 40).half / a - 1, 0, .01); ok('twice the pieces changes it by', swing(300, 8, 1, 240, 80).half / a - 1, 0, .01); }
{ const s = swing(300, 8, 3, 480, 40); ok('+-3 m goes slack and survives, peak kN', s.hi, 918, 45); ok('  lowest pull', s.lo, 0, 1); }
{ const k = new P.Wire({ n: 40 }), t0 = process.hrtime.bigint(); for (let i = 0; i < 24000; i++) k.step(1 / 240, { x: 0, y: 0, u: 0, v: 0 }, { x: k.x[40], y: k.y[40], u: 0, v: 0 }); console.log('time: ' + (Number(process.hrtime.bigint() - t0) / 1e6 / 100).toFixed(2) + ' ms per simulated second'); }
console.log(bad ? bad + ' FAILED' : 'all known answers match'); process.exit(bad ? 1 : 0);
