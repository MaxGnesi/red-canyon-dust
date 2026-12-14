// ============================================================================
// 08-folk.js — the people of the frontier: townsfolk in each town (Santa Fe gains
// residents as you rebuild it), cowboys and Pony Express riders on the trail beside
// the railroad, prospectors leading pack-burros up the Montana creek, and covered
// wagons (settlers, a travelling peddler, and the odd wagon that needs a hero).
// Click anyone for a speech bubble: real Old West history, rumours and tips.
// Folk are scenery + friends: never saved, never hunted, never roped.
// ============================================================================
"use strict";

// ---------- Outfits ----------
const SKINS = [0xf1c8a0, 0xd8a47a, 0xb97a50, 0x8d5a3a, 0x6b4128];
function outfit(o, seed) { const R = rng(seed);
  const pick = a => a[Math.floor(R() * a.length)], skin = pick(SKINS);
  const kind = R() < 0.5 ? "cowboy" : "cowgirl";
  return Object.assign({ kind, skin, mask: skin, hair: pick([0x2a1a10, 0x4a3020, 0x8a5a30, 0xc8a060, 0x9a9a9a]),
    hat: pick([0x5a3a1a, 0x7a5a3a, 0x2a2a2a, 0xc8b08a]), band: pick([0x8a2a1a, 0x2a2a2a, 0xd9b44a]), shirt: pick([0xb8a080, 0x8a3a2a, 0x3a5a8a, 0xd8d0c0, 0x6a7a4a]),
    vest: pick([0x4a3020, 0x2a2018, 0x6a4a2a]), pants: pick([0x3a4a6a, 0x5a4a3a, 0x4a4038]), boots: 0x2a1a0a, bandana: pick([0xc0392b, 0x2a5a9a, 0xd9b44a, 0x2a2a2a]), stache: (o.kind || kind) === "cowboy" && R() < 0.4, beard: (o.kind || kind) === "cowboy" && R() < 0.15 }, o, { hairLong: o.hairLong ?? undefined }); }

// ---------- Who lives where (lines are short, true and kid-friendly) ----------
const FOLK = {
  santafe: [
    { role: "Adobe baker", o: { shirt: 0xf2ead8, vest: 0xe8dcc0 }, prop: 0xc8904a, lines: [
      "Fresh bread from the horno! These beehive-shaped clay ovens came to New Mexico with Spanish settlers.",
      "Adobe is mud and straw dried in the sun. Thick adobe walls keep houses cool by day and warm at night.",
      "Santa Fe became a capital in 1610, so it's the oldest capital city in the United States!"] },
    { role: "Turquoise weaver", o: { kind: "cowgirl", shirt: 0x2aa198, vest: 0xc0392b, hairLong: true }, prop: 0x2aa198, lines: [
      "Pueblo and Navajo artists have worked turquoise for over a thousand years. Some came from the Cerrillos hills near here.",
      "Navajo weavers make rugs on upright looms. A big rug can take months!",
      "If you dig up turquoise, the Town Board will buy it. Look for blue-green specks in the rock."] },
    { role: "Plaza musician", o: { shirt: 0x8a3a2a, vest: 0x2a2018 }, prop: 0x9a6a3a, lines: [
      "♪ The plaza was the end of the Santa Fe Trail. Wagons rolled in from Missouri from 1821 until the railroad came in 1880! ♪",
      "Every time Santa Fe rebuilds, more folks move back. Then I get a bigger crowd!",
      "Ever heard the Loretto Chapel's spiral staircase? Folks say it has no centre pole holding it up!"] },
    { role: "Rancher", o: {}, lines: [
      "Wild mustangs graze east of the plaza. Walk up slowly: running spooks them!",
      "Rebuild the Stable and you can buy a quarter horse: fastest sprinter on the frontier.",
      "Mind the striped cliffs west of town. Folks say there's a waterfall with a secret behind it…"] },
    { role: "Settler", o: { kind: "cowgirl", hairLong: true }, lines: [
      "My family came down the Santa Fe Trail in a covered wagon. Two months of bumpy riding!",
      "The Palace of the Governors is one of the oldest public buildings in the country. Its long porch is called a portal.",
      "Light a campfire at night out on the trail. Coyotes and wolves keep away from the light."] },
  ],
  tombstone: [
    { role: "Silver miner", o: { shirt: 0x6a5a4a, hat: 0x4a4038 }, prop: 0xc0c8d0, lines: [
      "Ed Schieffelin was told all he'd find out here was his tombstone. He found silver instead, and named the town for the joke! (1879)",
      "Silver ore has grey shiny flecks. Dig deep in the hills around here.",
      "Water flooded the deep silver mines in the 1880s. That's when the boom went bust."] },
    { role: "Saloon pianist", o: { shirt: 0xf0ead8, vest: 0x8a2a2a, hat: 0x2a2a2a }, lines: [
      "♪ Plink plonk! ♪ Every saloon wanted a piano, and they hauled them in by wagon!",
      "The Tombstone Epitaph newspaper started in 1880 and it's still printed today.",
      "No root beer for you until you've roped a few longhorns, partner. Just kidding, it's on the house!"] },
    { role: "Nervous bank clerk", o: { shirt: 0xe8e0d0, vest: 0x2a2a3a, hat: 0x3a3a3a }, lines: [
      "Th-the Baron's vault is perfectly safe! Nobody knows the back wall is old, cracked brick. Oops… forget I said that!",
      "The Baron keeps the vault keys on his belt. Not that it matters! Ahem.",
      "Some say the Gold Express slows right down on the long trestles. I-I wouldn't know!"] },
    { role: "Cowhand", o: {}, lines: [
      "Saguaros only grow in the Sonoran desert, west of town. They can live over 150 years!",
      "Monument buttes are north of here. Big red towers of rock, sheer as a wall.",
      "Rattlesnakes rattle before they strike. Hear that sound? Back away slowly."] },
  ],
  virginia: [
    { role: "Gold panner", o: { shirt: 0x6a7a4a, hat: 0x7a5a3a }, prop: 0x8a8a8a, lines: [
      "Gold was found in Alder Gulch in 1863. Ten thousand people rushed in within a year!",
      "Gold is heavy, so it sinks into creek-bed gravel. Forge a gold pan at any Town Board and pan the creek!",
      "Try our sluice boxes by the creek: one bucket of gravel at a time!",
      "Virginia City was the capital of Montana Territory from 1865 to 1875."] },
    { role: "Lumberjack", o: { shirt: 0xb03a2a, vest: 0x2a2a2a, hat: 0x3a2a1a }, prop: 0x8a8a8a, lines: [
      "Those tall skinny pines are lodgepoles. Settlers and Native peoples used them for cabins and tipi poles.",
      "Mining towns needed mountains of timber for shafts, flumes and houses.",
      "Grizzlies stand up tall before they charge. If one rears, back off fast!"] },
    { role: "Fossil hunter", o: { shirt: 0xc8b08a, vest: 0x6a4a2a, hat: 0xc8b08a }, prop: 0xeae0c8, lines: [
      "The 'Bone Wars'! Two scientists, Cope and Marsh, raced to find dinosaurs out West in the 1870s and 1880s.",
      "The first T. rex skeleton was found at Hell Creek, Montana, in 1902. Dig the badlands east of here for fossils!",
      "Fossils are bones turned to stone. The Town Board pays well for them."] },
    { role: "Miner's wife", o: { kind: "cowgirl", hairLong: true }, lines: [
      "Pack your camp before dark: it gets mighty cold up here in the mountains.",
      "The geyser basin is south-east of town. Hot water shoots right out of the ground!",
      "Elk bugle in the autumn. Sounds like a squeaky whistle!"] },
  ],
  cheyenne: [
    { role: "Railroad engineer", o: { shirt: 0x3a5a8a, vest: 0x3a5a8a, hat: 0x5a6a8a }, lines: [
      "Cheyenne was founded by the Union Pacific Railroad in 1867. It grew so fast folks called it the Magic City of the Plains!",
      "Steam engines drink water constantly. That's why there are water towers along the line.",
      "The railroad loop here passes every town. Follow it and you'll never get lost!"] },
    { role: "Stationmaster", o: { shirt: 0x2a2a3a, vest: 0x2a2a3a, hat: 0x2a2a2a, band: 0xd9b44a }, lines: [
      "Trains made a trip that took months by wagon take just days.",
      "Railroads made the clocks match! In 1883 the railroads set up standard time zones.",
      "Tickets? Not yet, partner. The Baron runs this line… for now."] },
    { role: "Cattleman", o: { hat: 0xc8b08a }, lines: [
      "Rodeo comes from the jobs cowhands did every day: riding broncs and roping steers.",
      "Cheyenne Frontier Days has held a rodeo every summer since 1897!",
      "Try the bucking bronco in the corral. Lean the way the bronco leans!"] },
    { role: "Telegraph clerk", o: { kind: "cowgirl", shirt: 0xd8d0c0, vest: 0x3a2a4a, hairLong: true }, lines: [
      "Dot-dot-dot, dash-dash-dash, dot-dot-dot! That's S-O-S in Morse code.",
      "The telegraph crossed the whole country in 1861. That same year it put the Pony Express out of business!",
      "Wyoming let women vote in 1869, the first in the nation. That's why it's called the Equality State!"] },
  ],
};
Object.assign(FOLK, RANCHERS); // friendly ranchers move into cleared ranches
const RUMORS = [
  "The Baron's cronies hold four ranches between the towns. Learn each boss's tell, then strike!",
  "Spotted a white bison out on the plains! Folks say it's sacred. Don't you dare shoot it.",
  "The rodeo in Cheyenne pays in gold and glory. Lean the way the bronco leans!",
  "Coyote Pete steals horses from camps at night. Tie yours to a hitching post!",
  "There's yellow gravel in the Montana creek bends. That's gold dust, partner!",
  "Folks say the Baron's Gold Express slows down on the long trestles…",
  "Hell Creek's badlands are full of old bones. Dig carefully!",
  "Santa Fe's rebuilding! Bring gold to the Town Board and the whole town comes back to life.",
  "Wolves don't come near a campfire. Always light one when you camp.",
  "Somebody saw a jaguar down Tombstone way. Very rare in these parts!",
  "Out past the striped cliffs there's a waterfall. I swear I saw a cave behind it.",
  "Every creek has treasure: gold in Montana, turquoise in New Mexico, jasper in Arizona, agates in Wyoming. Forge a pan!",
  "Silver in the Tombstone hills, turquoise in the New Mexico rock. Keep that pickaxe handy!",
  "A burro is slow, but it'll climb where a horse won't dare.",
];

