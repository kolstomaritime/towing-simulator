/* Trials for the tug alone. Used by node (node lab/tug_answers.js) and by the test bench page. */
(function () {
  'use strict';
  const T = typeof module !== 'undefined' ? require('../app/tug_physics.js') : window.TUG, { KN, D, G } = T, HZ = 60;
  function run(k, c, sec, { s = T.start(), env = T.CALM, pull, each } = {}) { for (let i = Math.round(sec * HZ); i > 0; i--) { T.step(s, k, c, env, 1 / HZ, pull); if (each) each(s); } return s; }
  function trials(k = T.make()) {
    const R = [], add = (id, name, val, unit, want, tol, why) => R.push({ id, name, val, unit, want, tol, why, ok: want === null ? null : Math.abs(val - want) <= tol });
    let s = run(k, T.SET.ahead(1), .1); s.thr.forEach(q => q.f = 1); const s0 = T.start(); s0.thr.forEach(q => q.f = 1); T.step(s0, k, T.SET.ahead(1), T.CALM, 1e-6); add('bp', 'Pull when held still', (s0.out.T[0] + s0.out.T[1]) / 1000 / G, 't', 63, .5, 'Spec sheet');
    let t9 = 0; s = run(k, T.SET.ahead(1), 400, { each: q => { if (!t9 && q.u > 10 * KN) t9 = q.t; } }); add('top', 'Top speed', s.u / KN, 'kn', 12, .1, 'Spec sheet'); add('acc', 'Time from still to 10 knots', t9, 's', null, 0, 'Ask Kristian');
    { const q = run(k, T.SET.ahead(1), 400), X = q.X, t = q.t; let end = 0; run(k, T.SET.astern(1), 200, { s: q, each: z => { if (!end && z.u <= 0) end = z.t; if (!end) q.stopX = z.X; } }); add('stop', 'Stopping from 12 knots, full astern', q.stopX - X, 'm', null, 0, 'Ask Kristian'); add('stopt', '  and the time it takes', end - t, 's', null, 0, 'Ask Kristian'); }
    s = run(k, T.SET.astern(1), 400); add('ast', 'Top speed astern', -s.u / KN, 'kn', null, 0, 'Ask Kristian');
    s = T.start(); for (let i = 0; i < 150 * HZ; i++) T.step(s, k, T.keep(s, k, 1, 1, 0), T.CALM, 1 / HZ); add('side', 'Sideways speed, full power', s.v / KN, 'kn', 2.75, .75, 'Tugowners\u2019 guide describes 2 to 3 knots'); add('sidet', '  heading off by, with someone steering', Math.abs(s.h) / D, 'deg', 0, 5, 'Can be held');
    for (const [id, n, c] of [['cka', 'Half ahead, nobody steering, small nudge: off course after a minute', T.SET.ahead(.5)], ['cks', 'Same going astern', T.SET.astern(.5)]]) { const q = run(k, c, 40); q.r = .01; const h = q.h; run(k, c, 60, { s: q }); add(id, n, Math.abs(q.h - h) / D, 'deg', null, 0, 'Ask Kristian'); }
    { let tt = 0; const q = run(k, T.SET.spin(1, 1), 120, { each: z => { if (!tt && z.h > 2 * Math.PI) tt = z.t; } }); add('spin', 'Once round on the spot', tt, 's', null, 0, 'Ask Kristian'); }
    { const a = run(k, T.SET.spin(1, .6), 60), b = run(k, T.SET.spin(-1, .6), 60), c = run(k, T.SET.side(1, .7, k), 60), d = run(k, T.SET.side(-1, .7, k), 60); add('mir', 'Port and starboard are alike, difference', Math.abs(a.h + b.h) + Math.abs(a.X - b.X) + Math.abs(a.Z + b.Z) + Math.abs(c.Z + d.Z) + Math.abs(c.h + d.h), 'm', 0, 1e-6, 'Must be nothing'); }
    { const q = T.start(); q.heel = 5 * D; const z = []; let l = 1; run(k, T.SET.stop(), 40, { s: q, each: w => { if (l < 0 && w.heel >= 0) z.push(w.t); l = w.heel; } }); add('roll', 'Roll period', z[1] - z[0], 's', k.rollT, .15, 'IMO formula with our guessed GM'); }
    { const e = q => .5 * (k.m + k.mx) * q.u ** 2 + .5 * (k.m + k.mz) * q.v ** 2 + .5 * (k.Iz + k.Jz) * q.r ** 2; const q = T.start(); q.u = 4; q.v = 1.5; q.r = .08; let last = e(q), up = 0; run(k, T.SET.stop(), 300, { s: q, each: z => { const n = e(z); up = Math.max(up, n / last - 1); last = n; } }); add('en', 'Speed gained from nothing', up * 100, '%', 0, 1e-3, 'Must be nothing'); }
    { // dragged straight sideways at 5 knots by a line 3 m above water, against the IMO formula (C1 = 1, C2 = 1)
      const V = 2.57, F = .5 * T.RHO * k.p.sideDraught * k.p.sideDrag * k.L * V * V, ours = F * (3 + .5 * k.p.sideDraught) / (k.m * G), Ap = .9 * k.L * k.p.draught, phi = 0, C3 = .5, imo = 1.025 * V * V * Ap * (3 + C3 * k.p.draught) / (2 * G * k.p.massT); add('imo', 'Heeling lever, dragged sideways at 5 knots', ours, 'm', imo, .25 * imo, 'IMO towing formula'); }
    { const q = run(k, T.SET.stop(), 900, { env: { wind: 0, windFrom: 0, current: 1, currentTo: 1.2 } }); add('cur', 'Drifts with a 1 m/s current', Math.hypot(q.X, q.Z) / 900, 'm/s', 1, .001, 'Must follow it exactly'); }
    { const q = run(k, T.SET.stop(), 900, { env: { wind: 15, windFrom: Math.PI / 2, current: 0, currentTo: 0 } }); add('wind', 'Drift in 15 m/s wind on the side', Math.hypot(q.u, q.v) / KN, 'kn', null, 0, 'Ask Kristian'); }
    return R;
  }
  const api = { trials, run };
  if (typeof module !== 'undefined') { module.exports = api; if (require.main === module) { let bad = 0; for (const r of trials()) { if (r.ok === false) bad++; console.log((r.ok === null ? '  ?  ' : r.ok ? 'ok   ' : 'FAIL ') + r.name + ': ' + (+r.val.toPrecision(4)) + ' ' + r.unit + (r.want === null ? '' : ' (want ' + (+r.want.toPrecision(3)) + ')') + '  ' + r.why); } const k = T.make(); console.log('side setting', JSON.stringify(T.SET.side(1, 1, k), (q, v) => q === 'a' ? +(v / D).toFixed(1) : v)); process.exit(bad ? 1 : 0); } } else window.TRIALS = api;
})();
