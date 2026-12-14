// ============================================================================
// 05-towns.js — the four towns, the canyon hideout and the landmarks.
// Each builder registers with addFeature() and is re-run, clipped, for every chunk
// it touches, so it must be deterministic (no Math.random: use the town's rng).
// Real-world details come from the research notes in BLUEPRINT.md.
// ============================================================================
"use strict";
const ROOMS = new Map(); // "x0,z0" -> { x0, z0, x1, z1, L, hgt, door: [x, z], boarded }: rooms people can live and work in
const INFO = [];     // readable plaques: { x, y, z, title, text }
const CORRALS = [];  // { name, x0, z0, x1, z1 } fenced pens used by jobs
const BOARDS = [];   // { x, y, z, town }
// Protected landmarks ("magic walls", as in Sakura Ancient World): famous buildings and natural wonders can't be
// broken, and clicking them tells you about them. Everything else, and every block you place, is yours to dig and build.
const MONUMENTS = []; // { x0, y0, z0, x1, y1, z1, title, text, allow: Set of blocks that CAN be broken (heist weak spots) }
function mon(x0, y0, z0, x1, y1, z1, title, text, allow = []) { MONUMENTS.push({ x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), title, text, allow: new Set(allow) }); }
function monumentAt(x, y, z) {
  for (const m of MONUMENTS) if (x >= m.x0 && x <= m.x1 && z >= m.z0 && z <= m.z1 && y >= m.y0 && y <= m.y1) return m;
  const t = terrain(x, z);
  if (y >= t.h) return null; // only the landform itself, not what's built on top
  if (t.sub === SUB.BUTTE && y > 23) return NAT.butte;
  if (t.sub === SUB.CHIMNEY) return NAT.chimney;
  if (t.sub === SUB.TENT && y > 22) return NAT.tent;
  if (t.sub === SUB.GHOST && y >= 37 && !(Math.abs(x - HIDEOUT.x) <= 16 && z > HIDEOUT.z - 22 && z < HIDEOUT.z + 16)) return NAT.ghost;
  return null; }
const NAT = {
  butte: { title: "Monument Valley–style butte", text: "The real Monument Valley is a Navajo Nation Tribal Park. Its buttes are layers of sandstone carved by wind and water over millions of years.", allow: new Set() },
  chimney: { title: "Chimney Rock", text: "A tall spire of Entrada sandstone. Its harder cap keeps the soft rock underneath from washing away.", allow: new Set() },
  tent: { title: "Tent Rocks", text: "Cones of soft volcanic ash rock, each protected by a harder caprock. Kasha-Katuwe means 'white cliffs' in the Keresan language of Cochiti Pueblo.", allow: new Set() },
  ghost: { title: "Striped cliffs", text: "Red, orange and cream bands of rock laid down over millions of years. Painters and scientists love these cliffs.", allow: new Set() },
};
function playerPlaced(x, y, z) { const m = G.edits.get(ck(x >> 4, z >> 4)); if (!m) return false; const v = m.get((x & 15) + (z & 15) * CH + y * CH * CH); return v !== undefined && v !== 0; }
function magicWall(x, y, z, b) { if (playerPlaced(x, y, z)) return null; const m = monumentAt(x, y, z); if (!m || m.allow.has(b)) return null; return m; }

// Clipped building helpers bound to one chunk context
function tb(ctx) {
  const X0 = ctx.x0, Z0 = ctx.z0, X1 = X0 + CH - 1, Z1 = Z0 + CH - 1;
  const T = { posts: [],
    set: (x, y, z, b) => ctx.set(x, y, z, b),
    box(x0, y0, z0, x1, y1, z1, b) { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
      for (let x = Math.max(x0, X0); x <= Math.min(x1, X1); x++) for (let z = Math.max(z0, Z0); z <= Math.min(z1, Z1); z++) for (let y = y0; y <= y1; y++) ctx.set(x, y, z, b); },
    walls(x0, y0, z0, x1, y1, z1, b) { for (let x = Math.max(x0, X0); x <= Math.min(x1, X1); x++) for (let z = Math.max(z0, Z0); z <= Math.min(z1, Z1); z++) if (x === x0 || x === x1 || z === z0 || z === z1) for (let y = y0; y <= y1; y++) ctx.set(x, y, z, b); },
    // a simple house: floor, walls, flat roof, door gap, windows
    house(x0, z0, x1, z1, L, hgt, wall, roof, o = {}) {
      T.box(x0, L, z0, x1, L, z1, o.floor || B.PLANKS); T.box(x0 + 1, L + 1, z0 + 1, x1 - 1, L + hgt, z1 - 1, 0);
      ROOMS.set(`${x0},${z0}`, { x0, z0, x1, z1, L, hgt, door: o.door || [Math.round((x0 + x1) / 2), z1], boarded: !!o.boarded });
      T.walls(x0, L + 1, z0, x1, L + hgt, z1, wall); T.box(x0, L + hgt + 1, z0, x1, L + hgt + 1, z1, roof);
      if (o.parapet) T.walls(x0, L + hgt + 2, z0, x1, L + hgt + 2, z1, wall);
      const [dx, dz] = o.door || [Math.round((x0 + x1) / 2), z1];
      const alongX = dz === z0 || dz === z1, w2 = o.narrow ? 0 : 1, ex = alongX ? dx + w2 : dx, ez = alongX ? dz : dz + w2; // double doors: 2 wide, 3 tall (people are 2+ blocks with hats)
      T.box(dx, L + 1, dz, ex, L + 3, ez, 0);
      if (alongX) for (const p of T.posts) if (p.x >= dx && p.x <= ex && Math.abs(p.z - dz) <= 4) { T.box(p.x, p.y0, p.z, p.x, p.y1, p.z, 0); // a porch post in front of the door: move it beside the doorway
        for (const nx of [dx - 1, ex + 1]) T.box(nx, p.y0, p.z, nx, p.y1, p.z, B.FENCE); } if (o.doorColor && hgt >= 4) { /* painted door frame */ T.box(dx, L + 4, dz, ex, L + 4, ez, o.doorColor); }
      if (o.windows !== false) for (let x = x0 + 2; x < x1 - 1; x += 3) if (Math.abs(x - dx) > 1) { T.set(x, L + 2, z0, B.GLASS); T.set(x, L + 2, z1, o.boarded ? B.PLANKS : B.GLASS); }
      if (o.vigas) for (let x = x0 + 1; x < x1; x += 2) { T.set(x, L + hgt, z0 - 1, B.LOG); T.set(x, L + hgt, z1 + 1, B.LOG); } // roof beams poking out
      if (o.lantern) { if (dz === z0 || dz === z1) T.set(dx + 2, L + 3, dz + (dz === z1 ? 1 : -1), B.LANTERN); else T.set(dx + (dx === x1 ? 1 : -1), L + 3, dz + 2, B.LANTERN); } // beside the double door
    },
    // a gabled roof running along x (planks under shingles)
    gable(x0, z0, x1, z1, y, mat) { let a = z0 - 1, b = z1 + 1, yy = y; while (a <= b) { T.box(x0 - 1, yy, a, x1 + 1, yy, a, mat); T.box(x0 - 1, yy, b, x1 + 1, yy, b, mat);
      if (a !== b) { T.box(x0, yy, a + 1, x0, yy, b - 1, B.PLANKS); T.box(x1, yy, a + 1, x1, yy, b - 1, B.PLANKS); } a++; b--; yy++; } },
    // a false-front store: tall square facade hiding a gabled roof (Tombstone / Virginia City)
    falseFront(x0, z0, x1, z1, L, facadeZ, wall, trim, R, sign, kind) { const hgt = 4 + Math.floor(R() * 2), out = facadeZ === z1 ? 1 : -1;
      T.house(x0, z0, x1, z1, L, hgt, wall, B.SHINGLE, { door: [Math.round((x0 + x1) / 2), facadeZ], windows: true, lantern: true });
      if (kind) T.interior(kind, x0, x1, facadeZ === z1 ? z0 : z1, out, facadeZ, L);
      if (kind && kind.startsWith("saloon")) T.box(Math.round((x0 + x1) / 2), L + 1, facadeZ, Math.round((x0 + x1) / 2) + 1, L + 1, facadeZ, B.SALOON_DOOR);
      if (sign) addSign((x0 + x1 + 1) / 2, L + hgt + 2.5, facadeZ + (out > 0 ? 1 : 0), out > 0 ? "pz" : "nz", sign, x1 - x0 + 0.4, 1.3);
      T.box(x0, L + hgt + 1, facadeZ, x1, L + hgt + 3, facadeZ, wall); T.box(x0, L + hgt + 4, facadeZ, x1, L + hgt + 4, facadeZ, trim);
      T.gable(x0, Math.min(z0, z1), x1, Math.max(z0, z1), L + hgt + 1, B.SHINGLE);
      T.box(x0, L + hgt + 1, facadeZ, x1, L + hgt + 3, facadeZ, wall); T.box(x0, L + hgt + 4, facadeZ, x1, L + hgt + 4, facadeZ, trim); },
    // a two-storey saloon or hotel: upper floor, stairs, swinging doors, and a railed balcony over the boardwalk
    bigFront(x0, z0, x1, z1, L, facadeZ, wall, trim, sign, kind) { const hgt = 8, out = facadeZ === z1 ? 1 : -1, back = facadeZ === z1 ? z0 : z1, dx = Math.round((x0 + x1) / 2);
      T.house(x0, z0, x1, z1, L, hgt, wall, B.SHINGLE, { door: [dx, facadeZ], windows: true, lantern: true });
      T.box(x0 + 1, L + 4, z0 + 1, x1 - 1, L + 4, z1 - 1, B.PLANKS); T.box(x1 - 1, L + 4, back - out * 2, x1 - 1, L + 4, back - out * 6, 0); // upper floor with a stair well
      for (let k = 0; k < 4; k++) T.box(x1 - 1, L + 1, back - out * (6 - k), x1 - 1, L + k, back - out * (6 - k), B.PLANKS);              // stairs up the side wall
      for (let x = x0 + 2; x < x1 - 1; x += 3) T.box(x, L + 6, facadeZ, x, L + 7, facadeZ, B.GLASS);                                     // upper windows
      T.box(dx, L + 5, facadeZ, dx, L + 6, facadeZ, 0);                                                                                  // door out to the balcony
      T.box(x0, L + 4, facadeZ + out, x1, L + 4, facadeZ + out * 3, B.PLANKS);                                                           // balcony floor (over the boardwalk roof)
      for (let x = x0; x <= x1; x++) T.set(x, L + 5, facadeZ + out * 3, B.FENCE); for (let k = 1; k <= 3; k++) { T.set(x0, L + 5, facadeZ + out * k, B.FENCE); T.set(x1, L + 5, facadeZ + out * k, B.FENCE); }
      for (const x of [x0, x1]) T.box(x, L + 1, facadeZ + out * 3, x, L + 3, facadeZ + out * 3, B.LOG);                                  // posts holding it up
      T.box(x0, L + hgt + 1, facadeZ, x1, L + hgt + 3, facadeZ, wall); T.box(x0, L + hgt + 4, facadeZ, x1, L + hgt + 4, facadeZ, trim);
      T.gable(x0, Math.min(z0, z1), x1, Math.max(z0, z1), L + hgt + 1, B.SHINGLE); T.box(x0, L + hgt + 1, facadeZ, x1, L + hgt + 3, facadeZ, wall); T.box(x0, L + hgt + 4, facadeZ, x1, L + hgt + 4, facadeZ, trim);
      if (kind === "saloon") { T.box(dx, L + 1, facadeZ, dx + 1, L + 1, facadeZ, B.SALOON_DOOR); T.box(dx, L + 2, facadeZ, dx + 1, L + 2, facadeZ, 0); }
      T.interior(kind, x0, x1, back, out, facadeZ, L);
      addSign((x0 + x1 + 1) / 2, L + hgt + 2.5, facadeZ + (out > 0 ? 1 : 0), out > 0 ? "pz" : "nz", sign, x1 - x0 + 0.4, 1.6); },
    // simple interiors so walking inside feels rewarding. back: z of the back wall, dir: +1/-1 from the back toward the street (= "out" of the facade)
    interior(kind, x0, x1, back, dir, facadeZ, L) { const zb = back + dir;
      if (kind) for (const r of ROOMS.values()) if (r.x0 === x0 && r.x1 === x1 && r.z0 === Math.min(back, facadeZ) && r.z1 === Math.max(back, facadeZ)) { r.kind = kind; r.keep = { x: Math.round((x0 + x1) / 2), z: zb + dir }; } // who works here, and where
      if (kind && kind.startsWith("saloon")) { const zc = zb + dir * 2, pz = facadeZ + (facadeZ > back ? -2 : 2);
        for (let x = x0 + 1; x <= x1 - 3; x++) saloonSpot(x, L + 1, zc, "bar"); saloonSpot(x0 + 1, L + 1, pz, "piano"); saloonSpot(x0 + 1, L + 2, pz, "piano");
        if (kind === "saloon_hay") { for (let x = x0 + 1; x <= x1 - 3; x += 2) T.set(x, L + 1, zc + dir, B.HAY);                        // hay-bale bar stools
          T.set(x1, L + 2, zb + dir * 4, B.WANTED); saloonSpot(x1, L + 2, zb + dir * 4, "rumors"); } }                                       // the gold-panners' rumour board
      if (kind && kind.startsWith("saloon")) { T.box(x0 + 1, L + 2, zb, x1 - 2, L + 2, zb, B.GLASS); T.box(x0 + 1, L + 1, zb, x1 - 2, L + 1, zb, B.PLANKS);   // bottles on a back shelf
        T.box(x0 + 1, L + 1, zb + dir * 2, x1 - 3, L + 1, zb + dir * 2, B.WEATHERED);                                                           // the bar counter
        for (let x = x0 + 2; x < x1 - 2; x += 3) T.set(x, L + 1, facadeZ + (facadeZ > back ? -3 : 3), B.PLANKS);                  // tables
        T.box(x0 + 1, L + 1, facadeZ + (facadeZ > back ? -2 : 2), x0 + 1, L + 2, facadeZ + (facadeZ > back ? -2 : 2), B.WEATHERED); }        // the piano
      if (kind === "sheriff") { T.box(x0 + 1, L + 1, zb + dir * 2, x1 - 1, L + 3, zb + dir * 2, B.IRON_BARS); T.set(x0 + 2, L + 1, zb, B.HAY);   // jail cell with a straw bed
        T.set(x0 + 2, L + 1, facadeZ + (facadeZ > back ? -2 : 2), B.PLANKS); T.set(x1 - 1, L + 2, facadeZ + (facadeZ > back ? -1 : 1), B.WANTED); }
      if (kind === "bank") { T.box(x0 + 1, L + 1, zb + dir * 3, x1 - 2, L + 1, zb + dir * 3, B.WEATHERED); T.box(x0 + 1, L + 2, zb + dir * 3, x1 - 2, L + 3, zb + dir * 3, B.IRON_BARS); }
      if (kind === "store") { T.box(x0 + 1, L + 2, zb, x1 - 1, L + 2, zb, B.PLANKS); T.set(x0 + 1, L + 1, zb, B.HAY); T.set(x1 - 1, L + 1, zb, B.LOG); T.box(x0 + 2, L + 1, zb + dir * 3, x1 - 2, L + 1, zb + dir * 3, B.WEATHERED); for (let x = x0 + 2; x <= x1 - 2; x++) shopSpot(x, L + 1, zb + dir * 3, "store"); }
      if (kind === "gunsmith") { T.box(x0 + 1, L + 1, zb, x1 - 1, L + 1, zb, B.WEATHERED); T.set(x0 + 1, L + 2, zb, B.LANTERN);   // workbench under the gun rack (09d-arsenal.js hangs the guns)
        T.box(x0 + 1, L + 1, zb + dir * 3, x1 - 1, L + 1, zb + dir * 3, B.WEATHERED); T.set(x1 - 1, L + 1, zb + dir * 5, B.HAY);
        for (let x = x0 + 1; x <= x1 - 1; x++) shopSpot(x, L + 1, zb + dir * 3, "gunsmith", (TOWNS.find(t => Math.hypot(t.cx - x0, t.cz - zb) < t.r + 10) || { name: "Frontier" }).name + " Gunsmith"); }
      if (kind === "barber") { T.box(x0 + 1, L + 2, zb, x1 - 1, L + 2, zb, B.GLASS); T.box(x0 + 1, L + 1, zb, x1 - 1, L + 1, zb, B.WHITEWASH);   // mirrors over a washbasin counter
        const cxm = Math.round((x0 + x1) / 2); T.set(cxm, L + 1, zb + dir * 2, B.RED_PAINT); T.set(x0 + 1, L + 1, zb + dir * 3, B.RED_PAINT); T.set(x0 + 1, L + 2, zb + dir * 3, B.WHITEWASH); // chair + barber pole
        shopSpot(cxm, L + 1, zb + dir * 2, "barber", "Frontier Barber"); for (let x = x0 + 1; x <= x1 - 1; x++) shopSpot(x, L + 1, zb, "barber", "Frontier Barber"); }
      if (kind === "bakery") { T.box(x0 + 1, L + 1, zb, x1 - 1, L + 1, zb, B.BRICK); T.box(x0 + 1, L + 2, zb, x1 - 1, L + 2, zb, B.HAY); T.box(x0 + 2, L + 1, zb + dir * 3, x1 - 2, L + 1, zb + dir * 3, B.WEATHERED);
        for (let x = x0 + 2; x <= x1 - 2; x++) shopSpot(x, L + 1, zb + dir * 3, "bakery", "Frontier Bakery"); }
      if (kind === "hotel") for (let x = x0 + 1; x < x1 - 2; x += 3) { T.set(x, L + 5, zb, B.RED_PAINT); T.set(x, L + 5, zb + dir, B.WHITEWASH); T.set(x, L + 1, zb + dir * 3, B.WEATHERED); }
      if (kind === "livery") { T.box(x0 + 1, L + 1, zb, x1 - 1, L + 2, zb, B.HAY); T.box(x0 + 1, L + 1, zb + dir * 3, x1 - 1, L + 1, zb + dir * 3, B.FENCE); } },
    boardwalk(x0, z0, x1, z1, L, roofY) { T.box(x0, L, z0, x1, L, z1, B.WEATHERED); if (roofY) { T.box(x0, roofY, z0, x1, roofY, z1, B.PLANKS);
      for (let x = x0; x <= x1; x += 8) { const zz = Math.abs(z1 - z0) > 1 ? z1 : z0; T.box(x, L + 1, zz, x, roofY - 1, zz, B.FENCE); T.posts.push({ x, z: zz, y0: L + 1, y1: roofY - 1 }); } } },
    fenceRing(x0, z0, x1, z1, y, gate) { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if ((x === x0 || x === x1 || z === z0 || z === z1) && !(gate && gate(x, z))) T.set(x, y, z, B.FENCE); },
    cottonwood(x, z, y) { for (let k = 0; k < 5; k++) T.set(x, y + k, z, B.LOG); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -1; c <= 1; c++) if (a * a + b * b + c * c * 2 <= 6) T.set(x + a, y + 6 + c, z + b, B.LEAVES); },
    wagon(x, z, y, along) { const [dx, dz] = along ? [1, 0] : [0, 1]; for (let i = 0; i < 4; i++) { T.set(x + dx * i, y + 1, z + dz * i, B.PLANKS); T.set(x + dx * i, y + 2, z + dz * i, B.WHITEWASH); T.set(x + dx * i + dz, y + 2, z + dz * i + dx, B.WHITEWASH); T.set(x + dx * i, y + 3, z + dz * i, B.WHITEWASH); T.set(x + dx * i + dz, y + 3, z + dz * i + dx, B.WHITEWASH); T.set(x + dx * i + dz, y + 1, z + dz * i + dx, B.PLANKS); } },
    board(x, y, z) { T.set(x, y, z, B.FENCE); T.set(x, y + 1, z, B.TOWN_BOARD); },
  };
  return T; }

