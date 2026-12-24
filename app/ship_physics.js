/* A container feeder with fixed propeller, rudder and bow thruster, and a harbour with land, quay, lines and any number of tugs. No graphics.
   Axes as tug_physics.js: x forward, z starboard, heading from +x towards +z. In a harbour x is north and z is east. */
(function () {
  'use strict';
  const Nd = typeof module !== 'undefined', T = Nd ? require('./tug_physics.js') : window.TUG, B = Nd ? require('./barge_physics.js') : window.BARGE, { G, RHO, KN, D, wrap } = T, cl = (x, a, b) => Math.max(a, Math.min(b, x)), lim = (x, a) => cl(x, -a, a);
  /* From ship lists, 24 December 2026 (161.26 x 25 m, 13.9 m deep, Lpp 150.95, light ship 8198 t, 16855 t deadweight at 9.9 m, 35.3 t per cm,
     fixed propeller, 105 rpm, one 800 kW bow thruster, 19 knots). Two lists disagree on engine power: 11526 and 13560 kW. */
  const FEEDER = { name: 'Container feeder 161 m', length: 161.26, lpp: 150.95, beam: 25, depth: 13.9, draught: 9.0, tonsPerM: 3530, dispFull: 25053, full: 9.9,
    propD: 6.2, rpmHarbour: 65, kt0: .48, asternShare: .6, kick: .08, wake: .3, thrDed: .2, // guess: propeller size, harbour revs, and how much she kicks to port when going astern (right-handed propeller)
    bowKw: 800, bowX: 68, rudder: 30, rudderX: -75, rudderRate: 2.5, ct: .0034,           // rudder area guess
    windSide: 1850, windFront: 480, windX: -6, sideDrag: .75 };                              // guess, about three layers of containers on deck
  const OUT = [[-80.6, 8.5], [-70, 11.4], [-55, 12.5], [42, 12.5], [55, 11.2], [66, 7.8], [75, 3.8], [80.6, .4]];
  const poly = OUT.concat(OUT.slice().reverse().map(([x, z]) => [x, -z])), rim = []; poly.forEach(([x, z], i) => { const [a, b] = poly[(i + 1) % poly.length], n = Math.ceil(Math.hypot(a - x, b - z) / 9); for (let j = 0; j < n; j++) rim.push([x + (a - x) * j / n, z + (b - z) * j / n]); });
  const half = x => { const a = OUT; if (x <= a[0][0]) return a[0][1]; for (let i = 1; i < a.length; i++) if (x <= a[i][0]) return a[i - 1][1] + (a[i][1] - a[i - 1][1]) * (x - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); return 0; };
  function make(over) { const p = Object.assign({}, FEEDER, over), m = (p.dispFull - (p.full - p.draught) * p.tonsPerM) * 1000, L = p.lpp, d = p.draught, bt = p.beam / d, e = p.beam / L, cb = m / RHO / (L * p.beam * d), s = Math.PI * d / L, nd = .5 * RHO * L * L * d; // Clarke 1983
    return { p, m, cb, mx: .06 * m, mz: s * (1 + .16 * cb * bt - 5.1 * e * e) * nd, Iz: m * (.25 * L) ** 2, Jz: s * (1 / 12 + .017 * cb * bt - .33 * e) * nd * L * L, c: { Yv: -s * (1 + .4 * cb * bt), Yr: -s * (-.5 + 2.2 * e - .08 * bt), Nv: -s * (.5 + 2.4 * d / L), Nr: -s * (.25 + .039 * bt - .56 * e) }, wet: L * (1.7 * d + cb * p.beam) }; }
  const start = (X = 0, Z = 0, h = 0, u = 0) => ({ X, Z, h, u, v: 0, r: 0, n: 0, rud: 0, bow: 0, wait: 0, out: {} });
  /* c: {eng: -1..1 share of harbour revs, rud: radians, + turns her to starboard, bow: -1..1, + to starboard}. F: [{fx, fz, x, z}] force in the harbour's directions, place on her. depth: metres of water */
  function step(q, k, c, env, dt, F = [], depth = 50) {
    const { p } = k, L = p.lpp; let X = 0, Z = 0, N = 0; const add = (fx, fz, x, z) => { X += fx; Z += fz; N += x * fz - z * fx; };
    // engine: slow to change, and it must stop and be started the other way before it reverses
    let want = c.eng || 0; if (want && Math.abs(want) < .5) want = Math.sign(want) * .5; // slowest she runs, about 33 revs
    if (want * q.n < 0) want = 0; if (!want && Math.abs(q.n) < .02 && q.n) { q.n = 0; q.wait = 8; } if (q.n === 0 && q.wait > 0) { q.wait -= dt; want = 0; } q.n += lim(want - q.n, dt / 12);
    const rps = q.n * p.rpmHarbour / 60, Va = q.u * (1 - p.wake); let Tp = 0; if (rps > 0) Tp = RHO * p.propD ** 4 * rps * rps * p.kt0 * cl(1 - Va / (rps * p.propD) / 1.15, -.4, 1.3); else if (rps < 0) Tp = -RHO * p.propD ** 4 * rps * rps * p.kt0 * p.asternShare * cl(1 + Va / (-rps * p.propD) * .3, .6, 1.4);
    add(Tp * (rps > 0 ? 1 - p.thrDed : 1), rps < 0 ? Tp * p.kick : 0, p.rudderX + 4, 0);
    q.rud += lim(lim(c.rud || 0, 35 * D) - q.rud, p.rudderRate * D * dt); const race = rps > 0 ? Math.max(0, 8 * Tp / (Math.PI * RHO * p.propD ** 2)) * .6 : 0, V2 = Math.max(0, q.u) ** 2 * .5 + race + (q.u < 0 ? q.u * q.u * .3 : 0), in_ = q.u > .2 ? .45 * Math.atan2(q.v + p.rudderX * q.r, q.u) : 0, al = q.rud + in_, Fr = .5 * RHO * p.rudder * 2.4 * V2 * Math.sin(al) * (q.u < -.1 && rps <= 0 ? -.5 : 1); add(-Math.abs(Fr * Math.sin(q.rud)), -Fr * 1.2, p.rudderX, 0);
    q.bow += lim(lim(c.bow || 0, 1) - q.bow, dt / 4); add(0, q.bow * .135 * p.bowKw * 1000 * cl(1 - .13 * Math.abs(q.u) / KN, .2, 1), p.bowX, 0);
    X -= .5 * RHO * k.wet * p.ct * q.u * Math.abs(q.u) + 3000 * q.u;
    const U = Math.hypot(q.u, q.v), w = U < .05 || q.u <= 0 ? 0 : cl((55 - Math.atan2(Math.abs(q.v), q.u) / D) / 30, 0, 1); if (w) { const a = w * .5 * RHO * L * p.draught * q.u; Z += a * (k.c.Yv * q.v + k.c.Yr * L * q.r); N += a * L * (k.c.Nv * q.v + k.c.Nr * L * q.r) + w * (k.mz - k.mx) * q.u * q.v; }
    const shal = 1 + 1.3 * cl(p.draught / Math.max(depth, p.draught * 1.02), 0, 1) ** 4, n = 20, dx = L / n; for (let i = 0; i < n; i++) { const x = (i + .5) * dx - L / 2, y = q.v + x * q.r; add(0, -.5 * RHO * p.sideDrag * shal * p.draught * dx * y * Math.abs(y), x, 0); } // more drag when there is little water under her (guess)
    if (env.wind > 0) { const W = env.windFrom + Math.PI - q.h, cx = env.current * Math.cos(env.currentTo - q.h), cz = env.current * Math.sin(env.currentTo - q.h), ax = env.wind * Math.cos(W) - q.u - cx, az = env.wind * Math.sin(W) - q.v - cz, s = .5 * 1.25 * Math.hypot(ax, az); add(s * ax * .7 * p.windFront, s * az * .9 * p.windSide, p.windX, 0); }
    for (const f of F) { const [a, b] = B.turn(f.fx, f.fz, -q.h); add(a, b, f.x, f.z); }
    const du = (X + (k.m + k.mz) * q.v * q.r) / (k.m + k.mx), dv = (Z - (k.m + k.mx) * q.u * q.r) / (k.m + k.mz * (1 + (shal - 1) * .5)), dr = (N - (k.mz - k.mx) * q.u * q.v) / (k.Iz + k.Jz); q.u += du * dt; q.v += dv * dt; q.r += dr * dt; q.h += q.r * dt;
    const [vx, vz] = B.turn(q.u, q.v, q.h); q.X += (vx + env.current * Math.cos(env.currentTo)) * dt; q.Z += (vz + env.current * Math.sin(env.currentTo)) * dt; q.out = { Tp, rpm: rps * 60 }; return q; }

  // how far inside a closed outline a point is, and which way is out. null when outside
  function inside(P, x, z) { let c = false, best = 1e9, nx = 0, nz = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i]; if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) c = !c; const ex = bx - ax, ez = bz - az, f = cl(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1), 0, 1), dx = ax + ex * f - x, dz = az + ez * f - z, d = Math.hypot(dx, dz); if (d < best) { best = d; nx = dx; nz = dz; } } if (!c) return { out: best }; const l = best || 1; return { deep: best, nx: nx / l, nz: nz / l }; }
  // distance to the shore on a 2 m net, worked out the first time a square is needed. Positive over water
  function shore(land) { const S = 2, m = new Map(), node = (i, j) => { const key = i * 65536 + j; let v = m.get(key); if (v === undefined) { v = 1e9; for (const P of land) { const q = inside(P, i * S, j * S); v = q.deep !== undefined ? -q.deep : Math.min(v, q.out); if (v < 0) break; } m.set(key, v); } return v; };
    return (x, z) => { const i = Math.floor(x / S), j = Math.floor(z / S), f = x / S - i, g = z / S - j, a = node(i, j), b = node(i + 1, j), c = node(i, j + 1), d = node(i + 1, j + 1), v = a * (1 - f) * (1 - g) + b * f * (1 - g) + c * (1 - f) * g + d * f * g; let nx = ((b - a) * (1 - g) + (d - c) * g) / S, nz = ((c - a) * (1 - f) + (d - b) * f) / S; const l = Math.hypot(nx, nz) || 1; return { v, nx: nx / l, nz: nz / l }; }; }
  // push between two bodies at one point: springs that also soak up energy, and drag along the plating
  function bump(deep, nx, nz, rv, K, C, mu) { const vn = rv[0] * nx + rv[1] * nz, f = Math.max(0, K * deep - C * vn), tx = -nz, tz = nx, vt = rv[0] * tx + rv[1] * tz, g = -mu * f * lim(vt / .08, 1); return [nx * f + tx * g, nz * f + tz * g, f, -vn]; }
  const pose = q => (x, z) => { const [a, b] = B.turn(x, z, q.h); return [q.X + a, q.Z + b]; }, local = (q, X, Z) => B.turn(X - q.X, Z - q.Z, -q.h);

  /* A harbour with one ship and any number of tugs. tugs: [{s, k, at: place along her starboard side (m from midships), line: null or {free}, order: -1..1, own: null or handles}] */
  const BOWX = 15.5, LINEK = 7e5, REACH = 7;
  function world(land, o = {}) { const k = make(o.ship), tk = T.make(); return { land, shore: shore(land), k, tk, q: start(...(o.at || [0, 0, 0, 0])), c: { eng: 0, rud: 0, bow: 0 }, tugs: [], t: 0, info: { quay: 0, hit: 0, gap: 99 }, bowOk: o.bowOk !== false }; }
  const SIDE = 1; // starboard
  function fast(w, at, name) { const z = half(at) * SIDE, [X, Z] = pose(w.q)(at, z + 17.9), t = { name, at, k: w.tk, s: T.start(), line: { free: 9 }, order: 0, own: null, mem: { ix: 0, iz: 0, ih: 0 }, pull: 0, push: 0 }; Object.assign(t.s, { X, Z, h: w.q.h - Math.PI / 2 }); const v = B.turn(...B.speedAt(w.q, at, z), -t.s.h); t.s.u = v[0]; t.s.v = v[1]; w.tugs.push(t); return t; }
  const depthAt = (w, x, z) => { const d = Math.max(0, w.shore(x, z).v); return { land: d, depth: d < 5 ? 11 : 11 + Math.max(0, d - 25) * .22 }; };
  /* a tug that does what she is told: stay square to the side at her place, and push or pull as ordered. order: + push, - pull, share of full */
  function hand(w, t, dt) { if (t.away) { const f = t.s.u > -1.2 ? -.25 : 0; t.gone = (t.gone || 0) + dt; return { port: { a: 0, f: t.gone < 70 ? f : 0 }, stbd: { a: 0, f: t.gone < 70 ? f : 0 }, bow: 0 }; }
    const s = t.s, q = w.q, z = half(t.at) * SIDE, [X, Z] = pose(q)(t.at, z), want = q.h - SIDE * Math.PI / 2, eh = wrap(want - s.h), [, off] = B.turn(X - s.X, Z - s.Z, -s.h), v = B.turn(...B.speedAt(q, t.at, z), -s.h), M = t.mem, t0 = 9810, [ahead] = B.turn(X - s.X, Z - s.Z, -s.h);
    const ez = lim(.06 * off, .5) + v[1] - s.v, er = lim(.07 * eh, .03) + q.r - s.r, k = t.order; M.iz = lim(M.iz + ez * dt * .4 * t0, 12 * t0); M.ih = lim(M.ih + er * dt * 60 * t0, 80 * t0);
    let F; if (k > .02) F = k * 63 * t0; else if (k < -.02) { F = k * 55 * t0; if (t.line && t.pull < 4 * t0) F = Math.max(F, (-.18 + v[0] - s.u) * 25 * t0 - t0); } // takes up the slack slowly before she pulls
     else { const e = cl((ahead - 17.6) * .15, -.3, .5) + v[0] - s.u; F = 2 * t0 + lim(e * 20 * t0, 10 * t0); } if (k > .02 && ahead > 18.4) F = Math.min(F, lim((ahead - 17.6) * .15 + v[0] - s.u, 1) * 25 * t0 + 2 * t0); // comes in softly before she pushes
    M.f = (M.f || 0) + lim(F - (M.f || 0), 8 * t0 * dt); F = M.f; const zz = lim(ez * 16 * t0 + M.iz, 14 * t0), nn = lim(er * 2800 * t0 + M.ih, 130 * t0), bow = lim((zz * .3 + nn / 24) / (3.4 * t0), 1), zs = zz - bow * 3.4 * t0, d = lim((nn + 12.35 * zs - 12 * bow * 3.4 * t0) / 4.9, 14 * t0), toe = Math.abs(F) < 8 * t0 ? 5 * t0 : 0;
    const one = (fx, fz) => ({ a: Math.atan2(fz, fx), f: Math.min(1, Math.hypot(fx, fz) / (31.5 * t0 * (fx < 0 ? .93 : 1))) }), l = 31 * t0, sq = f => { const zq = lim(zs / 2, 10 * t0); return [lim(f, Math.sqrt(l * l - zq * zq)), zq]; }, a = sq(F / 2 + d), b = sq(F / 2 - d); return { port: one(a[0], a[1] + toe), stbd: one(b[0], b[1] - toe), bow }; }
  function step_(w, env, dt) {
    const { q, k } = w, F = [], P = pose(q), I = w.info; I.quay = 0; I.hitNow = 0; I.gap = 1e9; const near = depthAt(w, q.X, q.Z); w.depth = near.depth; const put = (fx, fz, X, Z) => { const [x, z] = local(q, X, Z); F.push({ fx, fz, x, z }); };
    if (near.land < 110) for (const [x, z] of rim) { const [X, Z] = P(x, z); const g = w.shore(X, Z); I.gap = Math.max(0, Math.min(I.gap, g.v)); if (g.v < 0) { const b = bump(-g.v, g.nx, g.nz, B.speedAt(q, x, z), 1.3e6, 9e5, .15); put(b[0], b[1], X, Z); I.quay += b[2]; if (b[2] > 0) I.hitNow = Math.max(I.hitNow, b[3]); } } else I.gap = near.land - 80;
    if (I.quay > 0 && !I.on) { I.on = true; I.first = I.hitNow; I.hits = Math.max(I.hits || 0, I.hitNow); } if (I.quay > 0) I.hits = Math.max(I.hits || 0, I.hitNow);
    for (const t of w.tugs) { const s = t.s, on = [], tp = pose(s), c = t.own || hand(w, t, dt); t.push = 0; t.pull = 0; const give = (fx, fz, X, Z, y) => { const [x, z] = local(s, X, Z); on.push({ n: Math.hypot(fx, fz), dir: Math.atan2(fz, fx) - s.h, x, z, y }); };
      // touching the ship, and the land
      const mid = local(q, s.X, s.Z), close = Math.abs(mid[0]) < 105 && Math.abs(mid[1]) < 36; let cnt = 0; const hits = []; if (close || near.land < 160) for (const [x, z] of B.OUT) { const [X, Z] = tp(x, z), v = B.speedAt(s, x, z); if (close) { const [lx, lz] = local(q, X, Z), i = inside(poly, lx, lz); if (i.deep !== undefined) { cnt++; hits.push([X, Z, v, i, lx, lz]); } } { const i = w.shore(X, Z); if (i.v < 0) { const b = bump(-i.v, i.nx, i.nz, v, 1.5e6, 6e5, .3); give(b[0], b[1], X, Z, 1.2); } } }
      for (const [X, Z, v, i, lx, lz] of hits) { const u = B.speedAt(q, lx, lz), [nx, nz] = B.turn(i.nx, i.nz, q.h), b = bump(i.deep, nx, nz, [v[0] - u[0], v[1] - u[1]], 2.5e6 / Math.sqrt(cnt), 9e5 / Math.sqrt(cnt), .45); give(b[0], b[1], X, Z, 2.2); put(-b[0], -b[1], X, Z); t.push += b[2]; }
      // her line, from the bow of the tug to the ship's side
      if (t.line) { const hx = t.at, hz = (half(hx) - .3) * SIDE, [AX, AZ] = P(hx, hz), [CX, CZ] = tp(BOWX, 0), dx = AX - CX, dz = AZ - CZ, d = Math.hypot(dx, dz, 6), dh = Math.hypot(dx, dz) || 1; t.d = d; if (d > t.line.free) { const a = B.speedAt(s, BOWX, 0), b = B.speedAt(q, hx, hz), cr = ((a[0] - b[0]) * dx + (a[1] - b[1]) * dz) / d, f = Math.max(0, LINEK * (d - t.line.free) - 2.2e5 * cr), h = f * dh / d; t.pull = f; give(dx / dh * h, dz / dh * h, CX, CZ, 3.5); put(-dx / dh * h, -dz / dh * h, AX, AZ); } }
      // wash that meets the ship's side takes away some of a pull. The share is a guess
      if (close) s.thr.forEach((q0, i) => { const f = (s.out.T || [0, 0])[i]; if (!(f > 5000)) return; const [ox, oz] = tp(t.k.p.thrX, i ? t.k.p.thrZ : -t.k.p.thrZ), dir = q0.a + s.h + (q0.f < 0 ? 0 : Math.PI), [lx, lz] = local(q, ox, oz), ux = Math.cos(dir - q.h), uz = Math.sin(dir - q.h); if (uz * lz >= 0) return; const r = (Math.abs(lz) - 12.5) / Math.abs(uz), hx = lx + ux * r; if (r < 0 || r > 120 || Math.abs(hx) > 78) return; const e = .35 * Math.exp(-r / 60) * f; F.push({ fx: Math.cos(dir) * e, fz: Math.sin(dir) * e, x: hx, z: Math.sign(lz) * 12.5 }); });
      T.step(s, t.k, c, env, dt, on); t.c = c; }
    step(q, k, w.bowOk ? w.c : Object.assign({}, w.c, { bow: 0 }), env, dt, F, w.depth); w.t += dt; return w; }

  /* A pilot. Knows where she should go, and gives orders to the engine, the rudder, the thruster and the tugs, in steps like a real one.
     goal: {X, Z, h, u: fastest ahead, v: fastest sideways, r: fastest turn} */
  const STEPS = [0, .1, .25, .5, 1], WORD = ['stop', 'easy', 'quarter', 'half', 'full'];
  function pilot() { let next = 0; const I = { z: 0, n: 0 };
    return function (w, goal, env, dt) { if (w.t < next) return; next = w.t + (goal.cruise ? 4 : 8);
      const { q, k } = w, [ex, ez] = local(q, goal.X, goal.Z), eh = wrap(goal.h - q.h), acc = (d, a, v) => Math.sign(d) * Math.min(v, Math.sqrt(2 * a * Math.abs(d)), Math.abs(d) * .04 + .015), vg = B.turn(q.u, q.v, 0), vu = acc(ex, .004, goal.u), vv = acc(ez, .0011, goal.v), vr = acc(eh, 2.2e-5, goal.r) * (Math.abs(eh) < .3 * D ? .3 : 1);
      // engine and rudder
      if (goal.cruise) { w.c.eng = goal.cruise > q.u + .15 ? .7 : goal.cruise > q.u - .3 ? .5 : 0; const brg = wrap(Math.atan2(goal.Z - q.Z, goal.X - q.X) - q.h); w.c.rud = lim(brg * 1.6 - q.r * 45, 30 * D); } else { const du = vu - q.u; const e = w.c.eng; w.c.eng = du > .22 ? .5 : du < -.5 ? -.7 : du < -.2 ? -.5 : Math.abs(du) < .08 || du * e < 0 ? 0 : e; w.c.rud = w.c.eng > 0 ? lim(eh * 2 - q.r * 60, 25 * D) : 0; }
      // the sideways push and the turning she needs
      const M = k.m + k.mz, J = k.Iz + k.Jz; I.z = goal.cruise ? 0 : lim(I.z + (vv - vg[1]) * M * .0022 * 8 * .25, 5e5); I.n = goal.cruise ? 0 : lim(I.n + (vr - q.r) * J * .003 * 8 * .25, 2.5e7);
      const Zw = goal.cruise ? 0 : (vv - vg[1]) * M * .022 + I.z, Nw = goal.cruise ? 0 : (vr - q.r) * J * .03 + I.n, act = w.tugs.map(t => ({ x: t.at, max: 63 * 9810, min: 45 * 9810, set: f => { const lvl = STEPS.indexOf(Math.abs(t.order)), a = f > 0 ? -1 : 1, s = Math.abs(f) / (f > 0 ? 45 * 9810 : 63 * 9810), i = STEPS.reduce((b, v, j) => Math.abs(v - s) < Math.abs(STEPS[b] - s) ? j : b, 0); const o = STEPS[Math.min(i, Math.sign(a) === Math.sign(t.order) ? lvl + 1 : 1)] * a; // one step at a time
        if (Math.abs(s - Math.abs(t.order)) > .06 || Math.sign(o) !== Math.sign(t.order)) t.order = o || 0; } }));
      if (w.bowOk && w.tugs.length < 2) act.push({ x: k.p.bowX, set: f => { const m = .135 * k.p.bowKw * 1000, s = lim(f / m, 1); w.c.bow = Math.abs(s) < .12 ? 0 : Math.abs(s) < .6 ? Math.sign(s) * .5 : Math.sign(s); } });
      if (act.length === 1) act[0].set(Zw); else if (act.length > 1) { act.sort((a, b) => b.x - a.x); const f = act[0], a = act[act.length - 1], Fa = (Nw - f.x * Zw) / (a.x - f.x); f.set(Zw - Fa); a.set(Fa); } }; }
  /* The whole job at a quay. kind: 'last' = 80 m off and parallel, 'in' = coming in and swung round first, 'out' = leaving. swing: -1 bow to port, 1 to starboard
     Returns next(w, env, dt), which steers the pilot and tells in words what is going on. */
  function job(w, quay, kind, swing = -1) { const [a, b] = [quay.a, quay.b], brg = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = Math.cos(brg - Math.PI / 2), nz = Math.sin(brg - Math.PI / 2), M = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], H = brg - Math.PI, P = pilot(), ux = Math.cos(H), uz = Math.sin(H), hb = w.k.p.beam / 2; // she lies with her port side to the quay
    const at = (off, along = 0) => ({ X: M[0] + nx * (hb + off) + ux * along, Z: M[1] + nz * (hb + off) + uz * along, h: H, u: .5, v: .35, r: .35 * D }), J = { at, H, phase: kind, still: 0, along: 0 };
    J.place = () => { const g = kind === 'in' ? at(215, 330) : at(kind === 'out' ? 0 : 80); return [g.X, g.Z, kind === 'in' ? H + Math.PI : H, kind === 'in' ? .8 : 0]; };
    J.off = () => (w.q.X - at(0).X) * nx + (w.q.Z - at(0).Z) * nz; J.fwd = () => (w.q.X - at(0).X) * ux + (w.q.Z - at(0).Z) * uz; J.turned = () => wrap(w.q.h - H);
    J.next = (env, dt) => { const off = J.off(), fwd = J.fwd(), q = w.q; let g, say;
      if (J.phase === 'in') { say = 'Coming in, slowly. Stay close.'; g = at(215, 30); g.h = H + Math.PI; g.u = .8; if (Math.abs(fwd - 30) < 45 && Math.abs(q.u) < .3) J.phase = 'swing'; }
      if (J.phase === 'swing') { say = 'Swing her round, bow to ' + (swing < 0 ? 'port.' : 'starboard.'); g = at(170, 0); g.u = .3; g.v = .2; g.r = .45 * D; const d = J.turned(); if (Math.abs(d) > 25 * D) { g.h = q.h + swing * Math.min(60 * D, ((swing * -d) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)); } else if (Math.abs(d) < 6 * D && Math.abs(q.r) < .12 * D) J.phase = 'last'; }
      if (J.phase === 'last') { say = off > 14 ? 'Push her in towards the quay.' : 'Ease her on to the fenders.'; g = off > 14 ? at(4) : at(-.15); if (off < 14) { g.v = .1; if (Math.abs(fwd) < 12) { g.X += ux * fwd; g.Z += uz * fwd; } } if (off < .5 && Math.abs(J.turned()) < .4 * D && Math.hypot(q.u, q.v) < .05) J.still += dt; else J.still = 0; if (J.still > 20) J.phase = 'fast'; }
      if (J.phase === 'fast') { w.tugs.forEach(t => t.order = .1); Object.assign(w.c, { eng: 0, rud: 0, bow: 0 }); J.done = true; return J.say = 'She is alongside. Hold her there until her lines are fast.'; }
      if (J.phase === 'out') { say = 'Pull her off the quay.'; g = at(75); if (off > 55) J.phase = 'lead'; }
      if (J.phase === 'lead') { say = 'Stop pulling. Let go, and back away.'; w.tugs.forEach(t => { t.order = 0; t.line = null; t.away = true; }); w.c.bow = 0; J.wait = (J.wait || 0) + dt; g = at(75, 1500); g.cruise = 2.6; if (J.wait < 45) { Object.assign(w.c, { eng: 0, rud: 0 }); return J.say = say; } say = 'She goes ahead by herself.'; if (fwd > 350) { J.done = true; say = 'She is on her way out.'; } }
      P(w, g, env, dt); return J.say = say; };
    return J; }
  const say = o => !o ? 'stop' : (o > 0 ? 'push ' : 'pull ') + WORD[STEPS.indexOf(Math.abs(o))];
  const S = { FEEDER, OUT, poly, half, make, start, step, inside, world, fast, run: step_, pilot, job, hand, say, STEPS, WORD, pose, local, BOWX, depthAt };
  if (Nd) module.exports = S; else window.SHIP = S;
})();
