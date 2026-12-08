// ============================================================================
// 07b-wildlife.js — real animals of each region (researched: see BLUEPRINT.md), spawned
// around you as you ride, with simple readable behaviour:
//   wander · flee · herd (move away from a rider: that's how cattle drives work) · follow a lasso
//   predators at night with a FAIR TELL (crouch / rattle / rear up) before they lunge
//   campfires, lanterns and town lights scare predators away · Peaceful mode turns attacks off
// Hunting is cartoon style: the animal vanishes in a puff and you get a rolled pelt or other find.
// ============================================================================
"use strict";
G.entities = [];
G.hunting = "trapper"; // "peaceful" (study only) | "predators" | "trapper"
G.peaceful = false;    // true: nothing attacks you

// size: len (body length), ht (body height), legH. hunt: "never" | "predator" | "game". tell: wind-up before an attack.
const SPECIES = {
  mustang:   { name: "Wild mustang", regions: ["nm", "az", "wy"], herd: [2, 4], time: "day", speed: 9, flee: 7, lasso: true, hunt: "never", hp: 20, w: 3, fact: "Mustangs are free-roaming horses descended from Spanish horses." },
  burro:     { name: "Wild burro", regions: ["az", "nm"], herd: [2, 3], time: "day", speed: 5, flee: 4, lasso: true, hunt: "never", hp: 16, w: 1.5, fact: "Burros came to the Southwest with Spanish settlers. They're sure-footed on rocky trails." },
  quarter:   { name: "Quarter horse", regions: [], herd: [1, 1], time: "day", speed: 10, flee: 0, lasso: true, hunt: "never", hp: 20, w: 0, fact: "Quarter horses are the fastest sprinters of all horses." },
  longhorn:  { name: "Longhorn cow", regions: ["wy", "nm"], herd: [3, 6], time: "any", speed: 3.2, herdAway: 7, lasso: true, hunt: "never", hp: 16, w: 3, len: 1.8, ht: 0.95, legH: 0.6, col: 0xa0522d, col2: 0xf0e6d6, horns: "longhorn", patch: 0xf0e6d6, fact: "Texas longhorns could walk hundreds of miles on cattle drives, and their horns can be over 2 m wide tip to tip!" },
  bison:     { name: "Plains bison", regions: ["wy", "mt"], herd: [4, 8], time: "day", speed: 5, herdAway: 5, charge: 4.5, dmg: 3, tell: "paw", hunt: "game", hp: 40, w: 3, len: 2.4, ht: 1.3, legH: 0.6, col: 0x4a3221, col2: 0x7a5636, hump: true, horns: "short", drops: [["bison wool tuft", 1], ["bison hide", 1]], fact: "Bison went from tens of millions to fewer than about 1,000 by the late 1880s. Yellowstone kept the only herd that stayed wild." },
  pronghorn: { name: "Pronghorn", regions: ["wy", "nm"], herd: [3, 6], time: "day", speed: 15, flee: 16, lasso: true, hunt: "game", hp: 10, w: 2, len: 1.25, ht: 0.6, legH: 0.85, col: 0xc68a4a, col2: 0xffffff, horns: "prong", drops: [["pronghorn hide", 1]], fact: "Pronghorn are the fastest land animals in North America, about 88 km/h, and they aren't true antelope!" },
  elk:       { name: "Elk", regions: ["mt"], herd: [3, 6], time: "any", speed: 9, flee: 14, lasso: true, hunt: "game", hp: 24, w: 3, len: 1.9, ht: 0.86, legH: 1.1, col: 0x8b5a2b, col2: 0xd9c49a, horns: "antler", drops: [["elk antler", 1], ["elk hide", 1]], fact: "Bull elk 'bugle' with a high whistling call in autumn." },
  bighorn:   { name: "Bighorn sheep", regions: ["mt"], herd: [2, 5], time: "day", speed: 8, flee: 12, hunt: "game", hp: 14, w: 1, len: 1.3, ht: 0.8, legH: 0.6, col: 0x8a7560, col2: 0xede6d6, horns: "curl", drops: [["bighorn horn", 1]], fact: "Bighorn sheep can balance on ledges only 5 cm wide." },
  grizzly:   { name: "Grizzly bear", regions: ["mt"], herd: [1, 1], time: "any", speed: 6, charge: 9, dmg: 3, tell: "rear", hunt: "predator", hp: 50, w: 1, len: 1.9, ht: 1.1, legH: 0.55, col: 0x6b4a2e, col2: 0xa88b5f, hump: true, ears: true, danger: true, drops: [["grizzly pelt", 1]], muzzle: 0xa88b5f, fact: "A grizzly's shoulder hump is a big muscle for digging. Rangers say: stay at least 100 yards away!" },
  wolf:      { name: "Timber wolf", regions: ["mt"], herd: [2, 4], time: "night", speed: 7, charge: 10, dmg: 2, tell: "crouch", hunt: "predator", hp: 12, w: 2, len: 1.3, ht: 0.6, legH: 0.6, col: 0x8a8a8a, col2: 0x5a5a5a, ears: true, eyes: true, tail: true, drops: [["wolf pelt", 1]], snout: true, fact: "Wolves live in family packs and howl to find each other." },
  beaver:    { name: "Beaver", regions: ["mt"], herd: [1, 2], time: "any", speed: 2.5, flee: 4, nearWater: true, hunt: "game", hp: 6, w: 2, len: 0.8, ht: 0.35, legH: 0.12, col: 0x5a3a22, col2: 0x2a1a10, tail: "flat", drops: [["beaver pelt", 1]], fact: "Beaver dams make ponds and wetlands that help many other animals." },
  prairiedog:{ name: "Prairie dog", regions: ["wy"], herd: [3, 6], time: "day", speed: 4, flee: 6, small: true, hunt: "never", hp: 3, w: 2, len: 0.35, ht: 0.25, legH: 0.08, col: 0xb89466, col2: 0x8a6a46, fact: "Prairie dogs have different alarm calls for hawks, coyotes and people." },
  coyote:    { name: "Coyote", regions: ["az", "nm", "wy"], herd: [1, 3], time: "night", speed: 7, charge: 9, dmg: 2, tell: "crouch", hunt: "predator", hp: 10, w: 2, len: 1.1, ht: 0.55, legH: 0.55, col: 0xa88a63, col2: 0xd8c8a8, ears: true, eyes: true, tail: true, drops: [["coyote pelt", 1]], snout: true, fact: "Coyotes 'sing' in yips and howls to keep track of their families." },
  javelina:  { name: "Javelina", regions: ["az"], herd: [3, 6], time: "any", speed: 5, flee: 5, hunt: "game", hp: 10, w: 2, len: 1.0, ht: 0.5, legH: 0.3, col: 0x4a4440, col2: 0xbdb6a8, collar: true, drops: [["javelina hide", 1]], fact: "Javelinas aren't pigs! They can even eat spiny prickly pear cactus." },
  roadrunner:{ name: "Roadrunner", regions: ["az", "nm"], herd: [1, 1], time: "day", speed: 10, flee: 6, bird: true, hunt: "never", hp: 3, w: 2, len: 0.55, ht: 0.3, legH: 0.25, col: 0x6b5a45, col2: 0x2f6f7a, fact: "Roadrunners can run about 30 km/h. The roadrunner is New Mexico's state bird." },
  rattlesnake:{ name: "Rattlesnake", regions: ["az", "nm", "wy"], herd: [1, 1], time: "any", speed: 0.6, charge: 0, strike: 2.2, dmg: 2, tell: "rattle", snake: true, hunt: "predator", hp: 4, w: 2, len: 1.2, ht: 0.12, legH: 0, col: 0x9c8a6a, col2: 0x3b2e20, drops: [["rattlesnake rattle", 1]], fact: "A rattle means 'back away!' Rattlesnakes only strike when they feel cornered." },
  muledeer:  { name: "Mule deer", regions: ["nm", "az"], herd: [2, 4], time: "any", speed: 9, flee: 12, lasso: true, hunt: "game", hp: 12, w: 2, len: 1.45, ht: 0.66, legH: 0.92, col: 0x8a7a66, col2: 0xffffff, horns: "antler", ears: true, drops: [["deer hide", 1]], fact: "Mule deer are named for their big mule-like ears. They bounce away on all four legs at once!" },
  blackbear: { name: "Black bear", regions: ["nm"], herd: [1, 1], time: "any", speed: 5, flee: 9, hunt: "predator", hp: 30, w: 1, len: 1.6, ht: 0.9, legH: 0.5, col: 0x1e1a18, col2: 0x8b5a2b, ears: true, drops: [["bear pelt", 1]], muzzle: 0x9a7a56, fact: "Many 'black' bears are actually brown or cinnamon coloured." },
  // legendary: rare, study only (spyglass), never hunted or lassoed
  whitebison:{ name: "White bison", regions: ["wy"], herd: [1, 1], time: "day", speed: 4, flee: 8, legendary: true, hunt: "never", hp: 99, w: 0.05, len: 2.4, ht: 1.3, legH: 0.6, col: 0xf4f0e6, col2: 0xe0d8c8, hump: true, horns: "short", fact: "A white bison is extremely rare. It is sacred to the Lakota and many other Plains nations, so we only watch it, with respect." },
  wolverine: { name: "Wolverine", regions: ["mt"], herd: [1, 1], time: "any", speed: 7, flee: 14, legendary: true, hunt: "never", hp: 99, w: 0.05, len: 0.9, ht: 0.45, legH: 0.3, col: 0x3a2a1f, col2: 0xc49a5a, fact: "Wolverines are rare and secretive. One can roam hundreds of kilometres." },
  jaguar:    { name: "Jaguar", regions: ["az"], herd: [1, 1], time: "night", speed: 7, flee: 14, legendary: true, hunt: "never", hp: 99, w: 0.05, len: 1.7, ht: 0.48, legH: 0.42, col: 0xd9a441, col2: 0x1e1a18, ears: true, eyes: true, tail: true, spots: true, cat: true, fact: "Jaguars once lived in Arizona, and a few still visit from Mexico today." },
  cougar:    { name: "Cougar", regions: ["mt", "wy", "az", "nm"], herd: [1, 1], time: "night", speed: 8, charge: 12, dmg: 2, tell: "crouch", hunt: "predator", hp: 16, w: 0.7, len: 1.65, ht: 0.44, legH: 0.42, col: 0xc89a58, col2: 0xf0e2c8, ears: true, eyes: true, tail: true, cat: true, drops: [["cougar pelt", 1]], fact: "The cougar has more names than any other animal: mountain lion, puma, panther, catamount. It can leap about 5 metres straight up!" },
  gila:      { name: "Gila monster", regions: ["az", "nm"], herd: [1, 1], time: "any", speed: 0.9, flee: 2, hunt: "never", hp: 99, w: 0.8, len: 0.75, ht: 0.15, legH: 0.12, col: 0x2a1e1c, col2: 0xe8844a, tail: true, lizard: true, fact: "The Gila monster is one of the only venomous lizards in the world, but it's slow and shy. In 1952 it became the first venomous animal protected by law!" },
  graywolf:  { name: "Mexican gray wolf", regions: ["nm", "az"], herd: [1, 1], time: "night", speed: 7, flee: 14, legendary: true, hunt: "never", hp: 99, w: 0.05, len: 1.3, ht: 0.62, legH: 0.6, col: 0x8a7a6a, col2: 0xc9b79a, ears: true, tail: true, eyes: true, snout: true, fact: "Mexican gray wolves nearly disappeared, and have been returning to the wild since 1998." },
};
for (const [k, s] of Object.entries(SPECIES)) s.key = k;
const PRICES = { "coyote pelt": 3, "wolf pelt": 5, "grizzly pelt": 15, "bear pelt": 10, "beaver pelt": 4, "bison hide": 8, "bison wool tuft": 2, "elk hide": 5, "elk antler": 4,
  "pronghorn hide": 4, "deer hide": 3, "javelina hide": 3, "bighorn horn": 6, "rattlesnake rattle": 2, "cougar pelt": 12, fossil: 6, turquoise: 4, "eagle feather": 2,
  "agave heart": 1, "roasted agave": 2, "bottle of tequila": 12, "prickly pear fruit": 1, "prickly pear candy": 3 };

