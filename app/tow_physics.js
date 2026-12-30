/* The tow: a wire in 3D, two bridle legs that only pull, and the barge behind. No graphics. Axes as tug_physics.js, y up.
   The wire is the method of lab/physics_core.js (masses and springs, whole line solved in one go) with 3x3 blocks. */
(function () {
  'use strict';
  const SEA_ = globalThis.__SEA = globalThis.__SEA || { rho: 1025, hear: [] }; let RHO = SEA_.rho; SEA_.hear.push(v => { RHO = v; }); // how heavy the water is, kilograms a cubic metre. Set for all at once by TUG.water in tug_physics.js
  const N = typeof module !== 'undefined', T = N ? require('./tug_physics.js') : window.TUG, B = N ? require('./barge_physics.js') : window.BARGE, F0 = N ? require('./float.js') : window.FLOAT, G = 9.80665;
  const GEAR = { d: .052, m: 11.1, w: 94.64, EA: 1.3e8, Cd: 1.6, Ct: .02, // 52 mm wire; EA is an estimate until his certificate says otherwise
    legL: 27, legEA: 2.73e8, legKg: 61.1 };                                // 52 mm chain, one leg. Its mass is put half at the joint
  class Wire3 {
    constructor(L, n = 30, over) { Object.assign(this, GEAR, over, { n, L }); this.ma = RHO * Math.PI * this.d ** 2 / 4; this.p = new Float64Array(3 * n + 3); this.v = new Float64Array(3 * n + 3); this.D = new Float64Array(9 * n + 9); this.O = new Float64Array(9 * n); this.r = new Float64Array(3 * n + 3); this.T = new Float64Array(n); this.leg = [0, 0]; }
    get l() { return this.L / this.n; }
    // hang it as the exact elastic curve with horizontal pull H, from a towards -x, both ends at the same height. Returns how far apart the ends are
    hang(a, H) { const { n, w, EA, L } = this, V0 = -w * L / 2, X = u => { const V = V0 + w * u; return H * u / EA + H / w * (Math.asinh(V / H) - Math.asinh(V0 / H)); }; for (let i = 0; i <= n; i++) { const u = i * this.l, V = V0 + w * u; this.p.set([a[0] - X(u), a[1] + (V * V - V0 * V0) / (2 * w * EA) + (Math.hypot(H, V) - Math.hypot(H, V0)) / w, a[2]], 3 * i); } return X(L); }
    // A: {p,v} where the tug end must be after the step. E: {p,v} the same for the other end, or {legs:[{p,v},{p,v}]}: the end hangs in two chains
    step(h, A, E) {
      const { n, l, p, v, D, O, r, T: Tn, EA } = this, hw = h * this.w * l; D.fill(0); O.fill(0); r.fill(0); const legs = E.legs, last = legs ? n : n - 1;
      const M = (this.m + this.ma) * l;
      for (let i = 1; i <= last; i++) { const o = 9 * i, e = 3 * i, share = i === n ? .5 : 1, mass = M * share + (i === n ? this.legKg * this.legL : 0); D[o] = D[o + 4] = D[o + 8] = mass * (i === n ? 1.13 : 1); r[e + 1] -= hw * share + (i === n ? h * this.legKg * this.legL * G * .87 : 0);
        const j = Math.min(n, i + 1), tx = p[3 * j] - p[e - 3], ty = p[3 * j + 1] - p[e - 2], tz = p[3 * j + 2] - p[e - 1], q = 1 / Math.hypot(tx, ty, tz), c = [tx * q, ty * q, tz * q], ut = v[e] * c[0] + v[e + 1] * c[1] + v[e + 2] * c[2], sp = Math.hypot(v[e] - ut * c[0], v[e + 1] - ut * c[1], v[e + 2] - ut * c[2]);
        const kn = .5 * RHO * this.Cd * this.d * l * share * sp, kt = .5 * RHO * this.Ct * Math.PI * this.d * l * share * Math.abs(ut); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const k = (a === b ? kn : 0) + (kt - kn) * c[a] * c[b]; D[o + 3 * a + b] += h * k; r[e + a] -= h * k * v[e + b]; } }
      const S = new Float64Array(9), f = [0, 0, 0], spring = (dx, dy, dz, du, dv, dw, L0, ea) => { const q = Math.hypot(dx, dy, dz), c0 = dx / q, c1 = dy / q, c2 = dz / q, rate = du * c0 + dv * c1 + dw * c2, t = Math.max(0, ea * (q / L0 - 1)), ka = t > 0 ? ea / L0 : 0, kg = t / q, C = [c0, c1, c2], U = [du, dv, dw];
        for (let a = 0; a < 3; a++) { f[a] = h * (t * C[a] + h * (ka * rate * C[a] + kg * (U[a] - rate * C[a]))); for (let b = 0; b < 3; b++) S[3 * a + b] = h * h * ((ka - kg) * C[a] * C[b] + (a === b ? kg : 0)); } return t; };
      for (let i = 0; i < n; i++) { const e = 3 * i, g = e + 3; Tn[i] = spring(p[g] - p[e], p[g + 1] - p[e + 1], p[g + 2] - p[e + 2], v[g] - v[e], v[g + 1] - v[e + 1], v[g + 2] - v[e + 2], l, EA); for (let a = 0; a < 3; a++) { r[e + a] += f[a]; r[g + a] -= f[a]; } for (let a = 0; a < 9; a++) { D[9 * i + a] += S[a]; D[9 * i + 9 + a] += S[a]; O[9 * i + a] = -S[a]; } }
      if (legs) legs.forEach((q, i) => { const e = 3 * n; this.leg[i] = spring(q.p[0] - h * q.v[0] - p[e], q.p[1] - h * q.v[1] - p[e + 1], q.p[2] - h * q.v[2] - p[e + 2], q.v[0] - v[e], q.v[1] - v[e + 1], q.v[2] - v[e + 2], this.legL, this.legEA); for (let a = 0; a < 3; a++) r[e + a] += f[a]; for (let a = 0; a < 9; a++) D[9 * n + a] += S[a]; });
      const hold = (i, q) => { for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) D[9 * i + 3 * a + b] = a === b ? 1e30 : 0; r[3 * i + a] = 1e30 * (q.v[a] - v[3 * i + a]); } }; hold(0, A); if (!legs) hold(n, E);
      const I = new Float64Array(9 * n + 9), W = new Float64Array(9); const inv = i => { const o = 9 * i, a = D[o], b = D[o + 1], c = D[o + 2], d = D[o + 3], e = D[o + 4], g = D[o + 5], k = D[o + 6], m = D[o + 7], q = D[o + 8], A0 = e * q - g * m, A1 = g * k - d * q, A2 = d * m - e * k, z = 1 / (a * A0 + b * A1 + c * A2); I[o] = A0 * z; I[o + 1] = (c * m - b * q) * z; I[o + 2] = (b * g - c * e) * z; I[o + 3] = A1 * z; I[o + 4] = (a * q - c * k) * z; I[o + 5] = (c * d - a * g) * z; I[o + 6] = A2 * z; I[o + 7] = (b * k - a * m) * z; I[o + 8] = (a * e - b * d) * z; };
      for (let i = 0; i < n; i++) { inv(i); const o = 9 * i; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) W[3 * a + b] = O[o + a] * I[o + b] + O[o + 3 + a] * I[o + 3 + b] + O[o + 6 + a] * I[o + 6 + b]; // O is symmetric
        for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) { D[o + 9 + 3 * a + b] -= W[3 * a] * O[o + b] + W[3 * a + 1] * O[o + 3 + b] + W[3 * a + 2] * O[o + 6 + b]; r[3 * i + 3 + a] -= W[3 * a + b] * r[3 * i + b]; } } }
      inv(n); const x = [0, 0, 0]; for (let i = n; i >= 0; i--) { const o = 9 * i, e = 3 * i, R = [r[e], r[e + 1], r[e + 2]]; if (i < n) for (let a = 0; a < 3; a++) R[a] -= O[o + 3 * a] * x[0] + O[o + 3 * a + 1] * x[1] + O[o + 3 * a + 2] * x[2]; const y = [0, 1, 2].map(a => I[o + 3 * a] * R[0] + I[o + 3 * a + 1] * R[1] + I[o + 3 * a + 2] * R[2]); for (let a = 0; a < 3; a++) { x[a] = y[a]; v[e + a] += y[a]; p[e + a] += h * v[e + a]; } }
      p.set(A.p, 0); v.set(A.v, 0); if (!legs) { p.set(E.p, 3 * n); v.set(E.v, 3 * n); }
    }
    get low() { let y = 0; for (let i = 0; i <= this.n; i++) y = Math.min(y, this.p[3 * i + 1]); return y; }
  }

  /* tug + wire + bridle + barge. opt: {L, h0: how she is turned at the start, single: one line to the middle of the bow, skeg: 0..1, spread} */
  const H = 1 / 240;
  function make(opt) { const k = T.make(T.of(opt && opt.boat || 'Florø')); return { k, tx: k.p.aftLine.x /* where the wire leaves her */, kb: B.make(opt && opt.barge), opt: Object.assign({ L: 400, single: false, skeg: 0, spread: 8, kn: 5, h0: 0 }, opt) }; }
  function start(o) { const { k, kb, opt, tx: TUGX } = o, s = T.start(), U = opt.kn * T.KN, HH = Math.max(3e4, B.ahead(kb, U)); const w = new Wire3(opt.L, opt.n || 30, opt.gear), span = w.hang([TUGX, 0, 0], HH), bx = TUGX - span - (opt.single ? 0 : Math.sqrt(GEAR.legL ** 2 - opt.spread ** 2)) - kb.p.length / 2 * Math.cos(opt.h0) + (opt.single ? 0 : opt.spread * Math.abs(Math.sin(opt.h0))), b = B.start(bx, -kb.p.length / 2 * Math.sin(opt.h0), opt.h0); s.u = U; b.u = U * Math.cos(opt.h0); b.v = -U * Math.sin(opt.h0); // turned, but with the bow behind the tug and the chains just slack
    for (let i = 0; i <= w.n; i++) w.v[3 * i] = U; return { s, b, w, t: 0, want: opt.L, tx: TUGX }; }
  // a point fixed to a vessel. f: how she lies in the waves (float.js), or nothing in calm water
  function at(q, x, z, f, roll, rate) { const [a, c] = B.turn(x, z, q.h), [vx, vz] = B.speedAt(q, x, z), y = f ? F0.lift(f, x, z, roll, rate) : [0, 0]; return { p: [q.X + a, y[0], q.Z + c], v: [vx, y[1], vz] }; }
  function step(o, q, c, env, h = H) {
    const { k, kb, opt, tx: TUGX } = o, { s, b, w } = q, L2 = kb.p.length / 2, sea = q.sea && q.sea.length ? q.sea : null;
    // the water is looked at 60 times a second, and in between it is taken as unchanged
    if (sea) { if (!q.fs) { q.ft = F0.tug(k); q.fb = F0.barge(kb); q.fs = F0.start(); q.fl = F0.start(); q.nextLook = 0; q.seaAt = q.t; /* a new sea builds up over 25 seconds */ } if (q.t >= q.nextLook) { q.nextLook = q.t + 1 / 60 - 1e-6; const amp = q.amp = Math.min(1, (q.t - q.seaAt) / 25); s.flow = F0.look(q.ft, q.fs, s, sea, q.t, { x: k.m + k.mx, z: k.m + k.mz, n: k.Iz + k.Jz, mx: k.mx, mz: k.mz }, s.heel, s.hr, amp); b.flow = F0.look(q.fb, q.fl, b, sea, q.t, { x: kb.m + kb.mx, z: kb.m + kb.mz, n: kb.Iz }, q.fl.r, 0, amp); } } else if (q.fs) { q.fs = null; s.flow = b.flow = null; } if (w.L !== q.want) w.L += Math.max(-.5 * h, Math.min(.5 * h, q.want - w.L)); // winch half a metre a second, spread over the whole wire
    const A = at(s, TUGX, 0, q.fs, s.heel, s.hr), fair = opt.single ? [at(b, L2, 0, q.fl)] : [at(b, L2, -opt.spread, q.fl), at(b, L2, opt.spread, q.fl)]; w.step(h, A, opt.single ? fair[0] : { legs: fair });
    const dx = w.p[3] - w.p[0], dz = w.p[5] - w.p[2], d = Math.hypot(dx, w.p[4] - w.p[1], dz), hz = Math.hypot(dx, dz), t = w.T[0]; q.pull = t; const pull = { n: t * hz / d, dir: Math.atan2(dz, dx) - s.h, x: TUGX, z: 0, y: k.p.aftLine.y };
    const load = { y: 0, p: 0, r: 0 }, F = [], n = 3 * w.n; const on = (Q, P0, f, z) => { const X = P0[0] - Q.p[0], Y = P0[1] - Q.p[1], Z = P0[2] - Q.p[2], l = Math.hypot(X, Y, Z); load.y += f * Y / l; load.p += f * Y / l * L2; load.r -= f * Y / l * z; F.push({ fx: f * X / l, fz: f * Z / l, x: L2, z }); };
    if (opt.single) on(fair[0], [w.p[n - 3], w.p[n - 2], w.p[n - 1]], w.T[w.n - 1], 0); else fair.forEach((Q, i) => on(Q, [w.p[n], w.p[n + 1], w.p[n + 2]], w.leg[i], i ? opt.spread : -opt.spread));
    q.F = F; T.step(s, k, c, env, h, pull); B.step(b, kb, F, env, h, opt.skeg); if (q.fs) { const up = t * (w.p[4] - w.p[1]) / d; F0.step(q.ft, q.fs, h, { y: up, p: up * TUGX, r: 0 }); F0.step(q.fb, q.fl, h, load); } q.t += h; return q;
  }
  // how far out to the side the barge is, seen from the tug along the way she is heading (degrees), and how the barge herself is turned
  const sheer = q => { const A = at(q.s, q.tx, 0), dx = A.p[0] - q.b.X, dz = A.p[2] - q.b.Z; return { off: T.wrap(Math.atan2(dz, dx) - q.s.h), yaw: T.wrap(q.b.h - q.s.h) }; };
  // a steady hand on the wheel: both handles together
  function helm(s, course, f, k) { const e = T.wrap(course - s.h), a = -Math.max(-.6, Math.min(.6, e * 1.6 - s.r * 14)); return k && k.p.thrX > 0 ? bows(k, s, -a, f) : { port: { a, f }, stbd: { a, f }, bow: 0 }; }
  // a boat that is steered with her bow: the other way over, and more of it, because her propellers sit nearer to the middle. f: like the pitch on the others, so the pull falls when she runs
  const bows = (k, s, a, f) => { f *= 1 - Math.max(0, s.u) / T.FREE; const y = Math.max(-.5, Math.min(.5, Math.max(.35, f) * Math.sin(a) * 12.35 / k.p.thrX)); return T.lever(k, { port: { a: Math.atan2(y, f), f: Math.hypot(y, f) }, stbd: { a: Math.atan2(y, f), f: Math.hypot(y, f) }, bow: 0 }, s); };
  /* An ordinary autopilot: it sees the heading a little late, leaves small errors alone and moves the handles slowly,
     so the tow pushes her off before she answers. Tuned to Kristian's description (24 December 2026), not to a real autopilot. */
  function autopilot(k) { let seen = null, rate = 0, sum = 0, act = 0; const LATE = 4, DEAD = 1.5 * T.D, SPEED = 2.5 * T.D, lim = (x, a) => Math.max(-a, Math.min(a, x));
    return (s, course, f, h) => { if (seen === null) seen = s.h; const old = seen; seen += (s.h - seen) * h / LATE; rate += ((seen - old) / h - rate) * h / LATE; const e = T.wrap(course - seen), x = Math.abs(e) < DEAD ? 0 : e - Math.sign(e) * DEAD; sum = lim(sum + x * h * .008, .12); act += lim(lim(x * .8 - rate * 3 + sum, .35) - act, SPEED * h); return k && k.p.thrX > 0 ? bows(k, s, act, f) : { port: { a: -act, f }, stbd: { a: -act, f }, bow: 0 }; }; }
  const W = { autopilot, GEAR, Wire3, make, start, step, sheer, helm, H, at };
  if (N) module.exports = W; else window.TOW = W;
})();
