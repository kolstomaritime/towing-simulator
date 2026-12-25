/* The tug's forward line as it lies: a light Dyneema line that floats (Kristian, 25 December 2026). Slack that does not hang in the air lies on the water, is left behind there, and trails aft along the tug. In to a propeller means weeks in dry dock.
   Only the shape. How hard the line pulls is worked out in ship_physics.js. Points joined by lengths that can only hold back, never push. In the air they fall, on the water they float and are held sideways by it, but slide easily along the line.
   Not in it: her wash, the current of water beside the ship, and the weight of the line on the ends */
(function () {
  'use strict';
  const N = 28, DRAW = 2.5, cl = (x, a, b) => Math.max(a, Math.min(b, x)), wide = x => x > 17.6 || x < -17.6 ? 0 : x > 6 ? 5.4 * Math.sqrt(Math.max(0, 1 - ((x - 6) / 11.6) ** 2)) : 5.4;
  function make(a, b) { const p = []; for (let i = 0; i <= N; i++) { const f = i / N; p.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, vx: 0, vy: 0, vz: 0 }); } return { p, wet: 0 }; }
  /* a: at the tug, b: on the ship, [x, y, z]. L: length. tug, ship: {X, Z, h}, half: the ship's half width at x, deck: her height above the water */
  function step(r, a, b, L, tug, ship, dt) {
    const p = r.p, seg = L / N, old = p.map(q => [q.x, q.y, q.z]), ct = Math.cos(tug.h), st = Math.sin(tug.h), cs = Math.cos(ship.h), ss = Math.sin(ship.h);
    for (let i = 1; i < N; i++) { const q = p[i], n = p[i + 1], m = p[i - 1]; if (q.y > .02) { q.vy -= 9.81 * dt; const k = Math.exp(-dt * .6); q.vx *= k; q.vy *= k; q.vz *= k; }
      else { const tx = n.x - m.x, tz = n.z - m.z, l = Math.hypot(tx, tz) || 1, al = (q.vx * tx + q.vz * tz) / l, cx = q.vx - al * tx / l, cz = q.vz - al * tz / l, e = Math.exp(-dt * .35), c = Math.exp(-dt * 7); q.vx = al * e * tx / l + cx * c; q.vz = al * e * tz / l + cz * c; q.vy = q.vy * Math.exp(-dt * 8) + (0 - q.y) * 12 * dt; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; }
    [p[0].x, p[0].y, p[0].z] = a; [p[N].x, p[N].y, p[N].z] = b;
    const pull = (u, v, wu, wv) => { const dx = v.x - u.x, dy = v.y - u.y, dz = v.z - u.z, d = Math.hypot(dx, dy, dz); if (d <= seg) return; const f = (d - seg) / d / (wu + wv); u.x += dx * f * wu; u.y += dy * f * wu; u.z += dz * f * wu; v.x -= dx * f * wv; v.y -= dy * f * wv; v.z -= dz * f * wv; };
    for (let k = 0; k < 10; k++) { for (let i = 0; i < N; i++) pull(p[i], p[i + 1], i ? 1 : 0, i < N - 1 ? 1 : 0); for (let i = N - 1; i >= 0; i--) pull(p[i], p[i + 1], i ? 1 : 0, i < N - 1 ? 1 : 0); }
    for (let i = 1; i < N; i++) { const q = p[i]; // not through the hulls
      if (q.y < 3) { const dx = q.x - tug.X, dz = q.z - tug.Z, x = dx * ct + dz * st, z = dz * ct - dx * st, w = wide(x); if (Math.abs(z) < w) { const m = (z < 0 ? -w : w) - z; q.x -= st * m; q.z += ct * m; } }
      if (q.y < ship.deck) { const dx = q.x - ship.X, dz = q.z - ship.Z, x = dx * cs + dz * ss, z = dz * cs - dx * ss, w = Math.abs(x) < ship.long ? ship.half(x) : 0; if (Math.abs(z) < w) { const m = (z < 0 ? -w : w) - z; q.x -= ss * m; q.z += cs * m; } } }
    r.wet = 0; for (let i = 1; i < N; i++) { const q = p[i]; q.vx = cl((q.x - old[i][0]) / dt, -15, 15); q.vy = cl((q.y - old[i][1]) / dt, -15, 15); q.vz = cl((q.z - old[i][2]) / dt, -15, 15); if (q.y < .3) r.wet += seg; } }
  /* the line on the water by a propeller that is turning: 0 port, 1 starboard, -1 none. near: metres from the closest point on the water to her thrusters */
  function caught(r, tug, power) { const ct = Math.cos(tug.h), st = Math.sin(tug.h); let hit = -1; r.near = 99; for (let i = 1; i < N; i++) { const q = r.p[i]; if (q.y > .3) continue; const dx = q.x - tug.X, dz = q.z - tug.Z, x = dx * ct + dz * st, z = dz * ct - dx * st, s = z < 0 ? 0 : 1, gap = Math.hypot(Math.max(0, Math.abs(x + 12.35) - 3), Math.max(0, Math.abs(z) - 5.4)); r.near = Math.min(r.near, gap); if (gap < DRAW && Math.abs(power[s]) > .05) hit = s; } return hit; }
  const M = { N, DRAW, make, step, caught }; if (typeof module !== 'undefined') module.exports = M; else window.ROPE = M;
})();
