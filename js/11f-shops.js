"use strict";
// 11f-shops.js — trap shops: one per town, each a different kind of action.
//   Santa Fe, Adobe Curios ......... a brawl: two bullies, watch their wind-ups, bonk them dizzy, rope them
//   Tombstone, Dry Goods ........... a quick-draw across the counter, then the crony vaults it for a brawl
//   Virginia City, Montana Post .... a mail-bag thief bolts down the street: chase him and rope him before his horse
//   Cheyenne, Dry Goods ............ an ambush from behind the counter (rotten eggs!), then untie the shopkeeper
// Cartoon rules: bonks and eggs cost 1 ❤ (none in peaceful mode), hats pop, roped outlaws go to the sheriff.
// A cleared shop stays friendly (saved in G.shops) and that town's Town Board gives 25% off.

G.shops = {};
const OUTLAW_LOOK = [
  { kind: "cowboy", shirt: 0x6a1a1a, vest: 0x1e1a18, pants: 0x24201e, hat: 0x181412, band: 0xd9a238, bandana: 0x8a1a1a, angry: true },
  { kind: "cowboy", shirt: 0x3a322c, vest: 0x5a3a1e, pants: 0x2a2a30, hat: 0x3a2a1a, band: 0x1a1a1a, bandana: 0x2a2a6a, angry: true },
  { kind: "cowgirl", shirt: 0x4a1a3a, vest: 0x1a1414, pants: 0x1e1e24, hat: 0x0e0e10, band: 0xc0c0c8, hair: 0x2a1a10, hairLong: true, angry: true },
  // bounty-gang roles, readable at a glance: 3 egg thrower (bright straw hat), 4 gang boss (white hat, gold band, red), 5 tin-hat bruiser (iron pot)
  { kind: "cowboy", shirt: 0xe8b830, vest: 0x8a5a1a, pants: 0x3a3020, hat: 0xf0d050, band: 0xc02020, bandana: 0xc02020, angry: true },
  { kind: "cowboy", shirt: 0xb81e1e, vest: 0xe0b040, pants: 0x1e1a18, hat: 0xf4f0e4, band: 0xe0b040, bandana: 0xe0b040, angry: true },
  { kind: "cowboy", shirt: 0x4a5a6a, vest: 0x2a2a2e, pants: 0x2a2a30, hat: 0x9aa0aa, band: 0x5a5e66, bandana: 0x3a3e46, angry: true },
  { kind: "cowboy", shirt: 0x2a2a2e, vest: 0x6a6a72, pants: 0x1a1a1e, hat: 0x101012, band: 0xd8d8e0, bandana: 0xd8d8e0, angry: true },   // 6 sharpshooter: long grey duster, black hat, silver band
];
const TRAPS = {
  santafe: { shop: "Adobe Curios", type: "brawl", reward: 12, ready: () => G.town.stage >= 3,
    box: t => [t.cx - 35, t.cz + 3, t.cx - 27, t.cz + 11], door: t => [t.cx - 31, t.cz + 2],
    warn: "🗣️ A worried shopkeeper whispers: \"Two bullies took over Adobe Curios on the plaza. Watch their fists, partner!\"",
    foes: t => [["Coyote Kid", 0, t.cx - 33.5, t.cz + 7.5], ["Dusty Dan", 1, t.cx - 28.5, t.cz + 7.5]],
    thanks: "🎉 You ran those bullies out of Adobe Curios! The owner hands you 12 gold: \"You'll always get 25% off on the Santa Fe Town Board!\"" },
  tombstone: { shop: "Dry Goods", type: "duel", reward: 15, ready: () => true,
    box: t => [t.cx + 21, t.cz - 23, t.cx + 25, t.cz - 11], door: t => [t.cx + 23, t.cz - 10],
    warn: "🗣️ The barber leans out: \"Brass-Knuckle Bart is waiting in the Dry Goods. He wants a quick-draw... and he never fights fair.\"",
    foes: t => [["Brass-Knuckle Bart", 0, t.cx + 23.5, t.cz - 21.5], ["Bart's crony", 1, t.cx + 22, t.cz - 22.3]],
    thanks: "🎉 The Dry Goods is free! The shopkeeper pays you 15 gold: \"25% off on the Tombstone Town Board, for life!\"" },
  virginia: { shop: "Montana Post", type: "chase", reward: 15, ready: () => true,
    box: t => [t.cx - 10, t.cz - 12, t.cx + 4, t.cz - 3], door: t => [t.cx - 3, t.cz - 9],
    warn: "🗣️ A miner mutters: \"There's a shifty fella hanging round the Montana Post. Keep your lasso handy!\"",
    foes: t => [["Sluice-Box Sid", 1, t.cx - 2.5, t.cz - 11.5]],
    thanks: "🎉 You caught Sluice-Box Sid! The postmaster gets the mail bag back and gives you 15 gold and a silver nugget: \"25% off on our Town Board!\"" },
  cheyenne: { shop: "Dry Goods", type: "ambush", reward: 20, ready: () => true,
    box: t => [t.cx + 8, t.cz - 19, t.cx + 17, t.cz - 14], door: t => [t.cx + 7, t.cz - 17],
    warn: "🗣️ The telegraph clerk taps your shoulder: \"The Dry Goods has been shut all day... I heard thumping in there.\"",
    foes: t => [["Baron's henchman", 0, t.cx + 15.5, t.cz - 18.5], ["Baron's henchman", 1, t.cx + 15.5, t.cz - 14.5], ["Slick-Hand Sadie", 2, t.cx + 16.5, t.cz - 16.5]],
    thanks: "🎉 You saved the shopkeeper! \"Bless you, Canyon Mask! Here's 20 gold, and 25% off on the Cheyenne Town Board, always.\"" },
  // a movie-style rooftop ambush on Allen Street: outlaws pop up over the false fronts. It can happen again later (raid: no discount, a long cooldown)
  roofraid: { town: "tombstone", raid: true, shop: "Allen Street", type: "ambush", reward: 6, leash: 45, ready: () => G.jobs.n >= 2 || G.kit.revolver,
    box: t => [t.cx - 30, t.cz - 5, t.cx + 20, t.cz + 5], door: t => [t.cx - 5, t.cz],
    foes: t => [["Rooftop Rufus", 0, t.cx - 16.5, t.cz - 10.5, t.cz - 10], ["Shingle Sam", 1, t.cx + 7.5, t.cz - 10.5, t.cz - 10], ["Gutter Gert", 2, t.cx - 0.5, t.cz + 11.5, t.cz + 10]],
    thanks: "🎉 You cleared the rooftops! The deputy tips his hat and the townsfolk chip in 6 gold. \"Allen Street's safe again, partner!\"" },
  // the OPENING SHOOTOUT: soon after you arrive, three outlaws pop up on the Palace of the Governors' roof over the plaza. Happens once.
  plazaraid: { town: "santafe", raid: true, once: true, shop: "the Plaza", type: "ambush", reward: 10, leash: 50,
    ready: () => !TEST.selftest && G.started && !G.uiOpen && !P.riding && (G.plazaWait = (G.plazaWait || 0) + 1) > 900,
    box: t => [t.cx - 15, t.cz - 15, t.cx + 15, t.cz + 15], door: t => [t.cx, t.cz - 10],
    foes: t => [["Dusty Dan", 0, t.cx - 11.5, t.cz - 22.5, t.cz - 22], ["Bad-Egg Bob", 1, t.cx + 0.5, t.cz - 22.5, t.cz - 22], ["Wily Wes", 2, t.cx + 12.5, t.cz - 22.5, t.cz - 22]],
    intro: "🤠 SHOOTOUT! Three outlaws popped up on the Palace roof to pelt the plaza with rotten eggs! Pick your rifle (slot 3), aim at them when they pop up and click to shoot their HATS off, or rope them with the lasso (slot 2).",
    thanks: "🎉 You saved the plaza! The townsfolk cheer and chip in 10 gold. \"Welcome to Santa Fe, partner. We could use someone like you!\"" },
};
// Sakura-style defeat: the enemy falls over, then bursts into a shower of blocky bits (no blood). Bosses get fireworks too.
function defeatBurst(x, y, z, boss) { const C = [[255, 213, 74], [255, 90, 168], [90, 208, 255], [240, 240, 240]];
  burst(x, y + 1, z, [200, 160, 110], 18, 4, 1); burst(x, y + 1, z, [240, 240, 240], 14, 3, 1); SFX.poof();
  if (boss) { SFX.fanfare(); for (let i = 0; i < 5; i++) setTimeout(() => burst(x, y + 2, z, C[i % 3], 24, 5, 1), i * 200); } }
