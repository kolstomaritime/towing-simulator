/* The wash from a propeller, as water that is on its way. No graphics.
   A thruster lets go a marker about twice a second: where, which way, and how hard it was thrust. The markers run away from it as fast as the front of a jet does, so the wash comes late, bends when the
   thruster turns, trails behind a tug that moves, and lives on for a while after she stops. What the water does at a place is read from the chain of markers.
   Speed on the axis 2.8 x start speed x diameter / way gone, and a bell shape across: this pair of numbers carries just the thrust, no more and no less, at every distance (usual formula for scour at quays).
   Surface and bottom are mirrors. Front speed: half of the axis speed times 1.1 into still water, 1.1 times where wash already runs; after the thrust has stopped the speed falls as 1 / time (round-jet research on small jets,
   nobody has measured a tug's as far as we know). Sources in docs/PLAN.md under "Water" */
(function () {
  'use strict';
  const SEA_ = globalThis.__SEA = globalThis.__SEA || { rho: 1025, hear: [] }; let RHO = SEA_.rho; SEA_.hear.push(v => { RHO = v; }); // how heavy the water is, kilograms a cubic metre. Set for all at once by TUG.water in tug_physics.js
  const NEAR = 2.8, BELL = 15.4, EVERY = .5, FAR = 160, OLD = 300;
  // start speed of the race over the water, for thrust T (newtons), diameter D and water that already comes in at va. A nozzle: the race does not shrink. An open propeller: give D / root 2
  const race = (T, D, va = 0) => { const A = Math.PI * D * D / 4; return .5 * (Math.sqrt(va * va + 4 * T / (RHO * A)) - va); };
  const axis = (V0, D, s) => s < NEAR * D ? V0 : V0 * NEAR * D / s;
  const make = () => ({ p: [], owe: 0, on: null });
  const speed = (p, t) => { let u = axis(p.V0, p.D, p.s); if (p.on.t0 !== null) u = Math.min(u, Math.max(p.s, NEAR * p.D) / (2.2 * Math.max(.01, t - p.on.t0))); return u; };
  /* W: a chain from make(). src: {X, Z, c, n: the way the water goes, T, D, va, z0: depth of the axis} or null when she does not thrust. cur: the current [x, z]. blocked(X, Z): true where the wash cannot go on (a hull, land)
     Newest marker first in the list. The one that has just gone into a hull is kept: that is where the wash hits */
  function run(W, src, t, dt, cur, blocked) { const P = W.p; W.src = src;
    if (src) { if (!W.on) W.on = { t0: null }; W.owe += dt; if (W.owe >= EVERY || !P.length || P[0].on !== W.on) { W.owe = 0; P.unshift({ X: src.X, Z: src.Z, c: src.c, n: src.n, V0: race(src.T, src.D, src.va), T: src.T, D: src.D, z0: src.z0, s: 0, on: W.on }); } } else if (W.on) { W.on.t0 = t; W.on = null; W.owe = 0; }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i], first = i === P.length - 1 && !p.hit, u = speed(p, t) * (first ? .55 : 1.1) * dt; p.s += u; p.X += p.c * u + (cur ? cur[0] * dt : 0); p.Z += p.n * u + (cur ? cur[1] * dt : 0); }
    for (let i = P.length - 1; i > 0; i--) { const a = P[i], b = P[i - 1]; if (a.on === b.on && (a.X - b.X) * b.c + (a.Z - b.Z) * b.n < .25 && a.s - b.s < .6) { b.X = a.X; b.Z = a.Z; b.s = a.s; P.splice(i, 1); } } // caught up with the one ahead: it takes over
    while (P.length && (P[P.length - 1].s > FAR || P.length > 260 || P[P.length - 1].on.t0 !== null && t - P[P.length - 1].on.t0 > OLD)) P.pop();
    if (blocked) { let i = 0; while (i < P.length && !blocked(P[i].X, P[i].Z)) { P[i].hit = false; i++; } if (i < P.length) { P[i].hit = true; P.length = i + 1; } }
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of P) { const m = 2 + .6 * Math.max(p.s, NEAR * p.D); if (p.X - m < a) a = p.X - m; if (p.X + m > b) b = p.X + m; if (p.Z - m < c) c = p.Z - m; if (p.Z + m > d) d = p.Z + m; } W.box = [a, b, c, d]; return W; }
  // how strong the wash of one chain is at a place: [speed squared x direction]. z: depth of the place, h: depth of the water
  function add(W, t, X, Z, z, h, acc) { const P = W.p, S = W.src, Q = W.box; if (Q && (X < Q[0] || X > Q[1] || Z < Q[2] || Z > Q[3])) return; let best = 0, bc = 0, bn = 0; for (let i = 0; i < P.length; i++) { const b = P[i]; let ax, az, as; if (i) { const a = P[i - 1]; if (a.on !== b.on) continue; ax = a.X; az = a.Z; as = a.s; } else if (S && b.on === W.on) { ax = S.X; az = S.Z; as = 0; } else { ax = b.X - b.c * .5; az = b.Z - b.n * .5; as = b.s; }
      const dx = b.X - ax, dz = b.Z - az, l2 = dx * dx + dz * dz || 1e-6, f = Math.max(0, Math.min(1, ((X - ax) * dx + (Z - az) * dz) / l2)), ex = X - ax - f * dx, ez = Z - az - f * dz, r2 = ex * ex + ez * ez, s = Math.max(NEAR * b.D, as + (b.s - as) * f), s2 = s * s; if (r2 > .35 * s2) continue; if ((f === 0 && i === 0 && S || f === 1 && i === P.length - 1) && r2 > 1) { const along = ex * b.c + ez * b.n; if (Math.abs(along) > .7) continue; } // behind the thruster, or ahead of the front
      const u = speed({ V0: b.V0, D: b.D, s, on: b.on }, t); let g = 0; const N = h < 60 ? 3 : 0; for (let m = -N; m <= N; m++) for (const q of [b.z0, -b.z0]) { const y = z - (2 * m * h + q); g += Math.exp(-2 * BELL * (r2 + y * y) / s2); } const e = u * u * g; if (e > best) { best = e; const l = Math.sqrt(l2); if (l > .05) { bc = dx / l; bn = dz / l; } else { bc = b.c; bn = b.n; } } } acc[0] += best * bc; acc[1] += best * bn; }
  /* The water at a place from several chains, metres a second [x, z]. The squares are added, so that the push is kept. In front of a working thruster water is drawn in from all sides (twice as fast at the surface) */
  function at(list, t, X, Z, z, h = 1e3) { const a = [0, 0]; for (const W of list) if (W.p.length) add(W, t, X, Z, z, h, a); const l = Math.sqrt(a[0] * a[0] + a[1] * a[1]), v = l ? 1 / Math.sqrt(l) : 0, o = [a[0] * v, a[1] * v];
    for (const W of list) { const S = W.src; if (!S || !W.on) continue; const dx = X - S.X, dz = Z - S.Z, y = z - S.z0, R2 = dx * dx + dz * dz + y * y; if (R2 < 900) { const Q = Math.PI * S.D * S.D / 4 * ((S.va || 0) + race(S.T, S.D, S.va)), q = Q / (2 * Math.PI * Math.max(4, R2)) / Math.sqrt(R2); o[0] -= q * dx; o[1] -= q * dz; } } return o; }
  const erf = x => { const s = x < 0 ? -1 : 1, t = 1 / (1 + .3275911 * Math.abs(x)); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x)); };
  /* What is lost of a pull when the wash meets a hull. C x the share of the wash that meets the side: s: way gone, d: her draught, h: depth, z0: depth of the axis, y1 and y2: how far it is to each end of her from where it hits.
     C .55: from the only tank test with numbers we have found (tug pulling a ship in deep water, scale 1:100): held .51, free to move .62. Not confirmed for shallow water */
  const HIT = .55; function share(s, d, h, z0, y1 = -1e3, y2 = 1e3) { const q = Math.max(s, 5) / 7.85 * Math.SQRT2, G = (a, b, m) => .5 * (erf((b - m) / q) - erf((a - m) / q)); let v = 0; const N = h < 200 ? 4 : 0; for (let m = -N; m <= N; m++) v += G(0, d, 2 * m * h + z0) + G(0, d, 2 * m * h - z0); return v * G(y1, y2, 0); }
  // where the wash of a chain hits: the marker that went in. How much is left of it when the thrust has stopped
  const hit = (W, t) => { const p = W.p[W.p.length - 1]; if (!p || !p.hit) return null; const k = speed(p, t) / axis(p.V0, p.D, p.s); return { X: p.X, Z: p.Z, c: p.c, n: p.n, s: p.s, z0: p.z0, T: RHO * Math.PI * p.D * p.D / 4 * p.V0 * p.V0 * k * k }; };
  const M = { make, run, at, race, axis, share, hit, HIT }; if (typeof module !== 'undefined') module.exports = M; else window.WASH = M;
})();