// ---------- Speech bubbles ----------
function bubbleSprite(text) {
  const c = document.createElement("canvas"), g = c.getContext("2d"); g.font = "28px Georgia, serif";
  const words = text.split(" "), lines = []; let ln = "";
  for (const w of words) { const t = ln ? ln + " " + w : w; if (g.measureText(t).width > 460 && ln) { lines.push(ln); ln = w; } else ln = t; } if (ln) lines.push(ln);
  const W = Math.min(500, Math.max(...lines.map(l => g.measureText(l).width)) + 40), Hh = lines.length * 34 + 34; c.width = W * 2; c.height = (Hh + 18) * 2; g.scale(2, 2);
  g.fillStyle = "rgba(255,248,230,0.95)"; g.strokeStyle = "#7a4a1a"; g.lineWidth = 4;
  g.beginPath(); g.roundRect(3, 3, W - 6, Hh - 6, 16); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(W / 2 - 12, Hh - 4); g.lineTo(W / 2, Hh + 14); g.lineTo(W / 2 + 12, Hh - 4); g.fill();
  g.fillStyle = "#3a2210"; g.font = "28px Georgia, serif"; g.textAlign = "center"; lines.forEach((l, i) => g.fillText(l, W / 2, 44 + i * 34));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false })); s.renderOrder = 20; s.scale.set(W / 150, (Hh + 18) / 150, 1); s.userData.base = [W / 150, (Hh + 18) / 150]; s.center.set(0.5, 0); return s; }
function say(e, text, secs = 6) {
  if (e.bubble) { e.mesh.g.remove(e.bubble); e.bubble.material.map.dispose(); e.bubble.material.dispose(); }
  const b = bubbleSprite(text); b.position.y = e.bubbleY || 2.3; e.mesh.g.add(b); e.bubble = b; e.bubbleT = secs; SFX.click(); }
function tickBubble(e, dt) { if (e.bubble && (e.bubbleT -= dt) <= 0) { e.mesh.g.remove(e.bubble); e.bubble.material.map.dispose(); e.bubble.material.dispose(); e.bubble = null; }
  if (e.bubble && e.bubble.userData.base) { const d = G.camera.position.distanceTo(e.mesh.g.position), k = clamp(d / 4.5, 1, 3.6) / (e.mesh.g.scale.x || 1), b = e.bubble.userData.base; // grow with distance so it stays readable
    e.bubble.scale.set(b[0] * k, b[1] * k, 1); } }

// ---------- Props held in the right hand ----------
function personMesh(c, prop) { const g = buildCharacter(c); if (prop !== undefined) g.userData.armR.add(boxMesh(0.12, 0.42, 0.3, prop, 0, -0.7, -0.15)); return g; }
function legSwing(u, sw) { u.hipL.rotation.set(sw, 0, 0); u.hipR.rotation.set(-sw, 0, 0); u.armL.rotation.x = -sw * 0.8; u.armR.rotation.x = sw * 0.8; }
// in the saddle: forward is +x here (faces -Z): legs straddle the barrel and hang down into the stirrups, both hands forward on the reins
// on a bench or chair (wagon drivers, rodeo crowd): thighs level forward, shins down, hands in the lap
function chairPose(u) { u.hipL.rotation.set(1.45, 0, -0.08); u.hipR.rotation.set(1.45, 0, 0.08); u.armL.rotation.set(0.55, 0, 0.1); u.armR.rotation.set(0.55, 0, -0.1); }
function seatPose(u) { u.hipL.rotation.set(0.3, 0, -0.5); u.hipR.rotation.set(0.3, 0, 0.5); u.armL.rotation.set(0.85, 0, 0.22); u.armR.rotation.set(0.85, 0, -0.22); }

// ---------- Townsfolk ----------
G.folkTowns = {};
function townFolkCount(t) { const n = FOLK[t.key].length; return t.key === "santafe" ? Math.min(12, 2 + G.town.stage * 2) : RANCHERS[t.key] ? n : n + 2; }
const placeOf = k => TOWNS.find(t => t.key === k) || RANCHES.find(t => t.key === k);
function spawnTownFolk(t) {
  const list = FOLK[t.key], want = townFolkCount(t), have = G.entities.filter(e => e.kind === "folk" && e.town === t.key && !e.gone).length;
  for (let i = have, tries = 0; i < want && tries < 80; tries++) {
    const a = Math.random() * 6.28, r = Math.random() * t.r * 0.65, x = Math.floor(t.cx + Math.sin(a) * r), z = Math.floor(t.cz + Math.cos(a) * r);
    if (!chunks.has(ck(x >> 4, z >> 4))) continue;
    const y = surfaceY(x, z); if (y > t.L + 2 || y < t.L - 2 || get(x, y, z) || get(x, y + 1, z) || LIQUID[get(x, y - 1, z)]) continue;
    const def = list[i % list.length], seed = hash2(i, t.cx, 77) * 1e6 | 0, c = outfit(def.o, seed);
    const e = { kind: "folk", role: def.role, town: t.key, def, pos: new THREE.Vector3(x + 0.5, y, z + 0.5), vel: new THREE.Vector3(), hw: 0.3, h: 1.8, yaw: Math.random() * 6.28, walk: 0, wanderT: 0, phase: 0, line: Math.floor(Math.random() * 3) };
    e.mesh = { g: personMesh(c, def.prop), legs: [] }; G.scene.add(e.mesh.g); G.entities.push(e); i++; } }
