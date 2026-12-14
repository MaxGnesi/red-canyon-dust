// ============================================================================
// 05b-ranches.js — four ranch outposts on the trails between towns, one per state.
// Baron Ironjaw's cronies hold each one. Chase off the cronies with your lasso, then
// beat the mini-boss by learning their "tell" (every attack is announced) and striking
// while they're open. Cleared ranches become safe trail stops (campfire, hitch, hay,
// friendly ranchers) and give a reward that lasts.
//   🏜️ Rancho Rojo (NM) ........ Coyote Pete ....... Silver Spurs (faster gallop, higher jump)
//   🌵 Windmill Silver Ranch (AZ) "Dynamite" Dan .... Quick-Draw Belt (faster rifle) + silver
//   🌲 Big Sky Cattle Ranch (MT)  "Iron-Pan" Hank ... Montana Fur Coat (+2 hearts) + a paint mustang
//   🌾 Plains Stagecoach Relay (WY) Captain Vance .... Grappling Lasso (much longer reach)
// ============================================================================
"use strict";
const ranch = k => RANCHES.find(r => r.key === k);
const cleared = k => !!(G.ranches[k] && G.ranches[k].cleared);

// a gabled roof whose ridge runs along z (so the triangle faces the front, like a barn)
function gableZ(T, x0, z0, x1, z1, y, mat, end) { let a = x0 - 1, b = x1 + 1, yy = y;
  while (a <= b) { T.box(a, yy, z0 - 1, a, yy, z1 + 1, mat); T.box(b, yy, z0 - 1, b, yy, z1 + 1, mat);
    if (a !== b && end) { T.box(a + 1, yy, z0, b - 1, yy, z0, end); T.box(a + 1, yy, z1, b - 1, yy, z1, end); } a++; b--; yy++; } }
function heroPoster(g, c) { const w = c.width, h = c.height; g.fillStyle = "#f0e0b0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7a4a1a"; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
  g.fillStyle = "#7a2a10"; g.textAlign = "center"; g.font = "bold 7px serif"; g.fillText("HERO OF THE", w / 2, 10); g.fillText("FRONTIER!", w / 2, h - 4);
  g.fillStyle = "#d9a020"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 6 : 14; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + 2 + Math.sin(a) * r); } g.fill(); }
// shared by all four: dirt yard, flag, trail-stop comforts once cleared
function ranchCommon(T, r, L, ok) {
  const { cx, cz } = r; T.box(cx - 13, L, cz - 13, cx + 13, L, cz + 13, B.DIRT);
  T.box(cx + 11, L + 1, cz + 11, cx + 11, L + 8, cz + 11, B.LOG);                                          // flag pole
  if (ok) { T.box(cx + 12, L + 7, cz + 11, cx + 14, L + 7, cz + 11, B.BLUE_PAINT); T.box(cx + 12, L + 6, cz + 11, cx + 14, L + 6, cz + 11, B.WHITEWASH); T.box(cx + 12, L + 5, cz + 11, cx + 14, L + 5, cz + 11, B.RED_PAINT);
    T.set(cx + 7, L + 1, cz + 9, B.CAMPFIRE); T.set(cx + 4, L + 1, cz + 12, B.HITCH_POST); T.set(cx + 9, L + 1, cz + 12, B.HITCH_POST); T.box(cx + 10, L + 1, cz + 6, cx + 10, L + 1, cz + 7, B.HAY);
    T.set(cx + 9, L + 2, cz + 12, B.PLANKS); addDecal(cx + 9.5, L + 2.5, cz + 13, "pz", 0.9, 0.9, heroPoster); }                    // WANTED flips to HERO
  else { T.box(cx + 12, L + 6, cz + 11, cx + 14, L + 7, cz + 11, B.RED_PAINT); T.set(cx + 13, L + 6, cz + 11, B.VAULT_STEEL); T.set(cx + 9, L + 2, cz + 12, B.WANTED); T.set(cx + 9, L + 1, cz + 12, B.FENCE); } }

function barnDoor(g, c) { const W = c.width, H = c.height, b = 14; g.fillStyle = "#a8321e"; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 24) { g.fillStyle = x % 48 ? "#b53a24" : "#9c2e1a"; g.fillRect(x, 0, 22, H); }
  g.strokeStyle = "#f2ecdc"; g.lineWidth = b; g.strokeRect(b / 2, b / 2, W - b, H - b); g.beginPath(); g.moveTo(b, b); g.lineTo(W - b, H - b); g.moveTo(W - b, b); g.lineTo(b, H - b); g.stroke();
  g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); }
