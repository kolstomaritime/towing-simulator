/* A drifting box barge, and what tug and barge do to each other: wash, lee, contact and a light wire. No graphics.
   Same axes as tug_physics.js. Guesses are marked. */
(function () {
  'use strict';
  const SEA_ = globalThis.__SEA = globalThis.__SEA || { rho: 1025, hear: [] }; let RHO = SEA_.rho; SEA_.hear.push(v => { RHO = v; }); // how heavy the water is, kilograms a cubic metre. Set for all at once by TUG.water in tug_physics.js
  const T = typeof module !== 'undefined' ? require('./tug_physics.js') : window.TUG, { G, wrap } = T;
  const BIG = { length: 83, beam: 28, draught: 2.5, freeboard: 3.5, // a common size
    windFront: 170, windSide: 450, windSideX: 3,                    // guess, with some deck cargo
    sideDrag: 1.0, bridle: 27 };                       // guess; bridle legs 27 m as on the tug's own gear
  /* draught: in the middle. trim: metres deeper aft than forward. Weight is the water she pushes away. The water that follows her sideways goes as depth squared, and .337 of her weight was for 2.5 m. By the stern she steers steadier: the turning effect shrinks by .27 x side force x length x trim / depth (ship models, Inoue and others 1981; that it holds for a box barge is a guess) */
  function make(over) { const p = Object.assign({ trim: 0 }, BIG, over), d = p.draught - BIG.draught; if (d) { p.freeboard -= d; p.windSide -= d * p.length; p.windFront -= d * p.beam; } const m = 1025 * p.length * p.beam * p.draught; if (RHO !== 1025) { const s = p.draught * (1025 / RHO - 1); p.draught += s; p.freeboard -= s; } /* depth is given for sea water */ return { p, m, mx: .06 * m, mz: .337 * m * p.draught / BIG.draught, Iz: m * (.252 * p.length) ** 2 * 1.302 }; }
  const start = (X = 0, Z = 0, h = 0) => ({ X, Z, h, u: 0, v: 0, r: 0 });
  const turn = (x, z, h) => [x * Math.cos(h) - z * Math.sin(h), x * Math.sin(h) + z * Math.cos(h)];
  // speed over the water of a point fixed to a vessel, in the picture's directions
  const speedAt = (s, x, z) => turn(s.u - s.r * z, s.v + s.r * x, s.h);

  /* Forces on a flat box barge moving ahead, measured in a towing tank: barge "2B" (61 x 21.3 x 2.74 m) without and with two skegs.
     Fitriadhy, Yasukawa & Koh, Ocean Engineering 2013, table 2. The four main ones are the same in a second paper. v and r are per speed. */
  const HULL = { vv: [-.0188, -.1152], vr: [-.0085, -.1086], rr: [-.0272, -.1311], uu: [-.0635, -.0641],
    Yv: [-.4027, -.4373], Yr: [.0568, .1355], Yvvv: [-.2159, -.7265], Yvvr: [.4840, .3263], Yvrr: [.495, -.2424], Yrrr: [-.8469, -.4167],
    Nv: [-.1160, -.0491], Nr: [-.0237, -.0742], Nvvv: [.0458, -.0067], Nvvr: [-.0578, -.2486], Nvrr: [.2099, .0360], Nrrr: [-.0982, 0] };
  const ahead = (k, u) => .5 * RHO * u * Math.abs(u) * k.p.length * k.p.draught * -HULL.uu[0];
  // how much the measured table counts: fully at ordinary drift, not at all when she lies across or is nearly still. There the strips along the hull take over
  const tableShare = (k, b) => { const U = Math.hypot(b.u, b.v); if (U < .05 || b.u <= 0) return 0; const c = (x, a, e) => Math.max(0, Math.min(1, (e - x) / (e - a))); return c(Math.atan2(Math.abs(b.v), b.u) * 180 / Math.PI, 45, 65) * c(Math.abs(b.r) * k.p.length / U, .9, 1.4); };
  // F: list of {fx, fz, x, z}: force in the picture's directions, place in the barge's own axes. skeg: 0 none, 1 two skegs
  const STILL = { u: 0, v: 0, r: 0, X: 0, Z: 0, N: 0 }; // b.flow: the water's own movement and push, from waves (app/float.js)
  function step(b, k, F, env, dt, skeg = 0) {
    const { p } = k, f0 = b.flow || STILL, q = { u: b.u - f0.u, v: b.v - f0.v, r: b.r - f0.r }; let X = f0.X, Z = f0.Z, N = f0.N; // q: how she moves through the water
    const add = (fx, fz, x, z) => { X += fx; Z += fz; N += x * fz - z * fx; };
    for (const f of F) { const [a, c] = turn(f.fx, f.fz, -b.h); add(a, c, f.x, f.z); }
    const w = tableShare(k, q); X -= (1 - w) * ahead(k, q.u) + 400 * q.u;
    if (w) { const L = p.length, U = Math.hypot(q.u, q.v), v = q.v / U, r = q.r * L / U, e = w * .5 * RHO * L * p.draught * U * U, h_ = n => HULL[n][0] + (HULL[n][1] - HULL[n][0]) * skeg, h = n => n === 'Nv' && p.trim ? h_(n) - .27 * p.trim / p.draught * h_('Yv') : h_(n);
      X += e * (h('uu') + h('vv') * v * v + h('vr') * v * r + h('rr') * r * r); Z += e * (h('Yv') * v + h('Yr') * r + h('Yvvv') * v ** 3 + h('Yvvr') * v * v * r + h('Yvrr') * v * r * r + h('Yrrr') * r ** 3);
      N += e * L * (h('Nv') * v + h('Nr') * r + h('Nvvv') * v ** 3 + h('Nvvr') * v * v * r + h('Nvrr') * v * r * r + h('Nrrr') * r ** 3) + w * (k.mz - k.mx) * q.u * q.v; } // the table already holds the turning moment from added mass
    const n = 16, dx = p.length / n; for (let i = 0; i < n; i++) { const x = (i + .5) * dx - p.length / 2, y = q.v + x * q.r; add(0, -(1 - w) * .5 * RHO * p.sideDrag * (p.trim ? Math.max(.2, p.draught - p.trim * x / p.length) : p.draught) * dx * y * Math.abs(y), x, 0); }
    if (env.wind > 0) { const W = env.windFrom + Math.PI, ax = env.wind * Math.cos(W - b.h) - b.u - env.current * Math.cos(env.currentTo - b.h), az = env.wind * Math.sin(W - b.h) - b.v - env.current * Math.sin(env.currentTo - b.h), q = .5 * 1.25 * Math.hypot(ax, az); add(q * ax * .8 * p.windFront, q * az * .95 * p.windSide, p.windSideX, 0); }
    b.u += (X + (k.m + k.mz) * b.v * b.r) / (k.m + k.mx) * dt; b.v += (Z - (k.m + k.mx) * b.u * b.r) / (k.m + k.mz) * dt; b.r += (N - (k.mz - k.mx) * q.u * q.v) / k.Iz * dt;
    b.h += b.r * dt; const [vx, vz] = turn(b.u, b.v, b.h); b.X += (vx + env.current * Math.cos(env.currentTo)) * dt; b.Z += (vz + env.current * Math.sin(env.currentTo)) * dt; return b;
  }
  // tug outline seen from above, metres from midships
  const HALF = [[-17.5, 3.1], [-16.9, 4.0], [-15.5, 4.7], [-12, 5.2], [-4, 5.4], [4, 5.4], [8, 5.3], [11.5, 4.9], [14.5, 3.8], [16.5, 2.3], [17.5, .6]], OUT = [];
  HALF.forEach(([x, z], i) => { const nx = HALF[i + 1]; for (let j = 0; j < (nx ? 3 : 1); j++) { const f = j / 3, a = nx ? x + (nx[0] - x) * f : x, c = nx ? z + (nx[1] - z) * f : z; OUT.push([a, c], [a, -c]); } }); for (let z = -2.5; z <= 2.5; z += 1.25) OUT.push([-17.5, z]);

  /* What they do to each other. Returns forces for both, and what the bench wants to know.
     line: null or {free, k, max}: a wire from the middle of the barge's bow to the tug's roller, that only pulls when longer than free */
  function meet(s, k, b, kb, env, line) {
    const L2 = kb.p.length / 2, B2 = kb.p.beam / 2, onTug = [], onBarge = [], info = { gap: 1e9, touch: 0, hit: 0, pull: 0, lee: 1, wash: 0 };
    const both = (fx, fz, X, Z, y) => { const [tx, tz] = turn(X - s.X, Z - s.Z, -s.h), [bx, bz] = turn(X - b.X, Z - b.Z, -b.h); onTug.push({ n: Math.hypot(fx, fz), dir: Math.atan2(fz, fx) - s.h, x: tx, z: tz, y }); onBarge.push({ fx: -fx, fz: -fz, x: bx, z: bz }); };
    // contact: rubber that pushes back, and drags along the plating
    let n = 0; const C = []; for (const [x0, z0] of OUT) { const x = x0 * k.p.loa / 35.1, z = z0 * k.p.beam / 10.8, [ax, az] = turn(x, z, s.h), X = s.X + ax, Z = s.Z + az, [px, pz] = turn(X - b.X, Z - b.Z, -b.h), ox = Math.abs(px) - L2, oz = Math.abs(pz) - B2; info.gap = Math.min(info.gap, ox > 0 || oz > 0 ? Math.hypot(Math.max(ox, 0), Math.max(oz, 0)) : 0); if (ox < 0 && oz < 0) { n++; C.push([x, z, X, Z, px, pz, ox, oz]); } }
    for (const [x, z, X, Z, px, pz, ox, oz] of C) { const end = ox > oz, sg = end ? Math.sign(px) : Math.sign(pz), deep = -(end ? ox : oz), [nx, nz] = turn(end ? sg : 0, end ? 0 : sg, b.h), a = speedAt(s, x, z), c = speedAt(b, px, pz), rx = a[0] - c[0], rz = a[1] - c[1], vn = rx * nx + rz * nz, f = Math.max(0, (3.5e6 * deep - 1.2e6 * vn) / Math.sqrt(n)), tx = -nz, tz = nx, vt = rx * tx + rz * tz, fr = -.35 * f * Math.max(-1, Math.min(1, vt / .1)); both(nx * f + tx * fr, nz * f + tz * fr, X, Z, 1.2); info.touch += f; info.hit = Math.max(info.hit, -vn); }
    // propeller wash that meets the barge: part of the thrust becomes push on the barge. The share is a guess
    s.thr.forEach((q, i) => { const F = (s.out.T || [0, 0])[i]; if (!(F > 2000)) return; const z = i ? k.p.thrZ : -k.p.thrZ, [ax, az] = turn(k.p.thrX, z, s.h), dir = q.a + s.h + (q.f < 0 ? 0 : Math.PI), [ox, oz] = turn(s.X + ax - b.X, s.Z + az - b.Z, -b.h), dx = Math.cos(dir - b.h), dz = Math.sin(dir - b.h); let t0 = 0, t1 = 160; for (const [o, d, h] of [[ox, dx, L2], [oz, dz, B2]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) t1 = -1; continue; } const a = (-h - o) / d, c = (h - o) / d; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } if (t1 <= t0 || t0 <= 0) return; const f = .35 * Math.exp(-t0 / 60) * F; info.wash += f; onBarge.push({ fx: Math.cos(dir) * f, fz: Math.sin(dir) * f, x: ox + dx * t0, z: oz + dz * t0 }); });
    // lee: less wind close behind the barge
    if (env.wind > 0) { const W = env.windFrom + Math.PI, rx = s.X - b.X, rz = s.Z - b.Z, down = rx * Math.cos(W) + rz * Math.sin(W), across = Math.abs(-rx * Math.sin(W) + rz * Math.cos(W)), a = W - b.h, wide = Math.abs(L2 * Math.sin(a)) + Math.abs(B2 * Math.cos(a)), deep = Math.abs(L2 * Math.cos(a)) + Math.abs(B2 * Math.sin(a)), d = down - deep; if (d > -5 && d < 60) info.lee = 1 - .55 * Math.max(0, Math.min(1, (60 - d) / 45)) * Math.max(0, Math.min(1, (wide + 6 - across) / 12)); }
    // from the roller to the middle of the barge's bow
    const [rx, rz] = turn(-17.4, 0, s.h), [qx, qz] = turn(L2, 0, b.h), RX = s.X + rx, RZ = s.Z + rz, QX = b.X + qx, QZ = b.Z + qz, dx = QX - RX, dz = QZ - RZ, D = Math.hypot(dx, dz); info.D = D;
    const a = speedAt(s, -17.4, 0), c = speedAt(b, L2, 0); info.closing = D > .1 ? ((a[0] - c[0]) * dx + (a[1] - c[1]) * dz) / D : 0; info.rel = Math.hypot(a[0] - c[0], a[1] - c[1]);
    if (line && D > line.free) { const f = Math.max(0, line.k * (D - line.free) - line.k * .4 * info.closing); info.pull = f; onTug.push({ n: f, dir: Math.atan2(dz, dx) - s.h, x: k.p.tractor ? k.p.aftLine.x : -17.4, z: 0, y: k.p.tractor ? k.p.aftLine.y : 1 }); onBarge.push({ fx: -dx / D * f, fz: -dz / D * f, x: L2, z: 0 }); }
    return { onTug, onBarge, info };
  }
  const B = { BIG, HULL, ahead, make, start, step, meet, turn, speedAt, OUT };
  if (typeof module !== 'undefined') module.exports = B; else window.BARGE = B;
})();