// ---------- Painted wooden signs on the false fronts (flat lit planes, made once) ----------
// clickable saloon fittings: "x,y,z" → "bar" | "piano" | "rumors" (see openBar / playPiano in 08-folk.js)
const SALOON_SPOTS = new Map(); const saloonSpot = (x, y, z, what) => SALOON_SPOTS.set(`${x},${y},${z}`, what);
// clickable shop counters: "x,y,z" → { kind: store | barber | bakery | blacksmith, label } (see openShopCounter in 08-folk.js)
const SHOP_SPOTS = new Map(); const shopSpot = (x, y, z, kind, label) => SHOP_SPOTS.set(`${x},${y},${z}`, { kind, label });
// furnishing for Cheyenne's brick shops and Santa Fe's buildings (from Gemini's interior proposal, reviewed)
const CHEY_KINDS = {
  "HOTEL": "hotel", "GRAND HOTEL": "hotel",
  "BANK": "bank", "LAND OFFICE": "bank",
  "BARBER": "barber",
  "BAKERY": "bakery",
  "TELEGRAPH": "office", "NEWSPAPER": "office",
  "OPERA HOUSE": "theatre",
  "DRY GOODS": "store", "GUNSMITH": "gunsmith",
  "MERCANTILE": "store", "DRUGSTORE": "store",
};