// ---------- People indoors: a keeper behind every counter, and someone at home in some of the houses (others stay quiet) ----------
const HOME_LINES = ["Come in, come in! Mind the dust on your boots.", "Supper's beans again. It's always beans.", "My grandpa came west on the Santa Fe Trail with one mule and a fiddle.",
  "Close the door, partner, the wind brings half the desert inside!", "I'm mending this shirt for the third time. Cloth is dear out here.", "We fetch water from the well every morning. Heavy work!",
  "Some night I'll learn to play that harmonica properly.", "Heard the Canyon Mask helped a rancher last week. Folks say he's real!", "Kids are off chasing roadrunners again.",
  "The stove keeps us warm. Desert nights get colder than you'd think!"];
const KEEP_LINES = { gunsmith: ["Bring me gun parts from out yonder and I'll build you somethin' special!", "Every gun I make shoots trick shots: hats fly, nobody gets hurt."], store: ["Flour, coffee, nails and rope: if the frontier needs it, I sell it.", "Fresh crates came in on the last train!"], barber: ["Shave and a haircut, two bits! Well, here it's a bit more.", "Sit still now, I'm a barber, not a sheep shearer."],
  bakery: ["Bread's still warm. Smell that!", "I bake before sunrise, every single day."], blacksmith: ["Clang! Horseshoes, hinges, wagon wheels: I fix them all.", "Bring planks, coal and gold, and the forge makes wonders."],
  bar: ["What'll it be, partner? Sarsaparilla's the house favourite.", "Wipe your boots and mind the piano player."], office: ["The telegraph clicks all day: news from back East!", "Paperwork, paperwork. Even out West!"],
  hotel: ["Welcome! Clean sheets, and only a few creaky floorboards.", "The best room has a view of the whole street."], bank: ["Your savings are safe with us. Well... mostly.", "The vault door weighs more than a buffalo!"],
  sheriff: ["Keep the peace, partner. The cell is empty and I aim to keep it that way!", "Seen any wanted posters? Bring those outlaws in!"],
  livery: ["Hay, water and a good brushing: your horse will thank you.", "Best stalls in town, and the friendliest mule in the territory."],
  theatre: ["Tonight's show: a fiddler, a juggler and a very brave poet!", "Best seats are up front, mind the stage lights."], shop: ["Have a look around, partner!", "Business is better since folks came back to town."] };
let indoorT = 0;
function roomKind(r) { if (r.kind) { const k = r.kind.startsWith("saloon") ? "bar" : r.kind; return { kind: k, x: r.keep.x, z: r.keep.z }; }
  for (const [k, v] of SHOP_SPOTS) { const [x, y, z] = k.split(",").map(Number); if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return { kind: v.kind, x, z }; }
  for (const [k, v] of SALOON_SPOTS) if (v === "bar") { const [x, y, z] = k.split(",").map(Number); if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return { kind: "bar", x, z }; } return null; }
function roomCell(r, near) { const cells = [];                                  // free standing spots on the floor, not in the doorway
  for (let x = r.x0 + 1; x < r.x1; x++) for (let z = r.z0 + 1; z < r.z1; z++) { if (Math.abs(x - r.door[0]) <= 2 && Math.abs(z - r.door[1]) <= 2) continue;
    if (!solidAt(x, r.L, z) || get(x, r.L + 1, z) || get(x, r.L + 2, z) || (r.used && r.used.has(x + "," + z))) continue; cells.push([x, z]); }
  if (!cells.length) return null; if (near) cells.sort((a, b) => Math.hypot(a[0] - near.x, a[1] - near.z) - Math.hypot(b[0] - near.x, b[1] - near.z)); return near ? cells[0] : cells[Math.floor(hash2(r.x0, r.z0, cells.length) * cells.length) % cells.length]; }
function updateIndoorFolk(dt) { if ((indoorT -= dt) > 0 || !G.worldReady) return; indoorT = 1.2;
  for (const [key, r] of ROOMS) { const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, d = Math.hypot(P.pos.x - cx, P.pos.z - cz), t = TOWNS.find(t => Math.hypot(cx - t.cx, cz - t.cz) < t.r + 12);
    if (!t) continue;
    if (d > 75) { if (r.folk) { for (const e of r.folk) removeEntity(e); r.folk = null; } if (r.decor !== undefined && typeof clearRoomDecor === "function") clearRoomDecor(r); continue; }
    if (r.folk || d > 50 || r.boarded || !chunks.has(ck(Math.floor(cx / CH), Math.floor(cz / CH)))) continue;
    if (typeof furnishRoom === "function") furnishRoom(r);
    const shop = roomKind(r), roll = hash2(r.x0 * 3, r.z0 * 7, 41); r.folk = [];
    const n = shop ? 1 : roll < 0.32 ? 1 : roll < 0.4 ? 2 : 0;                     // ~40% of homes have someone in; every shop has its keeper
    for (let i = 0; i < n; i++) { const c = roomCell(r, i === 0 && shop ? shop : null); if (!c) break; const seed = (hash2(r.x0, r.z0, 9 + i) * 1e6) | 0;
      const role = shop ? { gunsmith: "Gunsmith", store: "Shopkeeper", barber: "Barber", bakery: "Baker", blacksmith: "Blacksmith", bar: "Bartender", office: "Clerk", hotel: "Hotel clerk", bank: "Bank clerk", theatre: "Stage manager", sheriff: "Deputy", livery: "Stable hand" }[shop.kind] || "Shopkeeper" : i ? "Neighbour" : "Homesteader";
      const def = { role, lines: shop ? KEEP_LINES[shop.kind] || KEEP_LINES.shop : HOME_LINES.slice(Math.floor(hash2(r.x0, r.z0, 3) * 6)).concat(HOME_LINES.slice(0, 3)), o: {} };
      const e = { kind: "folk", role, indoor: true, room: key, def, wander: !shop && hash2(r.x0, r.z0, 31 + i) < 0.5, pos: new THREE.Vector3(c[0] + 0.5, r.L + 1, c[1] + 0.5), vel: new THREE.Vector3(), hw: 0.3, h: 1.8, phase: 0, line: 0,
        yaw: Math.atan2(-(r.door[0] - c[0]), -(r.door[1] - c[1])) };            // facing the door, ready to greet you
      e.mesh = { g: personMesh(outfit({}, seed)), legs: [] }; e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = e.yaw; G.scene.add(e.mesh.g); G.entities.push(e); r.folk.push(e); } } }
function updateIndoorOne(e, dt) { const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz), u = e.mesh.g.userData; let sp = 0;
  if (d < 4 && d > 0.6) { const want = Math.atan2(-dx, -dz); let dy = want - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += dy * Math.min(1, dt * 5); }
  else if (e.wander && typeof indoorWander === "function") sp = indoorWander(e, dt);                       // some folks potter about the room
  e.phase += dt * (sp ? 4 : 1); if (sp) legSwing(u, Math.sin(e.phase) * 0.5); else { legSwing(u, 0); if (u.armR) u.armR.rotation.x = -0.15 + Math.sin(e.phase * 1.3) * 0.12; } // a little idle movement
  e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = e.yaw; }