function buildRanches() {
  // ---- 🏜️ Rancho Rojo: walled adobe hacienda with a tall entry arch, courtyard fountain, hay loft, corral ----
  { const r = ranch("rojo"), { cx, cz } = r, L = r.L;
    info(cx, L + 3, cz + 12, "Rancho Rojo", "Big Spanish and Mexican ranches called haciendas were built around a courtyard, with thick adobe walls to keep out heat and raiders.");
    mon(cx - 3, L + 1, cz + 10, cx + 3, L + 9, cz + 10, "Rancho Rojo gate", "A hacienda's arched gate was the only way in. At night it was closed with heavy wooden doors.");
    addFeature(cx - 22, cz - 14, cx + 15, cz + 14, ctx => { const T = tb(ctx), ok = cleared("rojo"); ranchCommon(T, r, L, ok);
      T.walls(cx - 10, L + 1, cz - 10, cx + 10, L + 3, cz + 10, B.ADOBE); T.box(cx - 1, L + 1, cz + 10, cx + 1, L + 6, cz + 10, 0);
      T.box(cx - 3, L + 1, cz + 10, cx - 2, L + 6, cz + 10, B.ADOBE); T.box(cx + 2, L + 1, cz + 10, cx + 3, L + 6, cz + 10, B.ADOBE);
      T.box(cx - 3, L + 7, cz + 10, cx + 3, L + 7, cz + 10, B.LOG); T.box(cx - 2, L + 8, cz + 10, cx + 2, L + 8, cz + 10, B.ADOBE); T.set(cx, L + 9, cz + 10, B.ADOBE); T.set(cx, L + 8, cz + 10, B.GOLD_BLOCK);
      addSign(cx + 0.5, L + 7.5, cz + 11, "pz", "RANCHO ROJO", 7, 0.95);
      T.house(cx - 9, cz - 9, cx + 9, cz - 3, L, 4, B.ADOBE, B.ADOBE, { door: [cx, cz - 3], vigas: true, parapet: true, doorColor: B.TURQUOISE, lantern: ok });
      T.box(cx - 9, L + 5, cz - 2, cx + 9, L + 5, cz - 1, B.PLANKS); for (let x = cx - 9; x <= cx + 9; x += 3) T.box(x, L + 1, cz - 1, x, L + 4, cz - 1, B.LOG);
      T.box(cx - 2, L + 1, cz + 2, cx + 2, L + 1, cz + 6, B.SANDSTONE); T.box(cx - 1, L + 1, cz + 3, cx + 1, L + 1, cz + 5, B.WATER); T.box(cx, L + 1, cz + 4, cx, L + 2, cz + 4, B.SANDSTONE); // fountain
      T.house(cx + 5, cz + 1, cx + 9, cz + 7, L, 4, B.PLANKS, B.SHINGLE, { door: [cx + 5, cz + 4], windows: false }); T.box(cx + 6, L + 1, cz + 2, cx + 8, L + 2, cz + 6, B.HAY); T.set(cx + 6, L + 1, cz + 4, 0);
      T.box(cx - 21, L, cz - 6, cx - 12, L, cz + 6, B.DIRT); T.fenceRing(cx - 21, cz - 6, cx - 12, cz + 6, L + 1, (x, z) => x === cx - 12 && Math.abs(z - cz) <= 1);
      T.box(cx - 10, L + 1, cz - 1, cx - 10, L + 2, cz + 1, 0); }); }

  // ---- 🌵 Windmill Silver Ranch: plank ranch house, tall windmill, water tank, timber barn hiding a mine ----
  { const r = ranch("windmill"), { cx, cz } = r, L = r.L, wx = cx + 6, wz = cz - 6;
    r.windmill = { x: wx + 0.5, y: L + 17, z: wz + 0.5 };
    info(cx, L + 3, cz + 13, "Windmill Silver Ranch", "Ranch windmills pumped water up from deep underground so cattle could drink in the dry desert.");
    mon(wx - 2, L + 1, wz - 2, wx + 2, L + 16, wz + 2, "Ranch windmill", "The spinning wheel worked a pump rod up and down, lifting water from a well into a tank. The tail kept it facing the wind.");
    addFeature(cx - 14, cz - 14, cx + 14, cz + 14, ctx => { const T = tb(ctx), ok = cleared("windmill"); ranchCommon(T, r, L, ok);
      T.fenceRing(cx - 12, cz - 12, cx + 12, cz + 12, L + 1, (x, z) => z === cz + 12 && Math.abs(x - cx) <= 1);
      T.box(cx - 2, L + 1, cz + 12, cx - 2, L + 5, cz + 12, B.LOG); T.box(cx + 2, L + 1, cz + 12, cx + 2, L + 5, cz + 12, B.LOG); T.box(cx - 2, L + 6, cz + 12, cx + 2, L + 6, cz + 12, B.PLANKS);
      addSign(cx + 0.5, L + 6.5, cz + 13, "pz", "WINDMILL SILVER RANCH", 6, 0.8);
      T.house(cx - 10, cz - 10, cx - 2, cz - 3, L, 4, B.WEATHERED, B.SHINGLE, { door: [cx - 6, cz - 3], lantern: ok }); T.gable(cx - 10, cz - 10, cx - 2, cz - 3, L + 5, B.SHINGLE);
      T.boardwalk(cx - 10, cz - 2, cx - 2, cz - 1, L, L + 4);
      for (let y = L + 1; y <= L + 14; y++) { const o = y < L + 6 ? 2 : y < L + 11 ? 1 : 1; for (const [a, b] of [[-o, -o], [o, -o], [-o, o], [o, o]]) T.set(wx + a, y, wz + b, B.FENCE);
        if ((y - L) % 4 === 0) T.walls(wx - o, y, wz - o, wx + o, y, wz + o, B.PLANKS); }
      T.box(wx - 1, L + 15, wz - 1, wx + 1, L + 15, wz + 1, B.PLANKS); T.box(wx, L + 16, wz, wx, L + 16, wz, B.LOG);
      for (const [a, b] of [[4, 1], [8, 1], [4, 5], [8, 5]]) T.box(cx + a, L + 1, cz + b, cx + a, L + 3, cz + b, B.LOG);             // water tank on stilts
      T.walls(cx + 4, L + 4, cz + 1, cx + 8, L + 6, cz + 5, B.PLANKS); T.box(cx + 5, L + 4, cz + 2, cx + 7, L + 5, cz + 4, B.WATER);
      T.house(cx - 10, cz + 2, cx - 2, cz + 10, L, 5, B.WEATHERED, B.SHINGLE, { door: [cx - 2, cz + 6], windows: false }); T.gable(cx - 10, cz + 2, cx - 2, cz + 10, L + 6, B.SHINGLE);
      T.box(cx - 1, L, cz + 4, cx, L, cz + 8, B.PLANKS);                                                                                  // barn porch (Dan's spot)
      for (let i = 0; i < 11; i++) { const z = cz + 4 + i, y = L - Math.floor(i / 1.3);                                                  // the hidden mine under the barn
        T.box(cx - 7, y - 1, z, cx - 5, y + 2, z, 0); T.box(cx - 7, y - 2, z, cx - 5, y - 2, z, B.PLANKS);
        for (const s of [-8, -4]) for (let yy = y - 1; yy <= y + 2; yy++) T.set(cx + s, yy, z, (i + yy) % 3 === 0 ? B.SILVER_ORE : B.SANDSTONE);
        if (z > cz + 10) T.box(cx - 8, y + 3, z, cx - 4, y + 3, z, i % 3 === 0 ? B.LOG : B.SANDSTONE); }
      T.box(cx - 9, L - 10, cz + 14, cx - 3, L - 7, cz + 17, 0); T.box(cx - 9, L - 11, cz + 14, cx - 3, L - 11, cz + 17, B.SILVER_ORE); }); }

  // ---- 🌲 Big Sky Cattle Ranch: log cabin with a stone chimney, big red barn with white X-doors, split-rail corral ----
  { const r = ranch("bigsky"), { cx, cz } = r, L = r.L;
    info(cx, L + 3, cz + 13, "Big Sky Cattle Ranch", "Montana ranchers drove huge herds of cattle onto the open grasslands in the 1870s and 1880s.");
    mon(cx + 1, L + 1, cz - 11, cx + 11, L + 14, cz + 1, "The big red barn", "Barns were often painted red: red paint made from iron oxide (rust) was cheap and protected the wood.");
    CORRALS.push({ name: "Big Sky corral", x0: cx - 11, z0: cz + 2, x1: cx - 1, z1: cz + 11 });
    addFeature(cx - 14, cz - 14, cx + 14, cz + 14, ctx => { const T = tb(ctx), ok = cleared("bigsky"); ranchCommon(T, r, L, ok);
      T.house(cx - 10, cz - 10, cx - 3, cz - 4, L, 3, B.LOG, B.LOG, { door: [cx - 6, cz - 4], lantern: ok }); T.gable(cx - 10, cz - 10, cx - 3, cz - 4, L + 4, B.SHINGLE);
      T.box(cx - 11, L + 1, cz - 8, cx - 11, L + 9, cz - 7, B.STONE);                                                                    // stone chimney
      T.house(cx + 1, cz - 11, cx + 11, cz + 1, L, 6, B.RED_PAINT, B.RED_PAINT, { door: [cx + 6, cz + 1], windows: false }); gableZ(T, cx + 1, cz - 11, cx + 11, cz + 1, L + 7, B.SHINGLE, B.RED_PAINT);
      T.box(cx + 5, L + 1, cz + 1, cx + 7, L + 4, cz + 1, 0);                                                                            // the big doorway
      for (const dx of [cx + 3.5, cx + 9.5]) addDecal(dx, L + 3, cz + 2, "pz", 3, 4, barnDoor);                                          // two white X-doors swung open
      T.box(cx + 5, L + 8, cz + 1, cx + 7, L + 9, cz + 1, 0); T.box(cx + 5, L + 7, cz, cx + 7, L + 8, cz - 1, B.HAY);                     // hayloft door with hay showing
      T.box(cx + 2, L + 1, cz - 10, cx + 4, L + 2, cz - 8, B.HAY);
      T.box(cx - 11, L, cz + 2, cx - 1, L, cz + 11, B.PRAIRIE); for (const y of [L + 1, L + 2]) T.fenceRing(cx - 11, cz + 2, cx - 1, cz + 11, y, (x, z) => x === cx - 1 && Math.abs(z - (cz + 6)) <= 1);
      T.box(cx - 10, L + 1, cz + 3, cx - 9, L + 1, cz + 3, B.HAY); }); }

  // ---- 🌾 Plains Stagecoach Relay: brick-and-timber station, watchtower, telegraph pole, red stagecoach, corral ----
  { const r = ranch("relay"), { cx, cz } = r, L = r.L, tx = cx + 6, tz = cz - 7;
    info(cx, L + 3, cz + 13, "Plains Stagecoach Relay", "Relay stations swapped tired horses for fresh ones. Pony Express riders changed horses every 10 to 15 miles!");
    mon(tx - 2, L + 1, tz - 2, tx + 3, L + 16, tz + 3, "Watchtower", "From up high, station keepers could spot a stagecoach, or trouble, coming across the plains from miles away.");
    addFeature(cx - 14, cz - 14, cx + 14, cz + 14, ctx => { const T = tb(ctx), ok = cleared("relay"); ranchCommon(T, r, L, ok);
      T.house(cx - 11, cz - 10, cx - 1, cz - 3, L, 6, B.BRICK, B.PLANKS, { door: [cx - 6, cz - 3], lantern: ok }); T.walls(cx - 11, L + 4, cz - 10, cx - 1, L + 6, cz - 3, B.PLANKS);
      for (let x = cx - 9; x <= cx - 3; x += 3) { T.set(x, L + 5, cz - 3, B.GLASS); T.set(x, L + 5, cz - 10, B.GLASS); } T.gable(cx - 11, cz - 10, cx - 1, cz - 3, L + 7, B.SHINGLE);
      addSign(cx - 5.5, L + 3.5, cz - 2, "pz", "STAGE STATION", 6, 0.8);
      for (const [a, b] of [[-1, -1], [2, -1], [-1, 2], [2, 2]]) T.box(tx + a, L + 1, tz + b, tx + a, L + 11, tz + b, B.LOG);
      for (let y = L + 3; y <= L + 9; y += 3) T.walls(tx - 1, y, tz - 1, tx + 2, y, tz + 2, B.FENCE);
      T.box(tx - 2, L + 11, tz - 2, tx + 3, L + 11, tz + 3, B.PLANKS); T.walls(tx - 2, L + 12, tz - 2, tx + 3, L + 12, tz + 3, B.FENCE);
      for (const [a, b] of [[-2, -2], [3, -2], [-2, 3], [3, 3]]) T.set(tx + a, L + 13, tz + b, B.FENCE); T.box(tx - 2, L + 14, tz - 2, tx + 3, L + 14, tz + 3, B.SHINGLE); T.box(tx, L + 15, tz, tx + 1, L + 15, tz + 1, B.SHINGLE);
      T.box(cx + 11, L + 1, cz - 1, cx + 11, L + 9, cz - 1, B.LOG); T.box(cx + 10, L + 9, cz - 1, cx + 12, L + 9, cz - 1, B.PLANKS);       // telegraph pole
      T.box(cx - 8, L + 1, cz + 3, cx - 4, L + 1, cz + 4, B.PLANKS); T.box(cx - 7, L + 2, cz + 3, cx - 5, L + 3, cz + 4, B.RED_PAINT);   // the red stagecoach
      T.box(cx - 7, L + 4, cz + 3, cx - 5, L + 4, cz + 4, B.PLANKS); T.set(cx - 6, L + 3, cz + 3, B.GLASS); T.set(cx - 6, L + 3, cz + 4, B.GLASS); T.set(cx - 4, L + 2, cz + 3, B.PLANKS);
      for (const [a, b] of [[-8, 2], [-4, 2], [-8, 5], [-4, 5]]) T.set(cx + a, L + 1, cz + b, B.LOG); T.set(cx - 6, L + 5, cz + 3, B.HAY);
      T.box(cx + 1, L, cz + 1, cx + 12, L, cz + 12, B.SAND); T.fenceRing(cx + 1, cz + 1, cx + 12, cz + 12, L + 1, (x, z) => x === cx + 1 && Math.abs(z - (cz + 6)) <= 1); }); }
}

