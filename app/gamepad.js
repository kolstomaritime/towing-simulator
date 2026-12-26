/* Game controller as two thruster handles (Kristian's layout): stick = direction, shoulder buttons = pitch up and down.
   Nothing springs back: direction and pitch stay where they were left. No graphics, so it can be tested alone. */
(function () {
  'use strict';
  const RATE = .45, AIM = .6; // pitch per second while held (0 to full in about 2 s); how far the stick must be pushed to count
  /* Notches, as on the real levers (Kristian, 26 December 2026): the handle falls into place at 0, 90, 180 and 270 degrees and takes a little force to get out again, so the hand knows that the thruster is exactly there.
     Goes in within IN of the mark, and stays until it is pushed OUT past it. The marks and widths are ours: he has not measured his own */
  const Q90 = Math.PI / 2, IN = 4 * Math.PI / 180, OUT = 8 * Math.PI / 180, TWO = .3; // TWO: two taps on a shoulder button within this many seconds is pitch to 0
  const mark = a => Math.round(a / Q90) * Q90, off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), inNotch = a => off(a, mark(a)) < 1e-4;
  function notch(now, want) { if (inNotch(now) && off(want, now) < OUT) return now; const m = mark(want); return off(want, m) < IN ? Math.atan2(Math.sin(m), Math.cos(m)) : want; }
  const make = () => ({ stop: [0, 0], was: {}, bow: 0, t: 0, held: [0, 0], tap: [-9, -9] });
  // a short knock in the hands. strong: falling into a notch. Does nothing on a controller or computer that cannot
  function knock(g, strong) { try { const v = g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { startDelay: 0, duration: strong ? 45 : 25, strongMagnitude: strong ? .5 : 0, weakMagnitude: strong ? .8 : .35 }).catch(() => {}); } catch (e) { /* no knock, everything else works */ } }
  // one common picture of a controller, also for browsers that do not know the PlayStation layout
  function look(g) {
    const b = i => { const q = g.buttons[i]; return q ? Math.max(q.value || 0, q.pressed ? 1 : 0) : 0; }, a = i => g.axes[i] || 0, std = g.mapping === 'standard', hat = std ? 9 : g.axes[9] === undefined ? 9 : g.axes[9];
    return { sticks: [[a(0), a(1)], std ? [a(2), a(3)] : [a(2), a(5)]], up: [b(4), b(5)], down: [b(6), b(7)],
      sticksIn: std ? Math.min(b(10), b(11)) : Math.min(b(10), b(11)), left: std ? b(14) : +(hat > .5 && hat < .95), right: std ? b(15) : +(hat > -.6 && hat < -.2),
      upd: std ? b(12) : 0, dnd: std ? b(13) : 0, cross: b(std ? 0 : 1), circle: b(std ? 1 : 2), square: b(std ? 2 : 0), triangle: b(3), options: b(9), share: b(8) };
  }
  /* st: from make(). c: the handles now {port:{a,f}, stbd:{a,f}, bow}. way: 1 facing forward, -1 facing aft.
     lo: 0 for handles that cannot push backwards. Pressing both sticks in at once is a button of its own (sticksIn). Two quick taps on a shoulder button set the pitch on that handle to 0.
     Returns {c, used, press, click}: new handles, whether he touched anything that steers, which buttons were just pressed, and 2 when a handle fell into a notch, 1 when it came out of one */
  function read(st, g, c, way, dt, lo = -1) {
    const q = look(g), n = { ...c, port: { ...c.port }, stbd: { ...c.stbd } }, press = {}; let used = false, click = 0; st.t += dt;
    for (const i of [0, 1]) {
      const h = n[(i === 0) === (way > 0) ? 'port' : 'stbd'], [x, y] = q.sticks[i];
      if (Math.hypot(x, y) > AIM) { const a = notch(h.a, Math.atan2(x * way, -y * way)), was = inNotch(h.a), is = inNotch(a); if (is && (!was || off(a, h.a) > .1)) click = 2; else if (was && !is) click = Math.max(click, 1); h.a = a; used = true; }
      const v = (q.up[i] > .1 ? q.up[i] : 0) - (q.down[i] > .1 ? q.down[i] : 0);
      const down = Math.max(q.up[i], q.down[i]) > (st.held[i] ? .15 : .35); if (down && !st.held[i]) { if (st.t - st.tap[i] < TWO) { if (h.f) click = 2; h.f = 0; st.stop[i] = 1; used = true; st.tap[i] = -9; } else st.tap[i] = st.t; } st.held[i] = down;
      if (!v) st.stop[i] = 0;
      else { used = true; if (!st.stop[i]) { const f = Math.max(lo, Math.min(1, h.f + v * RATE * dt)); if (h.f * f < 0 || (f === 0 && h.f)) { h.f = 0; st.stop[i] = 1; click = 2; } else { if (!h.f && f) click = Math.max(click, 1); h.f = f; } } } // stops at neutral until the button is let go
    }
    const t = (q.right - q.left) * way; if (t || st.bow) { used = true; const d = dt / .8; st.bow += Math.max(-d, Math.min(d, t - st.bow)); if (Math.abs(st.bow) < 1e-6) st.bow = 0; n.bow = st.bow; }
    for (const k of ['cross', 'circle', 'square', 'triangle', 'options', 'share', 'sticksIn']) { const on = q[k] > .5; press[k] = on && !st.was[k]; st.was[k] = on; }
    if (press.cross) { n.port.f = n.stbd.f = n.bow = st.bow = 0; st.stop = [1, 1]; used = true; }
    return { c: n, used, press, click, reel: q.dnd - q.upd };
  }
  const P = { make, read, look, notch, inNotch, knock };
  if (typeof module !== 'undefined') module.exports = P; else window.PAD = P;
})();
