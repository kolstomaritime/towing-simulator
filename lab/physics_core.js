(function () {
/* Checked starting point for a towing simulator's sea and wire. SI units, x forward, y up, z starboard, no graphics, no dependencies.
   Run `node known_answers.js` after any change. */
'use strict';
const G = 9.80665, RHO = 1025;
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---- sea ---- */
// Torsethaugen & Haver 2004 (simplified two-peak). fetch: 6.6 open sea, 5.3 short fetch. Returns S(f) in m2/Hz and the two parts.
function torsethaugen(hs, tp, af = 6.6) {
  const tpf = af * Math.cbrt(hs), c01 = x => Math.max(0, Math.min(1, x)); let r, h1, h2, t2, g1;
  if (tp <= tpf) { const e = c01((tpf - tp) / (tpf - 2 * Math.sqrt(hs))); r = .7 + .3 * Math.exp(-((e / .5) ** 2)); h1 = r * hs; h2 = Math.sqrt(1 - r * r) * hs; t2 = tpf + 2; g1 = Math.max(1, 35 * (2 * Math.PI * h1 / (G * tp * tp)) ** (6 / 7)); }
  else { const e = c01((tp - tpf) / (25 - tpf)); r = .6 + .4 * Math.exp(-((e / .3) ** 2)); h1 = r * hs; h2 = Math.sqrt(1 - r * r) * hs; t2 = tpf; g1 = Math.max(1, 35 * (2 * Math.PI * hs / (G * tpf * tpf)) ** (6 / 7) * (1 + 6 * e)); }
  const part = (h, t, gam) => { const A = gam > 1 ? (1 + 1.1 * Math.log(gam) ** 1.19) / gam : 1; return f => { if (f <= 0 || h <= 0) return 0; const n = f * t, s = n < 1 ? .07 : .09; return h * h * t / 16 * 3.26 * A * n ** -4 * Math.exp(-(n ** -4)) * gam ** Math.exp(-((n - 1) ** 2) / (2 * s * s)); }; };
  const a = part(h1, tp, g1), b = part(h2, t2, 1); return { S: f => a(f) + b(f), parts: [{ hs: h1, tp, gamma: g1, S: a }, { hs: h2, tp: t2, gamma: 1, S: b }], windDominated: tp <= tpf };
}
// single-peak JONSWAP for fjords and short fetch, as one part for components(). Without gamma, DNV's default from steepness is used
function jonswap(hs, tp, gamma) { const q = tp / Math.sqrt(hs), g = gamma || (q <= 3.6 ? 5 : q >= 5 ? 1 : Math.exp(5.75 - 1.15 * q)), raw = f => { if (f <= 0) return 0; const n = f * tp, s = n <= 1 ? .07 : .09; return n ** -5 * Math.exp(-1.25 * n ** -4) * g ** Math.exp(-((n - 1) ** 2) / (2 * s * s)); }; let m = 0; const df = .002 / tp; for (let f = df / 2; f < 12 / tp; f += df) m += raw(f) * df; const k = hs * hs / 16 / m; return { hs, tp, gamma: g, S: f => k * raw(f) }; }
// what a hull of draught T feels: each wave weakened with depth. Then use height() on this list
const feltSea = (sea, T) => sea.map(c => ({ ...c, a: c.a * Math.exp(-c.k * T) }));
const wavenumber = (w, depth) => { let k = w * w / G; if (!depth) return k; for (let i = 0; i < 30; i++) { const t = Math.tanh(k * depth), f = G * k * t - w * w, d = G * t + G * k * depth * (1 - t * t); k -= f / d; } return k; };
// n waves of equal energy from one spectrum part, random frequency inside each slice, direction from cos^2s(theta/2)
// minLength: waves shorter than this are left out of the physics (their energy is dropped, 2-8 %)
function components(part, n, { seed = 1, dir = 0, s = 6, depth = 0, minLength = 0 } = {}) {
  const r = rng(seed), N = 4000, f0 = .4 / part.tp, f1 = 5 / part.tp, df = (f1 - f0) / N, cdf = [0]; for (let i = 0; i < N; i++) cdf.push(cdf[i] + part.S(f0 + (i + .5) * df) * df);
  const m0 = cdf[N], a = Math.sqrt(2 * m0 / n), out = []; let j = 0;
  for (let i = 0; i < n; i++) { const want = (i + r()) / n * m0; j = 0; while (j < N - 1 && cdf[j + 1] < want) j++; const f = f0 + (j + (want - cdf[j]) / (cdf[j + 1] - cdf[j])) * df, w = 2 * Math.PI * f; let th; do th = (r() * 2 - 1) * Math.PI; while (r() > Math.cos(th / 2) ** (2 * s)); const k = wavenumber(w, depth); out.push({ a, w, k, dx: Math.cos(dir + th), dz: Math.sin(dir + th), ph: r() * 2 * Math.PI, h: depth ? 1 / Math.tanh(k * depth) : 1 }); }
  return out.filter(c => 2 * Math.PI / c.k >= minLength);
}
// surface height above the fixed point (x,z): crests move sideways, so search back for the water that is here now (2-3 rounds)
function height(sea, x, z, t, rounds = 3) { let X = x, Z = z, y = 0; for (let i = 0; i <= rounds; i++) { let sx = 0, sz = 0; y = 0; for (const c of sea) { const p = c.k * (c.dx * X + c.dz * Z) - c.w * t + c.ph, sn = Math.sin(p); y += c.a * Math.cos(p); sx -= c.a * c.h * c.dx * sn; sz -= c.a * c.h * c.dz * sn; } X = x - sx; Z = z - sz; } return y; }

/* ---- hanging wire, exact ---- */
const catenary = (H, L, w, EA) => { const V = w * L / 2, q = V / H; return { span: 2 * (H * V / (w * EA) + H / w * Math.asinh(q)), sag: H / w * (Math.sqrt(1 + q * q) - 1) + V * V / (2 * EA * w), end: Math.hypot(H, V) }; };

/* ---- moving wire: masses joined by springs that only pull, whole line solved in one go each step (backward Euler).
   2D here (x along, y up); the same method works in 3D with 3x3 blocks. ---- */
class Wire {
  constructor({ L = 600, n = 40, m = 11.1, w = 94.64, EA = 1.3e8, d = .052, Cd = 1.6, Ct = .02, BA = 0, H = 3e5 } = {}) {
    Object.assign(this, { L, n, m, w, EA, d, Cd, Ct, BA, l: L / n }); this.ma = RHO * Math.PI * d * d / 4;
    this.x = new Float64Array(n + 1); this.y = new Float64Array(n + 1); this.u = new Float64Array(n + 1); this.v = new Float64Array(n + 1); this.T = new Float64Array(n);
    const V0 = -w * L / 2; for (let i = 0; i <= n; i++) { const s = i * this.l, V = V0 + w * s; this.x[i] = H * s / EA + H / w * (Math.asinh(V / H) - Math.asinh(V0 / H)); this.y[i] = (V * V - V0 * V0) / (2 * w * EA) + (Math.hypot(H, V) - Math.hypot(H, V0)) / w; }
    this.D = new Float64Array(4 * (n + 1)); this.O = new Float64Array(4 * n); this.r = new Float64Array(2 * (n + 1));
  }
  // ends: {x,y,u,v} position and velocity that each end must have after the step
  step(h, A, B) {
    const { n, l, x, y, u, v, T, D, O, r, EA, BA } = this; D.fill(0); O.fill(0); r.fill(0);
    for (let i = 1; i < n; i++) { const M = (this.m + this.ma) * l; D[4 * i] = D[4 * i + 3] = M; r[2 * i + 1] -= h * this.w * l;
      const tx = x[i + 1] - x[i - 1], ty = y[i + 1] - y[i - 1], q = 1 / Math.hypot(tx, ty), cx = tx * q, cy = ty * q, ut = u[i] * cx + v[i] * cy, nx = u[i] - ut * cx, ny = v[i] - ut * cy; // drag, taken implicitly
      const kn = .5 * RHO * this.Cd * this.d * l * Math.hypot(nx, ny), kt = .5 * RHO * this.Ct * Math.PI * this.d * l * Math.abs(ut), a = kn + (kt - kn) * cx * cx, b = (kt - kn) * cx * cy, c = kn + (kt - kn) * cy * cy;
      r[2 * i] -= h * (a * u[i] + b * v[i]); r[2 * i + 1] -= h * (b * u[i] + c * v[i]); D[4 * i] += h * a; D[4 * i + 1] += h * b; D[4 * i + 2] += h * b; D[4 * i + 3] += h * c; }
    for (let i = 0; i < n; i++) { const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], q = Math.hypot(dx, dy), cx = dx / q, cy = dy / q, du = u[i + 1] - u[i], dv = v[i + 1] - v[i], rate = du * cx + dv * cy, t = Math.max(0, EA * (q / l - 1) + BA * rate / l); T[i] = t;
      const ka = t > 0 ? EA / l : 0, ca = t > 0 ? BA / l : 0, kg = t / q, s = h * ca + h * h * ka, g = h * h * kg, a = s * cx * cx + g * cy * cy, b = (s - g) * cx * cy, c = s * cy * cy + g * cx * cx; // slack: no stiffness
      const Ku = ka * rate * cx + kg * (du - rate * cx), Kv = ka * rate * cy + kg * (dv - rate * cy), fx = h * (t * cx + h * Ku), fy = h * (t * cy + h * Kv);
      r[2 * i] += fx; r[2 * i + 1] += fy; r[2 * i + 2] -= fx; r[2 * i + 3] -= fy; for (const j of [4 * i, 4 * i + 4]) { D[j] += a; D[j + 1] += b; D[j + 2] += b; D[j + 3] += c; } O[4 * i] = -a; O[4 * i + 1] = O[4 * i + 2] = -b; O[4 * i + 3] = -c; }
    for (const [i, E] of [[0, A], [n, B]]) { D[4 * i] = D[4 * i + 3] = 1e30; D[4 * i + 1] = D[4 * i + 2] = 0; r[2 * i] = 1e30 * (E.u - u[i]); r[2 * i + 1] = 1e30 * (E.v - v[i]); }
    for (let i = 0; i < n; i++) { // eliminate downwards, 2x2 blocks
      const a = D[4 * i], b = D[4 * i + 1], c = D[4 * i + 2], d = D[4 * i + 3], q = 1 / (a * d - b * c), o0 = O[4 * i], o1 = O[4 * i + 1], o2 = O[4 * i + 2], o3 = O[4 * i + 3], m0 = (o0 * d - o1 * c) * q, m1 = (o1 * a - o0 * b) * q, m2 = (o2 * d - o3 * c) * q, m3 = (o3 * a - o2 * b) * q, j = 4 * i + 4;
      D[j] -= m0 * o0 + m1 * o2; D[j + 1] -= m0 * o1 + m1 * o3; D[j + 2] -= m2 * o0 + m3 * o2; D[j + 3] -= m2 * o1 + m3 * o3; r[2 * i + 2] -= m0 * r[2 * i] + m1 * r[2 * i + 1]; r[2 * i + 3] -= m2 * r[2 * i] + m3 * r[2 * i + 1]; }
    let px = 0, py = 0; for (let i = n; i >= 0; i--) { let a0 = r[2 * i], a1 = r[2 * i + 1]; if (i < n) { a0 -= O[4 * i] * px + O[4 * i + 1] * py; a1 -= O[4 * i + 2] * px + O[4 * i + 3] * py; } const a = D[4 * i], b = D[4 * i + 1], c = D[4 * i + 2], d = D[4 * i + 3], q = 1 / (a * d - b * c); px = (a0 * d - a1 * b) * q; py = (a1 * a - a0 * c) * q; u[i] += px; v[i] += py; x[i] += h * u[i]; y[i] += h * v[i]; }
    for (const [i, E] of [[0, A], [n, B]]) { x[i] = E.x; y[i] = E.y; u[i] = E.u; v[i] = E.v; }
  }
}
const PHYS = { G, RHO, rng, torsethaugen, jonswap, feltSea, wavenumber, components, height, catenary, Wire };
if (typeof module !== 'undefined') module.exports = PHYS; else window.PHYS = PHYS;
})();
