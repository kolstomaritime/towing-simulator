/* Free mode: a ship or a barge, and you make fast where you like, over the bow or the stern, and push and pull at any angle. No orders and no marks. No graphics.
   Asked for by Kristian, 25 December 2026. J has the same shape as SHIP.job */
(function () {
  'use strict';
  const Nd = typeof module !== 'undefined', T = Nd ? require('./tug_physics.js') : window.TUG, S = Nd ? require('./ship_physics.js') : window.SHIP, HP = Nd ? require('./hip.js') : window.HIP, { D } = T;
  function make(w, o = {}) { const J = { free: true, phase: 'free', done: false, ord: '', say: '' }, inside = o.where === 'larvik'; if (!inside) w.deep = 40;
    J.place = () => { if (!inside) return [-2700, -170, 0, 0]; const { a, b } = o.quay, h = Math.atan2(b[1] - a[1], b[0] - a[0]); return [(a[0] + b[0]) / 2 + Math.cos(h - Math.PI / 2) * 95, (a[1] + b[1]) / 2 + Math.sin(h - Math.PI / 2) * 95, h - Math.PI + 12 * D, 0]; };
    // a tug starts 45 m off her starboard side, looking at her, a tractor with her stern to her. at: how far forward of the middle
    J.tug = (at = 0, name = 'You', boat = 'Florø') => { const t = S.boat(w, S.fast(w, 0, name), boat), [X, Z] = S.pose(w.q)(at, w.body.hw + 55); t.line = null; t.mode = 'free'; Object.assign(t.s, { X, Z, h: w.q.h - Math.PI / 2 + (t.k.p.tractor ? Math.PI : 0), u: 0, v: 0, r: 0 }); t.fresh = false; return t; };
    J.next = () => J.say;
    J.tell = (t, p, aft) => { const end = aft ? 'stern' : 'bow'; if (t.hip) { J.ord = HP.word(t.hip); J.say = HP.says(t.hip); return; } const g = w.body.name === 'barge' && (!t.line || t.line.bridle) ? S.gapTo(w, t) : null, c = g && HP.can(g.gap, g.rel); if (c === 'ok') { J.ord = t.line ? 'On the bridle' : 'Free'; J.say = 'Close enough. Press Set fast tug to put the ropes on here.'; return; } if (t.line) { const pull = t.pull / 9810; J.ord = pull > 1 ? 'Pulling' : t.push > 9810 ? 'Pushing' : 'Fast, slack line'; const a = Math.atan2(t.s.Z - w.q.Z, t.s.X - w.q.X); J.say = pull > 1 ? 'At ' + clock(w, t) + " o'clock, with her bow at 12." : 'Pull any way you like, or push.'; } else { J.ord = t.push > 9810 ? 'Pushing' : 'Free'; J.say = p.ok ? aft && w.body.name === 'barge' && p.x > w.body.hl - 2 && Math.abs(p.z) < 9 ? 'At her bow with your stern. Make fast here takes her bridle.' : 'Close enough. Make fast here if you want to.' : p.d >= 20 ? `Your ${end} is ${p.d.toFixed(0)} m off. Come within 20 m to make fast, or push anywhere.` : 'Too much speed against her to make fast.'; } };
    return J; }
  // which way the pull goes, by the clock with her bow at 12
  function clock(w, t) { const f = (w.show || []).find(q => q.kind === 'pull' && q.tug === t); if (!f) return 12; const a = T.wrap(Math.atan2(f.fz, f.fx) - w.q.h) / D, c = Math.round(((a + 360) % 360) / 30); return c || 12; }
  const M = { make, clock }; if (Nd) module.exports = M; else window.FREE = M;
})();