// ---------- Quadruped mesh (horses use it too) ----------
// Big cats (cougar, jaguar) get their own sleek model: long low body with deep shoulders, a tucked waist and a pale belly,
// a round head held level with the spine, round black-backed ears, amber eyes, a whisker muzzle, wide paws and a long heavy tail.
function buildCat(o) {
  const g = new THREE.Group(), m = { g, legs: [], cat: true }, L = o.len, Hh = o.ht, legH = o.legH, w = 0.34, col = o.col, pale = o.spots ? 0xf2e6c8 : o.col2, dark = 0x2a1e16, bodyY = legH + Hh / 2;
  const b = (W, H, D, c, x, y, z, p = g) => { const q = boxMesh(W, H, D, c, x, y, z); p.add(q); return q; };
  b(w + 0.04, Hh, L * 0.36, col, 0, bodyY + 0.01, -L * 0.3);              // deep chest and shoulders
  b(w - 0.04, Hh * 0.8, L * 0.32, col, 0, bodyY + Hh * 0.08, 0);          // tucked waist
  b(w + 0.02, Hh * 0.94, L * 0.34, col, 0, bodyY + 0.02, L * 0.32);       // haunches
  b(w - 0.02, Hh * 0.22, L * 0.8, pale, 0, bodyY - Hh * 0.42, -0.02);     // pale belly and chest
  b(w + 0.06, Hh * 0.5, 0.12, col, 0, bodyY + 0.06, -L * 0.44);           // shoulder blades
  if (o.spots) for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, z = -L * 0.42 + (i >> 1) * L * 0.13, y = bodyY + ((i * 37) % 3 - 1) * Hh * 0.2;
    b(0.02, 0.09, 0.09, o.col2, s * (w / 2 + 0.03), y, z); b(0.08, 0.02, 0.08, o.col2, s * 0.08, bodyY + Hh / 2 + 0.01, z + 0.05); }   // jaguar rosettes
  // head, level with the spine
  const neck = new THREE.Group(); neck.position.set(0, bodyY + Hh * 0.18, -L / 2 + 0.02); g.add(neck);
  b(0.24, 0.24, 0.2, col, 0, 0, -0.06, neck);                                                  // short thick neck
  const head = b(0.3, 0.26, 0.26, col, 0, 0.06, -0.25, neck); m.head = head;                  // round head
  b(0.2, 0.13, 0.11, pale, 0, -0.01, -0.42, neck);                                             // whisker muzzle
  b(0.08, 0.05, 0.04, 0x9a5a4a, 0, 0.04, -0.48, neck);                                         // pink-brown nose
  b(0.12, 0.04, 0.03, pale, 0, -0.08, -0.4, neck);                                             // chin
  for (const s of [-1, 1]) {
    b(0.02, 0.04, 0.04, dark, s * 0.1, 0.0, -0.45, neck);                                     // whisker spots
    b(0.05, 0.05, 0.02, 0xe0a030, s * 0.085, 0.11, -0.38, neck); b(0.02, 0.04, 0.025, 0x111111, s * 0.085, 0.11, -0.385, neck); // amber eyes
    b(0.04, 0.1, 0.02, dark, s * 0.06, 0.06, -0.4, neck);                                     // tear stripes
    b(0.09, 0.08, 0.05, col, s * 0.1, 0.22, -0.2, neck); b(0.09, 0.07, 0.02, dark, s * 0.1, 0.22, -0.17, neck); } // round ears, black backs
  if (o.eyes) { m.eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0xffd040 })); e.position.set(s * 0.085, 0.11, -0.395); e.visible = false; neck.add(e); m.eyes.push(e); } }
  // long heavy tail: down, then a gentle upward curl at the black tip
  const t = new THREE.Group(); t.position.set(0, bodyY + Hh * 0.3, L / 2); t.rotation.x = -0.45; g.add(t); m.tail = t;
  b(0.11, 0.42, 0.11, col, 0, -0.21, 0, t); const t2 = b(0.1, 0.36, 0.1, col, 0, -0.56, 0.04, t); t2.rotation.x = -0.2; const t3 = b(0.11, 0.2, 0.11, o.spots ? o.col2 : dark, 0, -0.8, 0.12, t); t3.rotation.x = -0.45;
  // legs with wide paws (front pair a little forward of the chest, hind pair under the haunches)
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lg = new THREE.Group(), hind = sz > 0; lg.position.set(sx * (w / 2 - 0.05), legH + 0.04, sz * (L / 2 - 0.2)); g.add(lg);
    b(hind ? 0.15 : 0.14, legH * 0.55, hind ? 0.2 : 0.15, col, 0, -legH * 0.22, hind ? 0.02 : 0, lg); const kn = new THREE.Group(); kn.position.y = -legH * 0.46; lg.add(kn); (m.knees = m.knees || []).push(kn);
    b(0.11, legH * 0.5, 0.12, col, 0, -legH * 0.22, 0, kn); b(0.15, 0.07, 0.19, o.spots ? col : shadeHex(col, 1.05), 0, -legH * 0.54 - 0.005, -0.04, kn); m.legs.push(lg); }
  m.neck = neck; if (m.eyes) m.eyes.forEach(e => e.userData.keep = true);
  bakeRig(g, [...m.knees, ...m.legs, neck, t]); return m; }
