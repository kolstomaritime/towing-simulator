/* Two exercises beside a ship that keeps her course and speed: past her shoulder at the bow, and past her quarter at the stern.
   The tug starts exactly balanced against the push and suck. When she moves along the hull the balance is gone, and the steering that held her takes her in.
   The idea is Kristian's (24 December 2026). No graphics. J works like SHIP.job: place, next, say, done */
(function () {
  'use strict';
  const Nd = typeof module !== 'undefined', T = Nd ? require('./tug_physics.js') : window.TUG, B = Nd ? require('./barge_physics.js') : window.BARGE, S = Nd ? require('./ship_physics.js') : window.SHIP, W = Nd ? require('./water.js') : window.WATER, { KN, D, wrap } = T;
  const KIND = {
    bow: { at: 60, off: 22.9, more: .05, square: [135, 38], ord: 'Go ahead, out to the white square', say: 'You are balanced against the push, with your bow a little in. Go past her shoulder and get clear ahead.' },
    stern: { at: -60, off: 22.9, more: -.015, square: [-135, 38], ord: 'Drop astern, back to the white square', say: 'You are balanced against the suck, with your bow a little out. Drop back past her quarter and get clear astern.' } }, HALF = 20;
  const SHOW = { bow: [['drive', 'You drive'], ['left', 'Steering left as it was'], ['away', 'Steer hard away'], ['ahead', 'Full ahead'], ['astern', 'Full astern']], stern: [['drive', 'You drive'], ['left', 'Steering left as it was'], ['away', 'Steer hard away'], ['ahead', 'Full ahead'], ['astern', 'Full astern']] };
  const hands = (a, f, bow = 0) => ({ port: { a, f }, stbd: { a, f }, bow });
  // the heading, thruster angle and power that hold the tug still beside the ship: Newton's method on the three forces
  function balance(w, x, z, U, flip) {
    const q = { X: 0, Z: 0, h: 0, u: U, v: 0, r: 0 }, k = w.tk, F = W.field(w.wt, null, q, w.deep || 20, null, 0), side = a => Math.max(0, w.wt.beam(a));
    const rest = ([h, a, f]) => { const s = T.start(); Object.assign(s, { X: x, Z: z, h, u: U * Math.cos(h), v: -U * Math.sin(h), thr: [{ a, f }, { a, f }] }); s.flow = W.onTug(F, s, k, q, side, w.deep || 20, { flip }, 0); const u = s.u - s.flow.u, v = s.v - s.flow.v; T.step(s, k, hands(a, f), T.CALM, 1e-9, null); const o = s.out.F; return [o[0] / 1e4, o[1] / 1e4, (o[2] - (k.mz - k.mx) * u * v) / 1e5]; };
    let p = [0, 0, .1], e = 1; for (let n = 0; n < 60; n++) { const r = rest(p); e = Math.hypot(...r); if (e < 1e-5) break; const J = [0, 1, 2].map(j => { const c = p.slice(); c[j] += 1e-4; return rest(c).map((v, i) => (v - r[i]) / 1e-4); }), A = [0, 1, 2].map(i => [J[0][i], J[1][i], J[2][i], -r[i]]);
      for (let i = 0; i < 3; i++) { let b = i; for (let j = i + 1; j < 3; j++) if (Math.abs(A[j][i]) > Math.abs(A[b][i])) b = j; [A[i], A[b]] = [A[b], A[i]]; for (let j = 0; j < 3; j++) if (j !== i) { const m = A[j][i] / A[i][i]; for (let c = i; c < 4; c++) A[j][c] -= m * A[i][c]; } }
      const d = [0, 1, 2].map(i => A[i][3] / A[i][i]), g = Math.min(1, .1 / Math.max(...d.map(Math.abs))); p = p.map((v, i) => v + d[i] * g); }
    return { h: p[0], a: p[1], f: p[2], miss: e }; }
  // closest place between the hulls: metres, where on the tug and where on the ship
  function closest(w, s) { let g = 1e9, at = 0, on = 0; const P = S.pose(s); for (const [x, z] of B.OUT) { const [X, Z] = P(x, z), [a, b] = S.local(w.q, X, Z), i = S.inside(S.poly, a, b), d = i.out === undefined ? 0 : i.out; if (d < g) { g = d; at = x; on = a; } } return { gap: g, part: at > 9 ? 'bow' : at < -9 ? 'stern' : 'side', on }; }
  const place = x => { const n = Math.round(x), m = Math.abs(n); return n > 40 ? Math.max(0, 81 - n) + ' m aft of her stem' : n < -40 ? Math.max(0, 81 + n) + ' m ahead of her stern' : m + ' m ' + (n < 0 ? 'aft' : 'ahead') + ' of her midships'; };
  function make(w, kind, o = {}) {
    const K = KIND[kind], U = o.speed || 6 * KN, show = o.show || 'drive', swing = o.late ? 8 : 4, X0 = -2700, Z0 = -170; w.deep = 20;
    const J = { drill: kind, phase: 'drill', show, K, trail: [], t: 0, done: false, ord: show === 'drive' ? K.ord : SHOW[kind].find(v => v[0] === show)[1], say: K.say, least: { gap: 99 }, most: 0 };
    J.place = () => [X0, Z0, 0, U];
    J.tug = () => { let b = balance(w, K.at, K.off, U, w.flip); if (b.miss > 1e-3) b = balance(w, K.at, K.off, U, false); J.b = b; const t = S.fast(w, K.at, kind === 'bow' ? 'Forward tug' : 'Aft tug'); t.line = null; t.mode = 'drill'; Object.assign(t.s, { X: w.q.X + K.at, Z: w.q.Z + K.off, h: b.h, u: U * Math.cos(b.h), v: -U * Math.sin(b.h), thr: [{ a: b.a, f: b.f }, { a: b.a, f: b.f }] }); t.own = hands(b.a, b.f); return t; };
    const hold = () => Object.assign(w.q, { h: 0, u: U, v: 0, r: 0, n: .8, rud: 0 });
    J.next = (env, dt) => { const t = w.tugs[0], s = t.s; hold(); J.t += dt; const [x, z] = S.local(w.q, s.X, s.Z), h = wrap(s.h - w.q.h), n = J.trail.length, inn = -h / D;
      if (!n || J.t - J.trail[n - 1].t >= .5) J.trail.push({ t: J.t, x, z, h }); const c = closest(w, s); if (c.gap < J.least.gap) J.least = c; if (Math.abs(inn) < 90) J.most = Math.max(J.most, inn);
      if (show !== 'drive') { if (J.t > 2 && !J.go) { J.go = 1; t.own = hands(J.b.a, Math.max(0, J.b.f + K.more)); J.say = 'Only a little ' + (K.more > 0 ? 'more' : 'less') + ' power. Nothing else is touched.'; } if (show !== 'left' && !J.act && inn + J.b.h / D >= swing) { J.act = J.t; } if (J.act && J.t > J.act + 1.5 && J.go < 2) { J.go = 2; t.own = show === 'away' ? hands(-45 * D, 1, 1) : hands(0, show === 'ahead' ? 1 : -1); J.say = 'Her bow had swung ' + swing + '° towards the ship. ' + { away: 'Now everything is used to steer away.', ahead: 'Now full power ahead.', astern: 'Now full pitch astern.' }[show]; } }
      const end = (how, text) => { J.done = true; J.how = how; J.trail.push({ t: J.t, x, z, h }); J.end = text; J.say = ''; }, near = J.least.gap.toFixed(1) + ' m, with your ' + J.least.part, sq = K.square;
      if (t.push > 0) end('touch', `You touched her with your ${c.part}, ${place(c.on)}, after ${Math.round(J.t)} seconds.`);
      else if (Math.abs(s.heel) > 70 * D) end('over', 'You capsized.');
      else if (show === 'drive' && Math.abs(x - sq[0]) < HALF && Math.abs(z - sq[1]) < HALF) { J.in = (J.in || 0) + dt; if (J.in > 3) end('clear', `Clear, after ${Math.round(J.t)} seconds. Closest was ${near}.${J.most > 1 ? ` Your bow was ${Math.round(J.most)}° in at most.` : ''}`); }
      else { J.in = 0; if (J.t > 5 && (Math.abs(x) > 185 || Math.abs(z) > 125 || J.t > 420 || (show !== 'drive' && J.act && c.gap > 25))) end(show === 'drive' ? 'away' : 'clear', show !== 'drive' ? `Clear. Closest was ${near}.` : J.t > 420 ? 'Time is up. Start again and try to reach the white square.' : `You are clear of her, but outside the white square. Closest was ${near}.`); }
      if (J.done && kind === 'bow' && z < -13 && J.how !== 'touch') J.end += ' You went across, ahead of her bow.'; return J.say; };
    return J; }
  const M = { KIND, SHOW, HALF, balance, closest, make };
  if (Nd) module.exports = M; else window.DRILL = M;
})();