function furnishCheyenneShop(T, nm, x0, x1, z0, z1, L, hh, side) {
  const kind = CHEY_KINDS[nm];
  if (!kind) return;
  const back = side < 0 ? x0 : x1;
  const dir = side < 0 ? 1 : -1;
  const xb = back + dir; // 1 block inside the back wall

  if (kind === "gunsmith") {
    T.box(xb, L + 1, z0 + 1, xb, L + 1, z1 - 1, B.WEATHERED);      // workbench (09d-arsenal.js hangs the guns on the side walls)
    T.box(xb + dir * 3, L + 1, z0 + 2, xb + dir * 3, L + 1, z1 - 2, B.WEATHERED); // counter
    for (let z = z0 + 2; z <= z1 - 2; z++) shopSpot(xb + dir * 3, L + 1, z, "gunsmith", "Cheyenne Gunsmith");
  } else if (kind === "store") {
    T.box(xb, L + 1, z0 + 1, xb, L + 1, z1 - 1, B.PLANKS);         // lower shelf
    T.box(xb, L + 2, z0 + 1, xb, L + 2, z1 - 1, B.PLANKS);         // upper shelf
    T.set(xb, L + 1, z0 + 2, B.HAY);
    T.set(xb, L + 1, z1 - 2, B.LOG);
    T.box(xb + dir * 3, L + 1, z0 + 2, xb + dir * 3, L + 1, z1 - 2, B.WEATHERED); // counter
    for (let z = z0 + 2; z <= z1 - 2; z++) shopSpot(xb + dir * 3, L + 1, z, "store", nm);
  } else if (kind === "barber") {
    T.box(xb, L + 2, z0 + 1, xb, L + 2, z1 - 1, B.GLASS);          // mirrors
    T.box(xb, L + 1, z0 + 1, xb, L + 1, z1 - 1, B.WHITEWASH);      // wash counter
    for (const cz of [z0 + 2, z1 - 2]) {
      T.set(xb + dir * 2, L + 1, cz, B.RED_PAINT);                 // barber chairs
      shopSpot(xb + dir * 2, L + 1, cz, "barber", "Cheyenne Barber");
    }
    T.set(xb + dir * 4, L + 1, z0 + 1, B.RED_PAINT);               // barber pole
    T.set(xb + dir * 4, L + 2, z0 + 1, B.WHITEWASH);
  } else if (kind === "bakery") {
    T.box(xb, L + 1, z0 + 1, xb, L + 2, z1 - 1, B.BRICK);          // brick ovens
    T.set(xb, L + 1, z0 + 3, B.LANTERN);                           // warm oven glow
    T.box(xb + dir * 3, L + 1, z0 + 2, xb + dir * 3, L + 1, z1 - 2, B.WEATHERED);
    T.set(xb + dir * 3, L + 2, z0 + 2, B.HAY);                     // fresh bread display
    for (let z = z0 + 2; z <= z1 - 2; z++) shopSpot(xb + dir * 3, L + 1, z, "bakery", "Cheyenne Bakery");
  } else if (kind === "bank") {
    T.box(xb + dir * 3, L + 1, z0 + 1, xb + dir * 3, L + 1, z1 - 1, B.WEATHERED);
    T.box(xb + dir * 3, L + 2, z0 + 1, xb + dir * 3, L + 3, z1 - 1, B.IRON_BARS); // teller cage
    T.set(xb, L + 1, z0 + 3, B.VAULT_STEEL);                       // safe/strongbox (steel: no free gold to mine)
  } else if (kind === "hotel") {
    T.box(xb + dir * 3, L + 1, z0 + 2, xb + dir * 3, L + 1, z1 - 2, B.WEATHERED); // reception desk
    T.set(xb + dir * 3, L + 2, z0 + 2, B.LANTERN);
    // cozy lobby seating
    T.set(xb, L + 1, z0 + 2, B.RED_PAINT);
    T.set(xb, L + 1, z1 - 2, B.RED_PAINT);
  } else if (kind === "office") {
    T.box(xb + dir * 2, L + 1, z0 + 2, xb + dir * 2, L + 1, z1 - 2, B.PLANKS);    // desk
    T.set(xb + dir * 2, L + 2, z0 + 2, B.LANTERN);                                // desk lamp
    T.set(xb, L + 2, z0 + 3, B.WANTED);                                           // bulletins/press board
  } else if (kind === "theatre") {
    T.box(xb, L + 1, z0 + 1, xb + dir, L + 1, z1 - 1, B.PLANKS);                  // stage
    T.box(xb, L + 2, z0 + 1, xb, L + 4, z0 + 1, B.RED_PAINT);                     // left curtain
    T.box(xb, L + 2, z1 - 1, xb, L + 4, z1 - 1, B.RED_PAINT);                     // right curtain
    for (const rx of [xb + dir * 4, xb + dir * 6]) {
      T.box(rx, L + 1, z0 + 2, rx, L + 1, z1 - 2, B.WEATHERED);                   // audience benches
    }
  }
}
function furnishSantaFe(T, cx, cz, L, st) {
  // 1. Palace of the Governors (cx-26..cx+26, cz-34..cz-24, door at cx, cz-24)
  // Red adobe runner rug, glass museum/relic display cases, and interior lanterns
  T.box(cx - 2, L, cz - 32, cx + 2, L, cz - 25, B.RED_PAINT);
  for (let x = cx - 20; x <= cx + 20; x += 10) {
    if (Math.abs(x - cx) < 4) continue;
    T.box(x - 1, L + 1, cz - 32, x + 1, L + 1, cz - 32, B.PLANKS);
    T.set(x, L + 2, cz - 32, x < cx ? B.TURQUOISE : B.FOSSIL);
    T.set(x - 1, L + 2, cz - 32, B.GLASS);
    T.set(x + 1, L + 2, cz - 32, B.GLASS);
    T.set(x, L + 4, cz - 29, B.LANTERN);
  }
  // Governor's desk facing the entrance
  T.box(cx - 2, L + 1, cz - 31, cx + 2, L + 1, cz - 31, B.WEATHERED);
  T.set(cx, L + 2, cz - 31, B.LANTERN);

  // 2. Six Plaza Adobe Homes/Shops (same coords as `homes` in buildSantaFe)
  const homes = [
    [-36, -14, -26, -4], [-36, 2, -26, 12], [26, 2, 36, 12],
    [-14, 24, -4, 33], [4, 24, 14, 33], [-36, 18, -26, 26],
  ];
  homes.forEach(([a, b, c, d], i) => {
    const x0 = cx + a, z0 = cz + b, x1 = cx + c, z1 = cz + d;
    const backZ = b > 0 ? z1 - 1 : z0 + 1;
    const midX = Math.round((x0 + x1) / 2);
    // Warm adobe rug + wooden table + lantern
    T.box(midX - 1, L, Math.round((z0 + z1) / 2) - 1, midX + 1, L, Math.round((z0 + z1) / 2) + 1, i % 2 ? B.BLUE_PAINT : B.RED_PAINT);
    if (i < 2) {
      // Two west-side plaza buildings work as adobe trading shops
      T.box(x0 + 2, L + 1, backZ, x1 - 2, L + 1, backZ, B.PLANKS);
      T.box(x0 + 2, L + 2, backZ, x1 - 2, L + 2, backZ, B.PLANKS);
      const cntZ = b > 0 ? backZ - 2 : backZ + 2;
      T.box(x0 + 2, L + 1, cntZ, x1 - 2, L + 1, cntZ, B.WEATHERED);
      for (let x = x0 + 2; x <= x1 - 2; x++) shopSpot(x, L + 1, cntZ, i === 0 ? "gunsmith" : "store", i === 0 ? "Santa Fe General Store & Gunsmith" : "Adobe Curios & Trade");
    } else {
      // Cozy home interior: woven bed, crate, table & lantern
      T.set(x0 + 2, L + 1, backZ, B.RED_PAINT);
      T.set(x0 + 3, L + 1, backZ, B.WHITEWASH);
      T.set(x1 - 2, L + 1, backZ, B.PLANKS);
      T.set(x1 - 2, L + 2, backZ, B.LANTERN);
      T.set(x1 - 3, L + 1, backZ, B.HAY);
    }
  });

  // 3. San Miguel Chapel (cx+22..cx+30, cz+22..cz+40, door at cx+26, cz+22)
  for (let z = cz + 26; z <= cz + 35; z += 3) {
    T.box(cx + 23, L + 1, z, cx + 25, L + 1, z, B.PLANKS);         // west pews
    T.box(cx + 27, L + 1, z, cx + 29, L + 1, z, B.PLANKS);         // east pews
  }
  T.box(cx + 24, L + 1, cz + 38, cx + 28, L + 1, cz + 39, B.SANDSTONE); // altar
  T.set(cx + 26, L + 2, cz + 39, B.GOLD_BLOCK);
  T.set(cx + 24, L + 2, cz + 38, B.LANTERN);
  T.set(cx + 28, L + 2, cz + 38, B.LANTERN);

  // 4. Loretto Chapel (cx-32..cx-24, cz+28..cz+44, door at cx-28, cz+28)
  for (let z = cz + 32; z <= cz + 38; z += 3) {
    T.box(cx - 31, L + 1, z, cx - 29, L + 1, z, B.PLANKS);
    T.box(cx - 27, L + 1, z, cx - 25, L + 1, z, B.PLANKS);
  }
  T.box(cx - 30, L + 1, cz + 42, cx - 26, L + 1, cz + 42, B.WHITEWASH); // altar
  // Famous spiral staircase in the south-east corner!
  const spiral = [
    [cx - 26, L + 1, cz + 41], [cx - 25, L + 2, cz + 41], [cx - 25, L + 3, cz + 42],
    [cx - 26, L + 4, cz + 43], [cx - 27, L + 5, cz + 42],
  ];
  for (const [sx, sy, sz] of spiral) T.set(sx, sy, sz, B.PLANKS);

  // 5. The "Oldest House" (cx+32..cx+37, cz+30..cz+39, door at cx+34, cz+30)
  T.box(cx + 33, L + 1, cz + 35, cx + 36, L + 3, cz + 35, B.ADOBE); // two-room divider wall
  T.box(cx + 34, L + 1, cz + 35, cx + 34, L + 3, cz + 35, 0);       // interior doorway
  T.set(cx + 36, L + 1, cz + 33, B.PLANKS);
  T.set(cx + 36, L + 2, cz + 33, B.LANTERN);
  T.set(cx + 35, L + 1, cz + 38, B.HAY);

  // 6. Cathedral of St. Francis (under construction: scaffolding + stone blocks)
  T.box(cx + 42, L + 1, cz - 6, cx + 44, L + 2, cz - 2, B.SANDSTONE); // unfinished altar
  T.set(cx + 35, L + 1, cz - 8, B.SANDSTONE);
  T.set(cx + 36, L + 1, cz - 8, B.PLANKS);
  T.set(cx + 35, L + 2, cz - 8, B.LANTERN);

  // 7. Rebuilt Blacksmith (stage >= 3: cx+26..cx+34, cz+14..cz+20)
  if (st >= 3) {
    T.set(cx + 30, L + 1, cz + 17, B.VAULT_STEEL);                 // iron anvil
    T.set(cx + 28, L + 1, cz + 16, B.WATER);                       // quench bucket
    shopSpot(cx + 30, L + 1, cz + 17, "blacksmith", "Santa Fe Blacksmith");
  }

  // 8. Rebuilt Bakery (stage >= 4: cx-26..cx-18, cz-18..cz-10)
  if (st >= 4) {
    T.box(cx - 25, L + 1, cz - 17, cx - 19, L + 1, cz - 17, B.PLANKS); // back shelf
    T.box(cx - 25, L + 2, cz - 17, cx - 19, L + 2, cz - 17, B.HAY);    // fresh loaves
    T.box(cx - 24, L + 1, cz - 14, cx - 20, L + 1, cz - 14, B.WEATHERED); // counter
    T.set(cx - 24, L + 2, cz - 14, B.LANTERN);
    for (let x = cx - 24; x <= cx - 20; x++) shopSpot(x, L + 1, cz - 14, "bakery", "Santa Fe Bakery");
  }
}
// Cheyenne's walls: red brick only for the grand buildings, so they stand out; the rest are sandstone, whitewash and timber
const CHEY_WALL = { "HOTEL": B.SANDSTONE, "TELEGRAPH": B.WHITEWASH, "LAND OFFICE": B.SANDSTONE, "DRY GOODS": B.WEATHERED, "GUNSMITH": B.WEATHERED,
  "NEWSPAPER": B.WHITEWASH, "DRUGSTORE": B.WHITEWASH, "MERCANTILE": B.PLANKS, "BARBER": B.WEATHERED, "BAKERY": B.SANDSTONE }; // BANK, UNION SALOON, OPERA HOUSE, GRAND HOTEL stay brick
const CHEY_GRAND = new Set(["BANK", "UNION SALOON", "OPERA HOUSE", "GRAND HOTEL"]);
const SIGNS = new Map(), CHEY_SIGNS = ["HOTEL", "TELEGRAPH", "BANK", "UNION SALOON", "LAND OFFICE", "DRY GOODS", "GUNSMITH", "NEWSPAPER", "OPERA HOUSE", "DRUGSTORE", "GRAND HOTEL", "MERCANTILE", "BARBER", "BAKERY"];
function addSign(x, y, z, face, text, w, h) { if (!text) return; addDecal(x, y, z, face, w, h, (g, c) => {
  // grand places get dark wood with gold letters; everyday shops get faded cream paint with brown letters
  // official buildings get a riveted iron plate with gold letters
  const metal = /BANK|ASSAY|SHERIFF|MARSHAL|GUNSMITH|TELEGRAPH|DEPOT|LAND OFFICE|JAIL|POST OFFICE/i.test(text), grand = metal || /SALOON|HOTEL|OPERA|THEATRE|PALACE|EXCHANGE|CANTINA/i.test(text);
  const cols = metal ? ["#2e3236", "#34383c", "#2a2e32"] : grand ? ["#3a2414", "#44291a", "#3e2616"] : ["#d8c8a0", "#e2d4ae", "#d0bf94"];
  g.fillStyle = cols[0]; g.fillRect(0, 0, c.width, c.height); if (!metal) for (let yy = 0; yy < c.height; yy += 12) { g.fillStyle = yy % 24 ? cols[1] : cols[2]; g.fillRect(0, yy, c.width, 11); }
  if (metal) { const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, "#4a5056"); gr.addColorStop(1, "#24282c"); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    for (const [rx, ry] of [[12, 12], [c.width - 12, 12], [12, c.height - 12], [c.width - 12, c.height - 12]]) { g.fillStyle = "#8a6a2a"; g.beginPath(); g.arc(rx, ry, 5, 0, 7); g.fill(); g.fillStyle = "#f0d080"; g.beginPath(); g.arc(rx - 1.5, ry - 1.5, 2, 0, 7); g.fill(); } }
  g.strokeStyle = metal ? "#b8923e" : grand ? "#c8963e" : "#4a2e16"; g.lineWidth = 5; g.strokeRect(3, 3, c.width - 6, c.height - 6);
  let fs = Math.floor(c.height * 0.62); g.font = `bold ${fs}px Georgia, serif`; while (g.measureText(text).width > c.width - 24 && fs > 10) { fs--; g.font = `bold ${fs}px Georgia, serif`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = grand ? "#120a04" : "#f4ecd4"; g.fillText(text, c.width / 2 + 2, c.height / 2 + 3); g.fillStyle = grand ? "#f0c860" : "#4a2a12"; g.fillText(text, c.width / 2, c.height / 2); }); }