// ---------- Rewards ----------
const RANCH_REWARD = {
  rojo: { gold: 25, perk: "spurs", text: "🥈 Silver Spurs! Your horse gallops faster and jumps higher." },
  windmill: { gold: 20, perk: "belt", text: "🎯 Quick-Draw Belt! Your rifle reloads almost twice as fast. And 8 silver ore from Dan's hidden mine!" },
  bigsky: { gold: 20, perk: "coat", text: "🧥 Montana Fur Coat: +2 hearts! And a paint mustang named Patches is waiting by the barn." },
  relay: { gold: 25, perk: "grapple", text: "🪢 Grappling Lasso! Your lasso now reaches much farther. And 🏆 THUNDER, Captain Vance's black stallion, is yours: the fastest horse in the West, with a golden saddle!" },
};
function applyPerks() { P.maxHp = 10 + (G.perks.coat ? 4 : 0); P.hp = Math.min(P.hp, P.maxHp); }
const lassoReach = () => G.perks.grapple ? 28 : 18;

// ---------- The showdowns ----------
const BOSSES = {
  pete: { name: "Coyote Pete", look: PETE_LOOK(), hint: "Watch him spin his lasso, then step aside! Rope him while he reels it back in.",
    intro: "You ran off my boys? Then it's you and me, partner! Yee-haw!", lose: "Okay, okay! I give up! Rancho Rojo is yours!" },
  dan: { name: "\"Dynamite\" Dan", look: { kind: "cowboy", hat: 0x5a3a1a, band: 0xc0392b, skin: 0xe0b088, hair: 0xc85a2a, shirt: 0xd8c090, vest: 0x8a2a1a, pants: 0x4a4038, boots: 0x1a120a, bandana: 0xd9b44a, mask: 0xe0b088 },
    hint: "Get out of the red ring before the TNT pops! When he runs out of barrels he's catching his breath: shoot his hat off or rope him!",
    intro: "Kaboom-time! Hope you like fireworks, hero!", lose: "My hat! My beautiful hat! Fine, the ranch is yours!" },
  hank: { name: "\"Iron-Pan\" Hank", look: { kind: "cowboy", hat: 0x3a2a1a, band: 0x8a8a8a, skin: 0xc8946a, hair: 0x2a1a10, shirt: 0x6a3a2a, vest: 0x5a5a62, pants: 0x3a3a4a, boots: 0x1a120a, bandana: 0x8a2a1a, mask: 0xc8946a }, scale: 1.3,
    hint: "His iron stove-lid stops your rope from the front! When he paws the ground, stand in front of a wall or hay bale and dodge: he'll crash into it and get dizzy. Then rope him!",
    intro: "Nobody gets past Iron-Pan Hank! *CLANG*", lose: "Ooh, my head's spinning… All right, you win, the herd's yours!" },
  vance: { name: "Captain Vance", look: { kind: "cowboy", hat: 0x1a1a2a, band: 0xd9b44a, skin: 0xe8c0a0, hair: 0x6a4a2a, shirt: 0x2a3a6a, vest: 0x1a2440, pants: 0x3a3a4a, boots: 0x1a120a, bandana: 0xd9b44a, mask: 0xe8c0a0 }, mounted: true,
    hint: "A horseback duel! Ride your horse into the corral. When his horse rears up after a throw, rope him!",
    intro: "Think you can out-ride Captain Vance? HA!", lose: "Well ridden, stranger! The relay station is yours. I'll tell the Baron I quit!" },
};
function PETE_LOOK() { return Object.assign({}, typeof PETE !== "undefined" ? PETE : {}, { kind: "cowboy", hat: 0x2a2a2a, band: 0xc0392b, skin: 0xd8a47a, hair: 0x3a2a1a, shirt: 0x8a3a2a, vest: 0x2a2018, pants: 0x4a4038, boots: 0x1a120a, bandana: 0x2a2a2a, mask: 0xd8a47a }); }