function updateTownFolk(e, dt) {
  const t = placeOf(e.town), dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz), u = e.mesh.g.userData;
  let sp = 0;
  if (d < 3.5 && d > 0.6 && !P.riding) e.yaw = Math.atan2(-dx, -dz);                                          // turn to greet you
  else { e.wanderT -= dt; if (e.wanderT <= 0) { e.wanderT = 2 + Math.random() * 5; e.walk = Math.random() < 0.55 ? 1.1 : 0; if (e.walk) e.yaw = Math.random() * 6.28; }
    if (Math.hypot(e.pos.x - t.cx, e.pos.z - t.cz) > t.r * 0.72) e.yaw = Math.atan2(-(t.cx - e.pos.x), -(t.cz - e.pos.z));
    sp = e.walk; }
  e.vel.x = -Math.sin(e.yaw) * sp; e.vel.z = -Math.cos(e.yaw) * sp; e.vel.y -= GRAV * dt; moveEntity(e, dt, true);
  if (e.hitWall) { e.yaw += 1.5 + Math.random(); e.wanderT = 1.5; }
  e.phase += dt * sp * 5; legSwing(u, Math.sin(e.phase) * 0.6 * Math.min(1, sp));
  if (e.def.role === "Plaza musician" && sp === 0) u.armR.rotation.x = -0.6 + Math.sin(G.clock * 9) * 0.25;   // strumming
  e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = e.yaw; }

// ---------- Travellers on the trail beside the railroad ----------
function nearestTrackIndex(x, z) { const S = TRACK.samples; let bi = 0, bd = 1e9; for (let i = 0; i < S.length; i += 4) { const d = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; }
const LANE_OK = new Map();   // "sample|offset|wide" -> is that spot beside the rails free of buildings?
function laneFree(i, off, wide) { const S = TRACK.samples, N = S.length, s = S[((i % N) + N) % N], key = `${s.x | 0},${s.z | 0}|${off}|${wide}`; if (LANE_OK.has(key)) return LANE_OK.get(key);
  const x = s.x - s.dz * off, z = s.z + s.dx * off, y = Math.floor(s.y); if (!chunks.has(ck(Math.floor(x / CH), Math.floor(z / CH)))) return true; // not loaded yet: assume free, ask again later
  let ok = true; for (const w of wide ? [-1.2, 0, 1.2] : [0]) { const bx = Math.floor(x + s.dx * w), bz = Math.floor(z + s.dz * w); for (let yy = y + 1; yy <= y + 2; yy++) if (solidAt(bx, yy, bz)) ok = false; }
  LANE_OK.set(key, ok); return ok; }
function trailPos(e, snap) { // a lane beside the rails, at rail-bed height (so trestles and tunnels just work); swings round houses and walls by the tracks
  const S = TRACK.samples, N = S.length, i = ((Math.floor(e.ti) % N) + N) % N, s = S[i], wide = e.hw > 1, step = e.dir > 0 ? 1 : -1;
  let want = e.lane; for (const L of [e.lane, e.lane * 1.7, -e.lane, -e.lane * 1.7, 0]) { let ok = true; for (let k = -2; k <= 14 && ok; k += 2) ok = laneFree(i + step * k, L, wide); if (ok) { want = L; break; } }
  if (e.laneNow === undefined || snap) e.laneNow = want; else e.laneNow += clamp(want - e.laneNow, -0.12, 0.12);
  return { x: s.x - s.dz * e.laneNow, z: s.z + s.dx * e.laneNow, y: s.y, yaw: Math.atan2(-s.dx * e.dir, -s.dz * e.dir) }; }
function riderMesh(c, coat, extra) {
  const g = new THREE.Group(), horse = horseMesh("mustang", COATS[coat]);
  g.add(horse.g); setSaddle({ mesh: horse, tame: true, breed: "mustang" });
  const p = buildCharacter(c); p.position.y = BREEDS.mustang.seat; seatPose(p.userData); g.add(p);
  if (extra === "mail") p.userData.body.add(boxMesh(0.2, 0.36, 0.5, 0x8a5a2a, 0.36, 0.25, 0.1)); // mail pouch (mochila)
  return { g, legs: horse.legs, horse, person: p }; }
function burroMesh() { const co = COATS[7] || COATS[0];
  const m = horseMesh("burro", co), t = m.top; if (m.bridle) m.bridle.visible = true;
  m.g.add(boxMesh(0.9, 0.35, 0.55, 0x8a6a3a, 0, t + 0.02, 0.1), boxMesh(0.12, 0.7, 0.12, 0x9a9a9a, 0.3, t + 0.27, 0.1), boxMesh(0.5, 0.12, 0.5, 0x4a4a4a, -0.25, t + 0.22, -0.1)); // packs, pick and pan
  return m; }
function wagonMesh(kind) {
  const g = new THREE.Group(), wood = 0x7a5230, canvas = kind === "peddler" ? 0xd8763a : 0xf2ecdc;
  g.add(boxMesh(1.7, 0.55, 3.4, wood, 0, 0.95, 0));
  g.add(boxMesh(1.8, 0.9, 3.0, canvas, 0, 1.65, 0.1), boxMesh(1.45, 0.3, 3.0, canvas, 0, 2.25, 0.1), boxMesh(0.95, 0.2, 3.0, canvas, 0, 2.45, 0.1)); // rounded hoop top
  for (const z of [-1.3, -0.4, 0.5, 1.4]) g.add(boxMesh(1.84, 0.06, 0.08, 0xc8b89a, 0, 1.95, z));                                                         // hoops showing through
  if (kind === "peddler") for (const z of [-0.9, 0.1, 1.1]) g.add(boxMesh(1.82, 0.92, 0.3, 0xf2ecdc, 0, 1.66, z));                                      // stripes
  const wheels = [];
  for (const [x, z, r] of [[-0.95, -1.2, 0.5], [0.95, -1.2, 0.5], [-0.95, 1.2, 0.6], [0.95, 1.2, 0.6]]) { const w = new THREE.Group(); w.position.set(x, r, z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.05, 0.06, 6, 18), new THREE.MeshLambertMaterial({ color: 0x3a2a1a })); rim.rotation.y = Math.PI / 2; w.add(rim);
    w.add(cylMesh(0.12, 0.16, 0x2a1e14, 8, 0, 0, 0)); w.children[1].rotation.z = Math.PI / 2;
    for (let k = 0; k < 6; k++) { const sp = boxMesh(0.05, r * 1.85, 0.05, 0xb08a5a); sp.rotation.x = k * Math.PI / 6; w.add(sp); } g.add(w); wheels.push(w); }  // round rim, hub and 12 spokes
  g.add(boxMesh(0.12, 0.12, 2.2, wood, 0, 0.75, -2.7));                                                                                                   // the tongue
  const oxen = [-0.55, 0.55].map(x => { const o = buildQuadruped({ len: 1.6, ht: 0.95, legH: 0.6, col: 0x7a5a3a, col2: 0xe8dcc8, legCol: 0x4a3020, horns: "short", tail: true }); o.g.position.set(x, 0, -4.0); g.add(o.g); return o; });
  const lantern = boxMesh(0.22, 0.3, 0.22, 0xffd070, 0, 1.8, 1.75); lantern.material = new THREE.MeshBasicMaterial({ color: 0xffd070 }); g.add(lantern);
  return { g, wheels, oxen, lantern, legs: [] }; }
