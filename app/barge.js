/* The 83 x 28 m barge as a picture. Origin midships at the waterline, bow towards +x. */
function buildBarge() {
  const T = THREE, g = new T.Group(), m = (c, r) => new T.MeshStandardMaterial({ color: c, roughness: r }), box = (w, h, d, x, y, z, mt) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), mt); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); };
  const hull = m(0x9a4a2c, .85), dk = m(0x5d6466, .9), st = m(0x2b2f33, .7);
  box(83, 6, 28, 0, 0, 0, hull); box(82, .1, 27, 0, 3.05, 0, dk); for (const z of [-8, 8]) box(1.6, .9, 1.1, 39.9, 3.5, z, st);
  box(3, 2.4, 3, 34.5, 4.2, 0, m(0xd9b11f, .6)); for (let i = 0; i < 4; i++) box(11, 2.6, 5, 17.5 - i * 14, 4.35, i % 2 ? 5 : -5, i % 2 ? m(0x2d5a66, .8) : m(0x8a8672, .8)); return g;
}