let RF = null; // the active ranch fight
const RFX = []; // projectiles: lasso loops, TNT barrels, warning rings
function ranchNear() { for (const r of RANCHES) if (Math.hypot(P.pos.x - r.cx, P.pos.z - r.cz) < r.r + 6) return r; return null; }
function startRanchFight(r) {
  const B0 = BOSSES[r.boss], L = r.L;
  const mk = (look, x, z, extra) => { const e = Object.assign({ kind: "boss", pos: new THREE.Vector3(x, L + 1, z), vel: new THREE.Vector3(), hw: 0.4, h: 2, yaw: 0, phase: 0, bubbleY: 2.4 }, extra);
    const lookA = Object.assign({ angry: true }, look); if (extra.mounted) { e.mesh = riderMesh(lookA, 3); e.person = e.mesh.person; e.h = 2.7; e.bubbleY = 3.2; e.hw = 0.6; } else { e.mesh = { g: buildCharacter(lookA), legs: [] }; e.person = e.mesh.g; }
    if (extra.scale) e.mesh.g.scale.setScalar(extra.scale);
    G.scene.add(e.mesh.g); G.entities.push(e); return e; };
  const cronies = [0, 1].map(k => mk(outfit({ kind: "cowboy", hat: 0x1a1a1a, vest: 0x1a1a1a, shirt: 0x5a2a2a, bandana: 0xc0392b }, 900 + k), r.cx + (k ? 5 : -5), r.cz + 4, { role: "crony", k }));
  const boss = mk(B0.look, r.cx, r.cz - 1, { role: "boss", bossKey: r.boss, mounted: B0.mounted, scale: B0.scale, hits: 0, state: "wait", t: 0, throws: 0 });
  if (r.boss === "hank") boss.person.userData.body.add(boxMesh(0.62, 0.62, 0.1, 0x8a8a92, 0, 0.36, -0.33));                       // the iron stove-lid
  RF = { r, boss, cronies, done: false };
  SFX.whistle(); toast(`⚠️ Baron Ironjaw's cronies hold ${r.name}! Rope the two cronies with your lasso to chase them off.`);
  say(cronies[0], "Hey! This ranch belongs to the Baron now!", 4); }
function endRanchFight(remove = true) {
  if (!RF) return; for (const e of [RF.boss, ...RF.cronies]) if (!e.gone) removeEntity(e);
  if (RF.boss.loop) G.scene.remove(RF.boss.loop); $("fightbar").style.display = "none"; fightTxt = ""; for (const f of RFX) { G.scene.remove(f.m); if (f.ring) G.scene.remove(f.ring); } RFX.length = 0; RF = null; }
function winRanch() {
  const r = RF.r, rw = RANCH_REWARD[r.key]; G.ranches[r.key] = { cleared: true }; G.perks[rw.perk] = true; applyPerks();
  addGold(rw.gold, P.pos.x, P.pos.y + 1, P.pos.z); storyEvent("ranch_" + r.key); celebrate(r.cx, r.cz, ["Yee-haw! Hero of the frontier!", "Hats off to you, partner!", "Three cheers!"][Math.floor(Math.random() * 3)]);
  if (r.key === "windmill") addInv(B.SILVER_ORE, 8);
  if (r.key === "relay" && !G.entities.some(e => e.champ && !e.gone)) { const h = makeChampion(makeHorse(r.cx + 6.5, r.cz + 6.5, 3, true, "quarter")); h.home = [h.pos.x, h.pos.z];
    burst(h.pos.x, h.pos.y + 2, h.pos.z, [255, 215, 80], 30, 4); setTimeout(() => { if (!h.gone) SFX.neigh(); }, 1500); }
  if (r.key === "bigsky") { const h = makeHorse(r.cx - 6, r.cz + 7, 5, true, "mustang"); h.name = "Patches"; h.home = [h.pos.x, h.pos.z]; for (let i = 0; i < 3; i++) { const c = spawnAnimal(SPECIES.longhorn, r.cx - 8 + i * 2, r.cz + 8); c.keep = true; c.penned = CORRALS.find(c => c.name === "Big Sky corral"); } }
  toast(`🏆 ${r.name} is free! +${rw.gold} gold. ${rw.text} Friendly ranchers are moving back in: it's a safe stop now.`);
  regenArea(r.cx - 22, r.cz - 14, r.cx + 15, r.cz + 14); G.saveDirty = true; jobEvent("ranch", r); }