function makeTraveller(type, ti, dir, forceEvent) {
  const seed = Math.random() * 1e6 | 0, e = { kind: "folk", role: type, ti, dir, lane: dir > 0 ? 3 : -3, pos: new THREE.Vector3(), vel: new THREE.Vector3(), hw: 0.5, h: 2.6, yaw: 0, phase: 0, greeted: false, bubbleY: 3.1 };
  if (type === "cowboy") { e.speed = 5.5; e.mesh = riderMesh(outfit({}, seed), Math.floor(Math.random() * 7)); e.person = e.mesh.person; }
  else if (type === "express") { e.speed = 13; e.mesh = riderMesh(outfit({ kind: "cowboy", shirt: 0xc0392b, vest: 0x2a2018, hat: 0x2a2a2a }, seed), 3, "mail"); e.person = e.mesh.person; }
  else if (type === "wagon" || type === "peddler") { e.speed = 2.6; e.hw = 1.4; e.h = 2.8; e.bubbleY = 3.2; e.lane = dir > 0 ? 3.2 : -3.2; e.mesh = wagonMesh(type);
    const dr = buildCharacter(outfit(type === "peddler" ? { kind: "cowboy", hat: 0x2a2a2a, vest: 0x6a2a6a } : {}, seed)); dr.position.set(0, 1.05, -1.35); chairPose(dr.userData); e.mesh.g.add(dr); e.driver = dr;
    if (type === "peddler") { const s = signSprite("Peddler"); s.scale.multiplyScalar(0.35); s.position.set(0, 3.3, 0); e.mesh.g.add(s); }
    const r = Math.random(); if (type === "wagon") e.event = forceEvent !== undefined ? forceEvent : r < 0.3 ? "gang" : r < 0.5 ? "stuck" : null; }
  else if (type === "prospector") { e.speed = 1.4; e.h = 1.8; e.bubbleY = 2.3; e.mesh = { g: new THREE.Group(), legs: [] };
    const p = personMesh(outfit({ kind: "cowboy", hair: 0xd0d0d0, hat: 0x6a5a4a, shirt: 0x8a7a5a, vest: 0x4a3a2a }, seed), 0x8a8a8a); e.mesh.g.add(p); e.person = p;
    e.burro = burroMesh(); G.scene.add(e.burro.g); }
  const tp = trailPos(e, true); e.pos.set(tp.x, tp.y, tp.z); e.yaw = tp.yaw;
  G.scene.add(e.mesh.g); G.entities.push(e);
  if (e.event === "gang") { e.speed = 0; e.gang = [0, 1].map(k => { const b = { kind: "folk", role: "gang", wagon: e, k, pos: e.pos.clone(), vel: new THREE.Vector3(), hw: 0.3, h: 1.8, yaw: 0, phase: 0, bubbleY: 2.3 };
      b.mesh = { g: buildCharacter(outfit({ kind: "cowboy", hat: 0x1a1a1a, band: 0xc0392b, vest: 0x1a1a1a, shirt: 0x5a2a2a, bandana: 0xc0392b, angry: true, bandit: true }, seed + k + 1)), legs: [] };
      G.scene.add(b.mesh.g); G.entities.push(b); return b; }); }
  if (e.event === "stuck") e.speed = 0;
  return e; }
function updateTraveller(e, dt) {
  const S = TRACK.samples, N = S.length;
  // the peddler pulls up when you come near; event wagons stay put
  const dP = Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z); let v = e.speed;
  if (e.role === "peddler" && dP < 9) v = 0;
  if (e.role === "prospector") { // walks along the Montana creek bank instead of the railroad
    e.cz += e.dir * v * dt; if (e.cz < 4 || e.cz > RIVER_END - 4) { e.dir *= -1; }
    const x = riverX(e.cz) + 3.5, z = e.cz; e.pos.set(x, surfaceY(Math.floor(x), Math.floor(z)), z); e.yaw = e.dir > 0 ? Math.PI : 0;
    const bz = z - e.dir * 2.2, bx = riverX(bz) + 3.5; e.burro.g.position.set(bx, surfaceY(Math.floor(bx), Math.floor(bz)), bz); e.burro.g.rotation.y = e.yaw;
    e.phase += dt * 6 * (v ? 1 : 0); legSwing(e.person.userData, Math.sin(e.phase) * 0.5); const sw = Math.sin(e.phase) * 0.4;
    if (e.burro.knees) horseGait(e.bst || (e.bst = {}), e.burro, v, dt); else if (e.burro.legs.length === 4) { e.burro.legs[0].rotation.x = e.burro.legs[3].rotation.x = sw; e.burro.legs[1].rotation.x = e.burro.legs[2].rotation.x = -sw; } }
  else {
    e.ti = (e.ti + e.dir * v * dt / 0.5 + N) % N; const tp = trailPos(e);
    e.pos.set(tp.x, tp.y, tp.z); let dy = tp.yaw - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += dy * Math.min(1, dt * 4);
    e.phase += dt * (2 + v * 1.6); const sw = Math.min(0.9, v * 0.12) * Math.sin(e.phase);
    const legs = e.mesh.legs.length ? e.mesh.legs : [];
    if (e.mesh.horse && e.mesh.horse.knees) { horseGait(e, e.mesh.horse, v, dt); e.mesh.horse.g.position.y = e.gaitBob || 0; e.mesh.horse.g.rotation.x = e.gaitRock || 0; if (e.person) e.person.position.y = BREEDS.mustang.seat + (e.gaitBob || 0); }
    else if (legs.length === 4) { legs[0].rotation.x = legs[3].rotation.x = sw; legs[1].rotation.x = legs[2].rotation.x = -sw; }
    if (e.mesh.oxen) for (const o of e.mesh.oxen) { o.legs[0].rotation.x = o.legs[3].rotation.x = sw; o.legs[1].rotation.x = o.legs[2].rotation.x = -sw; }
    if (e.mesh.wheels) for (const w of e.mesh.wheels) w.rotation.x -= v * dt / 0.55;
    if (e.mesh.lantern) e.mesh.lantern.visible = SKY_STATE.day < 0.75;
    if (e.event === "stuck") { e.mesh.g.rotation.z = 0.12; if (Math.random() < dt * 3) burst(e.pos.x, e.pos.y + 0.3, e.pos.z, [110, 80, 50], 3, 1.5); }
    if (e.person && e.role !== "prospector" && !(e.mesh.horse && e.mesh.horse.knees)) e.person.position.y = 1.05 + Math.abs(Math.sin(e.phase)) * (v > 8 ? 0.18 : 0.06); }
  e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = e.yaw; if (!e.mesh.shadow) e.mesh.shadow = addShadow(e.mesh.g, 0.85);
  // friendly greeting as you pass
  if (!e.greeted && dP < 8) { e.greeted = true;
    const hi = e.role === "express" ? "Mail coming through! 📬 Yah!" : e.role === "peddler" ? "Whoa there! Care to trade, partner? Click my wagon!" : e.event === "gang" ? "Help! The Coyote Gang's hassling us! Rope 'em with your lasso!"
      : e.event === "stuck" ? "Help! We're stuck in this muddy wash! Could your horse pull us out?" : e.role === "prospector" ? "Gold's in them creek bends, I tell ya! 🥇" : ["Howdy, partner! 🤠", "Evenin'! Nice day for a ride.", "Howdy! Watch for rattlers out here."][Math.floor(Math.random() * 3)];
    say(e, hi, 5);
    if (e.role === "cowboy" && e.person) e.hatTipT = 1.2; }
  if (e.hatTipT > 0 && e.person) { e.hatTipT -= dt; e.person.userData.armR.rotation.x = -2.6; }
  else if (e.person && e.role !== "prospector") e.person.userData.armR.rotation.x = -0.7;
  if (e.gang) updateGang(e, dt); }
function updateGang(w, dt) {
  for (const b of w.gang) { if (b.gone) continue; const u = b.mesh.g.userData;
    if (b.fleeT > 0) { b.fleeT -= dt; b.pos.x += -Math.sin(b.yaw) * 9 * dt; b.pos.z += -Math.cos(b.yaw) * 9 * dt; b.pos.y = surfaceY(Math.floor(b.pos.x), Math.floor(b.pos.z)) + Math.abs(Math.sin(G.clock * 10)) * 0.3;
      if (b.fleeT <= 0) { burst(b.pos.x, b.pos.y + 1, b.pos.z, [200, 190, 170], 20, 3); SFX.poof(); removeEntity(b); } }
    else { const a = G.clock * 1.4 + b.k * Math.PI, x = w.pos.x + Math.sin(a) * 4, z = w.pos.z + Math.cos(a) * 4;
      b.pos.set(x, Math.max(w.pos.y, surfaceY(Math.floor(x), Math.floor(z))), z); b.yaw = a + Math.PI / 2; }
    legSwing(u, Math.sin(G.clock * 10) * 0.7); u.armR.rotation.x = -2.4 + Math.sin(G.clock * 12) * 0.4;        // waving a hat, whooping
    if (!b.bubble && Math.random() < dt * 0.15 && !b.fleeT) say(b, ["Yee-haw! Hand over them beans!", "This wagon's ours now!", "Nobody tells the Coyote Gang what to do!"][Math.floor(Math.random() * 3)], 3);
    tickBubble(b, dt); b.mesh.g.position.copy(b.pos); b.mesh.g.rotation.y = b.yaw; }
  if (w.gang.every(b => b.gone) && w.event === "gang") { w.event = null; w.speed = 2.6; const g = 12; addGold(g, w.pos.x, w.pos.y + 2, w.pos.z); SFX.cheer();
    say(w, `Thank you, stranger! Here's ${g} gold for your trouble. Who was that masked hero?`, 6); jobEvent("wagon", w); } }

