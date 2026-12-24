/* node lab/approach_helmsman.js : a simple helmsman comes in stern first and holds her while the bridle is taken in,
   using only what the officer has: two handles and the bow thruster. Shows that the task can be done in each weather. */
const T = require('../app/tug_physics.js'), B = require('../app/barge_physics.js'), k = T.make(), kb = B.make(), { KN, G } = T, cl = (x, a) => Math.max(-a, Math.min(a, x)), t0 = 9810; let bad = 0;
for (const [n, w, d, cu] of [['calm', 0, 0, 0], ['8 m/s from ahead', 8, 0, 0], ['8 m/s from behind the barge', 8, 180, 0], ['12 m/s on the side', 12, 90, 0], ['1.5 kn current', 0, 0, 1.5]]) {
  const s = T.start(), b = B.start(-119, 6, 0), env = { wind: w, windFrom: d * Math.PI / 180, current: cu * KN, currentTo: Math.PI / 2 }; let t = 0, held = 0, hit = 0, min = 99, first = 0, ix = 0, iz = 0, ih = 0, wash = 0;
  for (; t < 900 && held < 114; t += 1 / 60) {
    const m = B.meet(s, k, b, kb, env, null), I = m.info; hit = Math.max(hit, I.hit); min = Math.min(min, I.gap); wash = Math.max(wash, I.wash);
    if (I.D < 14 && I.rel < .35) { held += 1 / 60; first = first || t; } else held = 0;
    // where he wants to be, seen from the tug, and how fast that place moves
    const [qx, qz] = B.turn(41.5 + 17.4 + 9, 0, b.h), [ax, az] = B.turn(b.X + qx - s.X, b.Z + qz - s.Z, -s.h), [vx, vz] = B.turn(...B.speedAt(b, 68, 0), -s.h), eh = T.wrap(b.h - s.h);
    const ex = cl(.03 * ax, .9) + vx - s.u, ez = cl(.03 * az, .4) + vz - s.v, er = cl(.05 * eh, .02) + b.r - s.r; ix = cl(ix + ex / 60 * .4 * t0, 8 * t0); iz = cl(iz + ez / 60 * .3 * t0, 8 * t0); ih = cl(ih + er / 60 * 40 * t0, 60 * t0);
    const X = cl(ex * 12 * t0 + ix, 14 * t0), Z = cl(ez * 14 * t0 + iz, 8 * t0), N = cl(er * 2500 * t0 + ih, 110 * t0);
    const bow = cl((Z * .4 + N / 24) / (3.4 * t0), 1), Zs = Z - bow * 3.4 * t0, D = cl((N + 12.35 * Zs - 12 * bow * 3.4 * t0) / 4.9, 16 * t0), toe = 6 * t0;
    const h = (fx, fz) => ({ a: Math.atan2(fz, fx), f: Math.min(.8, Math.hypot(fx, fz) / (31.5 * t0)) }), c = { port: h(X / 2 + D, Zs / 2 + toe), stbd: h(X / 2 - D, Zs / 2 - toe), bow };
    T.step(s, k, c, Object.assign({}, env, { wind: w * I.lee }), 1 / 60, m.onTug); B.step(b, kb, m.onBarge, env, 1 / 60);
  }
  const ok = held >= 114 && !hit; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + n + ': in place after ' + first.toFixed(0) + ' s, bridle in after ' + t.toFixed(0) + ' s, closest ' + min.toFixed(1) + ' m' + (hit ? ', touched at ' + (hit / KN).toFixed(1) + ' kn' : '') + ', most wash on the barge ' + (wash / t0).toFixed(1) + ' t, barge turned ' + (b.h / T.D).toFixed(0) + ' deg');
}
process.exit(bad ? 1 : 0);