function fallOver(e, k) { e.mesh.g.rotation.z = Math.min(1, k) * 1.5; } // tip over sideways
let SHOP = null; const EGGS = [], SHOP_CD = {}, SHOP_WARNED = {};
function trapTown(k) { if (k === "bounty") return typeof bountySite === "function" ? bountySite() : null; const T = TRAPS[k]; return TOWNS.find(t => t.key === (T && T.town || k)); }
function shopDiscount(town) { return G.shops[town] ? 0.75 : 1; }
function shopCost(o) { return Math.max(1, Math.round(o.cost * shopDiscount(typeof boardTown !== "undefined" ? boardTown : null))); }
function inBox(b, x, z, pad = 0) { return x >= b[0] - pad && x < b[2] + 1 + pad && z >= b[1] - pad && z < b[3] + 1 + pad; }

// ---------- the outlaws ----------
function spawnOutlaw(name, look, x, z, L) {
  const g = personMesh(outfit(OUTLAW_LOOK[look], 7300 + look * 13 + Math.round(x)));
  const e = { kind: "outlaw", sp: { name, key: "outlaw" }, pos: new THREE.Vector3(x, L + 1, z), vel: new THREE.Vector3(), hw: 0.32, h: 1.8, yaw: 0,
    mesh: { g }, bubbleY: 2.4, state: "approach", t: 0, keep: true, hatCol: OUTLAW_LOOK[look].hat };
  g.position.copy(e.pos); G.scene.add(g); G.entities.push(e); return e; }
function faceTo(e, x, z) { e.mesh.g.rotation.y = Math.atan2(-(x - e.pos.x), -(z - e.pos.z)); }
function outlawDone(e) { return e.state === "tied" || e.state === "gaveup"; }
function setRope(e) { if (e.rope) return; e.rope = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 6, 14), new THREE.MeshLambertMaterial({ color: 0xc8964a }));
  e.rope.rotation.x = Math.PI / 2; e.rope.position.y = 1.05; e.mesh.g.add(e.rope); }
function popHat(e) { if (e.hatless) return; e.hatless = true; hatParts(e.mesh.g).forEach(m => m.visible = false); tossHat(e.pos.x, e.pos.y + 2.1, e.pos.z, e.hatCol); SFX.twang(); hatMark(); }
function dizzy(e, s) { e.state = "dizzy"; e.t = s; e.vel.set(0, 0, 0); tone("triangle", 700, 300, 0.25, 0.06); burst(e.pos.x, e.pos.y + 2.2, e.pos.z, [255, 230, 80], 10, 1.5, 1.2); }
function tieUp(e) { e.state = "tied"; e.t = 0; setRope(e); SFX.rope(); burst(e.pos.x, e.pos.y + 1.2, e.pos.z, [220, 180, 110], 12, 2);
  say(e, ["Hey! No fair!", "Untie me, ya varmint!", "Okay, okay, I give up!"][Math.floor(Math.random() * 3)], 2); }