// ---------- Talking, trading, rescuing ----------
// ---------- what folks tell you: their own town's history, a hint for your next step, a Wild West fun fact ----------
const WEST_FACTS = [
  "About one cowboy in four was Black, and many were Mexican vaqueros. Lots of cowboy words are Spanish: lasso (lazo), rodeo, ranch (rancho), lariat (la reata)!",
  "Levi Strauss and tailor Jacob Davis patented riveted blue jeans in 1873, tough enough for miners.",
  "Railroads invented time zones! Before 1883 every town set its own clocks by the sun.",
  "John B. Stetson made his famous 'Boss of the Plains' hat in 1865. A wide brim keeps off sun and rain.",
  "Charles Goodnight built the first chuckwagon in 1866: a kitchen on wheels for cattle drives.",
  "Bass Reeves was one of the first Black deputy U.S. marshals west of the Mississippi, famous for his disguises.",
  "The first telegraph line across the country was finished in 1861. It put the Pony Express out of business in days!",
  "Cattle drives went north from Texas to railroad towns like Abilene, about 15 miles a day.",
  "Barbed wire came in 1874 and slowly ended the open range.",
  "A cowboy's bandana kept off dust, sun and cold. It could even be a sling or a sieve!",
  "The Homestead Act of 1862 gave settlers 160 acres of land if they farmed it for five years.",
  "Horses aren't native to the Americas: Spanish horses came in the 1500s, and the wild ones became mustangs.",
];
const HEIST_HINTS = ["Psst... an old mine tunnel once ran from the silver mine toward the bank. It caved in years ago. Bring a pickaxe!",
  "The bank's skylight... the guard on the roof only watches what's in front of him.", "The bank's back wall is cracked. A bit of TNT would do it, but the guards would hear the BANG!",
  "The vault dial clicks at the right number. Turn it slowly and watch it shake.", "If a posse chases you, ride hard or hide: smoke, behind a hay bale, or under a rock overhang. They give up after a while."];
const TRAIN_HINTS = ["The Gold Express runs the whole loop. Gallop right beside it and jump: you can leap onto the roof!", "Duck when the train goes into a tunnel, or you'll get bonked right off the roof!",
  "The steel vault car rides behind the guard car. Pull the coupling pin between them and the guards ride off without it!", "Train guards walk the roofs. Pop their hats or rope them if they come at you."];
function storyHint(e) {
  const ev = STORY[G.story.step] && STORY[G.story.step].ev, R = n => n[Math.floor(Math.random() * n.length)];
  const H = { tame: "Wild mustangs graze near Santa Fe's plaza. Walk up slowly and click one to climb on, then hold on while it bucks!",
    board_santafe: "Head to the 📋 Town Board in Santa Fe's plaza. That's where folks post jobs and the rebuilding plans.",
    stage1: "To rebuild the Water Tower you need 15 gold: mine silver or gold in the rocks, or take a Frontier Job from a Town Board.",
    pen: "Take the Mustang Roundup on the 📋 Town Board, then throw your lasso (slot 2) at a wild mustang and lead it into the corral west of the plaza.",
    jobdone: "Take any Frontier Job from a 📋 Town Board. The Mustang Roundup in Santa Fe is a good first one!",
    hideout: "They say there's a secret hideout behind the waterfall in the striped cliffs. It's on your map (🏕️).",
    stage2: "Bring gold to Santa Fe's Town Board to rebuild the Stable.",
    gap1: "A rockslide buried the railroad between Santa Fe and Tombstone (🪨 on your map)! Mine the boulders, then lay rails in the gaps.",
    kit: "The Gunsmith on Tombstone's Town Board sells a heist kit: a trick-shot six-shooter, cartoon TNT and smoke bombs.",
    ranch_windmill: "Dynamite Dan holds Windmill Silver Ranch, north of Tombstone. Step out of the red rings, then pop his hat while he catches his breath!",
    heist: R(HEIST_HINTS),
    gap2: "The Baron's cronies burned the trestle on the line to Montana (🔥 on your map). Mine the charred timber, patch the deck with planks, then lay rails.",
    montana: "Montana's creeks are full of gold! Forge a pan at a Town Board and swirl it in Alder Creek. Or dig for dinosaur bones at Hell Creek.",
    ranch_bigsky: "Iron-Pan Hank holds Big Sky Cattle Ranch. His pan stops ropes from the front, so let him charge into a wall or a hay bale first!",
    train: R(TRAIN_HINTS),
    frontier: "It's Frontier Days in Cheyenne! Ride a round at the rodeo arena, or win a duel on Main Street. Stand on the sandstone X!",
    baron: R(["The Baron's engine has thick armour plates. TNT them while it stands still, venting steam!", "When that engine hisses, hide in a smoke bomb or keep well back: the steam blast is HOT!", "If the boiler overheats, rope the glowing valve and hold on like a rodeo ride!", "The Baron blocks normal shots with his cane. Use Dead Eye first!"]),
    spike: "The Golden Spike goes in at the Cheyenne depot. Three good whacks: CLANG, CLANG, DING!" }[ev];
  if (H) return H;
  const todo = RANCHES.find(r => !cleared(r.key)); if (todo) return `${todo.name} is still held by the Baron's gang. ${BOSSES[todo.boss].hint}`;
  if (!G.buckle) return "The Cheyenne rodeo has three rounds: a bronco, a wild stallion, and El Diablo the bull! Lean against the buck and grip on the leap.";
  if (!(G.perks.pan >= 2)) return "Forge a better gold pan at a Town Board and try Montana's creeks for gold and sapphires!";
  return "Folks say Baron Ironjaw is holed up in Cheyenne with his shiny brass locomotive... Something big is coming!"; }
function talkFolk(e) {
  if (e.role === "gang") { say(e, "Mind your own business, stranger!", 2.5); return; }
  if (e.role === "peddler") return openPeddler(e);
  if (e.role === "Gunsmith" && typeof openGunsmith === "function") { say(e, e.def.lines[0], 2.5); return openGunsmith(); }
  if (e.event === "stuck") {
    if (!P.riding) { say(e, "You'll need a horse to pull us out, partner!", 4); return; }
    e.event = null; e.speed = 2.6; e.mesh.g.rotation.z = 0; SFX.rope(); SFX.neigh(); addGold(8, e.pos.x, e.pos.y + 2, e.pos.z);
    say(e, `Heave-ho! ${P.riding.name || "Your horse"} pulled us right out! Take 8 gold, with our thanks!`, 6); jobEvent("wagon", e); return; }
  if (e.event === "gang") { say(e, "Help! Those bandits won't leave us alone!", 3); return; }
  if (e.def) { const k = (e.talks = (e.talks || 0) + 1) % 3;
    const line = k === 1 ? e.def.lines[e.line++ % e.def.lines.length] : k === 2 ? "💡 " + storyHint(e) : "🤠 " + WEST_FACTS[Math.floor(Math.random() * WEST_FACTS.length)];
    say(e, `${e.def.role}: ${line}`, 9); return; }
  const who = { cowboy: "Cowboy", express: "Pony Express rider", wagon: "Settler", prospector: "Old prospector" }[e.role] || "Traveller";
  const extra = e.role === "express" ? "The Pony Express ran from Missouri to California in 1860–61, swapping horses every 10–15 miles! " : e.role === "wagon" ? "We're heading west to start a homestead. " : "";
  const k = (e.talks = (e.talks || 0) + 1) % 3, body = k === 1 ? extra + RUMORS[Math.floor(Math.random() * RUMORS.length)] : k === 2 ? "💡 " + storyHint(e) : "🤠 " + WEST_FACTS[Math.floor(Math.random() * WEST_FACTS.length)];
  say(e, `${who}: ${body}`, 9); }
