/* The radio between the pilot and the tugs, in Kristian's words (25 December 2026): "Florø, stop push, and go out in position, and call ready", "Florø, 10 tonnes, out, 4 o'clock", "Florø, increase to 20 tonnes". Not that fixed in real life, but a good baseline.
   The most important part for the pilot is that the tug repeats the order. Before that he cannot fully go on to his next step.
   t.air: the last call to that tug: {n, text, at, back: when it was repeated, again: how often he had to say it, ready: when she called ready}. t.log: how it went over the whole job. No graphics, no sound */
(function () {
  'use strict';
  const THINK = 2.5, WAIT = 8, ton = o => Math.min(60, Math.round(Math.abs(o.order || 0) * 63 / 5) * 5), hour = c => c === 5.5 ? 'between 5 and 6' : Math.round((c || 3) * 2) / 2 + " o'clock";
  // the order that stands, read from the tug
  const heard = t => t.away || t.home && !t.line || t.line && t.line.off ? { do: 'go' } : !t.line ? { do: t.stand ? 'none' : 'fast' } : t.mode !== 'work' ? { do: 'follow' } : t.out && !ton(t) ? { do: 'out', clock: t.clock || 3, out: true } : { do: 'work', order: t.order, clock: t.clock || 3, out: !!t.out };
  const key = o => o.do + (o.do === 'work' ? ton(o) * Math.sign(o.order || 0) + (o.order < 0 && ton(o) ? '@' + (o.clock || 3) : '') : '');
  // what he says, when b was the order before
  function words(o, b) { const n = ton(o), m = b && b.do === 'work' ? ton(b) : 0, push = o.order > 0, was = m ? b.order > 0 ? 'stop push' : 'stop pull' : ''; if (o.do === 'fast') return 'come in and make fast'; if (o.do === 'follow') return (was ? was + ', ' : '') + 'slack line, and follow'; if (o.do === 'go') return (was ? was + ', ' : '') + 'let go'; if (o.do === 'out') return b && b.out ? was || 'stop' : (was ? was + ', and ' : '') + 'go out in position, and call ready'; if (o.do === 'none') return 'stand by';
    if (!n) return was || (b && b.do !== 'work' ? 'go in to push pull position' : 'stop'); if (m && push === b.order > 0 && (push || (o.clock || 3) === (b.clock || 3))) return (n > m ? 'increase to ' : 'reduce to ') + n + ' tonnes'; return push ? `push ${n} tonnes` : `${n} tonnes, out, ${hour(o.clock)}`; }
  const calls = (w, t, o) => { const L = t.log || (t.log = { n: 0, back: [], again: 0 }); L.n++; t.air = { n: L.n, text: words(o, t.last), at: w.t, back: null, again: 0, ready: null, ask: o.do === 'out' && !(t.last && t.last.out) }; t.last = { ...o }; };
  // the tug repeats it
  const copy = (w, t) => { const a = t && t.air; if (!a || a.back !== null) return false; a.back = w.t; t.log.back.push(w.t - a.first || w.t - a.at); return true; };
  const waits = t => !!(t && t.air && t.air.back === null), asked = t => !!(t && t.air && t.air.ask && t.out && t.air.back !== null && t.air.ready === null && t.line && !t.line.off && !ton(t)), ready = (w, t) => { if (!asked(t)) return false; t.air.ready = w.t; return true; };
  const can = (t, o) => !!t && (o.do === 'fast' ? !t.line && t.mode !== 'come' : ['follow', 'work', 'go', 'out'].includes(o.do) && !!t.line && !t.line.off);
  const again = (w, t) => { t.air.first = t.air.first || t.air.at; t.air.at = w.t; t.air.again++; t.log.again++; };
  // a person as the pilot gives an order. A tug driven by the computer repeats it first and does it then
  function tell(w, t, o, order) { if (!can(t, o)) return; const same = key(o) === key(t.todo || heard(t)); if (same) { if (waits(t)) again(w, t); return; } calls(w, t, o); if (t.own) order(w, t, o); else t.todo = o; }
  const begin = w => { for (const t of w.tugs) if (!t.last) t.last = heard(t); }; // how it was before the first order
  function step(w, dt, order) { for (const t of w.tugs) { const a = t.air; if (t.todo) { if (t.own) { const o = t.todo; t.todo = null; order(w, t, o); t.last = heard(t); } else if (w.t - a.at > THINK) { const o = t.todo; t.todo = null; order(w, t, o); copy(w, t); t.last = heard(t); } }
      else if (w.human) t.last = heard(t); else { const o = heard(t); if (key(o) !== key(t.last)) { if (o.do === 'none' || o.do === 'go' && t.last.do === 'go') t.last = o; else calls(w, t, o); } }
      if (waits(t) && !t.todo) { if (!t.own) { if (w.t - t.air.at > THINK) copy(w, t); } else if (!w.human && w.t - t.air.at > WAIT) again(w, t); }
      // out in position: square to the way he wants, the line just carrying nothing, and lying still beside her
      if (!t.own && asked(t)) { t.lay = Math.abs((t.d || 0) - t.long) < 5 && t.line.free > t.long - 2 ? (t.lay || 0) + dt : 0; if (t.lay > 3) { t.lay = 0; ready(w, t); } } } }
  // how it went, in a sentence
  function sum(t) { const L = t && t.log; if (!L || !L.n) return ''; const b = [...L.back].sort((x, y) => x - y); return `You repeated ${L.back.length} of ${L.n} order${L.n === 1 ? '' : 's'}${b.length ? `, normally after ${Math.round(b[Math.floor(b.length / 2)])} s` : ''}.${L.again ? ` The pilot had to say it again ${L.again === 1 ? 'once' : L.again + ' times'}.` : ''}`; }
  const M = { THINK, WAIT, words, heard, begin, key, hour, ton, tell, step, copy, ready, waits, asked, can, sum }; if (typeof module !== 'undefined') module.exports = M; else window.RADIO = M;
})();