function giveUp(e) { e.state = "gaveup"; e.t = 0; e.vel.set(0, 0, 0); say(e, "Don't shoot! I give up!", 2); }

// ---------- starting and ending ----------
function startShopTrap(key) {
  const T = TRAPS[key], t = trapTown(key);
  SHOP = { key, T, town: t, phase: T.type, t: 0, foes: T.foes(t).map(([n, look, x, z, fz]) => { const e = spawnOutlaw(n, look, x, z, t.L); if (fz !== undefined) roofPerch(e, fz); return e; }), hostage: null, endT: 0 };
  const [a, b] = [SHOP.foes[0], SHOP.foes[1]];
  if (T.type === "brawl") { say(a, "This is OUR shop now, stranger!", 2.5); toast(`👊 AMBUSH in ${T.shop}! Watch for the wind-up, sidestep, then click to bonk them dizzy and rope them with the lasso. (Lasso: slot 2, and clicking up close with it bonks too!)`); }
  if (T.type === "duel") { b.state = "hidden"; b.mesh.g.visible = false;
    if (G.kit.revolver) { if (P.riding) dismount(); SHOP.phase = "intro"; SHOP.view = G.view; G.view = 1; say(a, "Well, well. The Canyon Mask. Let's see who's faster... DRAW when the bell rings!", 3); a.state = "duel"; }
    else { say(a, "No gun? Then let's settle it the old way!", 2.5); SHOP.phase = "brawl"; b.state = "vault"; b.t = 0; b.mesh.g.visible = true; toast("👊 Brawl in the Dry Goods! Bonk them dizzy, then rope them."); } }
  if (T.type === "chase") { a.state = "run"; a.bag = boxMesh(0.4, 0.45, 0.3, 0xd8c8a0, 0.3, 1.0, 0.25); a.mesh.g.add(a.bag);
    const L = t.L, east = P.pos.x < t.cx - 3; SHOP.route = [[t.cx - 2.5, t.cz - 7.5], [t.cx - 2.5, t.cz - 1.5], [east ? t.cx + 50 : t.cx - 52, t.cz - 1.5]];
    SHOP.horse = horseMesh("mustang", 3); SHOP.horse.g.position.set(SHOP.route[2][0], surfaceY(Math.floor(SHOP.route[2][0]), Math.floor(t.cz - 1.5)), t.cz - 1.5); SHOP.horse.g.rotation.y = east ? -Math.PI / 2 : Math.PI / 2; G.scene.add(SHOP.horse.g);
    a.wp = 0; say(a, "So long, sucker! The mail's MINE!", 2.5); SFX.neigh();
    toast("📯 A thief grabbed the Montana Post mail bag! Sprint (Ctrl or double-tap W) or whistle your horse (R), then rope him within 8 steps before he reaches his horse!"); }
  if (T.type === "ambush" && T.raid) { for (const f of SHOP.foes) { f.state = "duck"; f.t = 0.6 + Math.random() * 1.8; }
    const dep = LOOKOUTS[0].e; if (T.town === "tombstone" && dep && !dep.gone) say(dep, "Outlaws on the rooftops! Get 'em, partner!", 3);
    toast(T.intro || "🤠 ROOFTOP AMBUSH! Outlaws pop up over the false fronts to throw rotten eggs. Pop their hats (revolver, X = Dead Eye) or rope them while they're up!"); }
  else if (T.type === "ambush") { for (const f of SHOP.foes) { f.state = "duck"; f.t = 0.8 + Math.random() * 1.5; }
    const hk = personMesh(outfit({ kind: "cowboy", shirt: 0xe8e0d0, vest: 0x5a3a1e, hat: 0x8a6a3a }, 7777)); chairPose(hk.userData);
    SHOP.hostage = { kind: "hostage", sp: { name: "Shopkeeper", key: "hostage" }, pos: new THREE.Vector3(t.cx + 9.5, t.L + 1, t.cz - 14.5), vel: new THREE.Vector3(), hw: 0.35, h: 1.4, yaw: 0, mesh: { g: hk }, bubbleY: 2.0, keep: true };
    hk.position.copy(SHOP.hostage.pos); hk.position.y -= 0.55; faceTo(SHOP.hostage, P.pos.x, P.pos.z); setRope(SHOP.hostage); G.scene.add(hk); G.entities.push(SHOP.hostage);
    say(SHOP.hostage, "Mmmph! Help! They're behind the counter!", 3);
    toast("🥚 AMBUSH! Henchmen pop up from behind the counter to throw rotten eggs. Pop their hats (revolver, X = Dead Eye) or rope them while they're up, use smoke to hide, then untie the shopkeeper!"); }
  if (key === "bounty" && typeof bountySetup === "function") bountySetup(SHOP);
  tone("sawtooth", 220, 140, 0.4, 0.06); }
function clearShopFoes() { if (!SHOP) return; for (const e of [...SHOP.foes, SHOP.hostage]) if (e && !e.gone) { removeEntity(e); }
  if (SHOP.horse) G.scene.remove(SHOP.horse.g); for (const g of EGGS) G.scene.remove(g.m); EGGS.length = 0; }