// a crony is beaten when he's tied up on the ground (lasso) or has run off (rifle hat-shot)
const cronyOut = c => c.gone || c.tied || c.fleeT > 0;
function ranchLasso(e, shot = false) {
  if (e.role === "crony") { if (e.fleeT > 0 || e.tied) return;
    if (shot) { e.fleeT = 2.2; e.yaw = Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z) + Math.PI; say(e, "Yikes! I quit!", 2); }
    else { e.tied = true; e.tiedT = 0; setRope(e); const r2 = e.rope.clone(); r2.position.y = 0.45; e.mesh.g.add(r2);                       // roped: wrapped up and tipped over on the ground
      say(e, ["Hey! No fair!", "Untie me, ya varmint!", "Okay, okay, I give up!"][Math.floor(Math.random() * 3)], 2.5); }
    SFX.rope(); SFX.cheer(); burst(e.pos.x, e.pos.y + 2.2, e.pos.z, [255, 220, 90], 24, 4); burst(e.pos.x, e.pos.y + 2.2, e.pos.z, [255, 255, 255], 12, 3); return; }   // sparkles + cheer = "got him!"
  const b = e, B0 = BOSSES[b.bossKey];
  if (b.state === "wait") { tip("🪢 Chase off the cronies first!"); return; }
  if (b.state === "beaten") return;
  if (b.bossKey === "vance" && !P.riding) { say(b, "Face me on horseback, partner! Fair's fair.", 3); return; }
  if (b.bossKey === "hank" && b.state !== "dizzy") { SFX.twang(); say(b, "*CLANG!* Ha! Nothing gets past my pan!", 2.5); tip("🍳 " + B0.hint); return; }
  if (b.state !== "open" && b.state !== "dizzy") { say(b, ["Too slow!", "Missed me!", "Ha! Nice try!"][b.hits % 3], 2); tip("💡 " + B0.hint); return; }
  bossHit(b); }
// pop the hat of a ranch foe (riders keep their person mesh under e.person, not e.mesh.g)
function ranchHat(e, col) { const g = e.person || e.mesh.g; if (e.hatless || !g.userData.head) return; e.hatless = true; hatParts(g).forEach(m => m.visible = false); tossHat(e.pos.x, e.pos.y + (e.mesh.horse ? 2.8 : 2.1), e.pos.z, col); SFX.twang(); hatMark(); }
function ranchShot(e) {
  // cartoon rule: the rifle never hurts anyone — it shoots HATS off. A crony who loses his hat runs off in a puff of dust;
  // a boss's hat counts as a hit, but only in his open moment (same rules as the lasso, so the tells still matter)
  if (e.role === "crony") { if (e.fleeT > 0 || e.tied) return; ranchHat(e, 0x1a1a1a); ranchLasso(e, true); say(e, ["My hat! I'm outta here!", "Yikes! Not my good hat!", "That's it, I quit!"][Math.floor(Math.random() * 3)], 2); return; }
  if (e.bossKey !== "dan") { if ((e.state === "open" || e.state === "dizzy") && e.hits >= 2) ranchHat(e, BOSSES[e.bossKey].look.hat); ranchLasso(e); return; }
  if (e.state !== "open") { say(e, "Ha! You can't hit me behind my barrels!", 2); return; }
  // trick shot: the hat flies off
  const hat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.8), new THREE.MeshLambertMaterial({ color: BOSSES.dan.look.hat })); hat.position.set(e.pos.x, e.pos.y + 2.2, e.pos.z); G.scene.add(hat);
  RFX.push({ kind: "hat", m: hat, v: new THREE.Vector3((Math.random() - 0.5) * 3, 7, (Math.random() - 0.5) * 3), t: 1.6 });
  bossHit(e); }
function bossHit(b) {
  b.hits++; SFX.rope(); burst(b.pos.x, b.pos.y + 1.5, b.pos.z, [255, 220, 120], 14, 3);
  SFX.cheer(); burst(b.pos.x, b.pos.y + 2.4, b.pos.z, [255, 220, 90], 20, 4);
  if (b.hits >= 3) { b.state = "beaten"; b.t = 2.2; say(b, BOSSES[b.bossKey].lose, 4); return; }
  b.state = "recover"; b.t = 1.2; say(b, ["Ow! Lucky shot! Now I'm MAD!", "Hey! That's two! No more Mr. Nice Bandit!"][b.hits - 1] || "Ow!", 2);
  if (b.bossKey === "vance") b.lapDir = -(b.lapDir || 1);
  const ramp = { pete: ["⚡ Pete's riled up: he throws TWO ropes now!", "⚡ Pete spins faster: get moving the moment he starts!"], dan: ["⚡ Dan lobs two barrels at once now!", "⚡ Three barrels at once! Find the gap between the red rings!"],
    hank: ["⚡ Hank charges faster, and if he misses he turns and charges again!", "⚡ Hank is at full steam! Keep a wall or hay bale between you."], vance: ["⚡ Vance turns around and rides faster!", "⚡ Vance at full gallop the other way! Watch his rope arm."] }[b.bossKey];
  if (ramp) tip(ramp[b.hits - 1]); }

