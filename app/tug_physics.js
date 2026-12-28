/* How VB Florø moves in calm water: ahead, sideways, turning and heeling. No graphics.
   Body axes: x forward, starboard positive, turning to starboard positive, heel to starboard positive. SI units.
   Position: X and Z on the water, heading 0 looks along +X, +Z is starboard of that.
   The numbers are marked: sheet = spec sheet, photo = read from photos, guess = replace when we have papers. */
(function () {
  'use strict';
  const SEA_ = globalThis.__SEA = globalThis.__SEA || { rho: 1025, hear: [] }; let RHO = SEA_.rho; SEA_.hear.push(v => { RHO = v; }); // how heavy the water is, kilograms a cubic metre. Set for all at once by TUG.water in tug_physics.js
  const G = 9.81, KN = 0.514444, D = Math.PI / 180;
  const FLORO = {
    massT: 900,             // calculated from length, beam, draught and a usual fullness (.55). Between 700 and 1000 until we have her papers
    lengthWl: 33,           // guess from photos
    beam: 10.8,             // sheet
    draught: 4.6,           // sheet, unclear what it is measured to
    hullT: 4.3,             // guess: depth of the hull itself at its deepest, without skeg
    cut: { aft: 0, aftEnd: .85, aftPow: 1.3, bow: 8.6 / 15.3, bowPow: 2.5 }, // shape of the bottom seen from the side, measured from the drawing of VB Norwegian Falcon (a newer tug of the same kind). Used for all three until we have their own
    skeg: [-9, 7, .7],      // guess: from, to (metres from midships, + ahead) and depth under the hull. A long skeg, as on a tug that tows at sea
    sideDrag: 0.85,         // tug models in tanks give 0.75-0.99
    bollardT: 63,           // sheet, continuous
    topKn: 12,              // sheet
    thrX: -12.35, thrZ: 2.45, thrDepth: 3.35, propD: 2.5, // positions guess; 250 cm read from the type name TCN 92/68-250
    turnRateDeg: 15,        // Kristian: about 12 s for a thruster half round
    pitchRate: 0.25,        // guess: neutral to full pitch in 4 s
    asternFactor: 58 / 62,  // brochure from when she was Silex: 62 t ahead, 58 t astern (thrusters turned)
    reversePitch: 0.5,      // Kristian: about half of the thrust ahead (sources for nozzles say one third to three quarters)
    bowT: 3.4, bowX: 12, bowDepth: 1.7, // 220 kW from sheet, 0.15 N per W from a published formula
    gm: 1.5, kg: 4.0,       // calculated from the hull with a guessed centre of gravity
    line: { x: 17.3, z: .7, y: 5.0 }, // the two holes in her bow, one for each drum, each side of the stem: measured from Kristian's photo, within about 0.3 m
    windFront: 90, windSide: 220, windSideX: 1.5, windHeight: 4.5, // guess from photos
    loa: 35.1,              // sheet
    aftLine: { x: -15.35, y: 1.3 }, // where the wire last touches her aft: between the pins. Photo
    flare: .025,            // a hull is wider the higher up you come: share wider at the waterline for each metre she sinks
    plan: [2.5, 60],        // the waterline seen from above: fine at the bow, nearly square at the stern, as tugs with the thrusters aft are
    top: { free: 1.1, bow: 2.3, stern: .3, fore: [.25, 2.3], house: [-.25, .45, .9, 2.4] } // guess: what lifts when she heels far over. Deck above the water midships, how much it rises to bow and stern, forecastle (from where, height), house (from, to, share of the beam, height). From, to: 0 midships, 1 the bow
  };
  /* VB Kinn, the tug Florø normally works with in Larvik (Kristian, 25 December 2026). Only what is said here is different from Florø. page = the company's own page about her, read the same day: ASD, 34.3 x 11 m, draught 4.5 m, 470 GT, 5060 BHP, 73 t, 12 knots, built 2001 */
  const KINN = { bollardT: 73, beam: 11, draught: 4.5, topKn: 12, /* sheet */ massT: 780, lengthWl: 32.2, hullT: 3.8, skeg: [-1, 9, .6], gm: 1.7,
    /* these four are guesses. The sheet's 4.5 m is taken as the depth down to the thrusters, as on most harbour tugs, so the hull is shallower and she weighs less. A short skeg well forward, as Falcon has. A photo of her in dry dock settles it */
    line: { x: 16.2, z: 0, y: 5.6 }, /* waits for Kristian: the photo shows a closed staple right at the stem */
    /* Kristian, 25 December 2026: they are very different animals. Kinn is built as a harbour tug that can do towing: a hull made to be quicker, so she can be swung a lot faster round, and quicker thrusters, his guess is about 8 s for 180 degrees.
       Clutched in, with no more power added, she gives 30 tonnes. Before that she has "slure gir", a slipping clutch. But when manoeuvring in to a vessel at speed you cannot clutch out, because you would lose control: "when you're in, you're in".
       So her propellers have fixed blades (30 t at no power means that): the handle sets how fast they turn and never pushes backwards. The maker of such thrusters (Kongsberg, integrated slipping clutch) says the same: engine at idle and the clutch slipping at the bottom of the handle, the clutch in above that.
       A slow propeller that moves fast through the water hardly pushes, so the loss of control on the slip comes by itself and is not written in anywhere */
    turnRateDeg: 22.5, idle: 30 / 73, /* Kristian */ clutchS: 2, /* guess: seconds to clutch in */ };
  /* VB Sløvåg and VB Årdal, sisters, built as terminal tractors in 1985. Kristian drove tractors for six years. The thrusters sit forward, side by side, under the fore body, and the skeg aft. The line goes out through a closed frame of posts aft, "like a window": the opening is about 1 m above the deck (his guess).
     So a pull from any side swings her stern to the line. "You are hard pressed to find a way" to girt her in normal use, but no tug is unsinkable. Nothing here says so: it must come from the three places thruster, line and skeg.
     Length, beam, pull and speed: company sheet. Window 5.3 m from the stern: measured on a photo. Thruster places and skeg: typical tractor drawings, guess. Weight, KG and GM: calculated from guesses. Pitch: taken as controllable like Florø's, same family of thruster. Time for half round: as Florø's until he says otherwise */
  const TRACTOR = { tractor: true, bollardT: 38, beam: 9, draught: 6, topKn: 9, loa: 29.7, massT: 545, lengthWl: 28.5, hullT: 3.7, cut: { aft: -2, aftEnd: .7, aftPow: 1.6, bow: .5, bowPow: 2.5 }, skeg: [-13, -4, 2.2], gm: 1.6, kg: 2.9, plan: [4.56, 4.56], top: { free: 1.4, bow: 1.6, stern: .3, fore: [.4, 1.8], house: [-.35, .4, .75, 2.2] }, /* calculated GM was 1.2, but then her own full pull square off would lay her over, and he says that hardly happens. So her weight must sit lower than we first guessed */
    thrX: 5.35, thrZ: 2, thrDepth: 4.6, propD: 2.1, asternFactor: 1, bowT: 0, bowX: 0, windFront: 75, windSide: 175, windSideX: 1.5, windHeight: 4.2, line: { x: 13.5, z: 0, y: 4 } /* small bitts, not used */, aftLine: { x: -9.55, y: 2.6 } };
  /* VB Norwegian Falcon, Sanmar 2026, RAstar 3200-SX. Measured on her own general arrangement (February 2026): hull 4.15 m deep and 5.80 to the skeg, thrusters 11.0 m aft of midships, skeg with its solid part from midships to 10.4 m ahead, forward staple 12.8 m ahead, pins 14.5 m aft.
     Fixed blades and a fast engine: guess. Such an engine idles at a good third of its speed, and pull goes with speed squared, so about an eighth of the pull is always there when she is clutched in. Weight, KG, GM: calculated. Not in Norway yet, nobody here has steered her */
  const FALCON = { bollardT: 90, beam: 13, draught: 5.8, topKn: 14, loa: 32, massT: 885, lengthWl: 30.6, hullT: 4.15, skeg: [-.1, 10.4, 1.65], gm: 2.2, kg: 3.9, top: { free: 1.3, bow: 2, stern: .2, fore: [.3, 2], house: [-.35, .35, .75, 2.6] }, thrX: -11, thrZ: 2.9, thrDepth: 3.8, propD: 2.7, turnRateDeg: 18, idle: 12 / 90, clutchS: 2,
    bowT: 1.9, bowX: 8, bowDepth: 4.9, windFront: 105, windSide: 215, windSideX: 1, windHeight: 4.6, line: { x: 12.8, z: 0, y: 4.5 }, aftLine: { x: -14.5, y: 1.4 } };
  // name -> what she is. The two tractors have the same hull
  const FLEET = { 'Florø': {}, 'Kinn': KINN, 'Sløvåg': TRACTOR, 'Årdal': TRACTOR, 'Falcon': FALCON };
  const table = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, b] = t[i - 1], [c, d] = t[i]; return b + (d - b) * (x - a) / (c - a); } return t[t.length - 1][1]; };
  // share of bollard pull left when moving along with the thrust, knots (ideal curve lowered towards 12 kn)
  const FADE = [[-3, 1.04], [0, 1], [2, .9], [4, .8], [6, .71], [8, .62], [10, .53], [12, .45], [15, .3]], SLOW = [...FADE, [21, 0], [30, -.35]]; // SLOW: also for a propeller that turns slower than the water wants it to. It then holds her back
  const wrap = a => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };

  /* The hull in strips from stern to bow: how deep each one is (hull, and hull with skeg). Everything the water does to hold her comes from this shape.
     Moving ahead with a little sideways, a strip pushes as the square of its depth, but only where the hull gets deeper on the way aft: behind the deepest place the water lets go. That gives a side force (Y) and a turning effect (N) per m/s of sideways speed.
     Checked on a model test of a 28 m tug (Piaggio, Genoa 2020). Side force and turning effect come out within about a fifth of what was measured there. Holding against turning (R) is right when she turns slowly, but a tug that swings fast is held about 1.7 times harder in the model tests (and 1.8 in another set, TU Delft) */
  function hull(p, sit) { const n = 40, L = p.lengthWl, dx = L / n, l2 = L / 2, c = p.cut, X = [], TT = [], HH = [];
    for (let i = 0; i < n; i++) { const x = (i + .5) * dx - l2, xb = c.bow * l2; const t = (p.hullT * (x < c.aft ? 1 - c.aftEnd * ((c.aft - x) / (c.aft + l2)) ** c.aftPow : x > xb ? 1 - ((x - xb) / (l2 - xb)) ** c.bowPow : 1)) + (sit ? sit(x) : 0), g = p.skeg || [0, 0, 0], h = Math.max(0, Math.min(dx, x + dx / 2 - g[0], g[1] - x + dx / 2)) / dx * g[2]; X.push(x); TT.push(Math.max(.05, t)); HH.push(Math.max(.05, t) + h); }
    const way = dir => { const a = HH.map(t => .5 * Math.PI * RHO * .9 * t * t), top = Math.max(...a) * .999, ix = X.map((_, i) => dir > 0 ? n - 1 - i : i), end = ix.filter(i => a[i] >= top).pop(); let Y = 0, N = 0, R = 0, was = 0;
      for (const i of ix) { const x = X[i] + dir * dx / 2, d = Math.max(0, a[i] - was); was += d; Y += d; N += d * x; R += d * x * x - dir * was * X[i] * dx; if (i === end) break; } return { Y, N, R: R * 1.7 }; };
    return { n, dx, X, T: TT, H: HH, ahead: way(1), astern: way(-1), deep: Math.max(...HH), mz: RHO / 1025 * MZ * HH.reduce((q, t) => q + t * t * dx, 0), sz: RHO / 1025 * MZ * HH.reduce((q, t, i) => q + t * t * X[i] * dx, 0), jz: RHO / 1025 * JZ * HH.reduce((q, t, i) => q + t * t * X[i] ** 2 * dx, 0) }; }
  const MZ = 1590, JZ = 610; // water that must move with her, sideways and turning: goes as depth squared. Set so that the model tug gets what was measured on her: .54 of her weight, and .19 of her own turning inertia

  /* Little water under her. r = depth of water / depth of hull. Sideways added mass worked out with panels for a tug-like hull, checked on the model tug in deep water; side force, turning effect and holding against turning from Ankudinov's formulas for ships;
     drag straight sideways from the US Navy's mooring formula with a lower top value, because a short hull lets water round her ends; resistance after Raven. No tug has been measured in shallow water that we know of, so this is theory */
  const SHAL = [[1.2, 5.6, 4.1, 2.7], [1.5, 2.48, 1.99, 1.51], [1.75, 1.8, 1.53, 1.26], [2, 1.5, 1.34, 1.15], [2.5, 1.27, 1.18, 1.07], [2.75, 1.21, 1.14, 1.05], [3, 1.17, 1.11, 1.04], [5, 1.03, 1.02, 1.01], [8, 1, 1, 1]], DEEP = { mz: 1, Y: 1, N: 1, R: 1, cd: () => 1, res: 1 };
  function shallow(p, depth) { if (!depth || depth > 8 * p.hullT) return DEEP; const q = Math.max(1.2, depth / p.hullT), col = i => table(SHAL.map(a => [a[0], a[i]]), q); return { mz: 1 + 1.75 * q ** -2.8, Y: col(1), N: col(2), R: col(3), cd: t => 1 + (2.5 / p.sideDrag - 1) * Math.min(1 / 1.2, t / depth) ** 2, res: 1 + .57 / q ** 1.79 }; }

  /* What follows from her shape under water (Kristian, 27 December 2026: "we should be able to adjust how deep the hull sit at front, midship and aft, and the movement should change as a correct result of that").
     Weight is the water she pushes away. Stability is how wide she is at the waterline against that weight (BM = I / V), how deep the middle of the pushed-away water lies, and how high her own weight sits.
     Units: metres and cubic metres */
  const wide = (p, f) => 1 - Math.abs(f) ** p.plan[f > 0 ? 0 : 1], area = p => p.beam * p.lengthWl * (p.plan[0] / (p.plan[0] + 1) + p.plan[1] / (p.plan[1] + 1)) / 2;
  function floats(p, H, sit) { let V = 0, I = 0, S = 0, A = 0, X = 0; for (let i = 0; i < H.n; i++) { const b = p.beam * wide(p, H.X[i] / (p.lengthWl / 2)) * (1 + (sit ? p.flare * sit(H.X[i]) : 0)), a = b * H.T[i] * H.dx; V += a; X += a * H.X[i]; S += a * H.T[i] / 2; I += b ** 3 / 12 * H.dx; A += b * H.dx; } return { V, I, A, x: X / V, down: .88 * S / V }; }
  /* change: how she lies compared with the numbers above, in metres. {fore, mid, aft: deeper (+) or higher (-) in the water at her bow, midships and stern; kg: her weight sits higher (+) or lower (-); beam, length}.
     Weight and GM as given are kept for her ordinary draught. From there everything is worked out: a slice of water for every centimetre she sinks, and the same laws as before on the new shape */
  function make(over, change) { const mine = paper && (!over || over === FLEET['Florø']) && paper; if (mine) { over = mine.hull; const L = mine.load ? loaded(mine) : mine.lies[tank].sits; change = { ...L, ...change }; for (const key in L) change[key] = L[key] + ((arguments[1] || {})[key] || 0); }
    const base = Object.assign({}, FLORO, over), light = RHO !== 1025; if (!light && (!change || !Object.values(change).some(v => v))) return build(base);
    const c = { fore: 0, mid: 0, aft: 0, kg: 0, slack: 0, beam: 0, length: 0, ...change }, p = { ...base, beam: base.beam + c.beam, lengthWl: base.lengthWl + c.length, loa: base.loa + c.length }, l2 = p.lengthWl / 2, sit0 = x => { const f = x / l2; return c.mid + (c.fore - c.aft) / 2 * f + ((c.fore + c.aft) / 2 - c.mid) * f * f; };
    const H0 = hull(base), Hs = hull(p), F0 = floats(base, H0), Fs = floats(p, Hs), fat = base.massT * 1000 / 1025 / F0.V; let H1 = hull(p, sit0), F1 = floats(p, H1, sit0); let more = 0, sunk = 0, deeper = 0; for (let i = 0; i < H1.n; i++) { const b = p.beam * wide(p, H1.X[i] / l2) * H1.dx, d = H1.T[i] - Hs.T[i]; more += b * d * (1 + p.flare * d / 2); sunk += b * d; } sunk /= F1.A; const V0 = fat * F0.V; let V = Math.max(.3 * V0, fat * Fs.V + more); const kilos = V * 1025; // depths and weights are given for sea water. In lighter water the same weight sinks until it has pushed away as many kilos again
    if (light) { deeper = (kilos / RHO - V) / F1.A; V = kilos / RHO; sunk += deeper; } const sit = x => sit0(x) + deeper; if (light) { H1 = hull(p, sit); F1 = floats(p, H1, sit); }
    const gm = (f, v, below) => f.I / v - f.down + below, b0 = base.draught - base.kg, below = b0 + sunk - c.kg, off = base.gm - gm(F0, V0, b0);
    p.massT = kilos / 1000; p.bollardT *= RHO / 1025; p.bowT *= RHO / 1025; /* the same propeller at the same revolutions pushes as the weight of the water */ p.gm = Math.max(.15, gm(F1, V, below) + off - c.slack); p.kg = base.kg + c.kg; p.draught = base.draught + sunk; p.hullT0 = base.hullT; p.hullT = Math.max(...H1.T); p.thrDepth += sit(p.thrX); p.bowDepth += sit(p.bowX); p.line = { ...p.line, y: p.line.y - sit(p.line.x) }; if (p.aftLine) p.aftLine = { ...p.aftLine, y: p.aftLine.y - sit(p.aftLine.x) };
    p.windSide -= p.loa * sunk; p.windFront -= p.beam * sunk; p.windHeight -= sunk / 2; p.sunk = sunk; p.over = { x: F1.x - F0.x, s: H1.sz - H0.sz }; /* her weight always stands over the middle of the water she pushes away: this far it has moved forward */ p.level2 = sit; p.pitch = (c.aft - c.fore) / p.lengthWl; p.change = c; p.fuller = (V / V0) ** (2 / 3); /* resistance follows weight to the power of two thirds, the old Admiralty rule */ p.trim = c.aft - c.fore; p.level = x => { const f = x / l2; return deeper + c.mid + ((c.fore + c.aft) / 2 - c.mid) * f * f; }; return build(p, sit); }

  /* Trim, moving ahead or astern. By the stern she is steadier, by the bow she wanders more. Measured on ship models as a turning effect that shrinks by .27 x side force x length x trim / depth (Inoue, Hirano and Kijima 1981; the .27 is remembered, not read again in the paper). On fishing boats of about a tug's size and shape
     that part holds, while the side force and the holding against turning should not be changed (Hokkaido University, Ushio-maru). The strips above agree on the turning effect but not on the rest, so the level hull is worked out in strips and trimmed with this. t: trim by the stern over depth. Going astern her stern goes first, so it is the other way */
  const trimmed = (W, t, L) => ({ Y: W.Y, N: W.N - .27 * t * W.Y * L, R: W.R });
  function build(p, sit) {
    const m = p.massT * 1000, L = p.lengthWl, P0 = p.change ? { ...p, hullT: p.hullT0 } : p, H = hull(P0, sit), mx = .15 * m, mz = H.mz, Iz = m * (.25 * L) ** 2, Jz = H.jz;
    const full = p.bollardT * 1000 * G, top = p.topKn * KN, atTop = full * table(FADE, p.topKn), fat = p.fuller || 1, a = 2500 * fat * RHO / 1025, b = (atTop - 2500 * RHO / 1025 * top * top) / top ** 6 * fat; // resistance meets thrust exactly at top speed
    const C = .373 + .023 * p.beam / p.draught - .043 * L / 100, rollT = 2 * C * p.beam / Math.sqrt(p.gm), K = m * G * p.gm, Ir = K * (rollT / 2 / Math.PI) ** 2, Br = 2 * .03 * Math.sqrt(K * Ir), below = p.draught - p.kg; // centre of gravity this far below the water
    if (p.trim) { const E = hull(P0, p.level), t = p.trim / p.hullT; H.ahead = trimmed(E.ahead, t, L); H.astern = trimmed({ ...E.astern, N: -E.astern.N }, -t, L); H.astern.N *= -1; }
    if (p.over) return { p, m, L, mx, mz, Iz: Iz + m * p.over.x ** 2, Jz, H, xg: p.over.x, lop: p.over.s, Aw: area(p), gml: .6 * L, full, a, b, rollT, K, Ir, Br, below };
    return { p, m, L, mx, mz, Iz, Jz, H, Aw: area(p), gml: .6 * L, full, a, b, rollT, K, Ir, Br, below };
  }
  const start = () => ({ t: 0, X: 0, Z: 0, h: 0, u: 0, v: 0, r: 0, heel: 0, hr: 0, thr: [{ a: 0, f: 0 }, { a: 0, f: 0 }], bow: 0, cl: 1, out: {} });
  /* Righting arm: weight pulls down through her centre of gravity, the water lifts through the middle of what she pushes away, and the arm is how far apart the two stand. Worked out from her shape: she is cut in slices, laid over a little at a time, and sunk until she pushes away her own weight again.
     So deck, forecastle and house count from the moment they go under. The underwater corners are rounded just as much as her weight asks for. Everything above the deck edge is tight, so an open door is not in it. At small angles it is GM x sine of the heel, with the GM she has */
  const STEP = 2.5, LAST = 90;
  function arms(k) { const { p, H } = k, V = k.m / RHO, l2 = p.lengthWl / 2, t = p.top, S = [], down = p.level2 || (() => 0), Z = [];
    const lay = (from, to, n) => { const dz = (to - from) / n; for (let i = 0; i < n; i++) Z.push([from + (i + .5) * dz, dz]); }; lay(-Math.max(1.5, ...H.T), -1, 20); lay(-1, -.3, 18); lay(-.3, .3, 36); lay(.3, 1, 18); lay(1, 9, 48); // thin slices near the waterline, where it matters at small heel
    for (let i = 0; i < H.n; i += 2) { const f = (H.X[i] + H.X[i + 1]) / 2 / l2, b = p.beam / 2 * wide(p, f), d = (H.T[i] + H.T[i + 1]) / 2, dk = Math.max(.05, t.free + (f > 0 ? t.bow : t.stern) * f * f + (f > t.fore[0] ? t.fore[1] : 0) - down(f * l2)); S.push({ x: f * l2, b, d, dk, bd: Math.max(b, p.beam / 2 * (f > 0 ? 1 - f ** 5.7 : 1)), h: f > t.house[0] && f < t.house[1] ? t.house : null }); }
    const dx = 2 * H.dx, cut = m => { const L = []; for (const s of S) for (const [z, dz] of Z) { let w = 0; if (z < 0) { const q = -z / s.d; if (q < 1) w = s.b * (1 - q ** m) ** (1 / m); } else if (z <= s.dk) w = s.b + (s.bd - s.b) * Math.min(1, z / s.dk); else if (s.h && z <= s.dk + s.h[3]) w = s.h[2] * s.bd; if (w > .01) L.push(z, w, dz * dx); } return L; };
    let lo = .8, hi = 60; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2, L = cut(m); let v = 0; for (let j = 0; j < L.length; j += 3) if (L[j] < 0) v += 2 * L[j + 1] * L[j + 2]; if (v < V) lo = m; else hi = m; }
    const L = Float64Array.from(cut((lo + hi) / 2)), arm = deg => { const c = Math.cos(deg * D), s = Math.sin(deg * D); let a = -8, b = 8; const vol = d => { let v = 0; for (let j = 0; j < L.length; j += 3) { const h = L[j + 1], y = (L[j] * c - d) / s; if (y < h) v += (h - Math.max(-h, y)) * L[j + 2]; } return v; }; for (let i = 0; i < 24; i++) { const d = (a + b) / 2; if (vol(d) < V) a = d; else b = d; } const d = (a + b) / 2; let v = 0, q = 0; for (let j = 0; j < L.length; j += 3) { const h = L[j + 1], y = Math.max(-h, (L[j] * c - d) / s); if (y < h) { const w = (h - y) * L[j + 2]; v += w; q += w * ((h + y) / 2 * c + L[j] * s); } } return q / v / s; };
    const at0 = arm(STEP), n = LAST / STEP, R = new Float64Array(n + 2); R[0] = p.gm; for (let i = 1; i <= n; i++) R[i] = arm(i * STEP) - at0 + p.gm; R[n + 1] = R[n];
    if (p.kn) { const { angles: A, rows } = p.kn, W = k.m / 1000, up = rows.map(r => r.t), row = A.map((a, i) => table(rows.map((r, j) => [up[j], r.kn[i]]), W) / Math.sin(a * D)), top = A[A.length - 1], own = d => table([[0, row[0]], ...A.map((a, i) => [a, row[i]])], d) - row[0] + p.gm, gap = own(top) - R[top / STEP]; for (let i = 0; i <= n + 1; i++) R[i] = i * STEP <= top ? own(i * STEP) : R[i] + gap; } // with her papers: the cross curves of her own hull as far as they go, and the shape from there
    return R; }
  const gz = (k, q) => { const R = k.arms || (k.arms = arms(k)), a = Math.min(LAST, Math.abs(q) / D) / STEP, i = Math.floor(a); return Math.sin(q) * (R[i] + (R[i + 1] - R[i]) * (a - i)); };
  /* where a steady pull from the side lays her: pull x arm against weight x righting arm. n newtons at the height y above the water. The water holds her at half her depth. null: nothing stops her */
  function list(k, n, y) { const h = n * (y + k.p.draught / 2) / (k.m * G); for (let d = 0; d <= 75; d += .1) if (gz(k, d * D) >= h * Math.cos(d * D)) return d; return null; }

  /* A boat's own papers, when somebody aboard has put them in a file. They stay on that computer: the file is never part of the program, and nothing sends it anywhere. Every number is checked, so a wrong file changes nothing.
     hull: what differs from FLORO at the draught the file calls ordinary. lies: how she lies with full tanks, half and so on: depth forward and aft, KG, and what half-full tanks take off GM (slack). kn: cross curves */
  let paper = null, tank = 0, aboard = null;
  /* Fuel and water as weights at their arms. All weights together give how heavy she is, where the middle of them is and how high. The booklet's tables give how deep she floats with that and how far she trims: weight x (her middle - the middle of the water) / what it takes to trim her a centimetre.
     x: metres from the aft perpendicular. A tank that is not full is lower, and its loose water takes a little off GM */
  const add = (P, on) => { const { light, fuel, water } = P.load, L = light.slice(), w = on.water, col = i => table(fuel.map(q => [q[0], q[i]]), on.fuel); L.push([on.fuel, col(1), col(2), on.fuel ? col(3) : 0]); L.push([w, water.x, water.low + (water.kg - water.low) * w / water.max, w > .5 && w < water.max - .5 ? water.slack : 0]); return L; };
  function loaded(P, on = aboard) { const q = P.load, h = q.hydro; let W = 0, mx = 0, mz = 0, fs = 0; for (const [t, x, z, f] of add(P, on)) { W += t; mx += t * x; mz += t * z; fs += f; } const col = k => table(h.t.map((t, i) => [t, h[k][i]]), W), T0 = col('draught'), bow = W * (mx / W - col('lcb')) / 100 / col('mct'), n = P.hull.draught, fore = T0 + bow * (q.lpp - q.lcf) / q.lpp - n, aft = T0 - bow * q.lcf / q.lpp - n; return { fore, mid: (fore + aft) / 2, aft, kg: mz / W - P.hull.kg, slack: fs / W }; }
  const loading = v => { if (v && paper && paper.load) aboard = { fuel: Math.max(0, Math.min(paper.load.most, +v.fuel || 0)), water: Math.max(0, Math.min(paper.load.water.max, +v.water || 0)) }; return paper && paper.load ? { ...aboard, most: paper.load.most, room: paper.load.water.max } : null; };
  function papers(j) { if (j === undefined) return paper; if (j === null) { paper = aboard = null; tank = 0; return null; } const no = t => { throw new Error('This is not a file with a boat\'s papers: ' + t); }, num = (v, a, b, n) => typeof v === 'number' && v >= a && v <= b ? v : no(n); if (typeof j === 'string') { try { j = JSON.parse(j); } catch (e) { no('it cannot be read.'); } } if (!j || j.boat !== 'Florø') no('it does not say Florø.');
    const h = j.hull || {}, hull = { draught: num(h.draught, 2, 8, 'draught'), massT: num(h.massT, 200, 3000, 'weight'), lengthWl: num(h.lengthWl, 20, 50, 'length'), hullT: num(h.hullT, 2, 8, 'hull depth'), kg: num(h.kg, 1, 9, 'KG') }; hull.gm = num(h.km, 2, 12, 'KM') - hull.kg; if (hull.gm < .1) no('KG is over KM.'); if (h.skeg) hull.skeg = h.skeg.slice(0, 3).map(v => num(v, -20, 20, 'skeg')); if (h.windSide) hull.windSide = num(h.windSide, 20, 900, 'wind'); if (h.windHeight) hull.windHeight = num(h.windHeight, .5, 12, 'wind'); if (h.free) hull.top = { ...FLORO.top, free: num(h.free, .1, 4, 'freeboard') };
    if (j.kn) { const A = j.kn.angles.map(a => num(a, 1, 85, 'angles')); if (A.some((a, i) => (i && a <= A[i - 1]) || a % STEP)) no('angles'); hull.kn = { angles: A, rows: j.kn.rows.map(r => ({ t: num(r.t, 200, 3000, 'weight'), kn: A.map((a, i) => num(r.kn[i], 0, 12, 'cross curves')) })).sort((a, b) => a.t - b.t) }; if (!hull.kn.rows.length) no('cross curves'); }
    let load = null; if (j.load) { const q = j.load, row = (a, n) => { if (!Array.isArray(a)) no(n); return [num(a[0], 0, 3000, n), num(a[1], -5, 60, n), num(a[2], 0, 15, n), num(a[3] || 0, 0, 500, n)]; }, list = (a, n, k) => Array.isArray(a) && a.length >= k && a.length < 30 ? a : no(n), h = q.hydro || {}, t = list(h.t, 'tables', 2).map(v => num(v, 200, 3000, 'tables')), col = (k, a, b) => { const c = list(h[k], 'tables', 2); if (c.length !== t.length) no('tables'); return c.map(v => num(v, a, b, 'tables')); }, w = q.water || {}; if (t.some((v, i) => i && v <= t[i - 1])) no('tables');
      load = { light: list(q.light, 'light ship', 1).map(a => row(a, 'light ship')), fuel: list(q.fuel, 'fuel', 1).map(a => row(a, 'fuel')), water: { max: num(w.max, 1, 500, 'water'), x: num(w.x, -5, 60, 'water'), kg: num(w.kg, 0, 15, 'water'), low: num(w.low, 0, 15, 'water'), slack: num(w.slack || 0, 0, 500, 'water') }, hydro: { t, draught: col('draught', 1, 9), lcb: col('lcb', 0, 60), mct: col('mct', .5, 60) }, lpp: num(q.lpp, 10, 60, 'length'), lcf: num(q.lcf, 0, 60, 'tables') }; load.most = load.fuel[load.fuel.length - 1][0]; if (load.fuel.some((a, i) => i && a[0] <= load.fuel[i - 1][0]) || !load.most) no('fuel'); load.usual = { fuel: num((q.usual || {}).fuel || 0, 0, load.most, 'usual'), water: num((q.usual || {}).water || 0, 0, load.water.max, 'usual') }; }
    const lies = load && !j.lies ? [] : (Array.isArray(j.lies) && j.lies.length ? j.lies : no('no loading')).slice(0, 8).map(l => { const f = num(l.fore, 1, 9, 'depth forward') - hull.draught, a = num(l.aft, 1, 9, 'depth aft') - hull.draught; return { name: String(l.name || '').slice(0, 60), sits: { fore: f, mid: (f + a) / 2, aft: a, kg: num(l.kg, 1, 9, 'KG') - hull.kg, slack: num(l.slack || 0, 0, 1, 'slack tanks') } }; });
    paper = { boat: j.boat, source: String(j.source || '').slice(0, 160), hull, lies, load }; aboard = load ? { ...load.usual } : null; tank = Math.min(Math.max(0, lies.length - 1), Math.max(0, Math.round(num(j.usual || 0, 0, 9, 'usual')))); return paper; }
  const tanks = i => { if (i !== undefined && paper) tank = Math.max(0, Math.min(paper.lies.length - 1, i | 0)); return tank; };
  const resist = (k, u) => -(k.a * u * Math.abs(u) + k.b * u * Math.abs(u) ** 5) * (u < 0 ? 1.3 : 1);

  /* what the handle asks of a propeller, as a share of full. Fixed blades and a clutch (Kinn): clutched in, the handle at the bottom still gives idle. c.slip: clutch out, and the handle lets the propeller turn from nothing up to idle speed */
  const asked = (p, s, f) => !p.idle ? f : s.cl >= 1 ? p.idle + (1 - p.idle) * Math.max(0, f) : p.idle * Math.max(0, f) ** 2;
  /* The other way: handles that were thought out for a tug that can give any power, also none and backwards, made into handles for this one. When a thruster must give more than is wanted, both are turned towards each other until the rest cancels (port to starboard, starboard to port: they sit side by side, so it neither moves nor turns her) */
  function lever(k, c) { const p = k.p; if (!p.idle || c.done) return c; const m = p.idle, v = [c.port, c.stbd].map(q => { const f = q.f < 0 ? q.f * p.reversePitch : q.f; return [f * Math.cos(q.a), f * Math.sin(q.a)]; }), [a, b] = v, n = Math.hypot, one = (x, z) => ({ a: Math.atan2(z, x), f: Math.max(0, Math.min(1, (n(x, z) - m) / (1 - m))) }); let t = Math.max(0, Math.sqrt(Math.max(0, m * m - a[0] * a[0])) - a[1], Math.sqrt(Math.max(0, m * m - b[0] * b[0])) + b[1]); if (n(...a) >= m && n(...b) >= m && Math.max(n(a[0], a[1] + t), n(b[0], b[1] - t)) > 1) t = 0; return { port: one(a[0], a[1] + t), stbd: one(b[0], b[1] - t), bow: c.bow, done: true }; }
  // her thrusters as they stand when the handles have been like this for a while
  const settle = (s, k, c) => { s.cl = c.slip ? 0 : 1; s.thr = [c.port, c.stbd].map(q => ({ a: q.a, f: asked(k.p, s, q.f) })); return s; };
  // handles that keep her at this speed ahead in calm water. Two thrusters against each other also brake her, so it is tried out and not worked out
  function cruise(k, u) { const c = f => lever(k, { port: { a: 0, f }, stbd: { a: 0, f }, bow: 0 }), net = f => { const s = settle(start(), k, c(f)); s.u = u; step(s, k, c(f), CALM, 1e-9); return s.out.F[0]; }; let a = -.3, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (net(m) > 0) b = m; else a = m; } return c(b); }
  /* controls: {port:{a,f}, stbd:{a,f}, bow}. a = where the handle points: that way she is pushed with pitch ahead (0 ahead, 90 deg to starboard).
     f = pitch, 1 full ahead, 0 neutral (handle straight up), -1 full astern. bow = -1..1 (+ pushes bow to starboard)
     env: {wind m/s, windFrom, current m/s, currentTo} in radians on the water. pull: one or a list of {n, dir, x, z, y}: newtons, body direction, where it acts on the tug */
  const STILL = { u: 0, v: 0, r: 0, X: 0, Z: 0, N: 0 };
  function step(s, k, c, env, dt, pull) {
    const w0 = s.flow || STILL, wu = s.u - w0.u, wv = s.v - w0.v, wr = s.r - w0.r; // her movement through the water, when a ship close by moves the water (app/water.js)
    const { p } = k; if (s.depth !== s.depth0) { s.depth0 = s.depth; s.sh = shallow(p, s.depth); } const lo = s.sh || DEEP, mz = k.mz * lo.mz, F = [w0.X, w0.Z, w0.N, w0.K || 0], add = (fx, fz, x, z, y) => { F[0] += fx; F[1] += fz; F[2] += x * fz - z * fx; F[3] += fz * (y + k.below); }; // y = height above water
    const cm = [c.port, c.stbd], T = []; if (p.idle) s.cl = c.slip ? 0 : Math.min(1, (s.cl === undefined ? 1 : s.cl) + dt / p.clutchS);
    s.thr.forEach((q, i) => { const w = wrap(cm[i].a - q.a), mxr = p.turnRateDeg * D * dt; q.a = wrap(q.a + Math.max(-mxr, Math.min(mxr, w))); const pr = p.pitchRate * dt; q.f += Math.max(-pr, Math.min(pr, (cm[i].dead ? 0 : asked(p, s, cm[i].f)) - q.f)); });
    s.thr.forEach((q, i) => { const z = i ? p.thrZ : -p.thrZ, back = q.f < 0 ? -1 : 1, cx = Math.cos(q.a) * back, sz = Math.sin(q.a) * back, va = ((wu - wr * z) * cx + (wv + wr * p.thrX) * sz) / KN; let f = k.full / 2 * Math.abs(q.f) * (back < 0 ? p.reversePitch : 1) * (p.idle ? table(SLOW, va > 0 ? va / Math.max(.05, Math.sqrt(Math.abs(q.f))) : va) : table(FADE, va)) * (cx < 0 ? 1 - (1 - p.asternFactor) * -cx : 1);
      const o = s.thr[1 - i], of = Math.abs(o.f); if (of > .03) { // the other one's wash hits this one
        const zo = i ? -p.thrZ : p.thrZ, dx = 0, dz = z - zo, off = Math.abs(wrap(Math.atan2(dz, dx) - (o.a + (o.f < 0 ? 0 : Math.PI)))) / D, t0 = 1 - .8 ** ((Math.abs(dz) / p.propD) ** (2 / 3)); f *= 1 - (1 - (t0 + (1 - t0) * off ** 3 / (130 / t0 ** 3 + off ** 3))) * Math.min(1, of * 1.2); }
      T[i] = f; add(f * cx, f * sz, p.thrX, z, -p.thrDepth);
      // a working thruster swallows water and gives it its own direction: it resists being moved sideways, like a fin at the stern. In a nozzle the race does not shrink, so at rest the water goes through at the root of thrust / (density x area)
      const A = Math.PI * p.propD ** 2 / 4, vn = -(wu - wr * z) * sz + (wv + wr * p.thrX) * cx, along = Math.max(0, va * KN), w = .5 * (along + Math.sqrt(along * along + 4 * Math.max(0, f) / (RHO * A))), g = -RHO * A * w * vn; add(-g * sz, g * cx, p.thrX, z, -p.thrDepth); });
    s.bow += (c.bow - s.bow) * (1 - Math.exp(-dt / 1.5)); const fb = p.bowT * 1000 * G * s.bow * Math.max(.15, 1 - .13 * Math.abs(wu) / KN); add(0, fb, p.bowX, 0, -p.bowDepth);
    F[0] += resist(k, wu) * lo.res;
    let side = 0; const { H } = k; for (let i = 0; i < H.n; i++) { const x = H.X[i], q = wv + x * wr, f = -.5 * RHO * H.H[i] * p.sideDrag * lo.cd(H.H[i]) * q * Math.abs(q) * H.dx; side += f; F[1] += f; F[2] += x * f; F[3] += f * (k.below - .5 * H.H[i]); }
    /* moving ahead or astern. The turning effect of the water that must follow her (mz - mx) is counted further down, so here only what is over */
    const au = Math.abs(wu), W = wu >= 0 ? H.ahead : H.astern, lift = -W.Y * lo.Y * au * wv; F[0] += .14 * W.Y * lo.Y * wv * wv * wu / Math.max(.05, Math.hypot(wu, wv)); F[1] += lift; F[2] += -W.N * lo.N * au * wv + (mz - k.mx) * wu * wv - W.R * lo.R * au * wr / 1.7 * (1 + Math.min(.7, Math.abs(wr) * k.L / Math.max(.1, au))); F[3] += lift * (k.below - .65 * H.deep);
    // wind over the deck: true wind minus her own movement (over ground, so the current counts)
    if (env.wind > 0) { const W = env.windFrom + Math.PI, gx = s.u + env.current * Math.cos(env.currentTo - s.h), gz_ = s.v + env.current * Math.sin(env.currentTo - s.h), ax = env.wind * Math.cos(W - s.h) - gx, az = env.wind * Math.sin(W - s.h) - gz_, q = .5 * 1.25 * Math.hypot(ax, az); add(q * ax * .65 * p.windFront, q * az * .9 * p.windSide, p.windSideX, 0, p.windHeight); }
    let bend = 0, lift_ = 0; for (const q of pull ? [].concat(pull) : []) { if (q.n > 0) add(q.n * Math.cos(q.dir), q.n * Math.sin(q.dir), q.x, q.z || 0, q.y); if (q.n > 0) bend -= q.n * Math.cos(q.dir) * (q.y + k.below); if (q.up) { lift_ += q.up; bend += q.up * q.x; F[3] -= q.up * ((q.z || 0) * Math.cos(s.heel) + (q.y + k.below) * Math.sin(s.heel)); } }
    // the line also lifts, and pulls high up: her bow goes up or down a little. Weight times arm lengthwise, only for the eye
    s.thr.forEach((q, i) => { bend += T[i] * Math.cos(q.a) * (q.f < 0 ? -1 : 1) * (p.thrDepth - k.below); }); bend += resist(k, wu) * (.5 * p.hullT - k.below); const ease = Math.min(1, dt / 2); s.trim = (s.trim || 0) + ((p.pitch || 0) + bend / (k.m * G * k.gml) - (s.trim || 0)) * ease; s.rise = (s.rise || 0) + (lift_ / (RHO * G * k.Aw) - (p.sunk || 0) - (s.rise || 0)) * ease;
    // her own weight goes with her movement over ground, the water that follows her with her movement through the water
    let du = (F[0] + (k.m * s.v + mz * wv) * s.r) / (k.m + k.mx), dv = (F[1] - (k.m * s.u + k.mx * wu) * s.r) / (k.m + mz), dr = (F[2] - (mz - k.mx) * wu * wv) / (k.Iz + k.Jz);
    // weight and following water that have moved forward or aft: the end that carries more is slower to start and slower to stop. Pushed sideways she also turns, and the other way round
    if (k.lop !== undefined) { const M = k.m + mz, J = k.Iz + k.Jz, S = k.m * k.xg + k.lop * lo.mz, a = dv * M, b = dr * J - k.m * k.xg * s.u * s.r, q = M * J - S * S; du += k.m * k.xg * s.r * s.r / (k.m + k.mx); dv = (J * a - S * b) / q; dr = (M * b - S * a) / q; }
    s.u += du * dt; s.v += dv * dt; s.r += dr * dt;
    s.hr += (F[3] - k.m * G * gz(k, s.heel) - (k.Br * (1 + .13 * Math.abs(wu)) + .34 * k.Ir * Math.abs(s.hr)) * s.hr) / k.Ir * dt; s.heel += s.hr * dt;
    if (Math.abs(s.heel) > 75 * D) { s.heel = Math.sign(s.heel) * 75 * D; s.hr = 0; }
    s.h += s.r * dt; const ch = Math.cos(s.h), sh = Math.sin(s.h);
    s.X += (s.u * ch - s.v * sh + env.current * Math.cos(env.currentTo)) * dt; s.Z += (s.u * sh + s.v * ch + env.current * Math.sin(env.currentTo)) * dt; s.t += dt;
    s.out = { T, bow: fb, F, side }; return s;
  }
  const CALM = { wind: 0, windFrom: 0, current: 0, currentTo: 0 };
  // ready-made stick settings. dir: +1 starboard, -1 port
  const SET = {
    stop: () => ({ port: { a: 0, f: 0 }, stbd: { a: 0, f: 0 }, bow: 0 }),
    ahead: f => ({ port: { a: 0, f }, stbd: { a: 0, f }, bow: 0 }),
    asternPitch: f => ({ port: { a: 0, f: -f }, stbd: { a: 0, f: -f }, bow: 0 }),
    // the thrusters turn round opposite ways, so that the side push cancels on the way
    astern: f => ({ port: { a: -Math.PI + 1e-3, f }, stbd: { a: Math.PI - 1e-3, f }, bow: 0 }),
    // k: only needed for a tractor, whose thrusters sit at the other end
    spin: (dir, f, k) => k && k.p.thrX > 0 ? { port: { a: 45 * D, f: dir > 0 ? f : -f }, stbd: { a: 135 * D, f: dir > 0 ? f : -f }, bow: 0 } : dir > 0 ? { port: { a: -45 * D, f }, stbd: { a: -135 * D, f }, bow: 1 } : { port: { a: 135 * D, f }, stbd: { a: 45 * D, f }, bow: -1 },
    // both a little to the side, one ahead and one astern, so that the turning effects cancel
    side: (dir, f, k, trim = 0) => { const p = (k || make()).p, sg = p.thrX < 0 ? 1 : -1, xt = -Math.abs(p.thrX), B = p.bowT * 1000 * G * dir, Tm = p.bollardT * 1000 * G / 2 * f; let y = 0; for (let i = 0; i < 40; i++) { const lim = Math.sqrt(Math.max(0, Tm * Tm - y * y / 4)); y = (2 * p.thrZ * lim + p.bowX * Math.abs(B)) / -xt * .5 + y * .5; } y *= 1 + trim; const fx = Math.sqrt(Math.max(0, Tm * Tm - y * y / 4)); return { port: { a: Math.atan2(y / 2 * dir, fx * dir * sg), f }, stbd: { a: Math.atan2(y / 2 * dir, -fx * dir * sg), f }, bow: dir }; }
  };
  // sidestep like someone who watches the heading: more or less push at the stern
  const keep = (s, k, dir, f, h0) => SET.side(dir, f, k, Math.max(-.8, Math.min(.8, dir * (k.p.thrX < 0 ? 1 : -1) * (wrap(s.h - h0) * 12 + s.r * 45))));
  // how heavy the water is, for everything that floats. Boats and worlds must be made again after it
  const water = v => { if (v === undefined) return SEA_.rho; SEA_.rho = v; SEA_.hear.forEach(f => f(v)); return v; };
  const TUG = { water, floats, FLORO, KINN, TRACTOR, FALCON, FLEET, make, start, step, lever, settle, cruise, asked, SET, keep, list, papers, tanks, loading, loaded: () => paper && paper.load ? loaded(paper) : null, CALM, KN, D, G, get RHO() { return RHO; }, resist, gz, wrap, shallow };
  if (globalThis.__PAPERS) papers(globalThis.__PAPERS); else if (typeof localStorage !== 'undefined') { try { const t = localStorage.getItem('papers'); if (t) { papers(t); const n = localStorage.getItem('tanks'), v = localStorage.getItem('aboard'); if (n !== null) tanks(+n); if (v) loading(JSON.parse(v)); } } catch (e) { /* no storage here, or a file that no longer fits */ } }
  if (typeof module !== 'undefined') module.exports = TUG; else window.TUG = TUG;
})();