function endShopTrap(win, msg) { const S = SHOP; if (!S) return;
  if (S.view !== undefined) G.view = S.view; $("rodeo").style.display = "none"; $("rodeo").style.top = "";
  if (win) { if (S.T.raid && !S.T.once) SHOP_CD[S.key] = 480; else { G.shops[S.key] = true; G.saveDirty = true; } addGold(S.T.reward, P.pos.x, P.pos.y + 1, P.pos.z); if (S.key === "virginia") addItemInv("silver nugget", 1);
    SFX.fanfare(); SFX.cheer(); toast(S.T.thanks); if (S.key === "bounty") bountyWon();
    for (const e of S.foes) if (!e.gone) { e.leaveT = 2.5; } S.phase = "won"; S.t = 0; return; }
  clearShopFoes(); SHOP_CD[S.key] = S.T.raid ? 90 : 25; toast(msg); SHOP = null; }

// ---------- player actions (called from the lasso, revolver, click and rifle code) ----------
function shopAction() { // the duel owns the click while it runs
  if (!SHOP || (SHOP.phase !== "intro" && SHOP.phase !== "steady" && SHOP.phase !== "draw")) return false;
  const S = SHOP, a = S.foes[0];
  if (S.phase === "intro") return true;
  if (S.phase === "steady") { tone("square", 900, 300, 0.06, 0.06); say(a, "Jumped the gun? Get 'im, boys!", 2); toast("🚫 Too early! Bart's crony vaults the counter: brawl!"); toBrawl(true); return true; }
  tone("square", 900, 300, 0.06, 0.06); noiseBurst(0.06, 0.15, 2000);
  const { o, d } = aimRay(), p = a.pos, hw = 0.42, bw = 0.34;
  const tHat = rayBox(o, d, [p.x - hw, p.y + 1.78, p.z - hw], [p.x + hw, p.y + 2.3, p.z + hw]), tBody = rayBox(o, d, [p.x - bw, p.y, p.z - bw], [p.x + bw, p.y + 1.78, p.z + bw]);
  if (tHat === null && tBody === null) { rodeoFlash("💨 Missed!"); return true; }
  popHat(a); giveUp(a); SFX.cheer(); const tt = S.drawT; toast(`🎩 ${tHat !== null ? "HAT SHOT" : "BUCKLE SHOT! It pinged off his belt buckle and he dropped his six-shooter"}! ${tt.toFixed(2)} s: ${qdRating(tt)} But his crony vaults the counter!`); toBrawl(false); return true; }
function toBrawl(both) { const S = SHOP; S.phase = "brawl"; if (S.view !== undefined) { G.view = S.view; S.view = undefined; } $("rodeo").style.display = "none"; $("rodeo").style.top = "";
  const b = S.foes[1]; b.state = "vault"; b.t = 0; b.mesh.g.visible = true; say(b, "You leave the boss alone!", 2); if (both) S.foes[0].state = "approach"; }
function shopBonk(e) { // click on an outlaw
  if (e.role === "rider") { tip("🐎 Knock the rider off his horse with a hat-shot first!"); return; }
  if (outlawDone(e) || e.state === "hidden" || (e.state === "duck" && SHOP && SHOP.phase === "ambush")) return;
  if (Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) > 2.8) { tip("👊 Get closer to bonk him, or use the lasso or the six-shooter."); return; }
  if ((G.bonkCd || 0) > G.clock) return; G.bonkCd = G.clock + 0.35;
  const counter = e.state === "windup"; dizzy(e, counter ? 5 : 3.5); noiseBurst(0.08, 0.2, 400); tone("square", 160, 80, 0.12, 0.09);
  if (counter) rodeoFlash("👊 COUNTER-BONK!"); say(e, counter ? "Ooof! Didn't see THAT coming!" : "Ow! Stars...", 1.6); }
function shopRope(e, dist) {
  if (e.role === "rider") { tip("🐎 Knock the rider off his horse with a hat-shot first!"); return; }
  if (outlawDone(e)) return; if (e.state === "hidden" || e.state === "duck") { tip("🪢 He's ducked behind the counter: wait for him to pop up!"); return; }
  if (SHOP && SHOP.phase === "chase") { if (dist > 8) { tip(`🪢 Too far for the rope (${dist.toFixed(0)} steps)! Get within 8.`); return; } tieUp(e); e.bag && e.mesh.g.remove(e.bag); return; }
  const smoke = inSmoke(e.pos.x, e.pos.y + 1, e.pos.z);
  if (SHOP && SHOP.key === "bounty" && e.tin && (e.state === "dizzy" || smoke)) { tieUp(e); return; } // bonk (or smoke) + rope: the way to beat an iron hat
  if (SHOP && SHOP.key === "bounty" && (e.need || 1) > 1 && (e.state === "dizzy" || smoke)) { if ((e.hits || 0) + 1 >= e.need) tieUp(e); else bountyHit(e); return; } // a tough outlaw shrugs off the first loops
  if (e.state === "dizzy" || e.state === "up" || e.state === "throw" || smoke) { tieUp(e); return; }
  if (Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) <= 2.8) return shopBonk(e); // up close the lasso hand bonks: no slot juggling
  say(e, "Ha! Missed me!", 1.2); tip("🪢 He ducks the loop! Get close and click to bonk him dizzy first, then rope him (or catch him in a smoke bomb)."); }
function shopPop(e) { // six-shooter hit
  if (outlawDone(e) || e.state === "hidden" || e.state === "duck") return;
  if (SHOP && SHOP.key === "bounty" && bountyPop(e)) return;                                         // bounty gangs: hits, dodges and shields (11j-bounty.js)
  popHat(e); if (SHOP && SHOP.phase === "ambush") { giveUp(e); return; } dizzy(e, 4); say(e, "My HAT!", 1.4); }
