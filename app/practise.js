/* Basic steering, for any boat: put her into the yellow outline and stop. Only where she ends up counts, never how he did it (Kristian: "at least 3 different ways of doing it").
   Metres and radians in the world, from where she starts: X ahead, Z to starboard. No graphics here, so it can be tested alone */
(function () {
  'use strict';
  const D = Math.PI / 180, KN = .5144, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const LEGS = [{ X: 60, Z: 0, h: 0, say: 'Go ahead into the yellow outline and stop' }, { X: 60, Z: 0, h: 180, say: 'Turn half round on the spot' }, { X: 60, Z: -25, h: 180, say: 'Go straight sideways to starboard' }, { X: 95, Z: -25, h: 180, say: 'Go stern first' }, { X: 95, Z: 0, h: 180, say: 'Go straight sideways to port' }, { X: 45, Z: 35, h: 90, say: 'Go over to the outline and turn as you go' }].map(q => ({ ...q, h: q.h * D }));
  const NEAR = 3, TURN = 8 * D, SLOW = .4 * KN, SPIN = 20 * D / 60, HOLD = 3; // inside: metres, heading, speed, turning, and for how many seconds. All chosen by us
  const start = s => ({ i: 0, t: 0, hold: 0, off: 0, head: 0, from: { X: s.X, Z: s.Z, h: s.h }, done: [], over: false });
  // where the outline is, from where she lay when he began
  const goal = (r, i = r.i) => LEGS[Math.min(i, LEGS.length - 1)];
  function step(r, s, dt) { if (r.over) return null; const g = goal(r), dx = g.X - s.X, dz = g.Z - s.Z, d = Math.hypot(dx, dz), a = wrap(g.h - s.h), L = Math.hypot(g.X - r.from.X, g.Z - r.from.Z); r.t += dt; r.d = d; r.a = a;
    const ux = L > 1 ? (g.X - r.from.X) / L : 0, uz = L > 1 ? (g.Z - r.from.Z) / L : 0, px = s.X - r.from.X, pz = s.Z - r.from.Z, f = Math.max(0, Math.min(L, px * ux + pz * uz)); r.off = Math.max(r.off, Math.hypot(px - f * ux, pz - f * uz)); if (Math.abs(wrap(g.h - r.from.h)) < 1 * D + TURN) r.head = Math.max(r.head, Math.abs(a));
    r.in = d < NEAR && Math.abs(a) < TURN; r.hold = r.in && Math.hypot(s.u, s.v) < SLOW && Math.abs(s.r) < SPIN ? r.hold + dt : 0; if (r.hold < HOLD) return null;
    const e = { i: r.i, t: r.t, off: r.off, head: r.head, turn: Math.abs(wrap(g.h - r.from.h)) > 30 * D }; r.done.push(e); r.i++; r.over = r.i >= LEGS.length; r.t = r.hold = r.off = r.head = 0; r.from = { X: s.X, Z: s.Z, h: s.h }; return e; }
  // what he has to do now, and how far there is left
  const say = r => { if (r.over) return 'Round done'; const g = goal(r), a = Math.round(Math.abs(r.a || 0) / D), left = [r.d >= NEAR ? r.d.toFixed(0) + ' m' : '', a >= 8 ? a + '° to turn to ' + (r.a > 0 ? 'starboard' : 'port') : ''].filter(Boolean).join(', '); return `${r.i + 1} of ${LEGS.length}: ${g.say}. ` + (r.in ? r.hold ? 'Hold her there' : 'Stop her here' : left ? left : ''); };
  const time = t => t < 60 ? Math.round(t) + ' s' : Math.floor(t / 60) + ' min ' + String(Math.round(t % 60) % 60).padStart(2, '0') + ' s';
  const P = { LEGS, start, step, goal, say, time }; if (typeof module !== 'undefined') module.exports = P; else window.PRACTISE = P;
})();
