/* The whole tug set fast on a barge, anywhere along her: mooring ropes, and the line from the forward winch (Kristian, 26 December 2026: "a typical way to move them ... with a lot of maneuvering"). No graphics.
   Nothing here says how the two move together. The ropes only pull, the fenders only push, and the rest is weight times arm.
   Where the ropes go is the ordinary way: bow line, bow spring, stern spring, stern line. How strong and how stretchy they are is guessed, and so is where a barge has her bollards. Ask Kristian */
(function () {
  'use strict';
  const D = Math.PI / 180, cl = (x, a, b) => Math.max(a, Math.min(b, x)), T0 = 9810, turn = (x, z, h) => [x * Math.cos(h) - z * Math.sin(h), x * Math.sin(h) + z * Math.cos(h)];
  const NAMES = ['Bow line, forward winch', 'Bow spring', 'Stern spring', 'Stern line', 'Port rope', 'Starboard rope'];
  const ROPE = { EA: 4.4e6, tight: 3 * T0, high: 45 * T0 }, WINCH = { EA: 1.6e7, tight: 6 * T0, high: 70 * T0 }, NEAR = 2.5, CALM = .35, EACH = 5; // newtons per share of stretch, how tight they are made, what is hard on them, how close and how still she must lie, seconds between the lines
  // bollards along both sides and at both ends, for a barge of any size. The drawn barge has them in the same places
  const bollards = kb => { const L = kb.p.length / 83, Z = kb.p.beam / 2 - .9, X = kb.p.length / 2 - 1.5, a = []; for (const s of [-1, 1]) { for (const x of [-37, -18, 0, 18, 37]) a.push([x * L, s * Z]); for (const z of [.36]) a.push([X, s * z * kb.p.beam], [-X, s * z * kb.p.beam]); } return a; };
  // how the tug lies on her. side: which side of the tug is against the barge, or 0 when she lies with an end to her
  function lies(s, q, hl, hw) { const [x, z] = turn(s.X - q.X, s.Z - q.Z, -q.h), ends = Math.abs(x) - hl > Math.abs(z) - hw, n = ends ? [Math.sign(x), 0] : [0, Math.sign(z) || 1], a = s.h - q.h, f = [Math.cos(a), Math.sin(a)], r = [-Math.sin(a), Math.cos(a)], fn = f[0] * n[0] + f[1] * n[1], rn = r[0] * n[0] + r[1] * n[1]; return Math.abs(fn) < .72 ? { end: 0, side: rn < 0 ? 1 : -1, n, f } : { end: fn < 0 ? 1 : -1, side: 0, n, f }; } // end 1: her bow is against the barge, -1: her stern
  /* The lines for the way she lies now: [{i: name, a: [x, z] on the tug, y, b: [x, z] on the barge, winch}]. p: the tug's particulars */
  function lines(s, p, q, kb) { const hl = kb.p.length / 2, hw = kb.p.beam / 2, W = lies(s, q, hl, hw), B = bollards(kb), k = p.loa / 35.1, hb = p.beam / 2, L = [], w = p.tractor ? p.aftLine : p.line, used = new Set();
    // the bollard nearest to where the rope would best go: along: metres towards her bow from the place on the tug
    const add = (i, x, z, want, y, winch) => { const [ax, az] = turn(x, z, s.h - q.h), P = turn(s.X - q.X, s.Z - q.Z, -q.h), g = [P[0] + ax + want[0], P[1] + az + want[1]]; let best = 1e9, b = null; B.forEach((c, j) => { const on = W.n[0] ? c[0] * W.n[0] > hl * .85 : c[1] * W.n[1] > hw * .6, d = Math.hypot(c[0] - g[0], c[1] - g[1]) + (on ? 0 : 60) + (used.has(j) ? 9 : 0); if (d < best) { best = d; b = j; } }); used.add(b); L.push({ i, a: [x, z], y, b: B[b], winch: !!winch }); };
    const go = d => [W.f[0] * d, W.f[1] * d];
    if (W.side) { const t = p.tractor ? -1 : 1, z = W.side * (hb - .3); add(0, w.x, p.tractor ? 0 : Math.abs(w.z || 0) * W.side, go(7 * t), w.y, true); add(1, 11 * k, z, go(-16), 2.4); add(2, -11 * k, z, go(16), 2.2); add(3, -15.5 * k, W.side * hb * .82, go(-7 * t), 2.2); if (p.tractor) L[3].a[0] = 14 * k; }
    else { const e = W.end, across = [-W.n[1], W.n[0]], sg = Math.sign(-Math.sin(s.h - q.h) * across[0] + Math.cos(s.h - q.h) * across[1]) || 1, own = e > 0 !== !!p.tractor; add(0, own ? w.x : e * (p.loa / 2 - 1), 0, [0, 0], own ? w.y : 2.4, own); for (const m of [-1, 1]) { const o = across.map(v => v * m * sg * 13); add(m < 0 ? 4 : 5, e * 9 * k, m * (hb - .3), o, 2.3); } }
    return { ...W, L }; }
  // can she be set fast here? gap: metres to the barge, rel: how fast they move against each other
  const can = (gap, rel) => gap > NEAR ? 'far' : rel > CALM ? 'fast' : 'ok';
  function tie(s, p, q, kb, now) { const l = lines(s, p, q, kb); return { side: l.side, end: l.end, t: 0, off: false, L: l.L.map((r, n) => ({ ...r, on: !!now, at: 1 + n * EACH, free: 0, d: 0, pull: 0, tight: false, now: !!now })) }; }
  /* One step. H: t.hip. where(line): [metres between the ends, how fast it grows]. Gives each line its pull. True when the last line is off */
  function run(H, where, dt) { H.t += dt; let left = 0; for (const r of H.L) { const [d, v] = where(r), R = r.winch ? WINCH : ROPE; r.d = d; if (H.off) { if (!r.on) { r.gone = true; continue; } } else if (!r.on) { if (H.t < r.at) { left++; continue; } r.on = true; } if (!r.free) { r.free = d + (r.now ? 0 : .8); }
      const k = Math.min(R.EA / Math.max(4, r.free), 2.2e6), c = .22 * 2 * Math.sqrt(k * 9e5); r.pull = d > r.free ? Math.max(0, k * (d - r.free) + c * v) : 0; r.seen = (r.seen || 0) + (r.pull - (r.seen || 0)) * Math.min(1, dt / .8); left++;
      // made tight by hand or by the winch, and then the turns are on
      if (H.off) { r.free += .3 * dt; r.ease = (r.ease || 0) + dt; if (r.ease > 4 && r.seen < 1.5 * T0) { r.on = false; r.gone = true; r.pull = 0; } } else if (!r.tight) { if (r.pull < R.tight) r.free = Math.max(1, r.free - (r.now ? .6 : .15) * dt); else r.tight = true; } }
    H.ready = !H.off && H.L.every(r => r.tight || r.on && H.t > r.at + 25); return H.off && !H.L.some(r => r.on); }
  const small = s => s[0].toLowerCase() + s.slice(1), says = H => { const r = worst(H), n = r ? (r.seen || 0) / T0 : 0; return H.off ? (H.t > 12 && n > 1.5 ? 'A rope is still tight. Take the load off it, or they cannot lift it.' : 'They slack the ropes and lift them off.') : !H.ready ? 'Lie still while they make fast.' : n < 1 ? 'The ropes hold, with little on them.' : `Most on the ${small(NAMES[r.i])}: ${n.toFixed(0)} t.${r.seen > (r.winch ? WINCH : ROPE).high ? ' That is a lot. Ease up.' : ''}`; };
  const word = H => H.off ? 'Letting go' : H.ready ? 'All fast' : `Rope ${H.L.filter(r => r.on).length} of ${H.L.length}`;
  const worst = H => H.L.reduce((a, r) => !a || (r.seen || 0) > (a.seen || 0) ? r : a, null);

  /* What a tug can give from where she lies, in calm water with the barge still. All of it is each thruster's pull times how far it is from the middle of the barge: no hidden numbers.
     s, q: where the tug and the barge are. p: the tug's particulars. Returns newtons, metres and newton metres. along: straight along the barge without turning her. across: the same sideways. turn: the most turning she can make, with arm: how far the thrusters are from the middle.
     ahead: both handles straight ahead: push, arm and the way it turns her (+ to starboard)
     Not in it: what the wash takes when it blows on the barge, and what changes when they get speed on */
  function gives(s, p, q) { const [mx, mz] = turn(s.X - q.X, s.Z - q.Z, -q.h), a = s.h - q.h, at = (x, z) => { const [u, v] = turn(x, z, a); return [mx + u, mz + v]; }, F = p.bollardT / 2 * T0, thr = [-1, 1].map(i => at(p.thrX, i * p.thrZ)), bt = (p.bowT || 0) * T0, bp = at(p.bowX || 0, 0), bd = turn(0, 1, a); // the bow thruster only pushes across the tug
    // the most push in direction u with no turning left over. A small search for the balance between push and turning
    const straight = u => { const g = l => { let S = 0; for (const [x, z] of thr) S += F * Math.hypot(u[0] + l * z, u[1] - l * x); return S + bt * Math.abs(bd[0] * u[0] + bd[1] * u[1] - l * (bp[0] * bd[1] - bp[1] * bd[0])); }; let lo = -.6, hi = .6; for (let i = 0; i < 80; i++) { const c = lo + (hi - lo) * .382, d = lo + (hi - lo) * .618; if (g(c) < g(d)) hi = d; else lo = c; } return g((lo + hi) / 2); };
    const r = thr.map(([x, z]) => Math.hypot(x, z)), f = [Math.cos(a), Math.sin(a)], m = [(thr[0][0] + thr[1][0]) / 2, (thr[0][1] + thr[1][1]) / 2], N = 2 * F * (m[0] * f[1] - m[1] * f[0]);
    return { x: mx, z: mz, h: a, full: 2 * F, along: straight([1, 0]), across: straight([0, 1]), turn: F * (r[0] + r[1]) + bt * Math.abs(bp[0] * bd[1] - bp[1] * bd[0]), arm: (r[0] + r[1]) / 2, ahead: { F: 2 * F, arm: Math.abs(N) / (2 * F), N } }; }
  // the sum of forces on the barge as one push with its arm. L: [{fx, fz, x, z}] in the barge's own directions
  function sum(L) { let X = 0, Z = 0, N = 0; for (const f of L) { X += f.fx; Z += f.fz; N += f.x * f.fz - f.z * f.fx; } return { X, Z, N }; }
  // places to begin from, for one who wants to show the difference: [name, x and z as shares of her half length and half breadth, which way the tug's bow points against hers]
  const PLACES = [['Port side, aft', -1, -1], ['Port side, middle', 0, -1], ['Port side, forward', 1, -1], ['Starboard side, aft', -1, 1], ['Starboard side, middle', 0, 1], ['Starboard side, forward', 1, 1], ['Behind her, bow in', -1, 0], ['Ahead of her, bow in', 1, 0]];
  function put(s, p, q, kb, i, back) { const [, ex, ez] = PLACES[i], hl = kb.p.length / 2, hw = kb.p.beam / 2, x = ez ? ex * (hl - (ex < 0 !== !!back ? 4 : p.loa / 2)) : ex * (hl + p.loa / 2 - .05), z = ez ? ez * (hw + p.beam / 2 - .02) : 0, h = ez ? (back ? Math.PI : 0) : (ex < 0 ? 0 : Math.PI) + (p.tractor ? Math.PI : 0), [X, Z] = turn(x, z, q.h), v = turn(q.u - q.r * z, q.v + q.r * x, -h); Object.assign(s, { X: q.X + X, Z: q.Z + Z, h: q.h + h, u: v[0], v: v[1], r: q.r }); return s; }

  /* The bridle: two legs of 27 m from plates 8 m each side of the middle of her bow, and the wire from where they meet. C: the tug's end of the wire, in the barge's own axes. Returns the point the wire pulls towards, where the force comes in, how long the wire is from there,
     and legs: which of them are tight. When the pull comes from more than 17 degrees to the side only the leg on the other side holds, which is what straightens her */
  const LEG = 27, SPREAD = 8; function bridle(kb, C) { const hl = kb.p.length / 2, A = [[hl, -SPREAD], [hl, SPREAD]], u = Math.sqrt(LEG * LEG - SPREAD * SPREAD), far = A.map(a => Math.hypot(C[0] - a[0], C[1] - a[1])); if (far.every(d => d <= LEG)) return { p: C.slice(), on: C.slice(), d: 0, legs: [false, false] };
    for (const i of [0, 1]) { if (far[i] <= LEG) continue; const a = A[i], b = A[1 - i], p = [a[0] + (C[0] - a[0]) * LEG / far[i], a[1] + (C[1] - a[1]) * LEG / far[i]]; if (Math.hypot(p[0] - b[0], p[1] - b[1]) <= LEG) return { p, on: a, d: far[i] - LEG, legs: [i === 0, i === 1] }; }
    const p = [hl + (C[0] >= hl ? u : -u), 0]; return { p, on: p, d: Math.hypot(C[0] - p[0], C[1] - p[1]), legs: [true, true] }; }
  const M = { NAMES, ROPE, WINCH, NEAR, CALM, LEG, SPREAD, PLACES, bollards, lies, lines, can, tie, run, word, says, worst, gives, sum, put, bridle }; if (typeof module !== 'undefined') module.exports = M; else window.HIP = M;
})();