// a flat painted panel on a wall (signs, barn doors). face: which way it looks (px/nx/pz/nz). Made once per spot.
function addDecal(x, y, z, face, w, h, draw) {
  const key = `${x},${y},${z},${face}`; if (SIGNS.has(key) || !G.scene) return;
  const c = document.createElement("canvas"), px = 48; c.width = Math.round(w * px); c.height = Math.round(h * px); const g = c.getContext("2d"); draw(g, c);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }));
  const d = 0.03; if (face === "pz") m.position.set(x, y, z + d); else if (face === "nz") { m.position.set(x, y, z - d); m.rotation.y = Math.PI; }
  else if (face === "px") { m.position.set(x + d, y, z); m.rotation.y = Math.PI / 2; } else { m.position.set(x - d, y, z); m.rotation.y = -Math.PI / 2; }
  G.scene.add(m); SIGNS.set(key, m); }

function info(x, y, z, title, text) { INFO.push({ x, y, z, title, text }); }

// ---------- SANTA FE (New Mexico) — Act 1 home base ----------
function buildSantaFe() {
  const t = TOWNS.find(t => t.key === "santafe"), cx = t.cx, cz = t.cz, L = t.L;
  BOARDS.push({ x: cx + 3, y: L + 2, z: cz + 3, town: "santafe" });
  CORRALS.push({ name: "Santa Fe ranch corral", x0: cx - 58, z0: cz - 8, x1: cx - 42, z1: cz + 8 });
  info(cx, L + 6, cz, "Soldiers' Monument", "This stone obelisk was put up in Santa Fe's plaza in 1867.");
  info(cx, L + 4, cz - 26, "Palace of the Governors", "Built around 1610–1618, it is called the oldest public building in the U.S. still in use. Its long porch on posts is called a portal.");
  info(cx + 26, L + 4, cz + 26, "San Miguel Chapel", "Often called the oldest church in the U.S. Its first written record is from 1628, and it was rebuilt in 1710.");
  info(cx - 28, L + 4, cz + 28, "Loretto Chapel", "Finished in 1878. Legend says a mystery carpenter built its spiral staircase with no centre pole, then vanished without being paid.");
  info(cx + 33, L + 4, cz - 4, "Cathedral of St. Francis (being built)", "Built from 1869 to 1886. The builders ran out of money, so its pointy steeples were never added!");
  info(cx + 20, L + 3, cz + 20, "End of the Santa Fe Trail", "Wagons took about two months to cross about 1,400 km from Missouri to this plaza.");
  info(cx - 50, L + 3, cz - 9, "Ranch corral", "Bring roped horses and cows here for Frontier Jobs.");
  mon(cx - 1, L + 1, cz - 1, cx + 1, L + 6, cz + 1, "Soldiers' Monument", "This stone obelisk was put up in Santa Fe's plaza in 1867.");
  mon(cx - 26, L, cz - 34, cx + 26, L + 6, cz - 21, "Palace of the Governors", "Built around 1610–1618, it is called the oldest public building in the U.S. still in use.");
  mon(cx + 22, L, cz + 22, cx + 30, L + 11, cz + 40, "San Miguel Chapel", "Often called the oldest church in the U.S. Its first written record is from 1628; it was rebuilt in 1710.");
  mon(cx + 32, L, cz + 30, cx + 37, L + 5, cz + 39, "The 'Oldest House'", "A tiny two-room adobe house with walls of sun-dried mud bricks. 'Oldest' is a local claim.");
  mon(cx - 33, L, cz + 27, cx - 23, L + 14, cz + 45, "Loretto Chapel", "Finished in 1878, famous for its mysterious spiral staircase.");
  mon(cx + 27, L, cz - 15, cx + 46, L + 17, cz + 7, "Cathedral of St. Francis (being built)", "Built from 1869 to 1886. Its pointy steeples were never added: the builders ran out of money!");
  addFeature(cx - 64, cz - 44, cx + 50, cz + 50, ctx => {
    const T = tb(ctx), R = rng(1610), st = G.town.stage;
    // plaza: packed earth with gravel paths, cottonwoods, the obelisk, the town board
    T.box(cx - 20, L, cz - 20, cx + 20, L, cz + 20, B.DIRT);
    T.box(cx - 1, L, cz - 20, cx + 1, L, cz + 20, B.GRAVEL); T.box(cx - 20, L, cz - 1, cx + 20, L, cz + 1, B.GRAVEL);
    for (let k = -20; k <= 20; k++) if (Math.abs(k) > 3) for (const e of [-2, 2]) { T.set(cx + e, L, cz + k, B.CLAY); T.set(cx + k, L, cz + e, B.CLAY); }
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.max(Math.abs(a), Math.abs(b)) >= 2) T.set(cx + a, L, cz + b, B.SANDSTONE);
    T.box(cx - 1, L + 1, cz - 1, cx + 1, L + 1, cz + 1, B.SANDSTONE); T.box(cx, L + 2, cz, cx, L + 5, cz, B.SANDSTONE); T.set(cx, L + 6, cz, B.GOLD_BLOCK);
    for (const [a, b] of [[-12, -12], [12, -12], [-12, 12], [12, 12], [-6, -16], [6, 16]]) T.cottonwood(cx + a, cz + b, L + 1);
    T.board(cx + 3, L + 1, cz + 3);
    // Palace of the Governors: a long one-storey adobe on the north side with a portal along its front
    T.house(cx - 26, cz - 34, cx + 26, cz - 24, L, 4, B.ADOBE, B.ADOBE, { door: [cx, cz - 24], vigas: true, parapet: true, doorColor: B.BLUE_PAINT });
    for (let x = cx - 22; x <= cx + 22; x += 8) T.set(x, L + 4, cz - 22, B.LANTERN);                // lanterns hung along the portal
    T.box(cx - 26, L + 5, cz - 23, cx + 26, L + 5, cz - 21, B.PLANKS); for (let x = cx - 26; x <= cx + 26; x += 4) T.box(x, L + 1, cz - 21, x, L + 4, cz - 21, B.LOG);
    // adobe houses around the plaza (boarded up until the town is rebuilt)
    const homes = [[-36, -14, -26, -4], [-36, 2, -26, 12], [26, 2, 36, 12], [-14, 24, -4, 33], [4, 24, 14, 33], [-36, 18, -26, 26]];
    const SF_WALL = [B.WHITEWASH, B.ADOBE, B.CLAY, B.WHITEWASH, B.SANDSTONE, B.CLAY];               // white stucco, terracotta and ochre around the plaza
    homes.forEach(([a, b, c, d], i) => T.house(cx + a, cz + b, cx + c, cz + d, L, 3 + (i % 2), SF_WALL[i], SF_WALL[i], { vigas: true, parapet: true, boarded: st < 2 + (i % 3), lantern: st >= 2 + (i % 3), doorColor: i % 2 ? B.BLUE_PAINT : B.TURQUOISE, door: [cx + Math.round((a + c) / 2), cz + (b > 0 ? b : d)] }));
    if (st >= 2) for (const [a, c] of [[-14, -4], [4, 14]]) { // shaded ramada patios in front of the two south homes: terracotta floor, log posts, a lantern, desert plants
      T.box(cx + a, L, cz + 21, cx + c, L, cz + 23, B.CLAY); T.box(cx + a, L + 4, cz + 21, cx + c, L + 4, cz + 23, B.PLANKS);
      for (const x of [cx + a, cx + c]) T.box(x, L + 1, cz + 21, x, L + 3, cz + 21, B.LOG); T.box(cx + a, L + 1, cz + 22, cx + a, L + 1, cz + 23, B.ADOBE); T.box(cx + c, L + 1, cz + 22, cx + c, L + 1, cz + 23, B.ADOBE);
      T.set(cx + Math.round((a + c) / 2), L + 3, cz + 21, B.LANTERN); T.set(cx + a + 1, L + 1, cz + 23, B.AGAVE); T.set(cx + c - 1, L + 1, cz + 23, B.PRICKLY_PEAR); }
    // San Miguel Chapel (south-east): thick walls and a square bell tower
    T.house(cx + 22, cz + 22, cx + 30, cz + 40, L, 6, B.ADOBE, B.ADOBE, { door: [cx + 26, cz + 22], windows: false, parapet: true });
    T.box(cx + 24, L + 7, cz + 22, cx + 28, L + 11, cz + 25, B.ADOBE); T.box(cx + 25, L + 9, cz + 22, cx + 27, L + 10, cz + 25, 0); T.set(cx + 26, L + 10, cz + 23, B.GOLD_BLOCK);
    // the "Oldest House" next to it
    T.house(cx + 32, cz + 30, cx + 37, cz + 39, L, 3, B.ADOBE, B.ADOBE, { door: [cx + 34, cz + 30], vigas: true, windows: false });
    // Loretto Chapel (south-west): stone, pointed roof, tall windows
    T.house(cx - 32, cz + 28, cx - 24, cz + 44, L, 6, B.SANDSTONE, B.SANDSTONE, { door: [cx - 28, cz + 28] });
    T.gable(cx - 32, cz + 28, cx - 24, cz + 44, L + 7, B.SHINGLE);
    for (let z = cz + 31; z < cz + 43; z += 3) { T.box(cx - 32, L + 2, z, cx - 32, L + 5, z, B.GLASS); T.box(cx - 24, L + 2, z, cx - 24, L + 5, z, B.GLASS); }
    // Cathedral (east), still being built: two flat-topped towers with scaffolding
    T.house(cx + 28, cz - 14, cx + 46, cz + 6, L, 7, B.SANDSTONE, B.SANDSTONE, { door: [cx + 28, cz - 4] });
    for (const z of [cz - 14, cz + 2]) { T.box(cx + 28, L + 8, z, cx + 32, L + 16, z + 4, B.SANDSTONE); T.box(cx + 29, L + 13, z + 1, cx + 31, L + 14, z + 3, 0); }
    for (let y = L + 1; y <= L + 17; y++) { T.set(cx + 27, y, cz - 15, B.FENCE); T.set(cx + 27, y, cz + 7, B.FENCE); if (y % 4 === 0) T.box(cx + 27, y, cz - 15, cx + 27, y, cz + 7, B.PLANKS); }
    // End of the Trail: covered wagons at the plaza's south-east corner
    // (the wagons themselves are proper covered-wagon models: see TOWN_PROPS in 11g-doors.js)
    // ranch corral (west): jobs bring horses and cows here
    T.box(cx - 58, L, cz - 8, cx - 42, L, cz + 8, B.DIRT); T.fenceRing(cx - 58, cz - 8, cx - 42, cz + 8, L + 1, (x, z) => x === cx - 42 && Math.abs(z - cz) <= 1);
    T.box(cx - 57, L + 1, cz - 7, cx - 56, L + 1, cz - 6, B.HAY);
    // ---- rebuild stages ----
    if (st >= 1) { // water tower
      const wx = cx - 16, wz = cz - 30; for (const [a, b] of [[0, 0], [3, 0], [0, 3], [3, 3]]) T.box(wx + a, L + 1, wz + b, wx + a, L + 6, wz + b, B.LOG);
      T.walls(wx - 1, L + 7, wz - 1, wx + 4, L + 10, wz + 4, B.PLANKS); T.box(wx, L + 7, wz, wx + 3, L + 9, wz + 3, B.WATER); T.box(wx - 1, L + 11, wz - 1, wx + 4, L + 11, wz + 4, B.SHINGLE);
      T.box(cx - 8, L + 1, cz - 18, cx - 5, L + 1, cz - 18, B.PLANKS); T.box(cx - 7, L + 1, cz - 18, cx - 6, L + 1, cz - 18, B.WATER); } // horse trough
    if (st >= 2) { // stable with hay, next to the corral
      T.house(cx - 58, cz - 22, cx - 44, cz - 12, L, 4, B.PLANKS, B.SHINGLE, { door: [cx - 51, cz - 12] }); T.gable(cx - 58, cz - 22, cx - 44, cz - 12, L + 5, B.SHINGLE);
      T.box(cx - 57, L + 1, cz - 21, cx - 55, L + 2, cz - 20, B.HAY); }
    if (st >= 3) { // blacksmith: adobe like the rest of the plaza, with a glowing forge
      T.house(cx + 26, cz + 14, cx + 34, cz + 20, L, 4, B.ADOBE, B.ADOBE, { door: [cx + 30, cz + 14], vigas: true }); T.box(cx + 32, L + 1, cz + 18, cx + 33, L + 1, cz + 19, B.LANTERN); T.set(cx + 28, L + 1, cz + 18, B.FORGE); }
    if (st >= 4) { // bakery with a beehive horno oven
      T.house(cx - 26, cz - 18, cx - 18, cz - 10, L, 3, B.ADOBE, B.ADOBE, { door: [cx - 22, cz - 10], vigas: true });
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = 0; c <= 2; c++) if (a * a + b * b + c * c * 1.6 <= 5) T.set(cx - 22 + a, L + 1 + c, cz - 6 + b, B.ADOBE); T.set(cx - 22, L + 1, cz - 8, 0); }
    if (st >= 5) { // festival lanterns strung across the plaza
      for (let k = -18; k <= 18; k += 3) { T.set(cx + k, L + 7, cz - 18, B.LANTERN); T.set(cx + k, L + 7, cz + 18, B.LANTERN); T.set(cx - 18, L + 7, cz + k, B.LANTERN); T.set(cx + 18, L + 7, cz + k, B.LANTERN); }
      for (const [a, b] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) T.box(cx + a, L + 1, cz + b, cx + a, L + 6, cz + b, B.LOG); }
    furnishSantaFe(T, cx, cz, L, st);
  }); }