function freeHostage(h) {
  if (!SHOP || SHOP.hostage !== h) return;
  if (!SHOP.foes.every(outlawDone)) { say(h, "Mmmph! Watch out, they're still behind the counter!", 2); return; }
  h.rope && h.mesh.g.remove(h.rope); h.rope = null; say(h, "Free at last! Thank you, Canyon Mask!", 3); endShopTrap(true); }

// ---------- rotten eggs ----------
function throwEgg(e) { const m = boxMesh(0.18, 0.22, 0.18, 0xf0ead0); const o = new THREE.Vector3(e.pos.x, e.pos.y + 1.7, e.pos.z), tgt = eyePos(); tgt.y -= 0.3;
  const d = tgt.clone().sub(o), dist = d.length(), tt = Math.max(0.35, dist / 13); m.position.copy(o); G.scene.add(m);
  EGGS.push({ m, v: new THREE.Vector3(d.x / tt, d.y / tt + 7 * tt, d.z / tt), t: 0, from: e }); tone("triangle", 500, 900, 0.12, 0.04); }
function updateEggs(dt) {
  for (let i = EGGS.length - 1; i >= 0; i--) { const g = EGGS[i]; g.t += dt; g.v.y -= 14 * dt; g.m.position.addScaledVector(g.v, dt); g.m.rotation.x += dt * 9;
    const p = g.m.position, eye = eyePos(), hitP = Math.hypot(p.x - eye.x, (p.y - eye.y + 0.4) * 0.8, p.z - eye.z) < 0.75;
    if (hitP || solidAt(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) || g.t > 3) {
      burst(p.x, p.y, p.z, [240, 220, 90], 14, 2.2); noiseBurst(0.1, 0.12, 900);
      if (hitP) { hurtPlayer(1, g.from, "Splat! A rotten egg!"); G.hurtT = 0.4; }
      G.scene.remove(g.m); EGGS.splice(i, 1); } } }

// ---------- every frame ----------
function updateShops(dt) {
  if (!G.worldReady) return; updateLookouts(dt);
  for (const k in SHOP_CD) SHOP_CD[k] -= dt;
  if (!SHOP) { if (P.onTrain || G.rodeo || (typeof QD !== "undefined" && QD)) return;
    for (const key in TRAPS) { const T = TRAPS[key], t = trapTown(key); if (G.shops[key] || !T.ready() || (SHOP_CD[key] || 0) > 0) continue;
      const [dx, dz] = T.door(t), near = Math.hypot(P.pos.x - dx, P.pos.z - dz);
      if (T.warn && near < 28 && !SHOP_WARNED[key]) { SHOP_WARNED[key] = true; tip(T.warn); }
      if (P.pos.y > t.L + 4 || P.pos.y < t.L - 1) continue;
      if (T.type === "chase" ? near < 6.5 : inBox(T.box(t), P.pos.x, P.pos.z)) { startShopTrap(key); break; } }
    return; }
  const S = SHOP, t = S.town, wdt = worldDt(dt); S.t += dt; updateEggs(wdt);
  for (const e of [...S.foes, S.hostage]) if (e && !e.gone) tickBubble(e, dt);
  if (S.phase === "won") { for (const e of S.foes) if (!e.gone && (e.leaveT -= dt) <= 0) { defeatBurst(e.pos.x, e.mesh.g.position.y, e.pos.z, false); removeEntity(e); }
    if (S.t > 4) { if (S.hostage && !S.hostage.gone) removeEntity(S.hostage); if (S.horse) G.scene.remove(S.horse.g); SHOP = null; } return; }
  const [dx, dz] = S.T.door(t);
  if (S.phase !== "chase" && Math.hypot(P.pos.x - dx, P.pos.z - dz) > (S.T.leash || 30)) { endShopTrap(false, S.T.raid ? "🏃 You rode away and the rooftop gang scattered. They'll be back!" : "🏃 You slipped away from the trouble. The outlaws are still in there: come back when you're ready!"); return; }
  if (P.hp <= 0) { endShopTrap(false, ""); return; }
  if (S.phase === "intro" || S.phase === "steady" || S.phase === "draw") return duelTick(dt);
  // outlaws
  for (const e of S.foes) { if (e.gone) continue; const u = e.mesh.g.userData; e.t -= wdt;
    const ddx = P.pos.x - e.pos.x, ddz = P.pos.z - e.pos.z, dist = Math.hypot(ddx, ddz), smoke = inSmoke(e.pos.x, e.pos.y + 1, e.pos.z) || inSmoke(P.pos.x, P.pos.y + 1, P.pos.z);
    if (e.role === "rider") { riderTick(e, wdt, dist); continue; }                                    // ⭐⭐⭐⭐ gangs: a rider circling the camp
    if ((e.state === "tied" || e.state === "gaveup") && (e.downT = (e.downT || 0) + dt) > 1.2) { fallOver(e, (e.downT - 1.2) * 3);
      if (e.downT > 1.8) { defeatBurst(e.pos.x, e.mesh.g.position.y, e.pos.z, false); addGold(2, e.pos.x, e.mesh.g.position.y + 1, e.pos.z); removeEntity(e); } continue; }
    if (e.state === "tied") { e.mesh.g.position.y = e.pos.y + Math.abs(Math.sin(G.clock * 6)) * 0.15; legSwing(u, 0); u.armL.rotation.x = u.armR.rotation.x = 0; continue; }
    if (e.state === "gaveup") { u.armL.rotation.set(3.0, 0, 0.3); u.armR.rotation.set(3.0, 0, -0.3); legSwing(u, 0); u.armL.rotation.x = u.armR.rotation.x = 3.0; e.mesh.g.position.copy(e.pos); continue; }
    if (e.state === "hidden") continue;
    if (e.state === "dizzy") { e.mesh.g.rotation.y += wdt * 5; legSwing(u, 0); if (Math.random() < wdt * 6) burst(e.pos.x, e.pos.y + 2.2, e.pos.z, [255, 230, 80], 2, 0.6, 0.5); if (e.t <= 0) e.state = S.phase === "ambush" ? "duck" : "approach"; continue; }
    if (e.state === "vault") { // the crony hops over the counter toward you
      const k = Math.min(1, e.t0 = (e.t0 || 0) + wdt / 0.7); if (!e.v0) e.v0 = [e.pos.x, e.pos.z, P.pos.x, P.pos.z - 1.5];
      e.pos.x = lerp(e.v0[0], lerp(e.v0[0], e.v0[2], 0.5), k); e.pos.z = lerp(e.v0[1], e.v0[1] + 3.2, k); e.pos.y = t.L + 1 + Math.sin(k * Math.PI) * 1.6 - (k < 0.15 ? (0.15 - k) * 6 : 0);
      e.mesh.g.position.copy(e.pos); faceTo(e, P.pos.x, P.pos.z); if (k >= 1) { e.pos.y = t.L + 1; e.state = "approach"; } continue; }
    if (S.phase === "chase") { chaseTick(e, wdt); continue; }
    if (S.phase === "ambush") { ambushTick(e, wdt, smoke, u); continue; }
    if (e.role === "thrower") { throwerTick(e, wdt, dist, smoke, u); continue; }                     // bounty gangs: stays back and lobs eggs
    // brawl
    faceTo(e, P.pos.x, P.pos.z);
    if (smoke) { e.vel.x = Math.sin(G.clock * 2 + e.pos.x) * 1.2; e.vel.z = Math.cos(G.clock * 2.3 + e.pos.z) * 1.2; if (Math.random() < wdt * 0.8) say(e, "*cough* Where'd he go?!", 1.2); }
    else if (e.state === "approach") { u.armR.rotation.x = u.armL.rotation.x = 0.5; const sp = dist > 1.5 ? (e.fast ? 4.3 : 2.9) : 0; e.vel.x = ddx / (dist || 1) * sp; e.vel.z = ddz / (dist || 1) * sp; if (dist <= 1.7) { e.state = "windup"; e.t = e.fast ? 0.5 : 0.7; tone("triangle", 300, 600, 0.3, 0.05); } }
    else if (e.state === "windup") { e.vel.set(0, e.vel.y, 0); u.armR.rotation.x = 2.9 + Math.sin(G.clock * 30) * 0.08; u.armL.rotation.x = 0.5; if (e.t <= 0) { if (dist < 2.1) hurtPlayer(1, e, `Bonk! ${e.sp.name} got you. Sidestep the wind-up!`); else say(e, "Hold still!", 1); e.state = "recover"; e.t = 0.9; u.armR.rotation.x = 1.5; } continue; }
    else if (e.state === "recover") { e.vel.set(0, e.vel.y, 0); if (e.t <= 0) e.state = "approach"; }
    e.vel.y -= GRAV * wdt; moveEntity(e, wdt, true); e.mesh.g.position.copy(e.pos); legSwing(u, Math.hypot(e.vel.x, e.vel.z) > 0.3 ? Math.sin(G.clock * 12) * 0.6 : 0); }
  if (S.phase !== "ambush" && S.foes.every(outlawDone)) endShopTrap(true);
  if (S.phase === "ambush" && S.foes.every(outlawDone)) { if (!S.hostage) endShopTrap(true); else if (!S.toldUntie) { S.toldUntie = true; tip("🪢 All clear! Now click the tied-up shopkeeper to set him free."); } } }