// Wolves and coyotes: deep chest, slim tucked waist, a shaggy neck ruff, a long pointed snout with a black nose,
// tall pointed ears, slender legs and a thick bushy tail that droops behind.
function buildCanine(o) {
  const g = new THREE.Group(), m = { g, legs: [] }, L = o.len, Hh = o.ht * 0.85, legH = o.legH, col = o.col, pale = shadeHex(col, 1.32), saddle = shadeHex(col, 0.74), bodyY = legH + Hh / 2;
  const b = (W, H, D, c, x, y, z, p = g) => { const q = boxMesh(W, H, D, c, x, y, z); p.add(q); return q; };
  b(0.3, Hh, L * 0.4, col, 0, bodyY, -L * 0.27); b(0.22, Hh * 0.74, L * 0.28, col, 0, bodyY + Hh * 0.1, L * 0.05); b(0.26, Hh * 0.86, L * 0.3, col, 0, bodyY + Hh * 0.04, L * 0.32);
  b(0.31, Hh * 0.3, L * 0.5, saddle, 0, bodyY + Hh * 0.38, -0.02);                         // darker saddle along the back
  b(0.26, Hh * 0.3, L * 0.34, pale, 0, bodyY - Hh * 0.38, -L * 0.25);                      // pale chest and belly
  const neck = new THREE.Group(); neck.position.set(0, bodyY + Hh * 0.3, -L / 2 + 0.06); g.add(neck);
  b(0.36, 0.34, 0.2, shadeHex(col, 1.08), 0, 0, 0.02, neck);                               // shaggy ruff
  b(0.24, 0.22, 0.24, col, 0, 0.1, -0.16, neck); m.head = neck.children[neck.children.length - 1];
  b(0.13, 0.11, 0.2, col, 0, 0.04, -0.36, neck); b(0.11, 0.05, 0.16, pale, 0, -0.03, -0.34, neck); b(0.07, 0.05, 0.04, 0x141210, 0, 0.08, -0.46, neck); // wedge snout, pale jaw, black nose
  for (const s of [-1, 1]) { b(0.07, 0.14, 0.04, col, s * 0.08, 0.27, -0.12, neck); b(0.04, 0.06, 0.03, saddle, s * 0.08, 0.36, -0.12, neck);         // tall pointed ears
    b(0.04, 0.035, 0.02, 0xd8a030, s * 0.065, 0.15, -0.285, neck); b(0.02, 0.03, 0.022, 0x111111, s * 0.065, 0.15, -0.29, neck); }
  if (o.eyes) { m.eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), new THREE.MeshBasicMaterial({ color: 0xffe14a })); e.position.set(s * 0.065, 0.15, -0.295); e.visible = false; neck.add(e); m.eyes.push(e); } }
  const t = new THREE.Group(); t.position.set(0, bodyY + Hh * 0.3, L / 2); t.rotation.x = -0.55; g.add(t); m.tail = t;
  b(0.12, 0.2, 0.12, col, 0, -0.1, 0, t); b(0.17, 0.26, 0.16, col, 0, -0.32, 0.01, t); b(0.13, 0.14, 0.13, 0x2a2420, 0, -0.51, 0.01, t);                // bushy tail, dark tip
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lg = new THREE.Group(), hind = sz > 0; lg.position.set(sx * 0.09, legH + 0.02, sz * (L / 2 - 0.14)); g.add(lg);
    b(hind ? 0.11 : 0.09, legH * 0.55, hind ? 0.14 : 0.1, col, 0, -legH * 0.24, 0, lg); const kn = new THREE.Group(); kn.position.y = -legH * 0.46; lg.add(kn); (m.knees = m.knees || []).push(kn);
    b(0.075, legH * 0.5, 0.08, shadeHex(col, 0.92), 0, -legH * 0.24, 0, kn); b(0.1, 0.05, 0.13, saddle, 0, -legH * 0.54, -0.02, kn); m.legs.push(lg); }
  m.neck = neck; if (m.eyes) m.eyes.forEach(e => e.userData.keep = true); bakeRig(g, [...m.knees, ...m.legs, neck, t]); return m; }
// Bears: heavy pear-shaped body (a big shoulder hump on grizzlies, silver-tipped), short thick neck, a broad head carried low
// with a protruding tan muzzle, small round ears, thick furry legs with pale claws, and a stub tail.
function buildBear(o) {
  const g = new THREE.Group(), m = { g, legs: [] }, L = o.len, Hh = o.ht, legH = o.legH, col = o.col, mz = o.muzzle || 0xa07850, bodyY = legH + Hh / 2, W0 = Hh * 0.72;
  const b = (W, H, D, c, x, y, z, p = g) => { const q = boxMesh(W, H, D, c, x, y, z); p.add(q); return q; };
  b(W0, Hh, L * 0.52, col, 0, bodyY, -L * 0.2); b(W0 * 1.08, Hh * 0.92, L * 0.46, col, 0, bodyY - Hh * 0.02, L * 0.25);       // front body, wide rump
  if (o.hump) { b(W0 * 0.92, Hh * 0.22, L * 0.3, shadeHex(col, 1.18), 0, bodyY + Hh * 0.52, -L * 0.24); b(W0 * 0.7, Hh * 0.1, L * 0.18, shadeHex(col, 1.18), 0, bodyY + Hh * 0.5, -L * 0.04); } // grizzly shoulder hump, sloping down the back
  const neck = new THREE.Group(); neck.position.set(0, bodyY + Hh * 0.08, -L / 2 + 0.05); g.add(neck);
  b(W0 * 0.78, Hh * 0.6, 0.26, col, 0, 0, -0.08, neck);                                                                      // short thick neck
  const hs = Hh * 0.5; const head = b(hs * 1.1, hs * 0.9, hs, col, 0, -0.02, -0.2 - hs / 2, neck); m.head = head;
  b(hs * 0.55, hs * 0.42, hs * 0.5, mz, 0, -0.1, -0.2 - hs - hs * 0.2, neck); b(hs * 0.28, hs * 0.18, 0.05, 0x141210, 0, -0.02, -0.2 - hs * 1.46, neck); // tan muzzle, nose
  for (const s of [-1, 1]) { b(hs * 0.26, hs * 0.24, 0.08, col, s * hs * 0.42, hs * 0.48, -0.24, neck); b(0.04, 0.04, 0.02, 0x0c0a08, s * hs * 0.27, hs * 0.12, -0.2 - hs - 0.005, neck); } // round ears, small eyes
  b(0.12, 0.12, 0.1, col, 0, bodyY + Hh * 0.15, L / 2 + 0.04);                                                                // stub tail
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lg = new THREE.Group(); lg.position.set(sx * (W0 / 2 - 0.08), legH, sz * (L / 2 - 0.22)); g.add(lg);
    b(Hh * 0.3, legH * 0.7, Hh * 0.32, col, 0, -legH * 0.3, 0, lg); b(Hh * 0.27, legH * 0.42, Hh * 0.3, shadeHex(col, 0.85), 0, -legH * 0.78, 0, lg);
    for (let c = -1; c <= 1; c++) b(0.03, 0.03, 0.06, 0xe8e0c8, c * Hh * 0.08, -legH - 0.04, -Hh * 0.17, lg); m.legs.push(lg); } // pale claws
  m.neck = neck; bakeRig(g, [...m.legs, neck]); return m; }