// ---------- TOMBSTONE (Arizona) ----------
function buildTombstone() {
  const t = TOWNS.find(t => t.key === "tombstone"), cx = t.cx, cz = t.cz, L = t.L;
  BOARDS.push({ x: cx + 2, y: L + 2, z: cz + 8, town: "tombstone" });
  info(cx, L + 3, cz, "Allen Street", "Tombstone's main street, with wooden boardwalks so people could keep their boots out of the dust.");
  info(cx + 38, L + 4, cz - 14, "Bird Cage Theatre", "Opened in 1881. Travelling performers sang and danced here, with balcony boxes shaped like bird cages.");
  info(cx - 22, L + 3, cz - 24, "O.K. Corral", "A livery stable: a place to feed, rent and keep horses.");
  info(cx, L + 3, cz + 34, "Silver mine", "Tombstone sat right on top of its silver mines. Miners dug tunnels under the town.");
  info(cx - 30, L + 4, cz + 12, "Frontier Bank", "Baron Ironjaw keeps the town's stolen deeds in this vault... for now.");
  mon(cx + 30, L, cz - 28, cx + 44, L + 8, cz - 10, "Bird Cage Theatre", "Opened in 1881: a music hall where travelling performers sang and danced.");
  mon(cx - 36, L, cz - 40, cx - 26, L + 10, cz - 33, "O.K. Corral stable", "A livery stable, where people fed, rented and kept their horses.");
  mon(cx - 36, L, cz + 10, cx - 22, L + 7, cz + 22, "Frontier Bank", "Baron Ironjaw's bank. Its walls are too strong to break... except, maybe, a cracked spot or the skylight?", [B.CRACKED_BRICK, B.GLASS, B.WEATHERED]);
  info(cx - 3, L - 1, cz + 38, "Old boarded-up tunnel", "Miners say this old tunnel once ran west under the street... and caved in. Where did it go?");
  mon(cx - 2, L + 1, cz + 30, cx + 2, L + 10, cz + 34, "Mine headframe", "A tall wooden frame over a mine shaft, with a wheel to lift ore carts.");
  addFeature(cx - 50, cz - 40, cx + 50, cz + 60, ctx => {
    const T = tb(ctx), R = rng(1879);
    T.box(cx - 46, L, cz - 6, cx + 46, L, cz + 6, B.SAND);                                    // Allen Street
    T.boardwalk(cx - 44, cz - 9, cx + 44, cz - 7, L, L + 4); T.boardwalk(cx - 44, cz + 7, cx + 44, cz + 9, L, L + 4);
    for (let x = cx - 42; x <= cx + 42; x += 8) { T.set(x, L + 1, cz - 6, B.HITCH_POST); T.set(x + 4, L + 1, cz + 6, B.HITCH_POST); } // tie your horse outside any shop
    const NORTH = { [-44]: ["GENERAL STORE", "store"], [-36]: ["SHERIFF", "sheriff"], [-20]: ["BARBER", "barber"], [4]: ["ASSAY OFFICE", "bank"], [12]: ["GUNSMITH", "gunsmith"], [20]: ["DRY GOODS", "store"] };
    const SOUTH = { [-44]: ["TOMBSTONE EPITAPH", "store"], [-20]: ["DRUGSTORE", "store"], [-12]: ["SALOON", "saloon"], [-4]: ["POST OFFICE", "store"], [4]: ["MERCANTILE", "store"], [28]: ["LIVERY", "livery"] };
    for (let x = cx - 44; x < cx + 40; x += 8) {                                              // false-front shops on both sides, each with a painted sign
      const walls = [B.WEATHERED, B.RED_PAINT, B.BLUE_PAINT, B.WHITEWASH, B.ADOBE, B.WEATHERED], o = x - cx, n = NORTH[o] || [], s = SOUTH[o] || [];
      const wn = walls[Math.floor(R() * walls.length)], ws = walls[Math.floor(R() * walls.length)];
      if (!(x > cx - 36 && x < cx - 20) && !(o === -12 || o === -4) && o < 28) T.falseFront(x, cz - 24, x + 6, cz - 10, L, cz - 10, wn, B.PLANKS, R, n[0], n[1]);
      if (!(x > cx + 28) && !(o >= -36 && o <= -28) && !(o === 12 || o === 20)) T.falseFront(x, cz + 10, x + 6, cz + 22, L, cz + 10, ws, B.PLANKS, R, s[0], s[1]); }
    T.bigFront(cx - 12, cz - 24, cx + 2, cz - 10, L, cz - 10, B.RED_PAINT, B.PLANKS, "CRYSTAL PALACE SALOON", "saloon");
    T.bigFront(cx + 12, cz + 10, cx + 26, cz + 22, L, cz + 10, B.WHITEWASH, B.BLUE_PAINT, "COSMOPOLITAN HOTEL", "hotel");
    // Frontier Bank (Phase 2 heist): brick, a cracked back wall, a glass skylight, solid floor over the mine
    T.house(cx - 36, cz + 10, cx - 22, cz + 22, L, 5, B.BRICK, B.BRICK, { door: [cx - 29, cz + 10], lantern: true }); addSign(cx - 28.5, L + 4.5, cz + 10, "nz", "FRONTIER BANK", 12, 1.1);
    T.box(cx - 35, L + 1, cz + 14, cx - 25, L + 1, cz + 14, B.PLANKS); T.box(cx - 35, L + 2, cz + 14, cx - 25, L + 3, cz + 14, B.IRON_BARS);       // teller cage (gap at the east end)
    T.box(cx - 28, L + 6, cz + 15, cx - 24, L + 6, cz + 19, B.GLASS);                                                                      // the skylight (a heist weak spot)
    T.walls(cx - 35, L + 1, cz + 16, cx - 29, L + 4, cz + 21, B.VAULT_STEEL); T.box(cx - 35, L + 5, cz + 16, cx - 29, L + 5, cz + 21, B.VAULT_STEEL);   // the vault
    T.set(cx - 32, L + 1, cz + 16, B.VAULT_DOOR); T.set(cx - 32, L + 2, cz + 16, B.VAULT_DOOR);                                                      // dial door (Act 2)
    T.box(cx - 33, L + 1, cz + 21, cx - 31, L + 3, cz + 22, B.CRACKED_BRICK);                                                                         // cracked back wall: TNT goes through both layers
    T.box(cx - 34, L + 1, cz + 17, cx - 34, L + 2, cz + 20, B.GOLD_BLOCK); T.box(cx - 30, L + 1, cz + 19, cx - 30, L + 1, cz + 20, B.GOLD_BLOCK);
    T.set(cx - 32, L, cz + 18, B.WEATHERED);                                                                                                         // loose floorboard over the old tunnel
    T.set(cx - 22, L + 2, cz + 9, B.WANTED); T.set(cx - 22, L + 1, cz + 9, B.FENCE);
    // O.K. Corral: fenced yard with a barn
    T.box(cx - 36, L, cz - 36, cx - 12, L, cz - 26, B.DIRT); T.fenceRing(cx - 36, cz - 36, cx - 12, cz - 26, L + 1, (x, z) => z === cz - 26 && x >= cx - 24 && x <= cx - 22);
    T.house(cx - 36, cz - 40, cx - 26, cz - 33, L, 4, B.RED_PAINT, B.SHINGLE, { door: [cx - 31, cz - 33] }); T.gable(cx - 36, cz - 40, cx - 26, cz - 33, L + 5, B.SHINGLE);
    // Bird Cage Theatre: adobe music hall at the east end
    T.house(cx + 30, cz - 28, cx + 44, cz - 10, L, 6, B.ADOBE, B.ADOBE, { door: [cx + 37, cz - 10], parapet: true });
    T.box(cx + 33, L + 1, cz - 27, cx + 41, L + 1, cz - 25, B.RED_PAINT); for (let x = cx + 31; x <= cx + 43; x += 3) T.set(x, L + 4, cz - 27, B.LANTERN);
    // silver mine: headframe and a sloping tunnel down into silver seams
    const mx = cx, mz = cz + 30; T.box(mx - 2, L, mz, mx + 2, L, mz + 4, B.PLANKS);
    for (const [a, b] of [[-2, 0], [2, 0], [-2, 4], [2, 4]]) T.box(mx + a, L + 1, mz + b, mx + a, L + 9, mz + b, B.LOG); T.box(mx - 2, L + 10, mz, mx + 2, L + 10, mz + 4, B.PLANKS);
    for (let i = 0; i < 18; i++) { const z = mz + 5 + i, y = L - Math.floor(i / 1.5); T.box(mx - 1, y - 1, z, mx + 1, y + 3, z, 0); T.box(mx - 1, y - 2, z, mx + 1, y - 2, z, B.PLANKS);
      for (const s of [-2, 2]) for (let yy = y - 1; yy <= y + 3; yy++) T.set(mx + s, yy, z, (i + yy) % 3 === 0 ? B.SILVER_ORE : B.SANDSTONE);
      T.box(mx - 2, y + 4, z, mx + 2, y + 4, z, i % 4 === 0 ? B.LOG : B.SANDSTONE); if (i % 4 === 0) { T.box(mx - 2, y - 1, z, mx - 2, y + 3, z, B.LOG); T.box(mx + 2, y - 1, z, mx + 2, y + 3, z, B.LOG); } }
    // the old collapsed mine tunnel (built after the mine so its boards aren't painted over): from the silver mine, west under the street, then north to a ladder under the vault
    for (let x = cx - 32; x <= cx - 2; x++) { T.box(x, L - 4, cz + 38, x, L - 4, cz + 38, B.PLANKS); T.box(x, L - 3, cz + 38, x, L - 2, cz + 38, x <= cx - 18 && x >= cx - 24 ? (x % 2 ? B.GRAVEL : B.SAND) : 0); T.set(x, L - 1, cz + 38, x % 4 === 0 ? B.LOG : B.SANDSTONE); }
    T.box(cx - 2, L - 3, cz + 38, cx - 2, L - 2, cz + 38, B.WEATHERED);                                                                             // boarded up on the mine side
    for (let z = cz + 19; z <= cz + 37; z++) { T.set(cx - 32, L - 4, z, B.PLANKS); T.box(cx - 32, L - 3, z, cx - 32, L - 2, z, 0); T.set(cx - 32, L - 1, z, z % 4 === 0 ? B.LOG : B.SANDSTONE); }
    T.set(cx - 32, L - 4, cz + 18, B.PLANKS); T.box(cx - 32, L - 3, cz + 18, cx - 32, L - 1, cz + 18, B.LADDER);
    for (let x = cx - 40; x < cx + 40; x += 10) { T.set(x, L + 1, cz - 5, B.HITCH_POST); T.set(x + 5, L + 1, cz + 5, B.HITCH_POST); }
    T.board(cx + 2, L + 1, cz + 8);
  }); }