function shooGang(b) { if (b.fleeT > 0) return; SFX.rope(); b.fleeT = 2.5; b.yaw = Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z) + Math.PI; say(b, "Yikes! Let's skedaddle!", 2.5); }
const PEDDLER = [
  { label: "🥫 Can of beans (+2 ❤ when eaten)", cost: 1, fn: () => addItemInv("can of beans", 1) }, { label: "🥩 Beef jerky (+2 ❤ when eaten)", cost: 2, fn: () => addItemInv("beef jerky", 1) },
  { label: "8 lanterns", cost: 5, fn: () => addInv(B.LANTERN, 8) }, { label: "16 planks", cost: 2, fn: () => addInv(B.PLANKS, 16) },
  { label: "4 hitching posts", cost: 3, fn: () => addInv(B.HITCH_POST, 4) }, { label: "8 hay bales", cost: 2, fn: () => addInv(B.HAY, 8) },
];
function openPeddler(e) {
  const sellable = Object.entries(G.items).filter(([n, c]) => c > 0 && PRICES[n]);
  let h = `<h2>🛞 Travelling Peddler</h2><p class="small">"Pelts, hides, fossils, I buy it all, partner! And I've got supplies." You have <b>${G.gold}</b> gold.</p>`;
  h += sellable.length ? sellable.map(([n, c]) => `<div class="row">${n} ×${c} <button data-act="sell" data-k="${n}">Sell for ${PRICES[n] * c}</button></div>`).join("") : `<p class="small">Nothing to sell yet.</p>`;
  h += `<div class="grid">${PEDDLER.map((o, i) => `<button data-act="buy" data-k="${i}" ${G.gold < o.cost ? "disabled" : ""}>${o.label}<br><small>${o.cost} gold</small></button>`).join("")}</div>`;
  h += `<button class="close" data-act="close">Close (Esc)</button>`;
  openPanel(h, (act, k) => {
    if (act === "close") return closePanel();
    if (act === "sell") { const c = G.items[k]; G.items[k] = 0; addGold(PRICES[k] * c); }
    if (act === "buy") { const o = PEDDLER[+k]; if (G.gold < o.cost) return; G.gold -= o.cost; o.fn(); SFX.coin(); }
    refreshHud(); openPeddler(e); }); }

// ---------- Spawning and despawning ----------
let folkT = 0;
function removeFolk(e) { if (e.burro) { G.scene.remove(e.burro.g); } if (e.gang) e.gang.forEach(b => !b.gone && removeEntity(b)); removeEntity(e); }
// ---------- quick celebration after a ranch (and later, heists): hats in the air, the horse rears, a fanfare ----------
const HATS = []; let CELEB = null;
function celebrate(x, z, line) { SFX.fanfare(); SFX.cheer(); CELEB = { x, z, t: 0, waves: 0, line }; if (P.riding) { P.riding.rearT = 1.3; SFX.neigh(); } }
function tossHat(x, y, z, col) { if (G.revShooting && typeof hatShotFx === "function") hatShotFx(x, y, z); // a clean hat-shot from the six-shooter: PING!
  const g = new THREE.Group(); g.add(boxMesh(0.7, 0.06, 0.7, col), boxMesh(0.38, 0.28, 0.38, col, 0, 0.17, 0)); g.position.set(x, y, z); G.scene.add(g);
  HATS.push({ g, v: new THREE.Vector3((Math.random() - 0.5) * 2, 7 + Math.random() * 3, (Math.random() - 0.5) * 2), t: 2.2 }); }
function updateCelebration(dt) {
  if (CELEB) { CELEB.t += dt;
    if (CELEB.waves < 2 && CELEB.t > CELEB.waves * 1.6) { CELEB.waves++; let n = 0;                    // two waves: the ranchers arrive a moment after the win
      for (const e of G.entities) if (e.kind === "folk" && !e.gone && Math.hypot(e.pos.x - CELEB.x, e.pos.z - CELEB.z) < 40) { tossHat(e.pos.x, e.pos.y + 2.2, e.pos.z, [0x5a3a1a, 0x7a5a3a, 0x2a2a2a, 0xc8b08a][n++ % 4]); if (CELEB.line && !e.bubble) say(e, CELEB.line, 2.5); }
      if (!n) for (let i = 0; i < 5; i++) tossHat(P.pos.x + (Math.random() - 0.5) * 8, P.pos.y + 1.5, P.pos.z + (Math.random() - 0.5) * 8, 0x7a5a3a); }
    if (CELEB.t > 4) CELEB = null; }
  if (P.riding && P.riding.rearT > 0) { P.riding.rearT -= dt; P.riding.mesh.g.rotation.x = -0.6 * Math.min(1, P.riding.rearT * 3); }
  for (let i = HATS.length - 1; i >= 0; i--) { const h = HATS[i]; h.v.y -= 12 * dt; h.g.position.addScaledVector(h.v, dt); h.g.rotation.y += dt * 8; h.g.rotation.x += dt * 3;
    if ((h.t -= dt) <= 0) { G.scene.remove(h.g); HATS.splice(i, 1); } } }

function updateFolk(dt) {
  updateCelebration(dt);
  if (!G.worldReady) return;
  for (const e of G.entities) { if (e.kind !== "folk" || e.gone) continue;
    if (e.indoor) updateIndoorOne(e, dt); else if (e.town) updateTownFolk(e, dt); else if (e.role !== "gang") updateTraveller(e, dt);
    tickBubble(e, dt); }
  updateIndoorFolk(dt);
  folkT -= dt; if (folkT > 0) return; folkT = 1.5;
  // townsfolk: appear as you approach a town, go home when you leave
  for (const t of [...TOWNS, ...RANCHES.filter(r => cleared(r.key))]) { const d = Math.hypot(P.pos.x - t.cx, P.pos.z - t.cz);
    if (d < t.r + 70) spawnTownFolk(t);
    else if (d > t.r + 110) for (const e of G.entities) if (e.kind === "folk" && e.town === t.key && !e.gone) removeEntity(e); }
  if (G.town.stage !== G.folkStage) { G.folkStage = G.town.stage; }  // spawnTownFolk tops Santa Fe up after each rebuild
  // travellers: a few at a time, coming toward you along the trail
  const trav = G.entities.filter(e => e.kind === "folk" && !e.town && e.role !== "gang" && !e.gone);
  for (const e of trav) if (Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z) > 170) removeFolk(e);
  if (trav.length < 3 && Math.random() < 0.35 && TRACK.samples) {
    const reg = G.regionKey, wagons = trav.filter(e => e.role === "wagon" || e.role === "peddler").length;
    if (reg === "mt" && !trav.some(e => e.role === "prospector") && Math.abs(P.pos.x - riverX(P.pos.z)) < 90 && P.pos.z < RIVER_END && Math.random() < 0.4) {
      const dir = Math.random() < 0.5 ? 1 : -1, e = makeTraveller("prospector", 0, dir); e.cz = clamp(P.pos.z - dir * 50, 6, RIVER_END - 6); return; }
    const i0 = nearestTrackIndex(P.pos.x, P.pos.z), s0 = TRACK.samples[i0]; if (Math.hypot(s0.x - P.pos.x, s0.z - P.pos.z) > 110) return;
    const dir = Math.random() < 0.5 ? 1 : -1, ti = (i0 - dir * (130 + Math.floor(Math.random() * 60)) + TRACK.samples.length) % TRACK.samples.length;
    const r = Math.random(), type = wagons < 1 && (reg === "wy" || reg === "nm" || r < 0.3) && r < 0.55 ? (Math.random() < 0.3 ? "peddler" : "wagon") : r < 0.75 ? "cowboy" : "express";
    makeTraveller(type, ti, dir); } }