function updateRanches(dt) {
  if (!G.worldReady) return;
  // the Windmill ranch's wheel spins whenever you're nearby
  const wm = ranch("windmill").windmill;
  if (!wm.mesh && G.scene) { const g = new THREE.Group(), hub = new THREE.Group(); hub.position.set(0, 0, 0.6); g.add(hub);
    for (let i = 0; i < 14; i++) { const blade = boxMesh(0.36, 1.8, 0.05, 0xd8d0c0, 0, 1.6, 0); const arm = new THREE.Group(); arm.rotation.z = i / 14 * Math.PI * 2; arm.add(blade); hub.add(arm); }
    hub.add(boxMesh(0.3, 0.3, 0.3, 0x3a3a3a)); g.add(boxMesh(0.1, 0.1, 2.6, 0x5a4a3a, 0, 0, -1.2), boxMesh(0.06, 1.2, 1.4, 0xc0392b, 0, 0.3, -2.4)); // tail vane
    g.position.set(wm.x, wm.y, wm.z); G.scene.add(g); wm.mesh = g; wm.hub = hub; }
  if (wm.hub) wm.hub.rotation.z -= dt * (1.5 + Math.sin(G.clock * 0.3) * 0.6);
  // start a fight when you ride up to an uncleared ranch; leave and it resets
  const near = ranchNear();
  if (!RF && near && !cleared(near.key) && !G.uiOpen && !P.dead) startRanchFight(near);
  if (!RF) { updateRanchFX(dt); return; }
  const r = RF.r, d = Math.hypot(P.pos.x - r.cx, P.pos.z - r.cz);
  if (d > r.r + 40) { toast(`🏃 You rode away from ${r.name}. The cronies are still there, come back any time!`); endRanchFight(); return; }
  if (P.dead) { endRanchFight(); return; }
  for (const c of RF.cronies) { if (c.gone) continue; const u = c.mesh.g.userData;
    if (c.tied) { c.tiedT = Math.min(1, c.tiedT + dt * 4); const g = c.mesh.g; u.armR.rotation.x = 0; legSwing(u, 0);
      g.position.set(c.pos.x, c.pos.y + 0.3 * c.tiedT, c.pos.z); g.rotation.set(Math.sin(G.clock * 5 + c.k) * 0.06 * c.tiedT, c.yaw, c.tiedT * 1.45);   // lying on his side, wriggling
      tickBubble(c, dt); continue; }
    if (c.fleeT > 0) { c.fleeT -= dt; c.pos.x += -Math.sin(c.yaw) * 9 * dt; c.pos.z += -Math.cos(c.yaw) * 9 * dt; c.pos.y = surfaceY(Math.floor(c.pos.x), Math.floor(c.pos.z)) + Math.abs(Math.sin(G.clock * 10)) * 0.3;
      if (c.fleeT <= 0) { burst(c.pos.x, c.pos.y + 1, c.pos.z, [200, 190, 170], 20, 3); SFX.poof(); removeEntity(c); } }
    else { const pd = Math.hypot(P.pos.x - c.pos.x, P.pos.z - c.pos.z), home = Math.hypot(c.pos.x - r.cx, c.pos.z - r.cz); c.ropeT = (c.ropeT ?? 3 + c.k * 1.5) - dt;
      if (c.tellT > 0) { c.tellT -= dt; c.yaw = Math.atan2(-(P.pos.x - c.pos.x), -(P.pos.z - c.pos.z)); u.armR.rotation.x = -3; if (c.tellT <= 0) { throwLoop(c, P.pos.x, P.pos.z, 1); c.ropeT = 4.5 + Math.random() * 2; } }
      else if (pd < 11 && home < r.r) { c.yaw = Math.atan2(-(P.pos.x - c.pos.x), -(P.pos.z - c.pos.z)); if (pd > 4) { c.pos.x += -Math.sin(c.yaw) * 2.6 * dt; c.pos.z += -Math.cos(c.yaw) * 2.6 * dt; c.pos.y = surfaceY(Math.floor(c.pos.x), Math.floor(c.pos.z)); }
        if (c.ropeT <= 0 && pd < 7) { c.tellT = 0.7; say(c, "Hyah! Take this!", 1); SFX.lasso(); } }                                        // a short, clear wind-up before the toss
      else { c.ca = (c.ca ?? c.k * Math.PI) + dt * 0.9; const x = r.cx + Math.sin(c.ca) * 7, z = r.cz + 3 + Math.cos(c.ca) * 5, a = Math.atan2(-(x - c.pos.x), -(z - c.pos.z));
        if (Math.hypot(x - c.pos.x, z - c.pos.z) > 0.3) { const st = Math.min(Math.hypot(x - c.pos.x, z - c.pos.z), 4 * dt); c.pos.x += -Math.sin(a) * st; c.pos.z += -Math.cos(a) * st; c.yaw = a; } c.pos.y = surfaceY(Math.floor(c.pos.x), Math.floor(c.pos.z)); }
      if (Math.random() < dt * 0.12 && !c.bubble) say(c, ["The Baron pays us in beans!", "Nobody gets in here!", "Yee-haw!"][Math.floor(Math.random() * 3)], 2.5); }
    legSwing(u, Math.sin(G.clock * 9) * 0.7); if (!(c.tellT > 0)) u.armR.rotation.x = -2.3 + Math.sin(G.clock * 11) * 0.4;
    tickBubble(c, dt); c.mesh.g.position.copy(c.pos); c.mesh.g.rotation.y = c.yaw; }
  const boss = RF.boss; bossAI(boss, dt); tickBubble(boss, dt); updateRanchFX(dt); if (RF) fightBar(); }
// a small always-visible score line at the top: who is still standing
let fightTxt = "";
function fightBar() { const el = $("fightbar"); if (!RF) { if (fightTxt) { fightTxt = ""; el.style.display = "none"; } return; }
  // cronies only: the boss has his own health bar at the top once the showdown starts
  const t = RF.cronies.every(cronyOut) ? "" : `${RF.r.icon} Cronies to beat: ${RF.cronies.map(c => cronyOut(c) ? "✅" : "🤠").join(" ")}`;
  if (!t) { if (fightTxt) { fightTxt = ""; el.style.display = "none"; } return; }
  if (t !== fightTxt) { fightTxt = t; el.textContent = t; el.style.display = "block"; } }