// ---------- VIRGINIA CITY (Montana) ----------
function buildVirginia() {
  const t = TOWNS.find(t => t.key === "virginia"), cx = t.cx, cz = t.cz, L = t.L;
  BOARDS.push({ x: cx + 2, y: L + 2, z: cz + 7, town: "virginia" });
  info(cx, L + 3, cz, "Wallace Street", "Virginia City was Montana Territory's capital from 1865 to 1875. More than 200 of its old buildings still stand today.");
  info(cx + 18, L + 3, cz + 20, "Alder Gulch sluices", "Miners washed gravel through sluice boxes. Heavy gold sank and got caught on wooden bars called riffles.");
  info(cx - 20, L + 4, cz - 14, "The old stone brewery", "One of Montana's oldest buildings of its kind. Today it is a theatre with funny shows.");
  mon(cx - 26, L, cz - 22, cx - 14, L + 8, cz - 10, "The old stone brewery", "One of Montana's oldest buildings of its kind. Today it is a theatre with funny shows.");
  addFeature(cx - 44, cz - 30, cx + 44, cz + 30, ctx => {
    const T = tb(ctx), R = rng(1863);
    T.box(cx - 40, L, cz - 5, cx + 40, L, cz + 5, B.DIRT);
    T.boardwalk(cx - 38, cz - 8, cx + 38, cz - 6, L, L + 4); T.boardwalk(cx - 38, cz + 6, cx + 38, cz + 8, L, 0);
    const VC = { [-38]: ["ASSAY OFFICE", "bank"], [-6]: ["MONTANA POST", "store"], [18]: ["BALE OF HAY SALOON", "saloon_hay"], [26]: ["SHERIFF", "sheriff"], [34]: ["GUNSMITH", "gunsmith"] };
    for (let x = cx - 38; x < cx + 36; x += 8) { const o = x - cx, v = VC[o] || [], w = R() < 0.5 ? B.PLANKS : B.RED_PAINT; if ((o >= -30 && o <= -14) || o === 2 || o === 10) continue; T.falseFront(x, cz - 20, x + 6, cz - 9, L, cz - 9, w, B.PLANKS, R, v[0], v[1]); }
    T.bigFront(cx + 2, cz - 20, cx + 16, cz - 9, L, cz - 9, B.WEATHERED, B.RED_PAINT, "FAIRWEATHER HOTEL", "hotel");
    T.house(cx - 26, cz - 22, cx - 14, cz - 10, L, 7, B.STONE, B.STONE, { door: [cx - 20, cz - 10] }); // stone brewery-turned-theatre, two storeys
    for (let x = cx - 36; x < cx + 30; x += 10) { const z0 = cz + 10 + Math.floor(R() * 3); // log cabins up the slope
      T.house(x, z0, x + 5, z0 + 5, L, 3, B.LOG, B.LOG, { door: [x + 2, z0], windows: false, lantern: true }); T.gable(x, z0, x + 5, z0 + 5, L + 4, B.SHINGLE); }
    T.box(cx - 40, L - 2, cz + 20, cx + 40, L - 2, cz + 21, B.GOLD_GRAVEL); T.box(cx - 40, L - 1, cz + 20, cx + 40, L, cz + 21, B.WATER); // Alder Creek, gold in its gravel
    for (let x = cx + 10; x < cx + 30; x += 7) { T.box(x, L + 1, cz + 19, x + 5, L + 1, cz + 19, B.PLANKS); T.box(x, L + 1, cz + 22, x + 5, L + 1, cz + 22, B.PLANKS); } // sluice boxes
    T.board(cx + 2, L + 1, cz + 7);
  }); }

// ---------- CHEYENNE (Wyoming) ----------
function buildCheyenne() {
  const t = TOWNS.find(t => t.key === "cheyenne"), cx = t.cx, cz = t.cz, L = t.L;
  BOARDS.push({ x: cx + 8, y: L + 2, z: cz, town: "cheyenne" });
  CORRALS.push({ name: "Cheyenne rodeo arena", x0: cx + 44, z0: cz - 16, x1: cx + 76, z1: cz + 16, rodeo: true });
  info(cx, L + 3, cz - 10, "The Magic City of the Plains", "Cheyenne grew so fast after the first train arrived on 14 November 1867 that people called it a magic city.");
  info(cx, L + 6, cz + 30, "Union Pacific Depot", "Built in 1886–87 from rough-cut sandstone. Its tower clock was added in 1890.");
  info(cx - 14, L + 3, cz + 12, "Golden Spike (replica)", "The real Golden Spike was driven at Promontory Summit, Utah, on 10 May 1869. Thousands of Chinese and Irish workers built the railroad.");
  info(cx + 46, L + 3, cz, "Rodeo arena", "Cheyenne's famous rodeo, Frontier Days, began in 1897. Hold on to a bucking bronco for 8 seconds!");
  info(cx + 3, L + 3, cz - 19, "Main Street Quick-Draw", "Stand on the sandstone X and click to call the duel. Wait for the DRAW! bell, then snap your aim up and pop the rival's hat!");
  info(cx - 20, L + 3, cz - 26, "Votes for women", "In 1869 Wyoming Territory became the first place in the U.S. to give women the right to vote.");
  mon(cx - 22, L, cz + 27, cx + 22, L + 25, cz + 42, "Union Pacific Depot", "Built in 1886–87 from rough-cut sandstone. Its tower clock was added in 1890.");
  mon(cx - 14, L + 1, cz + 12, cx - 14, L + 3, cz + 12, "Golden Spike (replica)", "The real Golden Spike was driven at Promontory Summit, Utah, on 10 May 1869.");
  addFeature(cx - 44, cz - 44, cx + 80, cz + 44, ctx => {
    const T = tb(ctx), R = rng(1867);
    T.box(cx - 5, L, cz - 40, cx + 5, L, cz + 28, B.DIRT);                                      // main street runs north from the depot
    for (const zc of [cz - 17, cz - 35]) for (const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) T.set(cx + a, L, zc + b, B.SANDSTONE);
    for (let z = cz - 38; z < cz + 18; z += 9) for (const side of [-1, 1]) {                    // red-brick blocks, 2–3 storeys, cornices
      const x0 = side < 0 ? cx - 18 : cx + 7, x1 = side < 0 ? cx - 7 : cx + 18, fx = side < 0 ? x1 : x0;
      const nm = CHEY_SIGNS[(((z - cz + 38) / 9) * 2 + (side > 0 ? 1 : 0)) % CHEY_SIGNS.length], wall = CHEY_WALL[nm] || B.BRICK;
      const grand = CHEY_GRAND.has(nm), hh = grand ? 8 + Math.floor(R() * 2) : 5;  // only the grand buildings are tall; the rest are one-storey shops with false fronts
      T.house(x0, z, x1, z + 7, L, hh, wall, wall === B.WEATHERED || wall === B.PLANKS ? B.PLANKS : wall, { door: [fx, z + 3], lantern: true }); addSign(fx + (side < 0 ? 1 : 0), grand ? L + 5.5 : L + hh + 2.5, z + 4, side < 0 ? "px" : "nx", nm, 6.6, 0.85); // above the porch roof: on the false front, or just over the porch on grand buildings
      if (nm === "UNION SALOON") { const back = side < 0 ? x0 : x1, dir = side < 0 ? 1 : -1, mx = Math.round((x0 + x1) / 2);         // fancy brick-and-sandstone saloon
        for (let x = x0 + 1; x <= x1 - 1; x++) for (let zz = z + 1; zz <= z + 6; zz++) T.set(x, L, zz, (x + zz) % 2 ? B.WHITEWASH : B.STONE); // checkered floor
        T.box(back + dir, L + 1, z + 1, back + dir * 2, L + 1, z + 6, B.PLANKS); for (const zz of [z + 1, z + 6]) T.box(back + dir, L + 2, zz, back + dir, L + 4, zz, B.RED_PAINT); // little stage + curtains
        T.box(back + dir, L + 5, z + 1, back + dir, L + 5, z + 6, B.RED_PAINT);
        for (let x = Math.min(back + dir * 4, fx - dir * 3); x <= Math.max(back + dir * 4, fx - dir * 3); x++) { T.set(x, L + 1, z + 5, B.WEATHERED); T.set(x, L + 1, z + 6, B.PLANKS); T.set(x, L + 2, z + 6, B.GLASS); saloonSpot(x, L + 1, z + 5, "bar"); }
        T.box(fx - dir, L + 1, z + 1, fx - dir, L + 2, z + 1, B.WEATHERED); saloonSpot(fx - dir, L + 1, z + 1, "piano"); saloonSpot(fx - dir, L + 2, z + 1, "piano");
        T.box(back + dir * 4, L + 1, z + 2, back + dir * 4, L + 1, z + 2, B.SANDSTONE); T.set(mx + dir, L + 1, z + 2, B.SANDSTONE);              // marble-top tables
        T.box(mx, L + hh - 1, z + 3, mx, L + hh, z + 3, B.FENCE); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) T.set(mx + a, L + hh - 2, z + 3 + b, B.LANTERN); // lantern chandelier
        T.box(fx, L + 1, z + 3, fx, L + 1, z + 4, B.SALOON_DOOR); }
      else furnishCheyenneShop(T, nm, x0, x1, z, z + 7, L, hh, side);
      if (!grand) { T.gable(x0 + 1, z, x1 - 1, z + 7, L + hh + 1, B.SHINGLE); T.box(fx, L + hh + 1, z, fx, L + hh + 3, z + 7, wall); T.box(fx, L + hh + 4, z + 1, fx, L + hh + 4, z + 6, wall); } // false front hides the gable
      T.box(fx, L + hh + (grand ? 1 : 3), z, fx, L + hh + (grand ? 1 : 3), z + 7, B.SANDSTONE);
      for (const y of grand ? [L + 6, L + 8] : [L + 5]) for (let zz = z + 1; zz < z + 7; zz += 2) T.set(fx, y, zz, B.GLASS); } // window rows start above the porch roof (L + 4)
    // Union Pacific Depot: sandstone hall + clock tower
    T.house(cx - 22, cz + 30, cx + 22, cz + 42, L, 8, B.REDROCK, B.TIN_ROOF, { door: [cx, cz + 30] });
    for (let x = cx - 20; x <= cx + 20; x += 3) if (Math.abs(x - cx) > 6) { T.box(x, L + 2, cz + 30, x, L + 4, cz + 30, B.GLASS); T.box(x, L + 6, cz + 30, x, L + 7, cz + 30, B.GLASS); } // tall arched-style windows on the front
    addSign(cx + 0.5, L + 6.5, cz + 28, "nz", "UNION PACIFIC DEPOT", 8.4, 1.0);
    T.box(cx - 4, L + 1, cz + 28, cx + 4, L + 22, cz + 34, B.REDROCK); T.box(cx - 3, L + 1, cz + 29, cx + 3, L + 21, cz + 33, 0); T.box(cx, L + 1, cz + 28, cx, L + 3, cz + 28, 0);
    for (const [x, z] of [[cx, cz + 28], [cx, cz + 34], [cx - 4, cz + 31], [cx + 4, cz + 31]]) T.set(x, L + 19, z, B.CLOCK);
    T.box(cx - 5, L + 23, cz + 27, cx + 5, L + 23, cz + 35, B.SHINGLE); T.box(cx - 3, L + 24, cz + 29, cx + 3, L + 24, cz + 33, B.SHINGLE); T.set(cx, L + 25, cz + 31, B.GOLD_BLOCK);
    // Golden Spike replica plaza
    T.box(cx - 18, L, cz + 8, cx - 10, L, cz + 16, B.SANDSTONE); T.box(cx - 14, L + 1, cz + 12, cx - 14, L + 3, cz + 12, B.GOLD_BLOCK);
    // covered boardwalks along both sides of Main Street, hitching posts at the curb, and a bench here and there
    for (const side of [-1, 1]) { const xw = cx + side * 6, xe = cx + side * 5, xc = cx + side * 4;
      T.box(Math.min(xw, xe), L, cz - 38, Math.max(xw, xe), L, cz + 24, B.WEATHERED); T.box(Math.min(xw, xe), L + 4, cz - 38, Math.max(xw, xe), L + 4, cz + 24, B.PLANKS);
      for (let z = cz - 38; z <= cz + 26; z += 9) T.box(xe, L + 1, Math.min(z, cz + 24), xe, L + 3, Math.min(z, cz + 24), B.FENCE); // one post per alley between shops, never in front of a door
      for (let z = cz - 38; z < cz + 18; z += 9) { T.set(xc, L + 1, z + 6, B.HITCH_POST); T.set(xc, L + 1, z + 1, B.HITCH_POST); if (R() < 0.5) T.set(xw, L + 1, z + 5, B.PLANKS); } }
    // alleys between the shops: sagebrush, wildflowers and the odd hay bale, so it isn't a city grid
    for (let z = cz - 30; z < cz + 24; z += 9) for (const [x0, x1] of [[cx - 17, cx - 9], [cx + 9, cx + 17]]) for (let x = x0; x <= x1; x++) { const q = R();
      if (q < 0.22) T.set(x, L + 1, z, B.SAGE); else if (q < 0.34) T.set(x, L + 1, z, B.FLOWER); else if (q < 0.4) T.set(x, L + 1, z, B.HAY); }
    // the depot forecourt: sandstone paving with a brick border, so the station feels grand
    for (let x = cx - 20; x <= cx + 20; x++) for (let z = cz + 24; z <= cz + 29; z++) if (Math.abs(x - cx) > 6 || z > cz + 24) T.set(x, L, z, (Math.abs(x - cx) === 20 || z === cz + 29 && Math.abs(x - cx) > 4) ? B.BRICK : B.SANDSTONE);
    for (const x of [cx - 16, cx - 9, cx + 9, cx + 16]) { T.set(x, L + 1, cz + 27, B.HITCH_POST); }
    // rodeo arena with grandstand (east of town)
    T.box(cx + 44, L, cz - 16, cx + 76, L, cz + 16, B.SAND); T.fenceRing(cx + 44, cz - 16, cx + 76, cz + 16, L + 1, (x, z) => x === cx + 44 && Math.abs(z - cz) <= 1);
    T.box(cx + 40, L + 1, cz - 30, cx + 80, L + 14, cz - 17, 0); T.box(cx + 45, L + 1, cz - 15, cx + 75, L + 14, cz + 15, 0);
    for (let i = 0; i < 4; i++) T.box(cx + 48, L + 1 + i, cz - 20 - i, cx + 72, L + 1 + i, cz - 20 - i, B.PLANKS);
    T.board(cx + 8, L + 1, cz);
  }); }