function buildQuadruped(o) {
  if (o.cat) return buildCat(o); if (o.snout && o.tail) return buildCanine(o); if (o.key === "grizzly" || o.key === "blackbear") return buildBear(o);
  const g = new THREE.Group(), L = o.len || 1.9, Hh = o.ht || 1.0, legH = o.legH ?? 0.8, w = Math.max(0.3, Hh * 0.62), col = o.col, col2 = o.col2 ?? col, legCol = o.legCol ?? col;
  const m = { g, legs: [] }, bodyY = legH + Hh / 2;
  if (o.snake) { // a wiggly row of segments
    m.segs = []; for (let i = 0; i < 8; i++) { const s = boxMesh(0.16, 0.12, 0.18, i % 2 ? col2 : col, 0, 0.06, -0.5 + i * 0.16); g.add(s); m.segs.push(s); }
    m.rattle = boxMesh(0.1, 0.1, 0.12, 0xd8c8a0, 0, 0.08, 0.82); g.add(m.rattle); m.head = boxMesh(0.2, 0.12, 0.22, col, 0, 0.07, -0.66); g.add(m.head); return m; }
  if (o.bird) { g.add(boxMesh(0.22, 0.22, 0.4, col, 0, 0.4, 0)); m.head = boxMesh(0.14, 0.14, 0.2, col, 0, 0.6, -0.24); g.add(m.head); g.add(boxMesh(0.04, 0.04, 0.16, 0x333333, 0, 0.6, -0.4));
    g.add(boxMesh(0.06, 0.08, 0.04, col2, 0.07, 0.62, -0.22)); const t = boxMesh(0.09, 0.05, 0.5, col, 0, 0.5, 0.42); t.rotation.x = -0.4; g.add(t); const tt = boxMesh(0.1, 0.04, 0.14, col2, 0, 0.6, 0.66); tt.rotation.x = -0.4; g.add(tt);
    for (const sx of [-1, 1]) { g.add(boxMesh(0.02, 0.05, 0.05, 0xffffff, sx * 0.072, 0.63, -0.27), boxMesh(0.025, 0.03, 0.03, 0x111111, sx * 0.075, 0.63, -0.285), boxMesh(0.02, 0.04, 0.08, 0xe8702a, sx * 0.071, 0.62, -0.2)); }
    for (let i = 0; i < 3; i++) { const c = boxMesh(0.05, 0.12 + i * 0.03, 0.05, i === 2 ? col2 : 0x2a2a30, 0, 0.72 + i * 0.03, -0.26 + i * 0.07); c.rotation.x = 0.5; g.add(c); }
    for (const s of [-0.06, 0.06]) { const lg = new THREE.Group(); lg.position.set(s, 0.3, 0); lg.add(boxMesh(0.03, 0.3, 0.03, 0x7a6a40, 0, -0.15, 0), boxMesh(0.08, 0.02, 0.1, 0x7a6a40, 0, -0.29, -0.02)); g.add(lg); m.legs.push(lg); } return bakeRig(g, m.legs), m; }
  const body = boxMesh(w * (o.wide ? 1.15 : 1), Hh, L, col, 0, bodyY, 0); g.add(body);
  if (o.patch) { g.add(boxMesh(w + 0.02, Hh * 0.6, L * 0.3, o.patch, 0, bodyY + 0.1, -L * 0.15)); g.add(boxMesh(w + 0.02, Hh * 0.5, L * 0.22, o.patch, 0, bodyY - 0.05, L * 0.3)); }
  if (o.spots) for (let i = 0; i < 6; i++) g.add(boxMesh(w + 0.02, 0.12, 0.14, col2, 0, bodyY + (i % 2 ? 0.15 : -0.12), -L / 2 + 0.2 + i * L / 7));
  if (o.cat) { m.cat = true; g.add(boxMesh(w * 0.92, Hh * 0.3, L * 0.5, col2, 0, bodyY - Hh * 0.36, 0)); } // cougar: pale belly
  if (o.lizard) { m.lizard = true; for (let i = 0; i < 4; i++) g.add(boxMesh(w + 0.02, Hh + 0.02, 0.08, col2, 0, bodyY, -L / 2 + 0.14 + i * L / 4.3)); // Gila monster: orange bead bands
    for (let i = 0; i < 5; i++) g.add(boxMesh(0.07, 0.02, 0.06, col2, (i % 2 ? 0.06 : -0.06), bodyY + Hh / 2 + 0.01, -L / 2 + 0.1 + i * L / 5.2)); }
  if (o.hump) g.add(boxMesh(w * 1.05, Hh * 0.5, L * 0.35, col2, 0, bodyY + Hh * 0.45, -L * 0.25));
  if (o.collar) g.add(boxMesh(w + 0.04, Hh * 0.5, 0.1, col2, 0, bodyY + 0.05, -L * 0.36));
  // neck + head (horses get a long raised neck)
  const neck = new THREE.Group(); neck.position.set(0, bodyY + Hh * 0.25, -L / 2 + 0.1); g.add(neck);
  const deer = o.horns === "antler" || o.horns === "prong", nl = o.neck ? 0.9 : deer ? 0.6 : o.lizard ? 0.04 : o.cat ? 0.16 : 0.3, hs = o.lizard ? 0.15 : Math.max(0.22, Hh * 0.45);
  const nk = boxMesh(w * 0.6, nl, w * 0.6, col, 0, nl / 2, -0.05); neck.add(nk); if (o.neck) neck.rotation.x = 0.45;
  const head = boxMesh(hs * (o.cat ? 1.05 : 0.9), hs, (o.neck ? 0.7 : o.cat ? hs * 1.05 : hs * 1.5), o.hump ? col2 : col, 0, nl, -(o.neck ? 0.25 : hs * 0.6)); neck.add(head); m.head = head;
  if (o.mane) neck.add(boxMesh(0.08, nl, 0.18, col2, 0, nl / 2, 0.2));
  if (o.ears) for (const s of [-1, 1]) neck.add(boxMesh(0.07, 0.14, 0.07, col, s * hs * 0.3, nl + hs * 0.55, -0.05));
  if (o.longEars) for (const s of [-1, 1]) { const ear = boxMesh(0.08, 0.34, 0.06, col, s * hs * 0.3, nl + hs * 0.75, 0.05); ear.rotation.z = s * -0.25; neck.add(ear); }
  if (o.muzzle) neck.add(boxMesh(hs * 0.92, hs * 0.5, 0.2, o.muzzle, 0, nl - hs * 0.2, -(o.neck ? 0.55 : hs * 1.2)));
  if (o.eyes) { m.eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0xffe14a })); e.position.set(s * hs * 0.25, nl + 0.06, -(hs * 0.6) - hs * 0.76); e.visible = false; neck.add(e); m.eyes.push(e); } }
  const hw = hs * 0.9, hd = o.neck ? 0.7 : hs * 1.5, hz = -(o.neck ? 0.25 : hs * 0.6), front = hz - hd / 2, horn = 0xe8e0c8;
  if (o.horns === "longhorn") for (const s of [-1, 1]) { const span = o.bull ? 0.75 : 1;                                   // out, sweeping forward and up, dark tips
    neck.add(boxMesh(0.16, 0.12, 0.12, horn, s * (hw / 2 + 0.06), nl + hs * 0.42, hz + 0.08));
    const a = boxMesh(0.36 * span, 0.09, 0.09, horn, s * (hw / 2 + 0.06 + 0.18 * span), nl + hs * 0.45 + 0.02, hz + 0.06); a.rotation.z = s * 0.12; a.rotation.y = s * 0.15; neck.add(a);
    const b = boxMesh(0.3 * span, 0.075, 0.075, horn, s * (hw / 2 + 0.06 + 0.5 * span), nl + hs * 0.45 + 0.05, hz - 0.03); b.rotation.z = s * 0.2; b.rotation.y = s * 0.25; neck.add(b);
    const c = boxMesh(0.18 * span, 0.065, 0.065, horn, s * (hw / 2 + 0.06 + 0.72 * span), nl + hs * 0.45 + 0.13, hz - 0.08); c.rotation.z = s * 0.75; c.rotation.y = s * 0.3; neck.add(c);
    const tip = boxMesh(0.08 * span, 0.055, 0.055, 0x2a2018, s * (hw / 2 + 0.06 + 0.79 * span), nl + hs * 0.45 + 0.2, hz - 0.1); tip.rotation.z = s * 1.0; tip.rotation.y = s * 0.3; neck.add(tip); }
  else if (o.horns === "short") for (const s of [-1, 1]) { const hc = o.hump ? 0x1a1410 : 0x2a2018;                     // curve out, then up
    neck.add(boxMesh(0.16, 0.08, 0.08, hc, s * (hw / 2 + 0.06), nl + hs * 0.38, hz + 0.05)); const u = boxMesh(0.07, 0.16, 0.07, hc, s * (hw / 2 + 0.13), nl + hs * 0.38 + 0.09, hz + 0.02); u.rotation.z = s * -0.3; neck.add(u); }
  else if (o.horns === "prong") for (const s of [-1, 1]) { neck.add(boxMesh(0.05, 0.26, 0.05, 0x1e1a18, s * hs * 0.25, nl + hs * 0.7, -0.05), boxMesh(0.04, 0.04, 0.1, 0x1e1a18, s * hs * 0.25, nl + hs * 0.65, -0.12)); }
  else if (o.horns === "curl") for (const s of [-1, 1]) { neck.add(boxMesh(0.14, 0.22, 0.24, 0xc8b894, s * hs * 0.5, nl + hs * 0.35, hz + 0.1), boxMesh(0.12, 0.2, 0.12, 0xc8b894, s * hs * 0.62, nl + hs * 0.05, hz + 0.24), boxMesh(0.1, 0.12, 0.12, 0xb8a884, s * hs * 0.64, nl - hs * 0.18, hz + 0.12)); }
  else if (o.horns === "antler") { const big = L >= 1.8; for (const s of [-1, 1]) { const ac = 0xd8c8a0, x0 = s * hs * 0.32, y0 = nl + hs * 0.55;     // main beam sweeping up and back, with forward tines
    const b1 = boxMesh(0.06, 0.4, 0.06, ac, x0 + s * 0.05, y0 + 0.18, hz + 0.18); b1.rotation.z = s * -0.35; b1.rotation.x = 0.55; neck.add(b1);
    const b2 = boxMesh(0.055, big ? 0.45 : 0.32, 0.055, ac, x0 + s * 0.16, y0 + (big ? 0.56 : 0.46), hz + 0.32); b2.rotation.z = s * -0.15; b2.rotation.x = 0.8; neck.add(b2);
    for (let i = 0; i < (big ? 4 : 2); i++) { const t = boxMesh(0.04, 0.04, (big ? 0.26 : 0.18) - i * 0.03, ac, x0 + s * (0.08 + i * 0.05), y0 + 0.12 + i * (big ? 0.17 : 0.2), hz + 0.08 + i * 0.13); t.rotation.x = 0.75; neck.add(t); }
    neck.add(boxMesh(0.07, 0.05, 0.07, 0x8a7a5a, x0, y0, hz + 0.12)); } }
  if (o.tail === "flat") g.add(boxMesh(0.26, 0.06, 0.4, col2, 0, legH + 0.05, L / 2 + 0.2));
  else if (o.tail || o.mane || o.hump || o.horns) { const t = new THREE.Group(); t.position.set(0, bodyY + Hh * 0.3, L / 2); g.add(t); m.tail = t;
    if (o.cat) { t.rotation.x = -0.45; t.add(boxMesh(0.09, 0.4, 0.09, col, 0, -0.2, 0), boxMesh(0.08, 0.3, 0.08, col, 0, -0.52, 0.04), boxMesh(0.09, 0.14, 0.09, 0x3a2a1e, 0, -0.72, 0.07)); }   // cougar: long tail, dark tip
    else if (o.lizard) { t.position.y = bodyY; t.rotation.x = -1.5; t.add(boxMesh(0.2, 0.22, 0.12, col, 0, -0.1, 0), boxMesh(0.14, 0.2, 0.09, col2, 0, -0.3, 0), boxMesh(0.09, 0.16, 0.07, col, 0, -0.47, 0)); }   // fat Gila tail, straight back
    else if (o.tail === true && o.ears && !o.spots) { t.rotation.x = -0.75; t.add(boxMesh(0.14, 0.24, 0.14, col, 0, -0.12, 0), boxMesh(0.2, 0.26, 0.19, col, 0, -0.34, 0), boxMesh(0.16, 0.16, 0.15, col2, 0, -0.53, 0)); }   // bushy wolf / coyote tail
    else if (o.spots) { t.rotation.x = -0.5; t.add(boxMesh(0.09, 0.6, 0.09, col, 0, -0.3, 0), boxMesh(0.1, 0.12, 0.1, 0x1e1a18, 0, -0.64, 0)); }
    else { t.rotation.x = -0.2; t.add(boxMesh(0.06, Hh * 0.55, 0.06, col, 0, -Hh * 0.27, 0), boxMesh(0.12, 0.2, 0.12, o.hump ? col2 : shadeHex(col2 === col ? col : col2, 0.6), 0, -Hh * 0.55 - 0.08, 0)); } }  // thin tail with a tuft
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lg = new THREE.Group(); lg.position.set(sx * (o.lizard ? w / 2 + 0.03 : w / 2 - 0.08), legH, sz * (L / 2 - (o.lizard ? 0.1 : 0.15))); if (o.lizard) lg.rotation.z = sx * 0.6; if (legH > 0.05) { const th = o.hump || o.bull ? 0.2 : 0.14, kn = legH >= 0.4 && !o.lizard;
      let lo = lg, ky = 0; if (kn) { lg.add(boxMesh(th, legH * 0.52, th, legCol, 0, -legH * 0.26, 0)); lo = new THREE.Group(); lo.position.y = -legH * 0.5; ky = legH * 0.5; lg.add(lo); (m.knees = m.knees || []).push(lo);
        lo.add(boxMesh(th * 0.82, legH * 0.5, th * 0.82, legCol, 0, -legH * 0.25, 0)); } else lg.add(boxMesh(th, legH, th, legCol, 0, -legH / 2, 0));
      lo.add(boxMesh(th + 0.03, Math.min(0.1, legH * 0.25), th + 0.04, (o.horns || o.collar) ? 0x221a14 : shadeHex(legCol, 0.55), 0, -legH + ky + Math.min(0.05, legH * 0.125), -0.01));
      if (o.hump && o.horns === "short" && sz < 0) lg.add(boxMesh(th + 0.08, legH * 0.45, th + 0.08, col2, 0, -legH * 0.22, 0)); }                                     // bison: shaggy "chaps" on the front legs
    g.add(lg); m.legs.push(lg); }
  // face: eyes with pupils and a glint, a dark nose, ears (cattle ears stick out sideways)
  const ey = nl + hs * 0.16, ez = front + Math.min(0.12, hd * 0.25), fierce = o.bull;
  for (const s of [-1, 1]) { neck.add(boxMesh(0.02, 0.06, 0.07, fierce ? 0xf0d8c0 : 0xf4efe6, s * (hw / 2 + 0.006), ey, ez), boxMesh(0.024, 0.05, 0.04, fierce ? 0x6a0e08 : 0x120c08, s * (hw / 2 + 0.012), ey - 0.005, ez - 0.012), boxMesh(0.026, 0.018, 0.018, 0xffffff, s * (hw / 2 + 0.016), ey + 0.012, ez - 0.022));
    if (fierce) { const br = boxMesh(0.03, 0.04, 0.12, shadeHex(col, 0.7), s * (hw / 2 + 0.01), ey + 0.05, ez); br.rotation.x = s * 0; br.rotation.z = s * 0.4; neck.add(br); }
    if (!o.ears && !o.longEars && !o.small && Hh > 0.4) { const ear = boxMesh(0.15, 0.06, 0.09, col, s * (hw / 2 + 0.07), nl + hs * 0.3, hz + hd * 0.3); ear.rotation.z = s * -0.25; neck.add(ear); } }
  if (o.snout) { neck.add(boxMesh(hw * 0.55, hs * 0.48, 0.26, o.col2, 0, nl - hs * 0.2, front - 0.12)); neck.add(boxMesh(hw * 0.3, hs * 0.22, 0.06, 0x141010, 0, nl - hs * 0.06, front - 0.26)); }
  else if (!o.muzzle) neck.add(boxMesh(hw * 0.72, hs * 0.38, 0.05, shadeHex(col, o.hump ? 0.45 : 0.5), 0, nl - hs * 0.12, front - 0.02));
  for (const s of [-1, 1]) if (!o.snout) neck.add(boxMesh(0.04, 0.04, 0.02, 0x0e0a08, s * hw * 0.17, nl - hs * 0.08, front - (o.muzzle ? 0.12 : 0.05)));
  if (o.bull) { neck.add(boxMesh(hw + 0.06, 0.08, 0.12, shadeHex(col, 0.8), 0, ey + 0.08, ez + 0.02));                                                     // brow ridge
    const ring = new THREE.Group(); ring.position.set(0, nl - hs * 0.26, front - 0.14); ring.add(boxMesh(0.16, 0.03, 0.03, 0xe8b830, 0, -0.06, 0), boxMesh(0.03, 0.1, 0.03, 0xe8b830, -0.07, 0, 0), boxMesh(0.03, 0.1, 0.03, 0xe8b830, 0.07, 0, 0)); neck.add(ring);
    g.add(boxMesh(w * 1.18, Hh * 0.8, L * 0.34, col, 0, bodyY + Hh * 0.1, -L * 0.24));                                                                       // big shoulders
    g.add(boxMesh(0.14, 0.34, 0.5, col2, 0, legH + 0.02, -L / 2 + 0.12)); }                                                                                 // dewlap
  if (o.horns === "longhorn" && !o.bull) g.add(boxMesh(0.12, 0.28, 0.42, col, 0, legH + 0.08, -L / 2 + 0.14));
  if (o.hump && o.horns === "short") { // bison: a big woolly cape over the front half, a beard and a wool cap; the back half stays sleek
    g.add(boxMesh(w * 1.2, Hh * 1.02, L * 0.46, shadeHex(col2, 0.85), 0, bodyY + Hh * 0.04, -L * 0.22));
    for (let i = 0; i < 5; i++) g.add(boxMesh(w * (1.05 - (i % 2) * 0.15), 0.18, 0.16, shadeHex(col2, 0.78 + (i % 2) * 0.1), 0, bodyY - Hh * 0.55, -L * 0.42 + i * 0.12));   // shaggy fringe under the chest
    g.add(boxMesh(w * 1.24, 0.14, 0.1, shadeHex(col2, 0.95), 0, bodyY + Hh * 0.2, -L * 0.45 + 0.02));
    neck.add(boxMesh(hw + 0.1, hs * 0.55, hd * 0.6, col2, 0, nl + hs * 0.38, hz + hd * 0.18), boxMesh(hw * 0.6, hs * 0.75, 0.2, col2, 0, nl - hs * 0.75, front + 0.18)); }
  m.neck = neck; if (m.eyes) m.eyes.forEach(e => e.userData.keep = true);
  if (o.hump && o.horns === "short") neck.position.y -= Hh * 0.22;
  return bakeRig(g, [...(m.knees || []), ...m.legs, neck, m.tail]), m; }