function duelHud(h) { qdHud(h); $("rodeo").style.top = "58%"; } // lower than the outdoor quick-draw: Bart stands close, behind the counter
function duelTick(dt) { const S = SHOP, a = S.foes[0], u = a.mesh.g.userData, t = S.town, spot = [t.cx + 23.5, t.cz - 12.5];
  P.pos.x = spot[0]; P.pos.z = spot[1]; P.vel.x = P.vel.z = 0; faceTo(a, P.pos.x, P.pos.z); S.ph = (S.ph || 0) + dt;
  if (S.phase === "intro") { P.yaw = 0; P.pitch = QD_HOLSTER; duelHud(`<div style="font-size:36px">🤠 Brass-Knuckle Bart</div><div style="font-size:16px">A quick-draw across the counter! Wait for the bell, then snap your aim up and click.</div>`);
    if (S.ph > 2.6) { S.phase = "steady"; S.ph = 0; S.wait = 2 + Math.random() * 2; } return; }
  if (S.phase === "steady") { P.yaw = 0; P.pitch = QD_HOLSTER; duelHud(`<div style="font-size:44px">Steady…</div><div style="font-size:16px">wait for the bell!</div>`);
    if (S.ph >= S.wait) { S.phase = "draw"; S.ph = 0; S.drawT = 0; S.rT = 0; tone("sine", 1320, 1320, 0.7, 0.12); bell(1047, 0, 0.1); } return; }
  S.drawT += dt; S.rT += dt * (G.deadEyeOn ? 0.35 : 1); u.armR.rotation.x = 1.57 * Math.min(1, S.rT / 1.15);
  duelHud(`<div style="font-size:64px;color:#ff5040">DRAW!</div><div style="font-size:18px">${S.drawT.toFixed(2)} s${G.deadEyeOn ? " · 🎯 DEAD EYE" : ""}</div>`);
  if (S.rT >= 1.15) { burst(a.pos.x, a.pos.y + 1.4, a.pos.z, [255, 240, 200], 8, 2); noiseBurst(0.08, 0.15, 1500); tossHat(P.pos.x, P.pos.y + 2, P.pos.z, CHARACTERS[G.character].hat);
    say(a, "Too slow! Get 'im, boys!", 2); toast("💫 Bart drew first and popped your hat off! Now it's a brawl: bonk them dizzy and rope them!"); toBrawl(true); } }