// ---------- The Canyon Hideout behind a waterfall (Ghost Ranch cliffs, New Mexico) ----------
const HIDEOUT = { x: 300, z: 362 };
function buildHideout() {
  const hx = HIDEOUT.x, fz = HIDEOUT.z; // fz: the cliff face
  const L = clamp(terrain(hx, fz + 14).h, 22, 34); HIDEOUT.y = L + 1; HIDEOUT.spawn = [hx + 0.5, L + 1, fz - 6.5];
  info(hx, L + 3, fz + 4, "The Canyon Hideout", "Your secret base behind the waterfall. Sleep here safely, and plan your next adventure.");
  info(hx + 4, L + 3, fz - 8, "Striped cliffs", "These red, orange and cream stripes are layers of rock laid down over millions of years.");
  addFeature(hx - 14, fz - 20, hx + 14, fz + 14, ctx => {
    const T = tb(ctx);
    for (let x = hx - 14; x <= hx + 14; x++) for (let z = fz - 20; z <= fz; z++) { // make sure the cliff is solid here
      const top = Math.max(ctx.h(x, z), 48); for (let y = L; y <= top; y++) T.set(x, y, z, rockFor(3, SUB.GHOST, y, top, x, z)); }
    T.box(hx - 14, L, fz + 1, hx + 14, L, fz + 14, B.SAND); T.box(hx - 14, L + 1, fz + 1, hx + 14, L + 12, fz + 14, 0); // apron in front
    T.box(hx - 7, L + 1, fz - 16, hx + 7, L + 6, fz - 3, 0); T.box(hx - 7, L, fz - 16, hx + 7, L, fz - 3, B.PLANKS);   // the cave
    T.box(hx - 2, L + 1, fz - 2, hx + 2, L + 4, fz, 0);                                                                  // entrance
    T.box(hx - 3, L + 1, fz + 1, hx + 3, 48, fz + 1, B.WATER);                                                           // the waterfall
    T.box(hx - 4, L - 1, fz + 2, hx + 4, L, fz + 6, B.WATER); T.box(hx - 5, L - 2, fz + 2, hx + 5, L - 2, fz + 7, B.SAND); // plunge pool
    T.box(hx - 1, L, fz + 1, hx + 1, L, fz + 1, B.SANDSTONE);                                                            // stepping stone through the falls
    for (const [a, b] of [[-6, -15], [6, -15], [-6, -4], [6, -4]]) T.set(hx + a, L + 3, fz + b, B.LANTERN);
    T.box(hx + 4, L + 1, fz - 15, hx + 6, L + 1, fz - 14, B.HAY); T.box(hx - 6, L + 1, fz - 15, hx - 4, L + 1, fz - 15, B.PLANKS); // bedroll & table
    T.box(hx - 6, L + 1, fz - 9, hx - 6, L + 2, fz - 9, B.GOLD_BLOCK);
    T.set(hx + 6, L + 1, fz - 9, B.FORGE);                                                                                 // your own forge: click it to forge gear
  }); }

// ---------- Landmarks ----------
const GEYSERS = [];
function buildLandmarks() {
  const Y = LM.yellow;
  // Old Faithful–style geyser: a sinter mound with a vent, and a boardwalk at a safe distance
  { const gx = Y.cx, gz = Y.cz, L = terrain(gx, gz).h; GEYSERS.push({ x: gx + 0.5, y: L + 2, z: gz + 0.5, t: 20, period: 75, big: true });
    mon(gx - 6, L - 2, gz - 6, gx + 6, L + 2, gz + 6, "Old Faithful–style geyser", "Hot water deep underground boils up and shoots out of the vent. Never step off the boardwalk!");
    info(gx + 9, L + 2, gz, "Old Faithful–style geyser", "Old Faithful erupts 32–56 m high, about every 90 minutes. Here it goes roughly every minute and a bit. Always stay on the boardwalk!");
    addFeature(gx - 12, gz - 12, gx + 12, gz + 12, ctx => { const T = tb(ctx);
      for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { const d = Math.hypot(a, b); if (d > 6) continue; const hh = L + (d < 2 ? 2 : d < 4 ? 1 : 0); T.box(gx + a, L - 2, gz + b, gx + a, hh, gz + b, B.TRAVERTINE); }
      T.set(gx, L + 2, gz, B.VENT);
      for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const d = Math.hypot(a, b); if (d >= 8.5 && d < 10) { T.set(gx + a, L, gz + b, B.PLANKS); for (let y = L + 1; y < L + 6; y++) T.set(gx + a, y, gz + b, 0); } } }); }
  // Grand Prismatic–style spring: rings of colour made by tiny heat-loving microbes
  { const px = Y.cx + 34, pz = Y.cz + 30, L = terrain(px, pz).h; GEYSERS.push({ x: px + 0.5, y: L + 1, z: pz + 0.5, t: 0, period: 0, steam: 16 });
    mon(px - 18, L - 3, pz - 18, px + 18, L, pz + 18, "Grand Prismatic–style spring", "Its rainbow rings come from tiny microbes that love hot water.");
    info(px - 21, L + 2, pz, "Grand Prismatic–style spring", "Its rainbow rings come from tiny microbes that love hot water. Blue in the hot middle, orange at the cooler edges.");
    addFeature(px - 24, pz - 24, px + 24, pz + 24, ctx => { const T = tb(ctx);
      for (let a = -22; a <= 22; a++) for (let b = -22; b <= 22; b++) { const d = Math.hypot(a, b); if (d > 22) continue;
        const blk = d < 9 ? B.HOTSPRING : d < 11.5 ? B.MAT_YELLOW : d < 15 ? B.MAT_ORANGE : d < 18 ? B.TRAVERTINE : d < 20 ? 0 : B.PLANKS;
        T.box(px + a, L - 3, pz + b, px + a, L - 1, pz + b, B.TRAVERTINE);
        if (blk === B.HOTSPRING) { T.box(px + a, L - 1, pz + b, px + a, L, pz + b, B.HOTSPRING); }
        else if (blk) T.set(px + a, L, pz + b, blk); else T.set(px + a, L, pz + b, B.TRAVERTINE);
        for (let y = L + 1; y < L + 6; y++) T.set(px + a, y, pz + b, 0); } }); }
  // small hot-spring terraces (Mammoth-style), stepped white and orange
  { const mx = Y.cx - 50, mz = Y.cz - 40, L = terrain(mx, mz).h;
    mon(mx - 10, L - 1, mz - 10, mx + 10, L + 6, mz + 14, "Hot-spring terraces", "Hot water full of dissolved rock builds white stone steps called travertine terraces.");
    info(mx, L + 8, mz + 10, "Hot-spring terraces", "Hot water full of dissolved rock builds white stone steps called travertine terraces.");
    addFeature(mx - 12, mz - 12, mx + 12, mz + 18, ctx => { const T = tb(ctx);
      for (let k = 0; k < 6; k++) { const z0 = mz - 10 + k * 4, y = L + 6 - k; T.box(mx - 10 + k, L - 1, z0, mx + 10 - k, y, z0 + 3, B.TRAVERTINE);
        T.box(mx - 8 + k, y, z0 + 1, mx + 8 - k, y, z0 + 2, k % 2 ? B.MAT_ORANGE : B.HOTSPRING); T.box(mx - 10 + k, y + 1, z0, mx + 10 - k, y + 8, z0 + 3, 0); } }); }
  // Hell Creek: a T. rex skull sticking out of the badlands
  { const sx = LM.hell.cx, sz = LM.hell.cz, L = terrain(sx, sz).h;
    mon(sx - 4, L, sz - 3, sx + 5, L + 3, sz + 3, "T. rex skull", "Leave this one for the museum! There are plenty of other fossils to dig in the badlands.");
    info(sx, L + 4, sz + 6, "Hell Creek fossils", "Hell Creek rocks have given us more T. rex fossils than anywhere else on Earth. Triceratops lived here too!");
    addFeature(sx - 8, sz - 8, sx + 8, sz + 8, ctx => { const T = tb(ctx);
      T.box(sx - 4, L, sz - 3, sx + 4, L + 2, sz + 3, B.FOSSIL); T.box(sx - 3, L + 1, sz - 2, sx - 1, L + 1, sz, 0); T.box(sx + 2, L + 3, sz - 2, sx + 4, L + 3, sz + 2, B.FOSSIL);
      for (let a = -3; a <= 3; a += 2) T.set(sx + 5, L + 1, sz + a, B.FOSSIL); T.box(sx - 4, L + 3, sz - 3, sx + 1, L + 6, sz + 3, 0); }); }
  info(LM.monument.cx, terrain(LM.monument.cx, LM.monument.cz).h + 2, LM.monument.cz, "Monument Valley–style buttes", "The real Monument Valley is a Navajo Nation Tribal Park on the Arizona–Utah border. Its buttes rise up to 300 m.");
  info(LM.tent.cx, terrain(LM.tent.cx, LM.tent.cz).h + 2, LM.tent.cz, "Tent Rocks", "Kasha-Katuwe means 'white cliffs' in the Keresan language of Cochiti Pueblo. Hard caprocks protect the soft cones below.");
  info(LM.chimney.cx + 6, terrain(LM.chimney.cx + 6, LM.chimney.cz).h + 2, LM.chimney.cz, "Chimney Rock", "A tall spire of Entrada sandstone with a harder cap on top that keeps it from washing away.");
  info(LM.dragoon.cx, terrain(LM.dragoon.cx, LM.dragoon.cz + 40).h + 2, LM.dragoon.cz + 40, "Dragoon Mountains", "Granite boulders piled into knobs. These mountains are the homeland of the Chiricahua Apache.");
}

