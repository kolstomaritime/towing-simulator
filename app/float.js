/* What waves do to a vessel: she heaves, pitches and rolls, and the water carries her back and forth. No graphics.
   Method (vessels.md in our notes): vertical columns over the waterplane, each lifted by the water that is above its bottom, with every wave weakened with depth;
   constant added mass that also works on the water's own acceleration; damping against the water's own speed. Horizontally the water's mean movement over the hull goes to the
   ordinary tug and barge calculations as "flow", and its acceleration as a force. Sea: a list from PHYS.components (lab/physics_core.js).
   The same list is drawn (app/sea_view.js), as a pure height, so what is seen is what lifts her. Axes: x forward, y up, z starboard, pitch + bow up, roll + starboard down */
(function () {
  'use strict';
  const SEA_ = globalThis.__SEA = globalThis.__SEA || { rho: 1025, hear: [] }; let RHO = SEA_.rho; SEA_.hear.push(v => { RHO = v; }); // how heavy the water is, kilograms a cubic metre. Set for all at once by TUG.water in tug_physics.js
  const Nd = typeof module !== 'undefined', P = Nd ? require('../lab/physics_core.js') : window.PHYS, G = 9.80665;
  // hs: significant wave height, tp: peak period, dir: the way the waves run (radians, same directions as headings), seed. Only waves long enough to matter for vessels
  function sea({ hs = 2, tp = 7, dir = 0, seed = 1, depth = 0 } = {}) { if (!(hs > .02)) return []; const S = P.torsethaugen(hs, tp, 5.3), n = [30, 12], out = []; S.parts.forEach((p, i) => { if (p.hs > .05) out.push(...P.components(p, n[i], { seed: seed + i * 77, dir: dir + (i ? .5 : 0), s: i ? 14 : 6, depth, minLength: 9 })); }); out.sort((a, b) => a.k - b.k); return out; }
  // a sea steeper than real seas get (DNV-RP-C205): 1 is the limit
  const steep = (hs, tp) => { const lim = tp <= 8 ? 1 / 15 : tp >= 15 ? 1 / 25 : 1 / 15 + (1 / 25 - 1 / 15) * (tp - 8) / 7; return 2 * Math.PI * hs / (G * tp * tp) / lim; };
  const height = (S, x, z, t) => { let y = 0; for (const c of S) y += c.a * Math.cos(c.k * (c.dx * x + c.dz * z) - c.w * t + c.ph); return y; };

  /* o: {L, B, draught, m, kg, free: height of the sides above water, half(x): half breadth at the waterline, a33, a55: added mass as a share, z: damping as a share of critical, roll: true if she rolls here (the tug's rolling is in tug_physics)} */
  function make(o) {
    const nx = o.nx || 13, nz = o.nz || 7, x = [], z = [], w = []; let A = 0; for (let i = 0; i < nx; i++) { const X = ((i + .5) / nx - .5) * o.L, b = o.half(X); for (let j = 0; j < nz; j++) { x.push(X); z.push(((j + .5) / nz - .5) * 2 * b); const a = o.L / nx * 2 * b / nz; w.push(a); A += a; } }
    const T = o.m / RHO / A, n = x.length, xc = x.reduce((s, v, i) => s + v * w[i], 0) / A; for (let i = 0; i < n; i++) x[i] -= xc; // even depth that carries her weight, trimmed level
    let Ix = 0, Iz = 0; for (let i = 0; i < n; i++) { Ix += w[i] * x[i] * x[i]; Iz += w[i] * z[i] * z[i]; }
    const W = o.m * G, lever = T / 2 - (o.kg - (o.draught - T)), C = [RHO * G * A, RHO * G * Ix + W * lever, RHO * G * Iz + W * lever], Iyy = o.m * (.25 * o.L) ** 2, Ixx = o.m * (.36 * o.B) ** 2, M = [o.m * (1 + o.a33), Iyy * (1 + o.a55), Ixx * (1 + (o.a44 || 0))], D = M.map((m, i) => 2 * (i === 2 ? o.zr || .1 : o.z) * Math.sqrt(m * C[i]));
    return { o, n, x, z, w, A, T, Ix, Iz, W, lever, C, M, D, periods: M.map((m, i) => 2 * Math.PI * Math.sqrt(m / C[i])), add: [M[0] - o.m, M[1] - Iyy, M[2] - Ixx], e: new Float64Array(n) }; }
  const start = () => ({ y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, flow: { u: 0, v: 0, r: 0, X: 0, Z: 0, N: 0, K: 0 } });
  const soft = new WeakMap(); // each sea weakened to a depth, worked out once
  function felt(S, T) { let m = soft.get(S); if (!m) soft.set(S, m = new Map()); const key = T.toFixed(2); let f = m.get(key); if (!f) m.set(key, f = S.map(c => ({ k: c.k, w: c.w, dx: c.dx, dz: c.dz, ph: c.ph, a: c.a * Math.exp(-c.k * T), b: c.a * c.w * Math.exp(-c.k * T / 2) * c.h }))); return f; }

  /* One look at the water. q: {X, Z, h} where she is, roll: her heel now (the tug's own), mass: {x, z, n} kilograms and kgm2 that the water's acceleration works on.
     rate: how fast she rolls now, which makes eddies at the bilge and skeg that slow her. amp: 0 to 1, for letting a sea build up
   Fills f.flow and keeps the lifting force for step() */
  function look(b, f, q, S, t, mass, roll = f.r, rate = 0, amp = 1, lee = null) {
    const c = Math.cos(q.h), s = Math.sin(q.h), n = b.n, F = felt(S, b.T), H = b.T + b.o.free; let lift = 0, mp = 0, mr = 0, m0 = 0, v0 = 0, v1 = 0, v2 = 0, a0 = 0, a1 = 0, a2 = 0, U = 0, V = 0, R = 0, AX = 0, AZ = 0, AR = 0;
    for (let i = 0; i < n; i++) { const x = b.x[i], z = b.z[i], X = q.X + x * c - z * s, Z = q.Z + x * s + z * c, wt = b.w[i]; let e = 0, ed = 0, ea = 0, ux = 0, uz = 0, ax = 0, az = 0;
      for (let j = 0; j < F.length; j++) { const w = F[j], p = w.k * (w.dx * X + w.dz * Z) - w.w * t + w.ph; let cs = amp * Math.cos(p), sn = amp * Math.sin(p); if (lee) { const re = lee[2 * j], im = lee[2 * j + 1], c0 = cs; cs = re * c0 - im * sn; sn = re * sn + im * c0; } e += w.a * cs; ed += w.a * w.w * sn; ea -= w.a * w.w * w.w * cs; const u = w.b * cs, a = w.b * w.w * sn; ux += u * w.dx; uz += u * w.dz; ax += a * w.dx; az += a * w.dz; }
      const y = f.y + f.p * x - roll * z, wet = Math.max(0, Math.min(H, e + b.T - y)), calm = Math.max(0, Math.min(H, b.T - y)), g = RHO * G * wt * wet; lift += g; mp += g * x; mr -= g * z; m0 -= RHO * G * wt * calm * z;
      v0 += wt * ed; v1 += wt * ed * x; v2 -= wt * ed * z; a0 += wt * ea; a1 += wt * ea * x; a2 -= wt * ea * z; const u = ux * c + uz * s, v = -ux * s + uz * c; U += wt * u; V += wt * v; R += wt * v * x; AX += wt * (ax * c + az * s); const av = -ax * s + az * c; AZ += wt * av; AR += wt * av * x; }
    const { A, Ix, Iz } = b, L = f.flow; L.u = U / A; L.v = V / A; L.r = R / Ix; L.X = AX / A * mass.x; L.Z = AZ / A * mass.z; L.N = AR / Ix * mass.n; if (mass.mx !== undefined && q.r) { L.X += mass.mx * L.v * q.r; L.Z -= mass.mz * L.u * q.r; } /* the water's change of speed as seen from a boat that turns */ L.K = (mr - m0) * (b.o.share || 1);
    if (S.length) { const d = drift(b, S, q.h, lee); L.X += d[0] * amp * amp; L.Z += d[1] * amp * amp; }
    f.lift = lift; f.mp = mp; f.mr = mr; f.water = [v0 / A, v1 / Ix, v2 / Iz, a0 / A, a1 / Ix, a2 / Iz]; return L; }
  /* The steady push of waves that are thrown back. Short waves are thrown back, waves longer than about her own heave period go under her. Share: top / (1 + (T / T0) ^ n), fitted to panel calculations of a tug and a barge of our size
     (26 December 2026). o.back: [top, T0, n] for waves on the side, then for waves on the end */
  const thrown = (B, i, T) => B[i] / (1 + (T / B[i + 1]) ** B[i + 2]);
  function drift(b, S, h, lee) { let X = 0, Z = 0; const R = b.o.back || [.95, 6, 10, .8, 6, 8]; S.forEach((c, j) => { const T = 2 * Math.PI / c.w, a = c.dx * Math.cos(h) + c.dz * Math.sin(h), e = -c.dx * Math.sin(h) + c.dz * Math.cos(h), l = lee ? lee[2 * j] ** 2 + lee[2 * j + 1] ** 2 : 1, f = RHO * G * c.a * c.a * l / 2 * (thrown(R, 3, T) * b.o.B * Math.abs(a) + thrown(R, 0, T) * b.o.L * Math.abs(e)); X += f * a; Z += f * e; }); return [X, Z]; }
  /* Shelter behind a ship or a barge that lies across the waves: she lets long waves through and stops short ones, and the sea bends in round both her ends (as behind a breakwater, Fresnel's integrals). Fitted to panel calculations: within
     about 5 % of the open sea, 20 to 30 % near her ends. x, y: the place seen from her middle, ahead and to starboard. cx, cy: the way the wave runs, in the same axes. Returns what the wave is multiplied by, as a complex number. T0, n: 7.3 and 12 for the feeder, 6.7 and 12 for the barge */
  function fresnel(v) { const x = Math.abs(v), f = (1 + .926 * x) / (2 + 1.792 * x + 3.104 * x * x), g = 1 / (2 + 4.142 * x + 3.492 * x * x + 6.67 * x * x * x), a = Math.PI * x * x / 2, s = v < 0 ? -1 : 1; return [s * (.5 + f * Math.sin(a) - g * Math.cos(a)), s * (.5 - f * Math.cos(a) - g * Math.sin(a))]; }
  function shelter(x, y, k, w, cx, cy, L, T0, n) { const s = Math.abs(cy); if (y * cy <= 0 || s < .2) return [1, 0]; const T = 2 * Math.PI / w, d = Math.max(1, Math.abs(y)), Kt = 1 / Math.sqrt(1 + (T0 / T) ** n), x0 = x - y * cx / cy, q = Math.sqrt(k / Math.PI * s * s * s / d), a = fresnel((L / 2 - x0) * q), b = fresnel((-L / 2 - x0) * q), C = a[0] - b[0], S = a[1] - b[1], fade = Math.min(1, (s - .2) / .15), m = (1 - Kt) / 2 * fade; return [1 - m * (C + S), -m * (S - C)]; }
  // for every wave of a sea S, at the place X, Z: ship {X, Z, h}, sh: {L, T0, n}
  function leeOf(S, ship, sh, X, Z, out) { const c = Math.cos(ship.h), s = Math.sin(ship.h), x = (X - ship.X) * c + (Z - ship.Z) * s, y = -(X - ship.X) * s + (Z - ship.Z) * c; out = out && out.length === 2 * S.length ? out : new Float64Array(2 * S.length); S.forEach((w, j) => { const m = shelter(x, y, w.k, w.w, w.dx * c + w.dz * s, -w.dx * s + w.dz * c, sh.L, sh.T0, sh.n); out[2 * j] = m[0]; out[2 * j + 1] = m[1]; }); return out; }
  // load: {y: newtons up, p: bow-up moment, r: starboard-down moment}, from a wire for instance
  function step(b, f, dt, load) { const w = f.water, l = load || { y: 0, p: 0, r: 0 }; f.vy += (f.lift - b.W + l.y - b.D[0] * (f.vy - w[0]) + b.add[0] * w[3]) / b.M[0] * dt; f.y += f.vy * dt;
    f.vp += (f.mp - b.W * b.lever * f.p + l.p - b.D[1] * (f.vp - w[1]) + b.add[1] * w[4]) / b.M[1] * dt; f.p += f.vp * dt; if (b.o.roll) { f.vr += (f.mr - b.W * b.lever * f.r + l.r - b.D[2] * (f.vr - w[2]) + b.add[2] * w[5]) / b.M[2] * dt; f.r += f.vr * dt; } }
  // height and upward speed of a point fixed to her: x forward, z starboard, y above the waterline
  const lift = (f, x, z, roll = f.r, rate = f.vr) => [f.y + f.p * x - roll * z, f.vy + f.vp * x - rate * z];
  /* The two we have. Tug: her weight on her own waterplane. Barge: a box; the added mass of a wide flat barge is large (pi B / 8 T) */
  const tug = k => { const b = tug_(k); b.o.share = k.p.gm / (b.Iz * RHO / k.m); return b; }, tug_ = k => make({ L: .94 * k.p.loa, B: k.p.beam - .2, draught: k.p.draught, m: k.m, kg: k.p.kg, free: 1.9, half: x => (k.p.beam / 2 - .1) * (x > 0 ? 1 - Math.abs(x * 35.1 / k.p.loa / 17) ** 3 : 1 - .18 * Math.abs(x * 35.1 / k.p.loa / 17) ** 3), a33: 1, a55: 1, z: .2, back: [.95, 4.7, 10, .5, 4.8, 12], }); // share: in a long wave she is turned by weight x GM, not by the shape of her waterline alone
  const barge = kb => make({ L: kb.p.length, B: kb.p.beam, draught: kb.p.draught, m: kb.m, kg: kb.p.draught + 1.5, free: kb.p.freeboard, half: () => kb.p.beam / 2, a33: Math.PI * kb.p.beam / (8 * kb.p.draught), a55: Math.PI * kb.p.beam / (8 * kb.p.draught), a44: 1.5, z: .3, zr: .13, back: [.97, 6.3, 22, .95, 6.2, 7], roll: true });
  const M = { sea, steep, height, make, start, look, step, lift, drift, shelter, leeOf, tug, barge }; if (Nd) module.exports = M; else window.FLOAT = M;
})();