function bossAI(b, dt) {
  const r = RF.r, B0 = BOSSES[b.bossKey], dx = P.pos.x - b.pos.x, dz = P.pos.z - b.pos.z, d = Math.hypot(dx, dz), u = b.person.userData, face = Math.atan2(-dx, -dz);
  b.t -= dt; let moving = 0;
  if (b.state === "wait") { b.yaw = face; if (RF.cronies.every(c => c.gone || c.tied)) { b.state = "walk"; b.t = 2; say(b, B0.intro, 4); toast(`🤠 ${B0.name}: showdown! 💡 ${B0.hint}`); } }
  else if (b.state === "beaten") { b.person.rotation.z = Math.min(1.5, (2.2 - b.t) * 1.2); if (b.t <= 0) { defeatBurst(b.pos.x, b.pos.y, b.pos.z, true); winRanch(); endRanchFight(); return; } } // falls over, then bursts like a Sakura boss
  else if (b.bossKey === "pete") { // lasso spin (tell) → loop flies at where you were standing → reels in (open)
    if (b.state === "walk" || b.state === "recover") { const a = Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z) + dt * 0.6, R = 8; const tx = P.pos.x + Math.sin(a) * R, tz = P.pos.z + Math.cos(a) * R;
      moveToward(b, tx, tz, 4 + b.hits, dt); moving = 4; if (b.t <= 0) { b.state = "tell"; b.t = b.hits >= 2 ? 0.95 : 1.4; SFX.lasso(); } }
    else if (b.state === "tell") { b.yaw = face; u.armR.rotation.set(-3, 0, 0); b.spin = (b.spin || 0) + dt * (b.hits >= 2 ? 22 : 14); showLoop(b, true);
      if (b.t <= 0) { showLoop(b, false); throwLoop(b, P.pos.x, P.pos.z); b.second = b.hits >= 1 ? 0.6 : 0; b.state = "open"; b.t = 2.4 - b.hits * 0.35 + (b.second ? 0.6 : 0); say(b, b.second ? "And ANOTHER one!" : "Dang, missed! Hold on, reelin' in…", 2.2); } }
    else if (b.state === "open") { b.yaw = face; u.armR.rotation.x = -1.2 + Math.sin(G.clock * 12) * 0.4; if (b.second > 0 && (b.second -= dt) <= 0) throwLoop(b, P.pos.x, P.pos.z); if (b.t <= 0) { b.state = "walk"; b.t = 2.2 - b.hits * 0.3 + Math.random(); } } }
  else if (b.bossKey === "dan") { // stays on the barn porch, lobs TNT at your feet (red ring = tell), then catches his breath (open)
    const px = r.cx - 0.5, pz = r.cz + 6; b.pos.set(px, r.L + 1, pz); b.yaw = face;
    if (b.state === "walk" || b.state === "recover") { if (b.t <= 0) { b.state = "tell"; b.t = 1.0; } }
    else if (b.state === "tell") { u.armR.rotation.x = -2.8; if (Math.random() < 0.6) burst(b.pos.x + 0.4, b.pos.y + 2.4, b.pos.z, [255, 200, 60], 1, 1);
      if (b.t <= 0) { const tx = P.pos.x + P.vel.x * 0.3, tz = P.pos.z + P.vel.z * 0.3, a0 = Math.random() * 6.28; throwTNT(b, tx, tz);
        for (let k = 1; k <= b.hits; k++) throwTNT(b, tx + Math.sin(a0 + k * 2.1) * 3.6, tz + Math.cos(a0 + k * 2.1) * 3.6);                     // more barrels as he gets angrier
        b.throws++; if (b.throws % 3 === 0) { b.state = "open"; b.t = 3.6 - b.hits * 0.5; say(b, "Huff… puff… outta barrels! Gimme a sec…", 3); } else { b.state = "walk"; b.t = 1.1; } } }
    else if (b.state === "open") { u.armR.rotation.x = 0; u.body.rotation.x = 0.35; if (b.t <= 0) { u.body.rotation.x = 0; b.state = "walk"; b.t = 1.2; say(b, "Reloaded! Kaboom time!", 2); } } }
  else if (b.bossKey === "hank") { // slow stomp → paws the ground (tell) → charges in a straight line; a wall or hay bale makes him dizzy (open)
    if (b.state === "walk" || b.state === "recover") { moveToward(b, P.pos.x, P.pos.z, 2.2, dt); moving = 2.2; if (b.t <= 0 && d < 16) { b.state = "tell"; b.t = 1.3; b.cdir = face; b.again = b.hits >= 1; say(b, "*SNORT* *stomp stomp*", 1.3); } }
    else if (b.state === "tell") { b.yaw = face; b.cdir = face; u.body.rotation.x = 0.5; u.hipL.rotation.x = Math.sin(G.clock * 20) * 0.6; if (Math.random() < 0.5) burst(b.pos.x, b.pos.y, b.pos.z, [150, 120, 80], 1, 1);
      if (b.t <= 0) { b.state = "charge"; b.t = 2.2; u.body.rotation.x = 0.3; } }
    else if (b.state === "charge") { const cs = 11 + b.hits * 2; b.yaw = b.cdir; b.vel.x = -Math.sin(b.yaw) * cs; b.vel.z = -Math.cos(b.yaw) * cs; b.vel.y -= GRAV * dt; moveEntity(b, dt, false); moving = 11;
      if (Math.random() < 0.5) burst(b.pos.x, b.pos.y, b.pos.z, [170, 140, 100], 2, 1.5);
      if (d < 1.3) { hurtPlayer(3, b, "Iron-Pan Hank bowled you over!"); b.state = "walk"; b.t = 2; u.body.rotation.x = 0; }
      else if (b.hitWall) { b.state = "dizzy"; b.t = 3.5; u.body.rotation.x = 0; SFX.twang(); noiseBurst(0.2, 0.2, 300); say(b, "*BONK* Ooh… pretty birdies…", 3); }
      else if (b.t <= 0 || Math.hypot(b.pos.x - r.cx, b.pos.z - r.cz) > r.r + 8) { u.body.rotation.x = 0;
        if (b.again) { b.again = false; b.state = "tell"; b.t = 0.75; say(b, "*SNORT* Again!", 0.8); } else { b.state = "walk"; b.t = 1.5; } } }                     // pivots and charges again
    else if (b.state === "dizzy") { b.yaw += dt * 4; if (Math.random() < dt * 8) burst(b.pos.x, b.pos.y + 2.8, b.pos.z, [255, 240, 120], 2, 0.6); if (b.t <= 0) { b.state = "walk"; b.t = 2; } }
    if (b.state !== "charge") { if (b.state !== "walk" && b.state !== "recover") b.vel.x = b.vel.z = 0; b.vel.y -= GRAV * dt; moveEntity(b, dt, true); } }
  else if (b.bossKey === "vance") { // gallops laps of the corral, raises his rope (tell), throws, then his horse rears (open)
    const ccx = r.cx + 6.5, ccz = r.cz + 6.5; const ld = b.lapDir || 1; b.lap = (b.lap || 0) + dt * ld * (b.state === "open" ? 0 : 0.9 + b.hits * 0.35);
    if (b.state !== "open") { const x = ccx + Math.sin(b.lap) * 4.5, z = ccz + Math.cos(b.lap) * 4.5; b.yaw = Math.atan2(-ld * Math.cos(b.lap), ld * Math.sin(b.lap)); b.pos.set(x, r.L + 1, z); moving = 7; }
    if (b.state === "walk" || b.state === "recover") { if (b.t <= 0 && d < 22) { b.state = "tell"; b.t = 1.3 - b.hits * 0.2; SFX.lasso(); } }
    else if (b.state === "tell") { b.person.userData.armR.rotation.set(-3, 0, 0); b.spin = (b.spin || 0) + dt * 14; showLoop(b, true);
      if (b.t <= 0) { showLoop(b, false); throwLoop(b, P.pos.x, P.pos.z); b.state = "open"; b.t = 2.3 - b.hits * 0.3; SFX.neigh(); say(b, "Whoa, whoa there, Thunder!", 2); } }
    else if (b.state === "open") { b.mesh.horse.g.rotation.x = -0.5; b.yaw = face; if (b.t <= 0) { b.mesh.horse.g.rotation.x = 0; b.state = "walk"; b.t = 1.5 + Math.random(); } }
    const sw = Math.sin(G.clock * 14) * 0.6 * (moving ? 1 : 0); const lg = b.mesh.legs; const hm = b.mesh.horse; if (hm && hm.knees) { horseGait(b, hm, moving ? 9 * Math.min(1, moving) : 0, dt); hm.g.position.y = b.gaitBob || 0; } else if (lg.length === 4) { lg[0].rotation.x = lg[3].rotation.x = sw; lg[1].rotation.x = lg[2].rotation.x = -sw; } }
  if (!b.mounted) { if (b.state !== "tell" && b.state !== "open" && b.state !== "beaten") { b.phase += dt * moving * 2; legSwing(u, Math.sin(b.phase) * 0.7 * Math.min(1, moving)); } }
  b.mesh.g.position.copy(b.pos); b.mesh.g.rotation.y = b.yaw; }