// ---------- Churches, street clocks and street-edge plants ----------
// a frontier church: nave along z, pitched roof, tall side windows, pews, an altar, and a bell tower (or a little bell gable) at the door end
function church(T, x0, z0, x1, z1, L, wall, roof, o) {
  const mx = Math.round((x0 + x1) / 2), front = o.doorSouth ? z1 : z0, out = o.doorSouth ? 1 : -1, back = o.doorSouth ? z0 : z1, h = o.h || 5;
  T.box(x0 - 1, L - 3, Math.min(z0, z1) - 5, x1 + 1, L, Math.max(z0, z1) + 5, o.ground || B.DIRT); T.box(x0 - 1, L + 1, Math.min(z0, z1) - 5, x1 + 1, L + 22, Math.max(z0, z1) + 5, 0); // level, clear ground
  T.house(x0, z0, x1, z1, L, h, wall, wall, { door: [mx, front], windows: false, floor: B.PLANKS });
  for (let z = Math.min(z0, z1) + 2; z <= Math.max(z0, z1) - 2; z += 3) for (const x of [x0, x1]) T.box(x, L + 2, z, x, L + 4, z, B.GLASS);   // tall windows
  if (o.buttress) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z += 3) { T.box(x0 - 1, L + 1, z, x0 - 1, L + 3, z, wall); T.box(x1 + 1, L + 1, z, x1 + 1, L + 3, z, wall); } // thick adobe buttresses
  for (let k = 0; x0 - 1 + k <= x1 + 1 - k; k++) { const y = L + h + 1 + k;                                                                    // pitched roof, ridge along the nave
    T.box(x0 - 1 + k, y, z0 - 1, x0 - 1 + k, y, z1 + 1, roof); T.box(x1 + 1 - k, y, z0 - 1, x1 + 1 - k, y, z1 + 1, roof);
    if (x0 + k <= x1 - k) for (const z of [z0, z1]) T.box(x0 + k, y, z, x1 - k, y, z, wall); }
  for (let z = Math.min(z0, z1) + 3; z <= Math.max(z0, z1) - 3; z += 2) { T.box(x0 + 1, L + 1, z, mx - 1, L + 1, z, B.PLANKS); T.box(mx + 1, L + 1, z, x1 - 1, L + 1, z, B.PLANKS); } // pews, aisle down the middle
  T.box(mx - 1, L + 1, back - out, mx + 1, L + 1, back - out, B.WHITEWASH); T.set(mx - 1, L + 2, back - out, B.LANTERN); T.set(mx + 1, L + 2, back - out, B.LANTERN); // altar with candles
  T.box(mx, L + 3, back, mx, L + 5, back, B.GLASS);                                                                                                // window behind the altar
  if (o.tower) { const tw = o.towerW || 1, tz0 = front + out, tz1 = front + out * (tw * 2 + 1), th = o.tower, tc = front + out * (tw + 1);                                                                    // bell tower in front of the door
    T.walls(mx - tw, L + 1, Math.min(tz0, tz1), mx + tw, L + th, Math.max(tz0, tz1), o.towerWall || wall);
    T.box(mx, L + 1, tz0, mx, L + 3, tz1, 0); T.box(mx, L + 1, front, mx, L + 3, front, 0);                                                     // walk-through door
    T.box(mx - tw, L + th - 2, tz0, mx + tw, L + th - 1, tz1, 0); for (const [a, b] of [[-tw, tz0], [tw, tz0], [-tw, tz1], [tw, tz1]]) T.box(mx + a, L + th - 2, b, mx + a, L + th - 1, b, o.towerWall || wall);
    if (tw > 1) T.box(mx, L + th - 7, tz1, mx, L + th - 5, tz1, B.GLASS);                                                                            // tall window in the tower face // open belfry, corner posts
    T.set(mx, L + th - 1, tc, B.GOLD_BLOCK);                                                                                           // the bell
    if (o.spire) { T.box(mx - tw, L + th, Math.min(tz0, tz1), mx + tw, L + th, Math.max(tz0, tz1), roof); T.box(mx, L + th + 1, tc, mx, L + th + 5, tc, roof); T.box(mx, L + th + 6, tc, mx, L + th + 7, tc, B.FENCE); } // tall pointed steeple
    else { T.box(mx - tw, L + th, Math.min(tz0, tz1), mx + tw, L + th, Math.max(tz0, tz1), o.trim || o.towerWall || wall); for (const [a, b] of [[-tw, tz0], [tw, tz0], [-tw, tz1], [tw, tz1], [0, tz0], [0, tz1], [-tw, tc], [tw, tc]]) T.set(mx + a, L + th + 1, b, o.trim || o.towerWall || wall); } } // stone battlements
  else { T.box(mx - 1, L + h + 1 + Math.ceil((x1 - x0) / 2), front, mx + 1, L + h + 3 + Math.ceil((x1 - x0) / 2), front, wall); T.set(mx, L + h + 2 + Math.ceil((x1 - x0) / 2), front, 0); // bell gable on the roof
    T.set(mx, L + h + 2 + Math.ceil((x1 - x0) / 2), front + out, B.GOLD_BLOCK); T.set(mx, L + h + 4 + Math.ceil((x1 - x0) / 2), front, B.FENCE); } }
// Virginia City's Hangman's Building: an unfinished stone shell with one bare roof beam (shown as the historic site is today: no rope)
function hangmansBuilding(T, x0, z0, L) { const x1 = x0 + 7, z1 = z0 + 6;
  T.box(x0 - 1, L - 2, z0 - 1, x1 + 1, L, z1 + 1, B.DIRT); T.box(x0 - 1, L + 1, z0 - 1, x1 + 1, L + 9, z1 + 1, 0); T.box(x0, L, z0, x1, L, z1, B.PLANKS);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (x === x0 || x === x1 || z === z0) { const h = 3 + ((x * 7 + z * 3) % 3) + (z === z0 ? 1 : 0); T.box(x, L + 1, z, x, L + h, z, B.STONE); } // ragged, unfinished walls; open front
  T.box(x0, L + 6, z0 + 3, x1, L + 6, z0 + 3, B.LOG); T.box(x0 + 2, L + 1, z0 + 2, x1 - 2, L + 1, z0 + 4, B.PLANKS); }
// a jeweller's street clock: an iron post with a clock on top
function streetClock(T, x, L, z) { T.box(x, L + 1, z, x, L + 4, z, B.FENCE); T.set(x, L + 5, z, B.CLOCK); }
function buildChurchesAndClocks() {
  const town = k => TOWNS.find(t => t.key === k);
  { const t = town("tombstone"), cx = t.cx, cz = t.cz, L = t.L;
    info(cx + 18, L + 3, cz + 28, "St. Paul's Episcopal Church", "Built of adobe in 1882. It is said to be the oldest Protestant church in Arizona still in use.");
    mon(cx + 13, L, cz + 25, cx + 23, L + 16, cz + 43, "St. Paul's Episcopal Church", "Built of adobe in 1882, and still used today.");
    info(cx + 9, L + 3, cz - 5, "Street clock", "Jewellers and banks put big clocks on posts by the street, so everyone in town could tell the time.");
    addFeature(cx - 46, cz - 8, cx + 46, cz + 44, ctx => { const T = tb(ctx), R = rng(1882);
      church(T, cx + 14, cz + 30, cx + 22, cz + 42, L, B.ADOBE, B.SHINGLE, { h: 5, ground: B.SAND, buttress: true });
      streetClock(T, cx + 9, L, cz - 6);
      for (let k = 0; k < 12; k++) { if (R() < 0.55) T.set(cx - 38 + 8 * k, L + 1, cz - 6, [B.SAGE, B.PRICKLY_PEAR, B.SAGE, B.AGAVE][Math.floor(R() * 4)]);   // between the hitching posts
        if (R() < 0.55) T.set(cx - 42 + 8 * k, L + 1, cz + 6, [B.SAGE, B.PRICKLY_PEAR, B.SAGE, B.AGAVE][Math.floor(R() * 4)]); } }); }
  { const t = town("cheyenne"), cx = t.cx, cz = t.cz, L = t.L;
    info(cx + 3, L + 3, cz - 39, "St. Mark's Episcopal Church", "Cheyenne's first church, founded in 1868 when the railroad town was brand new. Its stone church with a square tower was built in the 1880s.");
    mon(cx - 6, L, cz - 59, cx + 6, L + 20, cz - 40, "St. Mark's Episcopal Church", "Founded in 1868, Cheyenne's first church.");
    info(cx - 4, L + 3, cz - 24, "Street clock", "Jewellers and banks put big clocks on posts by the street, so everyone in town could tell the time.");
    addFeature(cx - 8, cz - 62, cx + 8, cz + 26, ctx => { const T = tb(ctx), R = rng(1868);
      church(T, cx - 5, cz - 58, cx + 5, cz - 46, L, B.SANDSTONE, B.SHINGLE, { doorSouth: true, h: 6, tower: 13, towerW: 2, towerWall: B.SANDSTONE, trim: B.STONE });  // looks down Main Street toward the depot
      streetClock(T, cx - 4, L, cz - 25);
      for (let z = cz - 38; z < cz + 18; z += 9) for (const x of [cx - 4, cx + 4]) { if (R() < 0.5) T.set(x, L + 1, z + 8, [B.SAGE, B.FLOWER, B.SAGE][Math.floor(R() * 3)]); } }); }
  { const t = town("virginia"), cx = t.cx, cz = t.cz, L = t.L;
    info(cx + 5, L + 3, cz - 30, "Hangman's Building", "In January 1864 the town's vigilantes hanged five road agents (stagecoach robbers) from a beam in this unfinished building. There were no proper courts yet. The building still stands as a reminder of those lawless days.");
    mon(cx + 1, L, cz - 39, cx + 10, L + 9, cz - 31, "Hangman's Building", "Where Virginia City's vigilantes hanged five road agents in 1864.");
    info(cx - 10, L + 3, cz - 23, "Frontier chapel", "Mining towns often built a little wooden church with a steeple and a bell. The bell called people to church, and rang out for fires too.");
    addFeature(cx - 44, cz - 44, cx + 44, cz + 6, ctx => { const T = tb(ctx), R = rng(1864);
      church(T, cx - 14, cz - 40, cx - 6, cz - 30, L, B.WHITEWASH, B.SHINGLE, { doorSouth: true, h: 5, tower: 10, spire: true, ground: B.GRASS });
      hangmansBuilding(T, cx + 2, cz - 38, L);
      for (let k = 0; k < 8; k++) { if (R() < 0.5) T.set(cx - 35 + 10 * k, L + 1, cz - 5, [B.SAGE, B.FLOWER][Math.floor(R() * 2)]); if (R() < 0.5) T.set(cx - 40 + 10 * k, L + 1, cz + 5, [B.SAGE, B.FLOWER][Math.floor(R() * 2)]); } }); }
  { const t = town("santafe"), cx = t.cx, cz = t.cz, L = t.L;   // desert plants around the edge of the plaza
    addFeature(cx - 20, cz - 20, cx + 20, cz + 20, ctx => { const T = tb(ctx), R = rng(1610);
      for (let k = -16; k <= 16; k += 4) if (Math.abs(k) > 4) for (const [x, z] of [[cx - 19, cz + k], [cx + 19, cz + k], [cx + k, cz - 19], [cx + k, cz + 19]]) if (R() < 0.6) T.set(x, L + 1, z, [B.AGAVE, B.PRICKLY_PEAR, B.SAGE][Math.floor(R() * 3)]); }); }
}
function initTownsAndLandmarks() { buildSantaFe(); buildTombstone(); buildVirginia(); buildCheyenne(); buildChurchesAndClocks(); if (typeof buildGallery === "function") buildGallery(); buildHideout(); buildLandmarks(); buildRanches(); buildRockslide(); buildTrestleGap(); }