function chaseTick(e, dt) { const S = SHOP, u = e.mesh.g.userData;
  if (e.state === "dizzy") return;
  const wp = S.route[Math.min(e.wp, S.route.length - 1)], ddx = wp[0] - e.pos.x, ddz = wp[1] - e.pos.z, d = Math.hypot(ddx, ddz);
  if (d < 0.6 && e.wp < S.route.length - 1) e.wp++;
  else if (d < 0.8 && e.wp === S.route.length - 1) { endShopTrap(false, "🐎 Sluice-Box Sid jumped on his horse and got away with the mail! He'll be back at the Montana Post soon: try again!"); return; }
  const sp = e.wp >= 2 ? (P.riding ? 7.9 : 6.0) : 4.5, lat = e.wp >= 2 ? Math.sin(S.t * 3.1) * 1.6 : 0; // weaves across the street
  const nx = ddx / (d || 1), nz = ddz / (d || 1); e.pos.x += (nx * sp - nz * lat) * dt; e.pos.z += (nz * sp + nx * lat) * dt;
  e.pos.y = Math.max(S.town.L + 1, surfaceY(Math.floor(e.pos.x), Math.floor(e.pos.z))) + Math.abs(Math.sin(S.t * 9)) * 0.12;
  e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = Math.atan2(-nx, -nz); legSwing(u, Math.sin(G.clock * 14) * 0.8);
  if (Math.random() < dt * 0.35) say(e, ["Can't catch me!", "Yee-haw!", "So long, sucker!"][Math.floor(Math.random() * 3)], 1.2);
  if (Math.random() < dt * 10) burst(e.pos.x, e.pos.y + 0.1, e.pos.z, [196, 168, 120], 1, 0.6, 0.5); }

function ambushTick(e, dt, smoke, u) { const S = SHOP, t = S.town, base = e.baseY ?? t.L + 1, low = e.baseY !== undefined ? 1.9 : 1.0;
  faceTo(e, P.pos.x, P.pos.z);
  if (e.state === "approach") e.state = "duck";
  if (e.state === "duck") { u.armR.rotation.x = 0; e.pos.y = lerp(e.pos.y, base - low, Math.min(1, dt * 10)); e.mesh.g.position.copy(e.pos); legSwing(u, 0);
    if (e.t <= 0 && !smoke) { e.state = "up"; e.t = 0.75; say(e, ["Eat egg, hero!", "Fresh from the henhouse!", "Duck!"][Math.floor(Math.random() * 3)], 1); } return; }
  if (e.state === "up") { e.pos.y = lerp(e.pos.y, base, Math.min(1, dt * 12)); e.mesh.g.position.copy(e.pos); u.armR.rotation.x = 2.9;
    if (e.t <= 0) { if (!smoke) throwEgg(e); u.armR.rotation.x = 1.0; e.state = "throw"; e.t = 0.5; } return; }
  if (e.state === "throw") { if (e.t <= 0) { e.state = "duck"; e.t = 1.4 + Math.random() * 1.8; } } }

// the self-test plays each encounter quickly: start it, then beat it the way a player would
function shopTrapSelfTest(key) {
  const T = TRAPS[key], t = trapTown(key); G.shops[key] = false; SHOP_CD[key] = 0; if (key === "santafe") G.town.stage = Math.max(3, G.town.stage);
  const [dx, dz] = T.door(t); if (P.riding) dismount(); P.onTrain = null; P.pos.set(dx + 0.5, t.L + 1, dz + 0.5); streamChunks(P.pos.x, P.pos.z, 3000); G.kit.revolver = true; G.peaceful = true;
  const b = T.box(t); if (T.type !== "chase") P.pos.set((b[0] + b[2]) / 2 + 0.5, t.L + 1, T.type === "ambush" ? b[3] + 0.5 : (b[1] + b[3]) / 2 + 0.5);
  if (key === "tombstone") P.pos.set(t.cx + 23.5, t.L + 1, t.cz - 12.5); if (T.raid) P.pos.set(t.cx - 5.5, t.L + 1, t.cz + 0.5);
  updateShops(0.05); const S = SHOP, out = [!!S, S && S.phase];
  if (!S) return out;
  if (S.phase === "intro") { updateShops(3); S.wait = 0.1; updateShops(0.2); updateShops(0.05); out.push(S.phase);
    const a = S.foes[0]; G.camera.position.copy(eyePos()); G.camera.lookAt(a.pos.x, a.pos.y + 2.0, a.pos.z); G.camera.updateMatrixWorld(); shopAction(); out.push(a.state); }
  for (const e of S.foes) { if (outlawDone(e)) continue; if (T.type === "ambush") { e.state = "up"; e.pos.y = e.baseY ?? t.L + 1; shopPop(e); continue; }
    e.state = "approach"; e.pos.set(P.pos.x + 1.2, t.L + 1, P.pos.z); shopBonk(e); G.bonkCd = 0; shopRope(e, 3); }
  out.push(S.foes.map(e => e.state).join("/"));
  if (S.hostage) freeHostage(S.hostage); else updateShops(0.05);
  out.push(T.raid ? SHOP_CD[key] > 100 : !!G.shops[key]); for (let i = 0; i < 100; i++) updateShops(0.05); out.push(SHOP === null); return out; }