function moveToward(b, tx, tz, sp, dt) { const a = Math.atan2(-(tx - b.pos.x), -(tz - b.pos.z)); b.yaw = a; if (Math.hypot(tx - b.pos.x, tz - b.pos.z) < 0.5) return;
  if (b.bossKey === "hank") { b.vel.x = -Math.sin(a) * sp; b.vel.z = -Math.cos(a) * sp; return; }
  b.pos.x += -Math.sin(a) * sp * dt; b.pos.z += -Math.cos(a) * sp * dt; b.pos.y = surfaceY(Math.floor(b.pos.x), Math.floor(b.pos.z)); }

// ---------- Projectiles and warnings ----------
function ringMesh(r0, r1, col) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; G.scene.add(m); return m; }
function showLoop(b, on) { if (!b.loop) { b.loop = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 4, 18), new THREE.MeshBasicMaterial({ color: 0xd8b878 })); b.loop.rotation.x = Math.PI / 2; G.scene.add(b.loop); }
  b.loop.visible = on; if (on) b.loop.position.set(b.pos.x + Math.sin(b.spin) * 0.3, b.pos.y + (b.mounted ? 3.6 : 2.6), b.pos.z + Math.cos(b.spin) * 0.3); }
function throwLoop(b, tx, tz, dmg = 2) { const ty = surfaceY(Math.floor(tx), Math.floor(tz)) + 0.1, m = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 4, 18), new THREE.MeshBasicMaterial({ color: 0xd8b878 })); m.rotation.x = Math.PI / 2; G.scene.add(m);
  RFX.push({ kind: "loop", m, from: new THREE.Vector3(b.pos.x, b.pos.y + 2.4, b.pos.z), to: new THREE.Vector3(tx, ty, tz), t: 0, T: 0.7, src: b, dmg }); SFX.lasso(); }
function throwTNT(b, tx, tz) { const ty = surfaceY(Math.floor(tx), Math.floor(tz)) + 0.05, m = boxMesh(0.5, 0.6, 0.5, 0xc0392b); G.scene.add(m);
  const ring = ringMesh(2.2, 2.6, 0xff3020); ring.position.set(tx, ty + 0.05, tz);
  RFX.push({ kind: "tnt", m, ring, from: new THREE.Vector3(b.pos.x, b.pos.y + 2.2, b.pos.z), to: new THREE.Vector3(tx, ty, tz), t: 0, T: 0.9, fuse: 1.3, src: b }); SFX.lasso(); }
function updateRanchFX(dt) {
  for (let i = RFX.length - 1; i >= 0; i--) { const f = RFX[i]; let done = false;
    if (f.kind === "hat") { f.v.y -= 18 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += dt * 9; if ((f.t -= dt) <= 0) done = true; }
    else if (f.t < f.T) { f.t += dt; const k = Math.min(1, f.t / f.T); f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(k * Math.PI) * 3; f.m.rotation.y += dt * 8;
      if (k >= 1 && f.kind === "loop") { if (Math.hypot(P.pos.x - f.to.x, P.pos.z - f.to.z) < 1.7) { hurtPlayer(f.dmg, f.src, f.src.bossKey ? `${BOSSES[f.src.bossKey].name} roped you! Keep moving when he spins that rope!` : "A crony roped you! Lasso the cronies before they gang up on you."); P.vel.set(0, 0, 0); } else SFX.twang(); done = true; } }
    else if (f.kind === "tnt") { f.fuse -= dt; f.ring.material.opacity = 0.5 + Math.abs(Math.sin(G.clock * (8 + (1.3 - f.fuse) * 10))) * 0.5; if (Math.random() < 0.6) burst(f.to.x, f.to.y + 0.7, f.to.z, [255, 200, 60], 1, 1);
      if (f.fuse <= 0) { burst(f.to.x, f.to.y + 0.5, f.to.z, [255, 160, 60], 40, 6, 2); burst(f.to.x, f.to.y + 0.5, f.to.z, [90, 80, 70], 30, 4, 1); noiseBurst(0.6, 0.35, 180); SFX.poof();
        if (Math.hypot(P.pos.x - f.to.x, P.pos.z - f.to.z) < 2.5) hurtPlayer(3, { pos: f.to }, "KA-BOOM! You got singed by Dynamite Dan's TNT! Step out of the red ring!"); done = true; } }
    if (done) { G.scene.remove(f.m); if (f.ring) { G.scene.remove(f.ring); f.ring.geometry.dispose(); } RFX.splice(i, 1); } } }

// cleared ranches get friendly ranchers (they use the townsfolk system in 08-folk.js)
const RANCHERS = {
  rojo: [{ role: "Ranchera", o: { kind: "cowgirl", hairLong: true, shirt: 0xc0392b }, lines: ["Gracias, hero! Rancho Rojo is open to every traveller again.", "Vaqueros, Mexican cowboys, invented a lot of cowboy gear: lariats, chaps and big saddle horns!", "Rest by our campfire any time. Coyotes won't come near."] },
         { role: "Vaquero", o: { hat: 0xc8b08a }, lines: ["'Lariat' comes from the Spanish 'la reata', a rope!", "Those silver spurs suit you. Your horse can feel the difference!"] }],
  windmill: [{ role: "Rancher", o: { hat: 0x7a5a3a }, lines: ["The windmill pumps us fresh water again. Thank you!", "Dan's tunnel under the barn has silver in the walls. Help yourself!"] },
             { role: "Ranch cook", o: { kind: "cowgirl", hairLong: true }, lines: ["On cattle drives the cook drove the chuckwagon: a kitchen on wheels!", "Beans, biscuits and coffee: cowboy breakfast, lunch and dinner!"] }],
  bigsky: [{ role: "Cattle rancher", o: { shirt: 0xb03a2a, vest: 0x2a2a2a }, lines: ["Our longhorns are safe again! Bring any strays to the corral.", "Patches the paint mustang is yours. Treat her well!"] },
           { role: "Ranch hand", o: { kind: "cowgirl", hairLong: true }, lines: ["A cattle brand is a mark that shows who owns a cow. Every ranch has its own.", "Montana winters are brutal. In 1886–87 a terrible winter killed most of the open-range cattle."] }],
  relay: [{ role: "Station keeper", o: { shirt: 0x2a3a6a, vest: 0x3a2a1a }, lines: ["Fresh horses for the stagecoach again, thanks to you!", "A stagecoach carried passengers, mail and sometimes gold. Bumpy ride, but fast!"] },
          { role: "Telegraph operator", o: { kind: "cowgirl", shirt: 0xd8d0c0, hairLong: true }, lines: ["Telegraph wires followed the stage roads and railroads across the plains.", "That grappling lasso of yours could reach the top of the watchtower!"] }],
};
