/* Game controller as two thruster handles (Kristian's layout): stick = direction, shoulder buttons = pitch up and down.
   Nothing springs back: direction and pitch stay where they were left. No graphics, so it can be tested alone. */
(function () {
  'use strict';
  const RATE = .45, AIM = .6; // pitch per second while held (0 to full in about 2 s); how far the stick must be pushed to count
  const make = () => ({ stop: [0, 0], was: {}, bow: 0 });
  // one common picture of a controller, also for browsers that do not know the PlayStation layout
  function look(g) {
    const b = i => { const q = g.buttons[i]; return q ? Math.max(q.value || 0, q.pressed ? 1 : 0) : 0; }, a = i => g.axes[i] || 0, std = g.mapping === 'standard', hat = std ? 9 : g.axes[9] === undefined ? 9 : g.axes[9];
    return { sticks: [[a(0), a(1)], std ? [a(2), a(3)] : [a(2), a(5)]], up: [b(4), b(5)], down: [b(6), b(7)],
      sticksIn: std ? Math.min(b(10), b(11)) : Math.min(b(10), b(11)), left: std ? b(14) : +(hat > .5 && hat < .95), right: std ? b(15) : +(hat > -.6 && hat < -.2),
      upd: std ? b(12) : 0, dnd: std ? b(13) : 0, cross: b(std ? 0 : 1), circle: b(std ? 1 : 2), square: b(std ? 2 : 0), triangle: b(3), options: b(9), share: b(8) };
  }
  /* st: from make(). c: the handles now {port:{a,f}, stbd:{a,f}, bow}. way: 1 facing forward, -1 facing aft.
     lo: 0 for handles that cannot push backwards. Pressing both sticks in at once is a button of its own (sticksIn). Returns {c, used, press}: new handles, whether he touched anything that steers, and which buttons were just pressed */
  function read(st, g, c, way, dt, lo = -1) {
    const q = look(g), n = { ...c, port: { ...c.port }, stbd: { ...c.stbd } }, press = {}; let used = false;
    for (const i of [0, 1]) {
      const h = n[(i === 0) === (way > 0) ? 'port' : 'stbd'], [x, y] = q.sticks[i];
      if (Math.hypot(x, y) > AIM) { h.a = Math.atan2(x * way, -y * way); used = true; }
      const v = (q.up[i] > .1 ? q.up[i] : 0) - (q.down[i] > .1 ? q.down[i] : 0);
      if (!v) st.stop[i] = 0;
      else { used = true; if (!st.stop[i]) { const f = Math.max(lo, Math.min(1, h.f + v * RATE * dt)); if (h.f * f < 0 || (f === 0 && h.f)) { h.f = 0; st.stop[i] = 1; } else h.f = f; } } // stops at neutral until the button is let go
    }
    const t = (q.right - q.left) * way; if (t || st.bow) { used = true; const d = dt / .8; st.bow += Math.max(-d, Math.min(d, t - st.bow)); if (Math.abs(st.bow) < 1e-6) st.bow = 0; n.bow = st.bow; }
    for (const k of ['cross', 'circle', 'square', 'triangle', 'options', 'share', 'sticksIn']) { const on = q[k] > .5; press[k] = on && !st.was[k]; st.was[k] = on; }
    if (press.cross) { n.port.f = n.stbd.f = n.bow = st.bow = 0; st.stop = [1, 1]; used = true; }
    return { c: n, used, press, reel: q.dnd - q.upd };
  }
  const P = { make, read, look };
  if (typeof module !== 'undefined') module.exports = P; else window.PAD = P;
})();