const FOLK_MARKS = () => G.entities.filter(e => e.kind === "folk" && !e.gone && (e.event || e.role === "peddler")).map(e => ({ x: e.pos.x, z: e.pos.z, icon: e.event ? "❗" : "🛞" }));

// ---------- Saloons: each has its own bar menu, a piano that changes the tune, and (Virginia City) a rumour board ----------
const BARS = {
  tombstone: { name: "Crystal Palace Saloon", keeper: "The Crystal Palace was one of Tombstone's fanciest saloons, with a long polished bar and gas lamps.",
    menu: [["Sarsaparilla", 1, 2, "Fizzy root drink, sweet and spicy. Cowboys loved it!"], ["Bowl of beef stew", 2, 99, "Hot stew: all your hearts back!"]] },
  virginia: { name: "Bale of Hay Saloon", keeper: "The Bale of Hay Saloon really is one of Montana's oldest, in Virginia City since the 1860s.",
    menu: [["Hot coffee", 1, 2, "Cowboy coffee, boiled over the fire."], ["Sarsaparilla", 1, 2, "Fizzy and sweet."], ["Miner's stew & biscuits", 2, 99, "Fuel for a long day panning!"]] },
  cheyenne: { name: "Union Saloon", keeper: "Cheyenne grew rich on cattle and the railroad: its saloons had checkered floors, chandeliers and little stages for shows.",
    menu: [["Ginger beer", 1, 2, "Spicy and fizzy."], ["Sarsaparilla", 1, 2, "Fizzy root drink."], ["Steak & beans (with a show!)", 3, 99, "A fiddler and dancers on the little stage!"]] },
};
const nearestTown = (x, z) => TOWNS.reduce((a, t) => Math.hypot(t.cx - x, t.cz - z) < Math.hypot(a.cx - x, a.cz - z) ? t : a);
function openBar(h) {
  const t = nearestTown(h.x, h.z), bar = BARS[t.key] || BARS.tombstone;
  let html = `<h2>🍺 ${bar.name}</h2><p class="small">${bar.keeper}</p><p>You have <b>${G.gold}</b> gold and ${P.hp}/${P.maxHp} ❤.</p>`;
  html += bar.menu.map(([n, c, heal, d], i) => `<div class="row"><b>${n}</b> <span class="small">${d} ${heal >= 99 ? "(full hearts)" : `(+${heal / 2} ❤)`}</span> <button data-act="buy" data-k="${i}" ${G.gold < c ? "disabled" : ""}>${c} gold</button></div>`).join("");
  html += `<p class="small">🎹 Click the piano to change the tune.</p><button class="close" data-act="close">Close (Esc)</button>`;
  openPanel(html, (act, k) => { if (act === "close") return closePanel();
    const [n, c, heal] = bar.menu[+k]; if (G.gold < c) return; G.gold -= c; P.hp = Math.min(P.maxHp, P.hp + heal); SFX.coin(); refreshHud();
    if (heal >= 99 && t.key === "cheyenne") { SFX.cheer(); burst(h.x + 0.5, h.y + 2, h.z + 0.5, [255, 220, 120], 20, 3, 1); }
    toast(`🍺 ${n}! ${P.hp}/${P.maxHp} ❤`); openBar(h); }); }
let pianoI = 0;
function playPiano() { audioInit(); const names = Object.keys(TUNES); pianoI = (pianoI + 1) % names.length; MUS.forceTune = names[pianoI];
  if (G.music && AC) startSession("saloon", AC.currentTime); else toast("🎹 Plink! (Turn music on in the pause menu to hear the piano.)"); }
const PAN_RUMORS = [
  "\"Gold settles on the INSIDE of creek bends, where the water slows down.\" — Old Jeb",
  "\"Swirl steady, partner! Rushing slops the gold right out.\" — a pinned note",
  "\"Panned out a spot? Move a stone's throw upstream. Gravel refills with time.\"",
  "\"Found a Montana sapphire! They hide in the same gravel as gold.\" — Sadie",
  "\"FOR SALE: rocker box, hardly used. Ask the blacksmith (any Town Board forge).\"",
  "\"Shiny but hard and brittle? That's pyrite, fool's gold. Real gold dents.\"",
];
function readRumors() { toast(`📌 Rumour board: ${PAN_RUMORS[Math.floor(Math.random() * PAN_RUMORS.length)]}`); SFX.click(); }
function wantedPoster() { if (typeof openBountyBoard === "function") return openBountyBoard(); toast(["📜 WANTED: Coyote Pete, for horse thievin'. Reward: one stern talking-to.", "📜 WANTED: the Canyon Mask, for being too heroic. Signed, Baron Ironjaw.", "📜 WANTED: whoever ate the Baron's pie. Last seen grinning."][Math.floor(Math.random() * 3)]); }

// ---------- Shop counters: trading posts, barbers, bakeries, the blacksmith (from Gemini's interior proposal) ----------
function openShopCounter(sh, h) {
  if (sh.kind === "gunsmith" && typeof openGunsmith === "function") return openGunsmith();
  if (sh.kind === "store" || sh.kind === "gunsmith" || sh.kind === "blacksmith") {
    // Open the town's Trading Post / Gunsmith / Forge directly!
    openBoard(nearestBoard(h.x, h.z));
    return;
  }
  if (sh.kind === "barber") {
    const html = `<h2>💈 ${sh.label || "Frontier Barber"}</h2>
      ${P.hp >= P.maxHp ? "<p><i>You're already in full health, partner.</i></p>" : ""}<p>"Step right up, partner! Dust off that trail grit and walk out feeling brand new."</p>
      <div class="row"><button data-act="trim" ${G.gold < 1 || P.hp >= P.maxHp ? "disabled" : ""}>✂️ Shave &amp; Trim (1 gold → +2 ❤)</button></div>
      <div class="row"><button data-act="hat">🤠 Swap Hero Outfit</button></div>
      <button class="close" data-act="close">Close (Esc)</button>`;
    openPanel(html, act => {
      if (act === "close") return closePanel();
      if (act === "trim" && G.gold >= 1 && P.hp < P.maxHp) {
        G.gold -= 1; G.saveDirty = true; P.hp = Math.min(P.maxHp, P.hp + 2); SFX.coin(); refreshHud();
        toast(`💈 Looking sharp! ${P.hp}/${P.maxHp} ❤`);
        openShopCounter(sh, h);
      }
      if (act === "hat") {
        setCharacter((G.character + 1) % CHARACTERS.length); G.saveDirty = true;
        SFX.click();
        toast(`🤠 Switched look to ${CHARACTERS[G.character].name}!`);
      }
    });
    return;
  }
  if (sh.kind === "bakery") {
    const BAKE = [["prickly pear tart", 1], ["cornbread", 2], ["apple pie", 6]];
    const html = `<h2>🥖 ${sh.label || "Frontier Bakery"}</h2><p>"Fresh out of the oven! Take some along for the trail, partner."</p><p class="small">You have <b>${G.gold}</b> gold. Eat it whenever you need (G, or from your bag).</p>
      ${BAKE.map(([n, c]) => `<div class="row"><button data-act="buy" data-k="${n}" ${G.gold < c ? "disabled" : ""}>${FOODS[n].icon} ${n[0].toUpperCase() + n.slice(1)} (${c} gold · ${heartsTxt(FOODS[n])})</button></div>`).join("")}
      <button class="close" data-act="close">Close (Esc)</button>`;
    openPanel(html, (act, k) => {
      if (act === "close") return closePanel();
      const b = BAKE.find(x => x[0] === k); if (act === "buy" && b && G.gold >= b[1]) { G.gold -= b[1]; addItemInv(k, 1); SFX.coin(); refreshHud(); toast(`${FOODS[k].icon} A ${k}, wrapped for the trail!`); openShopCounter(sh, h); }
    });
  }
}