function shadeHex(c, f) { const r = Math.min(255, ((c >> 16) & 255) * f), gg = Math.min(255, ((c >> 8) & 255) * f), b = Math.min(255, (c & 255) * f); return (r << 16) | (gg << 8) | b; }

// ---------- Spawning around the player ----------
let spawnT = 0;
function regionKeyAt(x, z) { const t = terrain(Math.floor(x), Math.floor(z)); return { reg: REGIONS[t.reg].key, t }; }
function spawnAnimal(sp, x, z, tame = false) {
  if (sp.key === "mustang" || sp.key === "burro" || sp.key === "quarter") return makeHorse(x, z, -1, tame, sp.key);
  const e = { kind: "animal", sp, pos: new THREE.Vector3(x, surfaceY(Math.floor(x), Math.floor(z)), z), vel: new THREE.Vector3(), hw: Math.max(0.2, Math.min(0.6, (sp.ht || 0.5) * 0.45)), h: Math.max(0.3, (sp.legH ?? 0.5) + (sp.ht || 0.5)),
    yaw: Math.random() * 6.28, walk: 0, wanderT: 0, phase: Math.random() * 6, hp: sp.hp, state: "idle", tellT: 0 };
  e.mesh = buildQuadruped(sp); G.scene.add(e.mesh.g); G.entities.push(e); return e; }
