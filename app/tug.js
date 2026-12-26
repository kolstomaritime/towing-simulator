/* VB Florø in 3D. Metres. +x forward, +z starboard, y=0 is the waterline, x=0 is midships (17.55 m from the stern).
   MEASURED (spec sheet): length 35.1, breadth 10.8, draft 4.6, air draft 21.
   READ FROM PHOTOS (side view scaled to 35.1 m, about +-0.3 m): everything above water, distances m(..) from the stern.
   GUESSED: the whole underwater shape, thruster positions, widths of the houses to about half a metre. */
(function () {
  const T = THREE, L = 35.1, MID = L / 2, V = (x, y, z) => new T.Vector3(x, y, z), m = d => d - MID;
  function curve(t) { // smooth line through a table without overshooting
    const n = t.length, d = [], s = []; for (let i = 0; i < n - 1; i++) d.push((t[i + 1][1] - t[i][1]) / (t[i + 1][0] - t[i][0]));
    s[0] = d[0]; s[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) s[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return x => { if (x <= t[0][0]) return t[0][1]; if (x >= t[n - 1][0]) return t[n - 1][1]; let i = 0; while (x > t[i + 1][0]) i++; const h = t[i + 1][0] - t[i][0], u = (x - t[i][0]) / h, a = u * u, b = a * u;
      return (2 * b - 3 * a + 1) * t[i][1] + (b - 2 * a + u) * h * s[i] + (3 * a - 2 * b) * t[i + 1][1] + (b - a) * h * s[i + 1]; }; }
  /* hull tables: [metres from stern, value] */
  const TOP = curve([[0, .95], [1.2, 1.4], [3, 1.6], [13, 1.66], [13.6, 1.75], [15, 3.62], [15.6, 3.66], [19.9, 3.7], [21, 4.85], [25, 4.95], [34, 5.5], [35.1, 5.42]]);
  const DECK = curve([[0, 3.2], [.6, 4.0], [2, 4.7], [5, 5.2], [9, 5.4], [25, 5.4], [29, 4.95], [32, 3.85], [34, 2.35], [34.8, 1.2], [35.1, 0]]);
  const WATER = curve([[0, 2.9], [2, 4.4], [6, 5.1], [10, 5.3], [21, 5.3], [26, 4.6], [30, 2.95], [33, 1.2], [35.1, 0]]);
  const KEEL = curve([[0, -.55], [3, -1.1], [9, -2.7], [14, -3.3], [31, -3.3], [35.1, -3.0]]);
  const STEM = curve([[-3.3, 30.6], [-1.5, 32.6], [0, 33.4], [3.2, 34.85], [4.2, 35.1], [6, 35.1]]);
  const place = (d, y) => d < 22 ? d : 22 + (d - 22) * (STEM(y) - 22) / (L - 22);
  const half = (d, y) => { const t = Math.max(0, Math.min(1, y / 3.4)), f = t * t * (3 - 2 * t), w = WATER(d) + (DECK(d) - WATER(d)) * (d < 14 ? Math.min(1, Math.max(0, y) / 1.2) : f); if (y >= 0) return w; const q = Math.min(1, y / KEEL(d)); return w * Math.pow(Math.max(0, 1 - Math.pow(q, 3.2)), .5); };
  const st = []; { const add = (a, b, n) => { for (let i = 0; i < n; i++) st.push(a + (b - a) * i / n); }; add(0, 3, 8); add(3, 13, 10); add(13, 16, 12); add(16, 19.8, 4); add(19.8, 21.2, 7); add(21.2, 30, 14); add(30, 35.1, 22); st.push(35.1); }

  const mat = (color, roughness = .6, metalness = 0, extra) => new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide, ...extra });
  function skin(y0, y1, ny) { const p = [], ix = []; for (const s of [1, -1]) { const o = p.length / 3; for (const d of st) for (let j = 0; j <= ny; j++) { const a = y0(d), b = y1(d), y = a + (b - a) * j / ny; p.push(m(place(d, y)), y, half(d, y) * s); }
      for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < ny; j++) { const a = o + i * (ny + 1) + j, b = a + ny + 1; s > 0 ? ix.push(a, b, a + 1, b, b + 1, a + 1) : ix.push(a, a + 1, b, b, a + 1, b + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
  function deck(a, b, y, inset) { const p = [], ix = []; let n = 0; for (let i = 0; i <= 50; i++) { const d = a + (b - a) * i / 50, w = Math.max(0, half(d, y) - inset), x = m(place(d, y)) - (d > 34 ? inset : 0); p.push(x, y, w, x, y, -w); if (i) ix.push(n - 2, n, n - 1, n - 1, n, n + 1); n += 2; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }

  function batch(group) { const by = new Map(), o = {
      add(mt, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(1, 1, 1))); by.has(mt) ? by.get(mt).push(g) : by.set(mt, [g]); return o; },
      box: (mt, w, h, d, x, y, z, rx, ry, rz) => o.add(mt, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz),
      cyl: (mt, r, h, x, y, z, rx, ry, rz, n = 16) => o.add(mt, new T.CylinderGeometry(r, r, h, n), x, y, z, rx, ry, rz),
      rod(mt, a, b, r, n = 6) { a = V(...a); b = V(...b); const d = V().subVectors(b, a), g = new T.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return o.add(mt, g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); },
      tube: (mt, pts, r, n = 6) => o.add(mt, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V(...q))), pts.length * 4, r, n)),
      // a block with four different corners at top and bottom: [x aft, x fwd, half width] below and above
      wedge(mt, y0, b, y1, t, z0 = 0) { const c = (q, y) => [[q[0], y, q[2] + z0], [q[1], y, (q[3] ?? q[2]) + z0], [q[1], y, -(q[3] ?? q[2]) + z0], [q[0], y, -q[2] + z0]], B = c(b, y0), U = c(t, y1), p = [], f = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 4; i++) f(B[i], B[(i + 1) % 4], U[(i + 1) % 4], U[i]); f(...U); f(...B.slice().reverse()); return o.poly(mt, p); },
      poly(mt, p) { for (let i = 0; i < p.length; i += 9) { // turn faces that look down so they look up, or shadows speckle
          const ny = (p[i + 5] - p[i + 2]) * (p[i + 6] - p[i]) - (p[i + 3] - p[i]) * (p[i + 8] - p[i + 2]), k = Math.abs(ny) > 1e-3 && ny < 0 && p[i + 1] > .5; if (k) for (let j = 0; j < 3; j++) [p[i + 3 + j], p[i + 6 + j]] = [p[i + 6 + j], p[i + 3 + j]]; }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return o.add(mt, g); },
      rail(mt, pts, y, h = 1) { for (let i = 0; i < pts.length - 1; i++) { const [a, c] = pts[i], [b, d] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(b - a, d - c) / 1.3)); for (const k of [.5, 1]) o.rod(mt, [a, y + h * k, c], [b, y + h * k, d], .024, 5); for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n, z = c + (d - c) * k / n; o.rod(mt, [x, y, z], [x, y + h, z], .024, 5); } } return o; },
      done() { for (const [mt, l] of by) { let n = 0; l.forEach(g => n += g.attributes.position.array.length); const p = new Float32Array(n), q = new Float32Array(n); let i = 0; for (const g of l) { p.set(g.attributes.position.array, i); q.set(g.attributes.normal.array, i); i += g.attributes.position.array.length; g.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); const M = new T.Mesh(g, mt); M.castShadow = M.receiveShadow = true; group.add(M); } } }; return o; }

  function text(lines, h, color = '#eef0ee') { const c = document.createElement('canvas'), k = 128; c.height = k * lines.length; const x = c.getContext('2d'), F = i => `700 ${i ? 74 : 112}px Arial, sans-serif`; let w = 0; lines.forEach((s, i) => { x.font = F(i); w = Math.max(w, x.measureText(s).width); }); c.width = Math.ceil(w) + 8; lines.forEach((s, i) => { x.font = F(i); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, c.width / 2, k * (i + .5) - (i ? 22 : 0)); });
    const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 4; return { mat: new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .6 }), w: h * lines.length * c.width / c.height, h: h * lines.length }; }

  window.TUG3D = { mat, batch, text, curve, V }; // the tools, also used for the rest of the fleet (app/fleet3d.js)
  /* kinn: an old way in, no longer used: she has her own shape in app/fleet3d.js */
  window.buildFloro = function (kinn) {
    const g = new T.Group(); g.name = kinn ? 'VB Kinn' : 'VB Florø';
    const navyFlat = mat(0x1a2740, 1), navy = mat(0x1a2740, .68), boot = mat(0x7d2a20, .75), black = mat(0x15171a, .85), cream = mat(0xe9e6d8, .5), red = mat(0xc8202a, .45), green = mat(0x35893f, .8), wood = mat(0x8a7a66, .95), steel = mat(0x5c6266, .45, .5), rust = mat(0x9a4f22, .85), glass = mat(0x2a3b44, .12, .2), yellow = mat(0xe7c21c, .55), blue = mat(0x1f5fa8, .8), orange = mat(0xdc4f1c, .6), rope = mat(0xb9a268, .95), white = mat(0xf3f3ef, .5), dark = mat(0x23272b, .6, .3), tarp = mat(0x2a6fb5, .9), lampM = mat(0xffffff, .3);
    const put = (geo, mt) => { const M = new T.Mesh(geo, mt); M.castShadow = M.receiveShadow = true; g.add(M); return M; };
    put(skin(d => KEEL(d), () => .12, 12), boot); put(skin(() => .12, d => TOP(d), 14), navy);
    put(deck(.2, 14, .62, .08), green); put(deck(13.3, L, 3.56, .06), green);
    const b = batch(g);
    // aft deck: planks inside a green margin, roller, bitts, tow rails, freeing ports
    for (let i = 0; i < 19; i++) b.box(wood, 8.3, .05, .33, m(8.4), .66, -3.42 + i * .38);
    b.cyl(rust, .48, 3.1, m(.42), .5, 0, Math.PI / 2, 0, 0, 28); b.box(navy, .12, 1.3, 6, m(.05), -.12, 0);
    b.box(black, 3.2, .07, 3.1, m(2.45), .66, 0);                                  // black plate in the working area
    for (const s of [1, -1]) { // bulwark slopes down and in to the roller
      const A = [m(.02), .92, s * 1.56], B = [m(.02), .98, s * 3.2], C = [m(1.5), 1.46, s * 4.45], D = [m(1.35), 1.02, s * 1.62], E = [m(1.75), 1.12, s * 3.3], dn = q => [q[0], .1, q[2]], quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
      b.poly(navyFlat, [...A, ...B, ...E, ...A, ...E, ...D, ...B, ...C, ...E, ...quad(A, B, dn(B), dn(A)), ...quad(A, D, dn(D), dn(A)), ...quad(D, E, dn(E), dn(D)), ...quad(E, C, dn(C), dn(E))]);
      b.box(black, .35, .7, 1.0, m(-.02), .35, s * 2.8);
      b.cyl(yellow, .3, .42, m(2.5), .85, s * 2.75).cyl(black, .24, .3, m(2.5), 1.2, s * 2.75).cyl(black, .3, .06, m(2.5), 1.36, s * 2.75); // capstans
      for (const x of [4.2, 5.0]) { const w = half(x, 1.1); b.cyl(navy, .14, .6, m(x), 1.12, s * (w - .3), Math.PI / 2).cyl(yellow, .17, .05, m(x), 1.12, s * (w - .62), Math.PI / 2); }
      b.tube(black, [[m(5.6), .7, s * 4.1], [m(5.7), 1.6, s * 4.1], [m(6.4), 1.9, s * 4.1], [m(9), 2.0, s * 4.1], [m(11.6), 2.05, s * 4.1], [m(12.3), 2.9, s * 4.25], [m(13.2), 3.15, s * 4.3]], .13, 8); for (const x of [7, 9, 11]) b.rod(black, [m(x), .65, s * 4.1], [m(x), 1.95, s * 4.1], .08);
      for (let i = 0; i < 9; i++) b.box(green, .55, .16, .06, m(6.2 + i * .78), .83, s * (half(6.2 + i * .78, .83) + .01)); }
    for (const s of [1, -1]) b.cyl(rust, .23, 1.1, m(2.2), 1.22, s * .64, 0, 0, 0, 20).box(yellow, .36, .1, .92, m(2.2), 1.82, s * .465).cyl(yellow, .24, .1, m(2.2), 1.82, s * .7, 0, 0, 0, 18); // towing pins, raised, tops closed over the wire
    b.cyl(yellow, .24, .04, m(3.4), .71, 0, 0, 0, 0, 20);                            // shark jaw, lowered flush with the deck (confirmed by the owner)
    for (const z of [-2.55, 2.55]) b.box(green, 8.1, .03, .12, m(8.4), .69, z); for (const x of [6.7, 9.2, 11.5]) b.box(green, .12, .03, 7.1, m(x), .69, 0);
    b.box(yellow, .9, .7, .8, m(6.6), 1.0, -4.55);
    // house on the main deck: door, and the yellow port the tow wire comes out of (on the centreline, confirmed by the owner)
    b.wedge(cream, .62, [m(13.4), m(16.5), 4.35], 3.52, [m(13.4), m(16.5), 4.35]); b.box(cream, 1.2, .16, 9.6, m(13.5), 3.5, 0).box(white, .07, 1.95, 2.9, m(13.36), 1.75, -2.45).box(dark, .1, .05, 2.9, m(13.33), 1.75, -2.45);
    b.box(yellow, .1, 1.15, 1.55, m(13.35), 2.45, 0).box(black, .12, .8, 1.15, m(13.33), 2.45, 0); b.box(dark, .1, 1.9, .9, m(13.35), 1.65, 2.9).cyl(steel, .5, 1.0, m(12.7), 1.25, 3.2, Math.PI / 2).cyl(black, .62, .08, m(12.7), 1.25, 2.7, Math.PI / 2).cyl(black, .62, .08, m(12.7), 1.25, 3.7, Math.PI / 2);
    // fenders: heavy tube round the bow, blocks under it, strakes and slanting bars along the sides
    for (const s of [1, -1]) { const E = (d, y, o) => [m(place(d, y)) + (d > 34.6 ? o : 0), y, s * (half(d, y) + o)], along = (a, c, y, o) => Array.from({ length: 22 }, (_, i) => { const d = a + (c - a) * i / 21; return E(d, typeof y === 'function' ? y(d) : y, o); });
      b.tube(black, along(21.6, L, d => 4.1 + .32 * (d - 21.6) / 13.5, .2), .3, 10); b.tube(black, along(28.5, L, 3.55, .16), .38, 8); b.tube(black, along(31, L, 2.95, .12), .32, 8);
      b.tube(black, along(15, 28.5, 3.52, .06), .13); b.tube(black, along(14, 27, .75, .06), .13); b.tube(black, along(.4, 14, .42, .08), .2);
      for (const x of [14.7, 19.2, 23.6]) b.tube(black, [0, .25, .5, .75, 1].map(f => E(x + f * 1.9, .75 + f * 2.75, .05)), .14); for (const x of [17.3, 21.9]) b.tube(black, [0, .5, 1].map(f => E(x + f * .02, .75 + f * 2.75, .03)), .07);
      for (let i = 0; i < 9; i++) { const d = 22.5 + i * 1.35, y = 4.1 + .32 * (d - 21.6) / 13.5, q = E(d, y, .2); b.add(steel, new T.TorusGeometry(.315, .03, 5, 14), q[0], q[1], q[2], 0, Math.PI / 2 + s * (d > 27 ? (d - 27) * .11 : 0)); }
      b.rod(black, E(25, 5.0, 0), E(34, 5.52, 0), .06); }
    b.box(black, .7, 1.5, 2.6, m(34.85), 3.45, 0);
    // upper deck: long house, wheelhouse with windows leaning out, funnels with a beam between them
    b.wedge(cream, 3.56, [m(17.6), m(27.3), 3.5, 2.9], 6.3, [m(17.6), m(27.1), 3.5, 2.8]); b.box(green, 9.9, .06, 7.2, m(22.3), 6.33, 0);
    b.wedge(cream, 6.3, [m(20.3), m(24.2), 1.95, 1.45], 7.65, [m(20.2), m(24.3), 2.05, 1.5]); b.wedge(glass, 7.65, [m(20.15), m(24.25), 2.02, 1.45], 9.6, [m(19.4), m(24.95), 2.45, 1.75]); b.wedge(cream, 9.6, [m(19.3), m(25.1), 2.5, 1.8], 10.0, [m(19.2), m(25.1), 2.55, 1.85]); b.wedge(cream, 10.0, [m(19.2), m(25.1), 2.55, 1.85], 10.35, [m(19.0), m(24.3), 2.4, 1.6]);
    { const lo = f => [m(20.15 + 4.1 * f), 7.6, 2.05 - .57 * f], hi = f => [m(19.4 + 5.58 * f), 9.65, 2.48 - .7 * f]; // window posts
      for (const s of [1, -1]) for (const f of [0, .24, .42, .56, .78, 1]) { const a = lo(f), c = hi(f); b.rod(cream, [a[0], a[1], s * a[2]], [c[0], c[1], s * c[2]], f && f < 1 ? .085 : .12, 4); } for (const z of [-.33, .33]) { b.rod(cream, [m(24.27), 7.6, z * 1.45], [m(25), 9.65, z * 1.8], .08, 4).rod(cream, [m(20.13), 7.6, z * 2], [m(19.38), 9.65, z * 2.45], .08, 4); } }
    for (const s of [1, -1]) { const leg = (mt, y0, y1) => { const at = y => { const f = (y - 6.3) / 4.8; return [m(17.55 + .1 * f), m(19.35 - .45 * f), 3.35 - 1.15 * f]; }, a = at(y0), c = at(y1), w = .52, p = [], q = (P, y) => [[P[0], y, s * (P[2] + w)], [P[1], y, s * (P[2] + w)], [P[1], y, s * (P[2] - w)], [P[0], y, s * (P[2] - w)]], B = q(a, y0), U = q(c, y1), f = (i, j, k, l) => p.push(...i, ...j, ...k, ...i, ...k, ...l); for (let i = 0; i < 4; i++) f(B[i], B[(i + 1) % 4], U[(i + 1) % 4], U[i]); f(...U); b.poly(mt, p); };
      leg(cream, 5.9, 7.4); leg(red, 7.4, 11.05); b.cyl(black, .27, 1.0, m(18), 11.2, s * 2.2, 0, 0, .95).cyl(black, .16, .8, m(18.6), 11.25, s * 2.45, 0, 0, .7); }
    b.box(cream, 1.25, .75, 4.1, m(18.25), 10.35, 0); b.box(cream, 1.5, .1, 4.6, m(18.4), 10.75, 0);
    // windows and doors in the long house
    for (const s of [1, -1]) { for (const x of [21.6, 23.2, 24.9, 26.1]) b.box(glass, .42, .6, .06, m(x), 5.45, s * (3.5 - .6 * (x - 17.6) / 9.7 - .02)); b.box(white, .8, 1.8, .06, m(19.2), 4.6, s * 3.44); b.add(orange, new T.TorusGeometry(.33, .09, 8, 18), m(22.4), 6.9, s * 3.62); b.add(green, new T.TorusGeometry(.38, .07, 6, 14), m(19.9), 4.1, s * 4.7); b.cyl(white, .32, 1.15, m(21.7), 6.85, s * 3.05, 0, 0, Math.PI / 2); }
    // rails
    b.rail(black, [[m(17.7), 3.55], [m(27.1), 2.95], [m(27.1), -2.95], [m(17.7), -3.55]], 6.35); b.rail(cream, [[m(17.6), 2.6], [m(24.2), 1.6], [m(24.2), -1.6], [m(17.6), -2.6], [m(17.6), 2.6]], 10.4, .95); for (const s of [1, -1]) b.rail(black, [[m(13.2), s * 4.7], [m(15.4), s * 5.15], [m(19.8), s * 5.2]], 3.58); b.rail(black, [[m(13.2), -4.7], [m(13.2), 4.7]], 3.58);
    // on the upper deck aft: big reel under a blue cover, crane, covered boat with davit
    b.cyl(black, 1.12, .1, m(15.9), 4.85, .15, Math.PI / 2, 0, 0, 26).cyl(black, 1.12, .1, m(15.9), 4.85, 2.05, Math.PI / 2, 0, 0, 26).cyl(tarp, .82, 1.8, m(15.9), 4.85, 1.1, Math.PI / 2, 0, 0, 22).box(dark, 1.6, .4, 2.3, m(15.9), 3.8, 1.1);
    b.cyl(dark, .3, 2.7, m(14.3), 4.9, 3.2).box(black, .55, .5, .55, m(14.3), 6.2, 3.2).rod(black, [m(14.3), 6.3, 3.2], [m(16.4), 5.9, 3.3], .2, 8).rod(black, [m(16.4), 5.9, 3.3], [m(15.1), 4.0, 3.3], .14, 8);
    b.add(tarp, new T.CapsuleGeometry(.6, 2.7, 5, 12), m(15.4), 4.55, -3.4, 0, 0, Math.PI / 2); b.box(dark, 2.4, .5, .9, m(15.4), 3.85, -3.4); b.rod(dark, [m(17.3), 3.6, -4.2], [m(17.1), 5.2, -4.2], .14, 8).rod(dark, [m(17.1), 5.2, -4.2], [m(14.9), 5.9, -4.0], .13, 8);
    for (const z of [-1.1, .3, 1.1]) b.box(blue, .55, .95, .6, m(18.6), 6.85, z);
    // foredeck: double-drum winch
    for (const z of [-2.1, -.05, 2.0]) b.cyl(dark, 1.12, .12, m(29.4), 5.05, z, Math.PI / 2, 0, 0, 26); b.cyl(rope, .86, 1.85, m(29.4), 5.05, -1.07, Math.PI / 2, 0, 0, 22).cyl(rope, .74, 1.85, m(29.4), 5.05, .98, Math.PI / 2, 0, 0, 22).box(steel, 2.3, .6, 4.9, m(29.4), 3.85, 0).box(steel, 1.3, 1.4, .7, m(29.2), 4.7, 2.6).box(steel, 1.3, 1.4, .7, m(29.2), 4.7, -2.7);
    for (const s of [.45, -.45]) b.cyl(steel, .2, 1.3, m(32.4), 4.2, s); b.box(steel, .35, .3, 1.9, m(32.4), 4.65, 0);
    // mast
    const mx = m(18.5); b.rod(black, [mx, 10.4, 0], [mx, 19.2, 0], .17, 10); for (const s of [1, -1]) { b.rod(black, [mx + .35, 15, 0], [m(21.1), 10.4, s * .9], .07); b.rod(black, [m(17.75), 10.8, s * .22], [m(17.75), 19, s * .22], .035); } for (let y = 11; y < 19; y += .4) b.rod(black, [m(17.75), y, -.22], [m(17.75), y, .22], .02, 4); for (const y of [12.4, 14.4, 16.4, 18.2]) b.rod(black, [m(17.75), y, 0], [mx, y, 0], .04);
    b.cyl(black, .72, .1, mx, 18.35, 0); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, c = a + Math.PI / 5; b.rod(black, [mx + .7 * Math.cos(a), 18.35, .7 * Math.sin(a)], [mx + 1.05 * Math.cos(a), 19.45, 1.05 * Math.sin(a)], .03, 4).rod(black, [mx + 1.05 * Math.cos(a), 19.45, 1.05 * Math.sin(a)], [mx + 1.05 * Math.cos(c), 19.45, 1.05 * Math.sin(c)], .035, 4).rod(black, [mx + .87 * Math.cos(a), 18.9, .87 * Math.sin(a)], [mx + .87 * Math.cos(c), 18.9, .87 * Math.sin(c)], .025, 4); }
    for (const s of [1, -1]) { b.rod(black, [mx, 19.2, s * .9], [mx, 19.75, s * 1.75], .035); b.add(white, new T.SphereGeometry(.17, 10, 8), mx, 19.85, s * 1.75); }
    b.cyl(red, .16, .6, mx, 19.75, 0).rod(red, [mx - .15, 20.1, 0], [mx + .75, 20.45, 0], .11, 8).add(red, new T.TorusGeometry(.2, .06, 6, 14), mx - .15, 20.2, 0);
    for (const [y, w] of [[13.6, 1.5], [15.5, 1.9], [17, 1.3]]) b.box(black, .09, .09, w, mx + .1, y, 0); b.box(black, 1.25, .1, .5, mx + .75, 16.05, 0).box(white, .3, .28, .3, mx + 1.0, 16.25, 0);
    b.cyl(white, .24, .75, m(23), 11.5, 0).cyl(white, .32, .4, m(23), 11.75, 0).cyl(steel, .06, 1.2, m(23), 10.95, 0); for (const s of [1, -1]) { b.cyl(red, .14, .5, m(18.6), 11.65, s * 1.75).rod(red, [m(18.5), 11.9, s * 1.75], [m(19.3), 12.15, s * 1.75], .09, 8); b.add(white, new T.SphereGeometry(.4, 14, 10), m(20.3), 11.4, s * 1.5); b.cyl(steel, .24, .35, m(17.7), 11.45, s * 1.2, 0, 0, Math.PI / 2); b.rod(black, [m(17.9), 11, s * 2.1], [m(16.2), 15.5, s * 2.5], .018, 4); }
    b.box(black, .5, .45, .25, m(22.6), 10.15, 2.28).box(black, .5, .45, .25, m(22.6), 10.15, -2.28);
    // under water (guessed): two steerable thrusters in nozzles and a skeg
    for (const s of [1, -1]) { b.add(steel, new T.CylinderGeometry(1.28, 1.12, 1.15, 26, 1, true), m(5.2), -3.35, s * 2.45, 0, 0, Math.PI / 2); b.cyl(steel, .42, 1.6, m(5.2), -1.9, s * 2.45).cyl(steel, .3, 1.5, m(5.35), -3.35, s * 2.45, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) b.box(yellow, .09, 1.02, .42, m(5.1), -3.35 + .55 * Math.cos(i * Math.PI / 2), s * 2.45 + .55 * Math.sin(i * Math.PI / 2), i * Math.PI / 2, .5, 0); }
    b.wedge(boot, -3.55, [m(9.5), m(17), .22], -2.2, [m(6.5), m(18), .3]);
    // the two holes in Florø's bow, one for each drum of the winch (Kristian, 25 December 2026; places measured from his photo)
    if (!kinn) for (const s of [1, -1]) { const g = r => (r ? new T.TorusGeometry(.24, .07, 8, 20) : new T.SphereGeometry(.24, 16, 8)).scale(1.45, 1, r ? 1 : .12), at = [17.36, 5.0, s * .72, 0, Math.PI / 2 - s * .3, 0]; b.add(steel, g(1), ...at).add(black, g(0), ...at); }
    b.done();
    // name on bow and stern, both sides, laid on the plating
    const name = (lines, h, d, y) => { const t = text(lines, h); for (const s of [1, -1]) { const n = 10, p = [], uv = [], ix = []; for (let i = 0; i <= n; i++) for (const j of [0, 1]) { const f = i / n, dd = d + (f - .5) * t.w, yy = y + (j - .5) * t.h; p.push(m(place(dd, yy)), yy, s * (half(dd, yy) + .05)); uv.push(s > 0 ? f : 1 - f, j); if (i && j) { const a = i * 2; s > 0 ? ix.push(a - 2, a, a - 1, a - 1, a, a + 1) : ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); g.add(new T.Mesh(q, t.mat)); } };
    name([kinn ? 'VB KINN' : 'VB FLORØ'], .62, 26.9, 4.88); name(kinn ? ['VB KINN'] : ['VB FLORØ', 'FLORØ'], .38, 3.5, 1.1);
    const radar = new T.Mesh(new T.BoxGeometry(.18, .16, 1.95), blue); radar.position.set(m(23), 12.15, 0); g.add(radar); g.userData.radar = radar; g.userData.flag = [.75, 17.6];
    /* where things act, for the simulator: metres in this model's own axes */
    g.userData.points = { wirePort: V(m(13.3), 2.45, 0), roller: V(m(.42), 1.0, 0), pins: V(m(2.2), 1.3, 0), sharkJaw: V(m(3.4), .7, 0), bowLead: V(m(34.6), 4.9, 0), thrusters: [V(m(5.2), -3.35, -2.45), V(m(5.2), -3.35, 2.45)], bridge: V(m(23.6), 9.1, 0) };
    return g;
  };
})();