// one-line objective for the top bar while a shop fight runs (shown by updateBossBar in 12-ui.js)
function shopObjective() {
  if (!SHOP || SHOP.phase === "won" || SHOP.phase === "intro" || SHOP.phase === "steady" || SHOP.phase === "draw") return null;
  const S = SHOP, left = S.foes.filter(e => !outlawDone(e)).length, total = S.foes.length;
  if (S.phase === "chase") return { name: "📯 Catch Sluice-Box Sid: rope him within 8 steps!", left, total };
  if (S.phase === "ambush") return left ? { name: "🥚 Pop hats 🎩 or rope 🪢 when they pop up", left, total } : { name: "🪢 Untie the shopkeeper!", left: 1, total: 1 };
  if (S.key === "bounty") { const b = S.foes[0], bl = outlawDone(b) ? 0 : (b.need || 1) - (b.hits || 0); return { name: `🤠 ${S.T.shop.toUpperCase()} · 👑 boss: ${bl} hit${bl === 1 ? "" : "s"} left · gang left`, left, total }; }
  return { name: "👊 Bonk them dizzy, then 🪢 rope them", left, total }; }

// an outlaw perched behind a false front: "up" shows him from the waist up over the trim, "duck" hides him completely
function roofPerch(e, facadeZ) { const x = Math.floor(e.pos.x); let top = e.pos.y; for (let y = Math.floor(e.pos.y) + 14; y > e.pos.y; y--) if (SOLID[get(x, y, facadeZ)]) { top = y; break; }
  e.baseY = top + 1 - 0.3; e.pos.y = e.baseY - 1.9; e.mesh.g.position.copy(e.pos); }

// ---------- lookouts on the roofs ----------
// a friendly deputy over the Tombstone sheriff's office, and the Baron's guard on the Cheyenne bank (gone once the Baron is beaten)
const LOOKOUTS = [
  { town: "tombstone", side: "deputy", name: "Deputy Hank", a: [-35.5, -8.5], b: [-29.5, -8.5], face: [0, 1], show: () => true,
    look: { kind: "cowboy", shirt: 0xd8d0c0, vest: 0x3a2a1a, hat: 0xc8b08a, band: 0xd9a238, bandana: 0x2a5a9a },
    lines: ["All quiet on Allen Street, partner.", "From up here I can see clear to the Dragoon Mountains!", "If trouble rides in, I'll holler.", "The sheriff says trick shots at hats only. Nobody gets hurt in my town!"] },
  { town: "cheyenne", side: "baron", name: "The Baron's lookout", a: [-7.5, -27.5], b: [-7.5, -23.5], face: [1, 0], show: () => !G.act4.baron,
    look: { kind: "cowboy", shirt: 0x2a2a30, vest: 0x18181c, hat: 0x18181c, band: 0x8a1a1a, bandana: 0x18181c, angry: true },
    lines: ["The Baron pays me to keep an eye on YOU, masked rider.", "Move along. Nothing to see on this roof.", "Nobody gets near the Baron's bank."] },
];
function updateLookouts(dt) {
  for (const L of LOOKOUTS) { const t = TOWNS.find(t => t.key === L.town), x = t.cx + L.a[0], z = t.cz + L.a[1], d = Math.hypot(P.pos.x - x, P.pos.z - z);
    if (L.e && (L.e.gone || d > 120 || !L.show())) { if (!L.e.gone) removeEntity(L.e); L.e = null; }
    if (!L.e) { if (d < 90 && L.show() && chunks.has(ck(Math.floor(x / CH), Math.floor(z / CH)))) {
        const g = personMesh(outfit(L.look, 5150 + L.side.length)), u = g.userData; u.armR.add(boxMesh(0.08, 1.05, 0.1, 0x2a1e14, 0, -0.45, -0.1)); // the rifle, held at the ready
        L.e = { kind: "lookout", side: L.side, sp: { name: L.name, key: "lookout" }, pos: new THREE.Vector3(x, surfaceY(Math.floor(x), Math.floor(z)), z), vel: new THREE.Vector3(), hw: 0.3, h: 1.8, yaw: 0,
          mesh: { g }, bubbleY: 2.4, keep: true, def: L, k: 0, dir: 1, wait: 1 }; g.position.copy(L.e.pos); G.scene.add(g); G.entities.push(L.e); }
      continue; }
    const e = L.e, u = e.mesh.g.userData; tickBubble(e, dt); u.armR.rotation.x = 0.7; u.armL.rotation.x = 0.9;
    if (e.wait > 0) { e.wait -= dt; legSwing(u, 0); e.mesh.g.rotation.y = Math.atan2(-L.face[0], -L.face[1]); if (e.wait <= 0) e.dir = -e.dir; continue; }
    e.k = clamp(e.k + e.dir * dt * 0.18, 0, 1); const px = t.cx + lerp(L.a[0], L.b[0], e.k), pz = t.cz + lerp(L.a[1], L.b[1], e.k);
    const dx = (L.b[0] - L.a[0]) * e.dir, dz = (L.b[1] - L.a[1]) * e.dir; e.mesh.g.rotation.y = Math.atan2(-dx, -dz);
    e.pos.set(px, surfaceY(Math.floor(px), Math.floor(pz)), pz); e.mesh.g.position.copy(e.pos); legSwing(u, Math.sin(G.clock * 7) * 0.45);
    if (e.k <= 0 || e.k >= 1) e.wait = 2 + Math.random() * 3; } }
function talkLookout(e) { const L = e.def; say(e, L.lines[Math.floor(Math.random() * L.lines.length)], 3); }