function updateSpawner(dt) {
  spawnT -= dt; if (spawnT > 0) return; spawnT = 1.5;
  const near = G.entities.filter(e => !e.gone && !NPC_KIND.has(e.kind) && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 110).length;
  // despawn wild animals that are far away (tame / penned / led / quest animals stay)
  for (const e of G.entities) if (!e.gone && !NPC_KIND.has(e.kind) && !e.tame && !e.led && !e.penned && !e.keep && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) > 160) removeEntity(e);
  if (near >= 22) return;
  const a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 45, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r;
  if (x < 4 || z < 4 || x > WX - 4 || z > WZ - 4 || nearTown(x, z, 6)) return;
  const { reg, t } = regionKeyAt(x, z); if (t.wl) return;
  const night = G.night, pool = Object.values(SPECIES).filter(s => s.regions.includes(reg) && (s.time === "any" || (s.time === "night") === night));
  let sum = pool.reduce((a, s) => a + s.w, 0), r2 = Math.random() * sum, sp = pool[0]; for (const s of pool) { r2 -= s.w; if (r2 <= 0) { sp = s; break; } }
  if (!sp) return; if (sp.nearWater && !findNear(new THREE.Vector3(x, t.h, z), 6, b => b === B.WATER)) return;
  const n = sp.herd[0] + Math.floor(Math.random() * (sp.herd[1] - sp.herd[0] + 1));
  for (let i = 0; i < n; i++) spawnAnimal(sp, x + (Math.random() - 0.5) * 8, z + (Math.random() - 0.5) * 8);
  if (sp.legendary) toast(`✨ Something rare is nearby... a ${sp.name}? Get out your spyglass!`);
}
const NPC_KIND = new Set(["folk", "boss", "guard", "posse", "baron", "outlaw", "hostage", "lookout"]);
function removeEntity(e) { e.gone = true; G.scene.remove(e.mesh.g); e.mesh.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }

// ---------- Behaviour ----------
const scaryLights = []; let lightScanT = 0;
function nearLight(p) { return scaryLights.some(l => Math.hypot(l[0] - p.x, l[2] - p.z) < 9) || nearTown(p.x, p.z, 10); }
function updateAnimals(dt) {
  lightScanT -= dt; if (lightScanT <= 0) { lightScanT = 2; scaryLights.length = 0; const c = findNear(P.pos, 10, b => b === B.CAMPFIRE || b === B.LANTERN); if (c) scaryLights.push(c); }
  for (const e of G.entities) {
    if (e.gone || e.kind === "bandit" || NPC_KIND.has(e.kind)) continue;
    if (e === P.riding) { animateEntity(e, dt); e.mesh.g.position.y += e.bob || 0; continue; }
    const sp = e.sp, dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz), rider = P.riding ? P.riding.speed || 0 : P.speed || 0;
    if (d > 140) continue; // too far to bother
    let tgtSpeed = 0;
    if (e.callT > 0) { horseComeToPlayer(e, dt); tgtSpeed = e.walk; }
    else if (e.led) { // following the lasso
      if (d > 22) { releaseLasso(); tip("🪢 The rope slipped! Stay closer when you lead an animal."); }
      else if (d > 3.5) { e.yaw = Math.atan2(-dx, -dz); tgtSpeed = Math.min(13, d * 1.6); } }
    else if (e.tied || e.stolenTied) { tgtSpeed = 0; }
    else if (e.penned) { const c = e.penned; e.wanderT -= dt; if (e.wanderT <= 0) { e.wanderT = 2 + Math.random() * 3; e.walk = Math.random() < 0.5 ? 1 : 0; e.yaw = Math.random() * 6.28; }
      const nx = e.pos.x - Math.sin(e.yaw), nz = e.pos.z - Math.cos(e.yaw); if (nx < c.x0 + 1.5 || nx > c.x1 - 0.5 || nz < c.z0 + 1.5 || nz > c.z1 - 0.5) { e.yaw = Math.atan2(-((c.x0 + c.x1) / 2 - e.pos.x), -((c.z0 + c.z1) / 2 - e.pos.z)); }
      tgtSpeed = e.walk; }
    else if (sp.charge !== undefined || sp.strike) { tgtSpeed = predatorAI(e, dt, d, dx, dz); }
    else if (sp.herdAway && d < sp.herdAway + (P.riding ? 3 : 0)) { e.yaw = Math.atan2(dx, dz); tgtSpeed = sp.speed * (P.riding ? 1 : 0.7); e.mooT = (e.mooT || 0) - dt; if (e.mooT <= 0 && sp.key === "longhorn") { e.mooT = 4 + Math.random() * 4; if (d < 20) SFX.moo(); } }
    else if ((sp.flee && (d < sp.flee * (rider > 6 ? 1.4 : rider > 3 ? 1 : 0.45))) && !e.tame) { e.yaw = Math.atan2(dx, dz); tgtSpeed = sp.speed; }
    else { e.wanderT -= dt; if (e.wanderT <= 0) { e.walk = Math.random() < (e.tame ? 0.2 : 0.32) ? (sp.speed > 6 ? 1.6 : 1) : 0; e.wanderT = e.walk ? 2 + Math.random() * 4 : 4 + Math.random() * 8; // mostly standing about
        e.grazing = !e.walk && !sp.danger && !sp.lizard && !sp.snake && !sp.bird && Math.random() < 0.8; if (e.walk) e.yaw = Math.random() * 6.28; }
      if (e.tame && e.home && Math.hypot(e.pos.x - e.home[0], e.pos.z - e.home[1]) > 5) e.yaw = Math.atan2(-(e.home[0] - e.pos.x), -(e.home[1] - e.pos.z));
      tgtSpeed = e.walk; }
    // don't run into lakes or off big drops while wandering
    const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw);
    if (tgtSpeed > 0 && !e.led && e.callT <= 0) { const ax = Math.floor(e.pos.x + fx * 1.5), az = Math.floor(e.pos.z + fz * 1.5), sy = surfaceY(ax, az);
      if (get(ax, sy - 1, az) === B.WATER || get(ax, sy, az) === B.WATER || sy < e.pos.y - 3 || get(ax, sy - 1, az) === B.HOTSPRING) { e.yaw += Math.PI * (0.6 + Math.random() * 0.8); tgtSpeed = 0; e.wanderT = 1; } }
    e.vel.x += (fx * tgtSpeed - e.vel.x) * Math.min(1, dt * 5); e.vel.z += (fz * tgtSpeed - e.vel.z) * Math.min(1, dt * 5);
    if (liquidAt(e.pos.x, e.pos.y + 0.3, e.pos.z)) e.vel.y = Math.min(2, e.vel.y + 18 * dt); else e.vel.y -= GRAV * dt;
    moveEntity(e, dt, true);
    if (e.hitWall && e.onGround && tgtSpeed > 0.5) { if (tgtSpeed < 3 && !e.led && !(e.callT > 0)) { e.yaw += Math.PI * (0.5 + Math.random() * 0.5); e.wanderT = Math.min(e.wanderT, 2); } else e.vel.y = 7.5; } // only hurrying animals jump
    if (e.penned === undefined || e.penned === null) checkPen(e);
    animateEntity(e, dt);
  }
  if (G.frame % 120 === 0) G.entities = G.entities.filter(e => !e.gone);
}
// predators: approach at night, then a clear wind-up tell, then a lunge. Lights and Peaceful mode keep you safe.
function predatorAI(e, dt, d, dx, dz) {
  const sp = e.sp, scared = nearLight(e.pos) || nearLight(P.pos), angry = !G.peaceful && !P.dead && !scared && (sp.key !== "bison" || d < sp.charge) && (e.hp < sp.hp || sp.time === "night" || sp.key === "grizzly" || sp.key === "rattlesnake" || sp.key === "bison");
  if (scared && d < 14) { e.yaw = Math.atan2(dx, dz); e.state = "flee"; return sp.speed; }
  if (sp.key === "rattlesnake") { // only strikes if you come very close: it always rattles first
    if (d < 4 && angry) { if (e.state !== "tell") { e.state = "tell"; e.tellT = 1.0; rattleSound(); tip("🐍 Rattle rattle! Back away from the rattlesnake!"); }
      e.yaw = Math.atan2(-dx, -dz); e.tellT -= dt; if (e.tellT <= 0) { e.tellT = 1.4; if (d < sp.strike) hurtPlayer(sp.dmg, e, "The rattlesnake bit you! Ouch!"); else rattleSound(); } }
    else e.state = "idle"; return d < 6 ? 0 : 0.3; }
  const aggro = sp.key === "bison" ? sp.charge : sp.key === "grizzly" ? 12 : 16;
  if (!angry || d > aggro) { e.state = "idle"; e.wanderT -= dt; if (e.wanderT <= 0) { e.wanderT = 3 + Math.random() * 4; e.walk = Math.random() < 0.5 ? 1.2 : 0; e.yaw = Math.random() * 6.28; } return e.walk; }
  if (d > 0.8) e.yaw = Math.atan2(-dx, -dz);                                                                // keep heading while lunging right through you
  if (e.state === "lunge") { e.lungeT -= dt; if (d < 1.6 && !e.hit) { e.hit = true; hurtPlayer(sp.dmg, e, `The ${sp.name.toLowerCase()} got you!`); } if (e.lungeT <= 0) { e.state = "back"; e.backT = 1.5; } return sp.charge; }
  if (e.state === "back") { e.backT -= dt; if (e.backT <= 0) e.state = "idle"; e.yaw += Math.PI; return sp.speed * 0.6; }
  if (d < (sp.key === "grizzly" ? 5 : 6.5) && e.state !== "tell") { e.state = "tell"; e.hit = false; e.tellT = sp.tell === "rear" ? 0.9 : sp.tell === "paw" ? 1.0 : 0.6;
    if (sp.tell === "rear") { tone("sawtooth", 140, 70, 0.8, 0.12); tip("🐻 The grizzly rears up and roars: get out of the way!"); }
    else if (sp.tell === "paw") { noiseBurst(0.5, 0.15, 300); tip("🦬 The bison paws the ground: it's going to charge! Move aside!"); }
    else { tone("sine", 500, 900, 0.5, 0.05); } }
  if (e.state === "tell") { e.tellT -= dt; if (e.tellT <= 0) { e.state = "lunge"; e.lungeT = 0.5; } return 0; }
  if (sp.time === "night" && Math.random() < dt * 0.05) howl();
  return sp.speed; }
function rattleSound() { for (let i = 0; i < 10; i++) noiseBurst(0.05, 0.08, 5000, i * 0.06, 6); }
function howl() { tone("sine", 380, 620, 0.6, 0.05); tone("sine", 620, 420, 1.1, 0.05, 0.6); }
function hurtPlayer(n, e, msg) {
  if (G.peaceful || P.dead) return; P.hp = Math.max(0, P.hp - n); G.hurtT = 0.4; G.calmT = 0; tone("square", 200, 90, 0.2, 0.08);
  if (!G.story.tipHeal && P.hp > 0) { G.story.tipHeal = true; setTimeout(() => tip("❤ Hurt? Stay out of trouble a moment and you'll get back up to half your hearts. For a full heal: campfire beans at your tent, or food at a saloon or the peddler."), 2500); }
  const k = P.riding && G.perks.irongrip ? 3 : 6, a = Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z);
  if (P.riding) { P.riding.vel.x += Math.sin(a) * k; P.riding.vel.z += Math.cos(a) * k; } else { P.vel.x = Math.sin(a) * k; P.vel.y = 5; P.vel.z = Math.cos(a) * k; }
  toast(`💥 ${msg} (${P.hp}/${P.maxHp} ❤)`);
  if (P.hp <= 0) faint(); }
// slow healing: after 10 quiet seconds, 1 heart point every 4 s, up to half your hearts (food and camp beans do the rest)
function updateRegen(dt) { if (P.dead || !G.started) return; G.calmT = (G.calmT || 0) + dt; const cap = Math.ceil(P.maxHp / 2);
  if (G.calmT < 10 || P.hp >= cap) { G.regenT = 0; return; } if ((G.regenT = (G.regenT || 0) + dt) >= 4) { G.regenT = 0; P.hp = Math.min(cap, P.hp + 1); refreshHud(); } }
function faint() { // no harsh penalty: you wake up at your camp or hideout, a little poorer
  const lost = Math.floor(G.gold * 0.1); G.gold -= lost; if (P.riding) dismount();
  const s = G.camp && G.camp.stage >= 2 ? [G.camp.x + 0.5, G.camp.y + 0.2, G.camp.z + 2.5] : HIDEOUT.spawn;
  P.pos.set(...s); P.vel.set(0, 0, 0); P.hp = P.maxHp; G.fadeT = 1.5;
  toast(`😵 You fainted and woke up safe at ${G.camp && G.camp.stage >= 2 ? "your camp" : "the Canyon Hideout"}.${lost ? ` You dropped ${lost} gold.` : ""}`); refreshHud(); }

// ---------- Animation ----------
// Horses get real gaits. Legs: 0 left fore, 1 right fore, 2 left hind, 3 right hind. Each leg has a phase offset in the stride
// cycle; it swings forward (knee folded) for part of the cycle and pushes back (straight) on the ground for the rest.
//   walk: 4-beat (LH, LF, RH, RF)    trot: diagonal pairs    gallop: rotary, hinds then fores, then a moment of flight
const GAITS = {
  walk:   { hz: 0.95, off: [0.25, 0.75, 0.0, 0.5],  amp: [0.32, 0.32, 0.28, 0.28], fold: [0.9, 0.9, 0.6, 0.6], bob: 0.03, rock: 0.015 },
  trot:   { hz: 1.3,  off: [0.0, 0.5, 0.5, 0.0],    amp: [0.48, 0.48, 0.42, 0.42], fold: [1.4, 1.4, 0.9, 0.9], bob: 0.07, rock: 0.03 },
  gallop: { hz: 1.6,  off: [0.52, 0.62, 0.0, 0.1],  amp: [0.82, 0.82, 0.7, 0.7], fold: [1.7, 1.7, 1.1, 1.1], bob: 0.13, rock: 0.09 },
};
function horseGait(e, m, sp, dt) {
  const k = (m.k || 1.2) / 1.2, g1 = sp < 2.6 * k ? "walk" : sp < 9 * k ? "trot" : "gallop", G1 = GAITS[g1]; // smaller animals (burros) change gait at lower speeds
  // blend amplitudes when the gait changes so legs never snap
  e.gw = e.gw || { walk: 1, trot: 0, gallop: 0 }; for (const n in e.gw) e.gw[n] += ((n === g1 ? 1 : 0) - e.gw[n]) * Math.min(1, dt * 6);
  const still = sp < 0.25, moving = Math.min(1, sp / 1.2);
  e.gc = ((e.gc || 0) + dt * (still ? 0 : G1.hz * (0.75 + 0.25 * Math.min(1, sp / (k * (g1 === "walk" ? 2 : g1 === "trot" ? 7 : 14)))) / k)) % 1;
  for (let i = 0; i < 4; i++) { let hip = 0, knee = 0;
    for (const n in GAITS) { const w = e.gw[n]; if (w < 0.01) continue; const Q = GAITS[n], a = (e.gc + Q.off[i]) * Math.PI * 2;
      // the hoof is on the ground (pushing back) while sin falls, and swings forward (folding) while it rises
      hip += w * Q.amp[i] * Math.sin(a); knee += w * Q.fold[i] * Math.max(0, Math.cos(a)) ** 1.5; }
    m.legs[i].rotation.x = hip * moving; m.knees[i].rotation.x = -knee * moving * (i < 2 ? 1 : 0.7); } // fore knee and hind hock both tuck the hoof back
  const w = e.gw, a = e.gc * Math.PI * 2;
  e.gaitBob = moving * (w.walk * GAITS.walk.bob * Math.sin(a * 4) + w.trot * GAITS.trot.bob * Math.abs(Math.sin(a * 2)) + w.gallop * GAITS.gallop.bob * (0.5 + 0.5 * Math.sin(a - 0.6)));
  e.gaitRock = moving * (w.walk * GAITS.walk.rock * Math.sin(a * 2) + w.trot * GAITS.trot.rock * Math.sin(a * 2) + w.gallop * GAITS.gallop.rock * Math.sin(a + 0.9));
  e.gaitNod = moving * (w.walk * 0.06 * Math.sin(a * 2 + 1) + w.trot * 0.03 * Math.sin(a * 2 + 0.5) + w.gallop * 0.12 * Math.sin(a + 2.2));
}
// Other animals move by family. hz: strides per second walking → running; amp: leg swing (radians, never more than ±0.65);
// gait at speed: "bound" (fronts together, hinds together, a hop and a body rock), "pace" (same-side legs together, bears),
// "pronk" (mule deer: all four hooves leave the ground together). Fast runners kick up little dust puffs.
const FAMILY = {
  cat:    { hz: [0.9, 2.2], amp: [0.32, 0.62], walk: [0.25, 0.75, 0, 0.5], run: [0.5, 0.62, 0, 0.12], fast: 1, hop: 0.18, rock: 0.15, fold: 0.9 },
  canine: { hz: [1.7, 2.2], amp: [0.38, 0.6],  walk: [0, 0.5, 0.5, 0], run: [0.48, 0.58, 0, 0.1], fast: 1, hop: 0.09, rock: 0.09, fold: 0.9 },
  bear:   { hz: [0.95, 1.8], amp: [0.3, 0.5],  walk: [0, 0.5, 0.15, 0.65], run: [0.5, 0.6, 0, 0.1], fast: 1, hop: 0.08, rock: 0.07, waddle: 0.06 },
  heavy:  { hz: [1.0, 1.8], amp: [0.28, 0.5],  walk: [0.25, 0.75, 0, 0.5], run: [0.5, 0.6, 0, 0.1], fast: 1, hop: 0.06, rock: 0.05, headDown: true, fold: 0.7 },
  deer:   { hz: [1.0, 2.1], amp: [0.3, 0.62],  walk: [0.25, 0.75, 0, 0.5], run: [0.5, 0.62, 0, 0.12], fast: 1, hop: 0.14, rock: 0.1, fold: 1.1 },
  small:  { hz: [2.5, 2.5], amp: [0.35, 0.35] },
  lizard: { hz: [1.1, 1.4], amp: [0.45, 0.55], walk: [0, 0.5, 0.5, 0], oar: true },
  bird:   { hz: [1.8, 3.0], amp: [0.4, 0.65] },
};
function familyOf(s) { if (!s) return "small"; if (s.cat || s.spots) return "cat"; if (s.snout) return "canine"; if (s.lizard) return "lizard"; if (s.bird) return "bird";
  if (s.key === "grizzly" || s.key === "blackbear") return "bear"; if (s.hump || s.horns === "longhorn" || s.key === "javelina") return "heavy";
  if (s.horns === "antler" || s.horns === "prong" || s.horns === "curl") return "deer"; return "small"; }
function wildGait(e, m, sp, dt) {
  const s = e.sp, F = FAMILY[e.fam || (e.fam = familyOf(s))] || FAMILY.small, top = Math.max(2, (s && s.speed) || 6), r = clamp(sp / top, 0, 1);
  const moving = Math.min(1, sp / 0.5), len = (s && s.len) || 1;
  e.phase += dt * Math.PI * 2 * lerp(F.hz[0], F.hz[1], r) * (sp < 0.1 ? 0 : 1);
  const a = e.phase, A = lerp(F.amp[0], F.amp[1], r) * moving, fast = F.fast ? smooth(clamp((sp - Math.min(4.5, top * 0.55)) / 2, 0, 1)) : 0;
  const pronk = s && s.key === "muledeer" ? fast : 0;
  let hop = 0, rock = 0, roll = 0;
  if (m.legs.length === 4) { const wk = F.walk || [0, 0.5, 0.5, 0], rn = F.run || wk, K = F.fold || 0;
    for (let i = 0; i < 4; i++) { const pw = a + Math.PI * 2 * wk[i], pr = a + Math.PI * 2 * rn[i], pp = a;      // walk, run and pronk phase of this leg
      const swing = (1 - fast) * Math.sin(pw) + fast * ((1 - pronk) * Math.sin(pr) + pronk * Math.sin(pp) * 0.3);
      if (F.oar) { m.legs[i].rotation.y = A * swing * (i % 2 ? -1 : 1); m.legs[i].rotation.x = 0; }                 // lizards row their splayed legs sideways
      else m.legs[i].rotation.x = A * swing;
      if (m.knees && m.knees[i]) { const c = (1 - fast) * Math.max(0, Math.cos(pw)) ** 1.5 + fast * ((1 - pronk) * Math.max(0, Math.cos(pr)) ** 1.5 + pronk * Math.abs(Math.sin(pp * 0.5)));
        m.knees[i].rotation.x = -K * c * moving * (i < 2 ? 1 : 0.75); } }                                           // the lower leg tucks back as it swings forward
    hop = fast * ((1 - pronk) * (F.hop || 0) * Math.max(0, Math.sin(a - 0.4)) + pronk * 0.35 * Math.abs(Math.sin(a * 0.5))) * Math.min(1.3, len);
    rock = fast * (1 - pronk) * (F.rock || 0) * Math.sin(a + 1.0);
    roll = (F.waddle || 0) * (1 - fast) * moving * Math.sin(a); }
  else if (m.legs.length === 2) { m.legs[0].rotation.x = A * Math.sin(a); m.legs[1].rotation.x = -A * Math.sin(a); hop = Math.abs(Math.sin(a)) * 0.03 * moving;
    rock = -0.25 * Math.min(1, sp / 4); } // roadrunner leans forward, tail out flat behind like a rudder
  if (m.cat) { const prowl = (1 - fast) * moving; hop -= prowl * 0.06; roll += prowl * 0.035 * Math.sin(a * 2);       // low, slinky prowl with a shoulder sway
    e.tailZ = Math.sin(G.clock * 1.6 + e.phase * 0.3) * 0.35 * (1 - fast); e.tailX = -0.45 - fast * 0.85; }          // tail sweeps like a pendulum, straight out at a sprint
  if (m.lizard) { const w = Math.sin(a) * 0.35 * moving; if (m.neck) m.neck.rotation.y = w; e.tailZ = 0; if (m.tail) m.tail.rotation.y = -w * 1.2; } // S-curve wiggle
  if (m.segs) e.segAmp = Math.min(1, sp / 0.4);                                                                       // snakes only wave while they slither
  e.headDown = F.headDown ? fast : 0;
  e.rock = rock; m.g.rotation.z = roll; m.g.position.y += hop;
  if (sp > 6 && e.onGround !== false && Math.random() < dt * 9) { const bx = e.pos.x - Math.sin(-e.yaw) * 0, bz = e.pos.z; burst(bx + (Math.random() - 0.5) * 0.6, e.pos.y + 0.1, bz + (Math.random() - 0.5) * 0.6, [196, 168, 120], 2, 0.8, 0.6); } // dust
}
function horseBody(e, m, sp, dt) {
  m.g.rotation.x = (e.gaitRock || 0); if (e !== P.riding) m.g.position.y += e.gaitBob || 0;
  if (m.tail) m.tail.rotation.x = -0.35 - Math.min(0.75, sp * 0.055) + Math.sin(G.clock * 7 + e.gc * 6) * Math.min(0.08, sp * 0.008);
}

function animateEntity(e, dt) {
  const m = e.mesh, sp = Math.hypot(e.vel.x, e.vel.z);
  m.g.position.copy(e.pos); e.smy = e.smy == null || Math.abs(e.smy - e.pos.y) > 2.5 ? e.pos.y : lerp(e.smy, e.pos.y, Math.min(1, dt * 10)); m.g.position.y = e.smy; // step up a ledge smoothly, no hop
  let dy = e.yaw - m.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); m.g.rotation.y += dy * Math.min(1, dt * 8);
  if (m.horse && m.knees) horseGait(e, m, sp, dt); else wildGait(e, m, sp, dt);
  if (m.segs) m.segs.forEach((s, i) => s.position.x = Math.sin(e.phase * 1.5 + i * 0.9) * 0.08 * (e.state === "tell" ? 0.3 : e.segAmp ?? 1));
  if (m.rattle) m.rattle.position.y = 0.08 + (e.state === "tell" ? Math.abs(Math.sin(G.clock * 40)) * 0.18 : 0);
  if (m.neck) { const graze = !e.led && e !== P.riding && sp < 0.3 && e.state !== "tell" && (e.grazing ? Math.sin(G.clock * 0.45 + (e.gseed ??= Math.random() * 6.3)) > -0.7 : e.kind === "horse" && Math.sin(G.clock * 0.3 + (e.gseed ??= Math.random() * 6.3)) > 0.4); // head down most of the time, looking up now and then 
    if (m.horse && m.knees) { // horses: head stretches lower as the gait speeds up (lowest at a gallop), plus a smooth sine nod on top
      const w = e.gw || {}, tgt = (graze ? -1.45 : -0.45 - 0.3 * (w.trot || 0) - 0.32 * (w.gallop || 0)) - (e === P.riding && G.view === 1 ? 0.25 : 0); // from the saddle the neck sits low in your view
      e.neckBase = (e.neckBase ?? tgt) + (tgt - (e.neckBase ?? tgt)) * Math.min(1, dt * 2.5); m.neck.rotation.x = e.neckBase + (e.gaitNod || 0); }
    else m.neck.rotation.x += ((e.kind === "horse" ? (graze ? -1.45 : -0.45) : graze ? -0.6 : -0.45 * (e.headDown || 0)) - m.neck.rotation.x) * Math.min(1, dt * 3); }
  if (m.tail) { m.tail.rotation.z = e.tailZ ?? Math.sin(G.clock * 2 + e.phase) * 0.15; if (e.tailX !== undefined) m.tail.rotation.x = e.tailX; }
  if (m.horse && m.knees) horseBody(e, m, sp, dt); else m.g.rotation.x = e.state === "tell" && e.sp.tell === "rear" ? -0.6 : e.state === "tell" && e.sp.tell === "crouch" ? 0.15 : (e.rock || 0);
  if (m.eyes) { const on = G.night && e.state !== "flee"; m.eyes[0].visible = m.eyes[1].visible = on; }
  if (!m.shadow && !m.segs) m.shadow = addShadow(m.g, e.sp && e.sp.small ? 0.8 : 0.9); if (m.shadow) m.shadow.position.y = e.pos.y - m.g.position.y + 0.04;
}

// ---------- Interacting ----------
function interactEntity(e) {
  if (e.kind === "horse") { if (e.led) releaseLasso(); return mount(e); }
  if (e.kind === "bandit") return; // handled by the lasso
  if (e.kind === "outlaw") return shopBonk(e);
  if (e.kind === "hostage") return freeHostage(e);
  if (e.kind === "lookout") return talkLookout(e);
  if (e.kind === "folk") return talkFolk(e);
  if (e.kind === "guard") return say(e, ["Move along, cowpoke. Bank business only.", "The Baron pays me to keep an eye on YOU.", "Nothing to see here!"][Math.floor(Math.random() * 3)], 2.5);
  if (e.kind === "posse") return say(e, "You're coming with us, masked rider!", 2);
  if (e.kind === "baron") return say(e, "Shake hands? With YOU? Ha! Polish my boots first!", 2);
  if (e.kind === "guard" && e.fin) return say(e, "Nobody touches the Baron's engine!", 2);
  if (e.kind === "boss") return say(e, e.role === "crony" ? ["Scram! This ranch belongs to the Baron now!", "You don't scare me!", "Yee-haw! Try and catch me!"][Math.floor(Math.random() * 3)] : ["Ha! You'll never beat me!", "This ranch is MINE, partner!", "Come and get it, if you dare!"][Math.floor(Math.random() * 3)], 2.5);
  if (e.sp.danger) { tip(`⚠️ Keep your distance from the ${e.sp.name.toLowerCase()}! Use the spyglass to study it from far away.`); return; }
  toast(`${e.sp.name}: ${e.sp.fact || "A creature of the frontier."}`); }
// a led or herded animal that walks into a corral stays there (jobs count them)
function checkPen(e) {
  if (e.kind !== "horse" && e.kind !== "animal") return;
  for (const c of CORRALS) if (e.pos.x > c.x0 && e.pos.x < c.x1 && e.pos.z > c.z0 && e.pos.z < c.z1 && !c.rodeo) {
    if (e.led) releaseLasso(); if (P.riding === e) return;
    e.penned = c; e.keep = true; jobEvent("pen", e); return; } }
