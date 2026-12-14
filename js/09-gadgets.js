// ============================================================================
// 09-gadgets.js — Phase 1 gadgets: 🪢 lasso, 🔭 spyglass (field journal), 🎯 repeater rifle
// (cartoon hunting: animals vanish in a puff), ⛺ quick 4-click camp, and the Coyote Pete
// horse-thief surprise. (Smoke bombs, trick-shots, TNT and Dead Eye come in Phase 2.)
// ============================================================================
"use strict";
G.lead = null; G.items = {}; G.journal = {}; G.camp = null; G.thief = null;
// ---------- 🍽️ Food: you heal by eating, and food is never free (buy it, cook it, find it). heal: heart points (2 = 1 ❤), 99 = full ----------
const FOODS = { "prickly pear candy": { heal: 2, icon: "🍬" }, "roasted agave": { heal: 2, icon: "🍠" }, "prickly pear tart": { heal: 2, icon: "🥧" },
  "can of beans": { heal: 4, icon: "🥫" }, "beef jerky": { heal: 4, icon: "🥩" }, "cornbread": { heal: 4, icon: "🍞" }, "apple pie": { heal: 99, icon: "🥧", special: true } };
const heartsTxt = f => f.heal >= 99 ? "full ❤" : `+${f.heal / 2} ❤`;
function eatFood(name) { const f = FOODS[name]; if (!f || !(G.items[name] > 0)) return false;
  if (P.hp >= P.maxHp) { tip("❤ You're already full of beans, partner! Save it for later."); return false; }
  G.items[name]--; P.hp = Math.min(P.maxHp, P.hp + f.heal); G.saveDirty = true; SFX.coin(); refreshHud(); toast(`${f.icon} You eat the ${name}. ${P.hp}/${P.maxHp} ❤`); return true; }
function eatBest() { const missing = P.maxHp - P.hp; if (missing <= 0) { tip("❤ You're at full health!"); return; }
  const have = Object.keys(FOODS).filter(n => G.items[n] > 0); if (!have.length) { tip("🍽️ No food in your bag! Buy beans, jerky or cornbread at a Town Board, the bakery or the peddler."); return; }
  have.sort((a, b) => { const fa = FOODS[a].heal, fb = FOODS[b].heal, ca = fa >= missing, cb = fb >= missing; return ca !== cb ? (ca ? -1 : 1) : ca ? fa - fb : fb - fa; }); // the smallest that fills you up, else the biggest
  eatFood(have[0]); }
function addItemInv(name, n) { G.items[name] = (G.items[name] || 0) + n; G.saveDirty = true;
  if (n > 0 && typeof PRICES !== "undefined" && PRICES[name] && !G.story.sellTip) { G.story.sellTip = true; setTimeout(() => tip(`💰 You can sell ${name} at any 📋 Town Board's Trading Post!`), 2600); } }
function addInv(id, n) { G.inv[id] = (G.inv[id] || 0) + n; refreshHotbar(); }
function addGold(n, x, y, z) { G.gold += n; SFX.coin(); if (x !== undefined) burst(x + 0.5, y + 0.5, z + 0.5, [255, 210, 60], 12, 3); refreshHud(); G.saveDirty = true; }

// ---------- Lasso ----------
let ropeLine = null;
function throwLasso() {
  if (G.lead) { releaseLasso(); toast("🪢 You let go of the rope."); return; }
  SFX.lasso();
  const te = targetEntity(lassoReach()); if (!te) { tip(`🪢 Aim the lasso at an animal (or a bandit!) within ${lassoReach()} steps, then throw.`); return; }
  const e = te.e;
  if (e.kind === "bandit") return lassoBandit(e);
  if (e.kind === "outlaw") return shopRope(e, te.t);
  if (e.kind === "hostage") return freeHostage(e);
  if (e.kind === "lookout") { tip(e.side === "deputy" ? "🤠 That's the deputy, on your side! Click him to talk." : "💂 He's the Baron's lookout, but he hasn't done anything wrong. Beat the Baron and he'll clear off!"); return; }
  if (e.kind === "boss") return ranchLasso(e);
  if (e.kind === "guard" || e.kind === "posse") return lassoGuard(e);
  if (e.kind === "baron") { say(e, "Unhand me, you varmint! Nobody ropes a BARON!", 2); tip("🪢 He wriggles free! Press X for Dead Eye, then pop him with the revolver."); return; }
  if (e.kind === "folk") { if (e.role === "gang") return shooGang(e); tip("🙅 That's a friendly traveller, not a steer! Click them to talk instead."); return; }
  if (e.sp.legendary) { tip(`✨ The ${e.sp.name.toLowerCase()} is too rare and special to rope. Study it with the spyglass instead!`); return; }
  if (e.kind !== "horse" && !e.sp.lasso) { tip(e.sp.danger || e.sp.charge !== undefined ? `⚠️ Never rope a ${e.sp.name.toLowerCase()}: much too dangerous!` : `The ${e.sp.name.toLowerCase()} is too small and quick to rope.`); return; }
  if (e === P.riding) return;
  if (e.bronco) { tip(`🤠 ${e.name} belongs to the rodeo and stays in the arena. Climb on instead!`); return; }
  e.led = true; e.penned = null; e.tied = null; e.keep = true; G.lead = e; SFX.rope();
  if (e.kind === "horse" && !e.tame) { e.trust = Math.min(e.br.tame - 1, e.trust + 2); toast(`🪢 Roped a wild ${e.br.name}! Lead it to a corral, or climb on to tame it.`); }
  else toast(`🪢 Roped the ${e.kind === "horse" ? e.name : e.sp.name.toLowerCase()}! Lead it to a corral.`);
  jobEvent("lasso", e); }
function releaseLasso() { if (G.lead) G.lead.led = false; G.lead = null; }
function updateRope() {
  if (!G.lead || G.lead.gone) { if (ropeLine) ropeLine.visible = false; if (G.lead && G.lead.gone) G.lead = null; return; }
  if (!ropeLine) { ropeLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xd8b878 })); G.scene.add(ropeLine); }
  const a = eyePos(); a.y -= 0.5; const e = G.lead, b = new THREE.Vector3(e.pos.x, e.pos.y + e.h * 0.8, e.pos.z), m = a.clone().lerp(b, 0.5); m.y -= Math.max(0, 2 - a.distanceTo(b) * 0.1);
  ropeLine.geometry.setFromPoints([a, m, b]); ropeLine.visible = true; }

// ---------- Spyglass: study animals for the Frontier Field Journal ----------
G.studyT = 0;
function updateSpyglass(dt) {
  const zoom = (heldItem() === "spyglass" && G.input.act || G.scoped) && !G.uiOpen;
  const gal = P.riding && !G.rodeo ? clamp(((P.riding.speed || 0) - 9) / 4, 0, 1) : 0; // galloping widens the view a touch: speed!
  G.camera.fov = lerp(G.camera.fov, zoom ? (G.scoped ? 12 : G.perks.brassglass ? 13 : 24) : (G.view === 1 ? G.baseFov * Math.min(1, 0.55 + 0.45 * (G.camZoom || 1)) : G.baseFov) + gal * 7, Math.min(1, dt * (zoom ? 8 : 3))); G.camera.updateProjectionMatrix();
  if (!zoom || G.scoped) { G.studyT = 0; G.studyTarget = null; return; }
  const te = targetEntity(90); const e = te && te.e;
  if (!e || !e.sp) { G.studyT = 0; return; }
  if (G.studyTarget !== e) { G.studyTarget = e; G.studyT = 0; }
  G.studyT += dt; const key = e.sp.key;
  if (G.studyT >= (G.perks.brassglass ? 0.75 : 1.5)) { G.studyT = -99;
    if (!G.journal[key]) { G.journal[key] = true; const pay = e.sp.legendary ? 15 : 2; addGold(pay); SFX.fanfare();
      toast(`📔 New journal entry: ${e.sp.name}! ${e.sp.fact || ""} (+${pay} gold from the Naturalists' Society)`); jobEvent("study", e); }
    else toast(`📔 ${e.sp.name}: already in your journal (${Object.keys(G.journal).length}/${Object.keys(SPECIES).length}).`); } }

// ---------- Repeater rifle (cartoon hunting) ----------
let rifleT = 0;
function shootRifle() {
  if (rifleT > 0) return; rifleT = G.perks.belt ? 0.3 : 0.55;
  SFX.rifle(); const te = targetEntity(70); gunFire("rifle", te && te.e);
  if (!te) return; const e = te.e, sp = e.sp;
  // the rifle shoots HATS off outlaws (cartoon: nobody gets hurt), like the six-shooter
  if (e.kind === "boss") { hitMarker(); return ranchShot(e); }
  if (e.kind === "outlaw") { hitMarker(); return shopPop(e); }
  if (e.kind === "guard" || e.kind === "posse") { hitMarker(); return trickShot(e); }
  if (e.kind === "folk" && e.role === "gang") { hitMarker(); return shooGang(e); }
  if (e.kind === "baron") { tip("🎩 The Baron's hat is too big for a rifle shot: use Dead Eye (X) with the six-shooter!"); return; }
  if (e.kind === "bandit") { tip("🪢 Rope the horse thief with your lasso!"); return; }
  if (e.kind === "folk" || e.kind === "hostage" || e.kind === "lookout") { tip("🙅 Never aim at friendly folks!"); return; }
  const why = sp.legendary ? `✨ The ${sp.name.toLowerCase()} is protected. Only study it with the spyglass!`
    : sp.hunt === "never" ? `🙅 You'd never hunt a ${e.kind === "horse" ? "horse" : sp.name.toLowerCase()}!`
    : G.hunting === "peaceful" ? "🕊️ Peaceful mode is on: study animals with the spyglass instead (change it in the pause menu)."
    : G.hunting === "predators" && sp.hunt !== "predator" ? "🕊️ 'Predators only' is on: you only hunt dangerous animals (change it in the pause menu)." : null;
  if (why) { tip(why); return; }
  hitMarker(); e.hp -= 10; e.flashT = 0.2; burst(e.pos.x, e.pos.y + e.h * 0.6, e.pos.z, [255, 240, 200], 5, 2);
  if (e.sp.flee || e.sp.herdAway) { e.yaw = Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z) + Math.PI; }
  if (e.hp <= 0) {
    burst(e.pos.x, e.pos.y + e.h * 0.5, e.pos.z, [240, 240, 240], 24, 3); SFX.poof(); removeEntity(e);
    const got = (sp.drops || []).map(([n, k]) => { addItemInv(n, k); return `${k} ${n}`; });
    toast(`💨 Poof! You got ${got.join(" and ") || "nothing"}. Sell it at any Town Board.`); jobEvent("hunt", e); } }

// ---------- 🔥 Campfire cooking: roast agave hearts, boil prickly pears into candy ----------
function cookAtFire() {
  const a = G.items["agave heart"] || 0, p = G.items["prickly pear fruit"] || 0; if (!a && !p) return false;
  const msg = [];
  if (a) { G.items["agave heart"] = 0; addItemInv("roasted agave", a); msg.push(`🔥 You roast ${a} agave heart${a > 1 ? "s" : ""}: sweet and smoky! Take 4 to a Town Board distiller to make tequila.`); }
  if (p) { const c = Math.floor(p / 2); if (c) { G.items["prickly pear fruit"] = p % 2; addItemInv("prickly pear candy", c); msg.push(`🍬 You boil the prickly pears into ${c} piece${c > 1 ? "s" : ""} of bright pink candy! (2 fruit make 1 candy.)`); } }
  if (!msg.length) { tip("🍐 You need 2 prickly pear fruit to make candy."); return true; }
  SFX.fire(); burst(P.pos.x, P.pos.y + 1, P.pos.z, [255, 160, 60], 10, 2); toast(msg.join(" ")); return true; }
const DISTIL = 4; // roasted agave per bottle
function distilHtml() {
  const r = G.items["roasted agave"] || 0;
  return `<h3>🥃 The Distiller</h3><p class="small">Real tequila is made from the roasted heart of the blue agave, cooked, crushed, fermented and distilled. People in western Mexico were making it by the 1600s. It's for grown-ups, so you sell it rather than drink it!</p>`
    + `<div class="row">${DISTIL} roasted agave → 1 bottle of tequila <span class="small">(you have ${r})</span> <button data-act="distil" ${r < DISTIL ? "disabled" : ""}>Distil</button></div>`; }
function distil() { const r = G.items["roasted agave"] || 0; if (r < DISTIL) return; G.items["roasted agave"] = r - DISTIL; addItemInv("bottle of tequila", 1); SFX.coin(); toast("🥃 A bottle of tequila! Sell it at the Trading Post for a good price."); }

// ---------- ⛺ Quick camp: 1 campfire · 2 tent · 3 hitching post · 4 beans & sleep ----------
function campClick(hit) {
  if (P.riding) { tip("⛺ Get off your horse to set up camp."); return; }
  const here = G.camp && Math.hypot(G.camp.x - P.pos.x, G.camp.z - P.pos.z) < 14 ? G.camp : null;
  if (!here) {
    if (nearTown(P.pos.x, P.pos.z, 8)) { tip("⛺ No camping inside town! Ride out into the wild."); return; }
    const h = hit || targetBlock(5); if (!h || h.n[1] !== 1) { tip("⛺ Look at flat ground in front of you to light a campfire."); return; }
    const x = h.x, y = h.y + 1, z = h.z; if (get(x, y, z)) { tip("⛺ That spot is taken."); return; }
    setBlock(x, y, z, B.CAMPFIRE); G.camp = { x, y, z, stage: 1 }; SFX.fire(); burst(x + 0.5, y + 0.5, z + 0.5, [255, 160, 60], 14, 2);
    toast("🔥 Campfire lit! Wild animals keep away from the light. Click again to pitch your tent."); return; }
  const c = here, fwd = Math.abs(Math.sin(P.yaw)) > Math.abs(Math.cos(P.yaw)) ? [0, 1] : [1, 0];
  if (c.stage === 1) { // A-frame tent, 3 long, beside the fire
    const tx = c.x + 2 * fwd[1], tz = c.z + 2 * fwd[0];
    for (let k = 0; k < 3; k++) { const x = tx + k * fwd[1] * 0 + (fwd[0] ? 0 : 0), z = tz;
      const ox = fwd[0] ? k : 0, oz = fwd[0] ? 0 : k; // tent runs away from the fire
      for (const [a, b, yy] of [[-1, 0, 0], [1, 0, 0], [0, 0, 1]]) { const px = tx + ox + (fwd[0] ? 0 : a), pz = tz + oz + (fwd[0] ? a : 0);
        if (!get(px, c.y + yy, pz)) setBlock(px, c.y + yy, pz, B.CANVAS); } }
    c.stage = 2; P.spawn = [c.x + 0.5, c.y, c.z + 2.5]; SFX.place(); toast("⛺ Tent pitched! If you faint, you'll wake up here. Click again for a hitching post."); return; }
  if (c.stage === 2) {
    const hx = c.x - 2 * fwd[1] || c.x - 2, hz = c.z - 2 * fwd[0];
    if (!get(hx, c.y, hz)) setBlock(hx, c.y, hz, B.HITCH_POST); c.stage = 3; c.post = [hx, c.y, hz];
    const h = G.myHorse; if (h && !h.gone && P.riding !== h && Math.hypot(h.pos.x - c.x, h.pos.z - c.z) < 20) { h.tied = c.post; h.pos.set(hx + 0.5, c.y, hz + 1.5); toast(`🪢 ${h.name} is tied to the hitching post. Smart: tied horses are much harder to steal!`); }
    else toast("🪢 Hitching post ready. Ride up and get off next to it to tie your horse. Click again for beans & sleep.");
    return; }
  // stage 3: beans & sleep
  const beans = (G.items["can of beans"] || 0) > 0 && P.hp < P.maxHp; if (beans) { G.items["can of beans"]--; P.hp = P.maxHp; G.saveDirty = true; } SFX.fire(); refreshHud();   // hot campfire beans: a full heal, but you need a can
  if (G.time > 0.22 && G.time < 0.72) { toast(beans ? "🔥 Hot campfire beans! Fully healed. (You can only sleep once the sun goes down.)" : P.hp >= P.maxHp ? "⛺ You're in full health. Sleep comes once the sun goes down." : "🥫 No can of beans to heat! Buy some at a Town Board or the peddler. (Sleep comes once the sun goes down.)"); return; }
  G.fadeT = 2.2; G.time = 0.26; toast(beans ? "🌙 Hot beans, then a sleep under the stars... Fully healed. Good morning!" : "🌙 You sleep under the stars... Good morning! (Heat a can of beans here next time for a full heal.)");
  setTimeout(() => maybeHorseThief(c), 1600); }

// ---------- 🐴 The horse-thief surprise ----------
const PETE = { name: "Coyote Pete", kind: "cowboy", hat: 0x2a2a2a, band: 0xc0392b, skin: 0xd8a47a, hair: 0x3a2a1a, shirt: 0x8a3a2a, vest: 0x2a2018, pants: 0x4a4038, boots: 0x1a120a, bandana: 0x2a2a2a, mask: 0xd8a47a, hairLong: false };
function maybeHorseThief(c) {
  const h = G.myHorse; if (!h || h.gone || P.riding === h || G.thief) return;
  if (Math.hypot(h.pos.x - c.x, h.pos.z - c.z) > 30 || Math.hypot(c.x - HIDEOUT.x, c.z - HIDEOUT.z) < 40) return;
  const chance = h.tied ? 0.015 : 0.08; if (Math.random() > chance && !G.forceThief) return;
  // pick a spot 60-90 blocks away on dry land for the bandit camp
  let bx = 0, bz = 0, ok = false;
  for (let i = 0; i < 20 && !ok; i++) { const a = Math.random() * 6.28, r = 60 + Math.random() * 30; bx = Math.floor(clamp(c.x + Math.sin(a) * r, 10, WX - 10)); bz = Math.floor(clamp(c.z + Math.cos(a) * r, 10, WZ - 10));
    ok = !terrain(bx, bz).wl && !nearTown(bx, bz, 10); }
  if (!ok) return;
  const by = surfaceY(bx, bz);
  setBlock(bx, by, bz, B.CAMPFIRE); for (let k = 0; k < 3; k++) { setBlock(bx + 2, by, bz + k, B.RED_PAINT); setBlock(bx + 4, by, bz + k, B.RED_PAINT); setBlock(bx + 3, by + 1, bz + k, B.RED_PAINT); }
  setBlock(bx - 2, by, bz, B.HITCH_POST);
  h.tied = null; h.stolen = true; h.stolenTied = true; h.pos.set(bx - 2 + 0.5, by, bz + 1.5);
  const pete = { kind: "bandit", sp: { name: "Coyote Pete", key: "pete" }, pos: new THREE.Vector3(bx + 0.5, by, bz - 2.5), vel: new THREE.Vector3(), hw: 0.3, h: 1.75, yaw: 0, hp: 99, home: [bx, bz], keep: true };
  pete.mesh = { g: buildCharacter(Object.assign({ angry: true }, PETE)), legs: [] }; G.scene.add(pete.mesh.g); G.entities.push(pete);
  G.thief = { x: bx, z: bz, from: [c.x, c.z], pete, horse: h };
  if (c.post) setBlock(c.post[0], c.post[1] + 1, c.post[2], B.WANTED);
  setTimeout(() => { toast(`📜 ${h.name} is gone! A note is pinned to your tent: "Nice mustang — thanks! Signed, Coyote Pete 🤠". Follow the glowing hoofprints!`); SFX.toast(); }, 2200); }
function updateThief(dt) {
  const T = G.thief; if (!T) return;
  // glowing hoofprints from camp to the bandit camp, near the player
  if (G.frame % 6 === 0) { const [ax, az] = T.from, dx = T.x - ax, dz = T.z - az, L = Math.hypot(dx, dz);
    for (let s = 0; s < L; s += 3) { const x = ax + dx * s / L + Math.sin(s) * 0.4, z = az + dz * s / L; if (Math.hypot(x - P.pos.x, z - P.pos.z) > 28) continue;
      if (Math.random() < 0.25) burst(x, surfaceY(Math.floor(x), Math.floor(z)) + 0.05, z, [255, 220, 120], 1, 0.2); } }
  const p = T.pete; if (p.gone) return;
  const d = Math.hypot(P.pos.x - p.pos.x, P.pos.z - p.pos.z), u = p.mesh.g.userData;
  if (p.hopT > 0) { // tied up: hops around comically
    p.hopT -= dt; p.pos.y = surfaceY(Math.floor(p.pos.x), Math.floor(p.pos.z)) + Math.abs(Math.sin(G.clock * 8)) * 0.6; p.yaw += dt * 2;
    if (p.hopT <= 0) { removeEntity(p); G.thief = null; } }
  else if (d < 16) { // taunts and runs in circles around his camp
    p.yaw = Math.atan2(p.pos.x - P.pos.x, p.pos.z - P.pos.z) + Math.PI + Math.sin(G.clock) * 0.8; const sp = 4.5;
    p.vel.x = -Math.sin(p.yaw) * sp; p.vel.z = -Math.cos(p.yaw) * sp; p.vel.y -= GRAV * dt; moveEntity(p, dt, true);
    if (Math.hypot(p.pos.x - p.home[0], p.pos.z - p.home[1]) > 12) { p.pos.x = lerp(p.pos.x, p.home[0], 0.05); p.pos.z = lerp(p.pos.z, p.home[1], 0.05); }
    if (!T.taunted) { T.taunted = true; toast("🤠 Coyote Pete: \"Ha! You'll never catch me, partner!\" (Use your lasso!)"); } }
  p.mesh.g.position.copy(p.pos); p.mesh.g.rotation.y = p.yaw;
  const sw = Math.sin(G.clock * 10) * (p.hopT > 0 ? 0 : 0.7); u.hipL.rotation.x = sw; u.hipR.rotation.x = -sw; u.armL.rotation.x = p.hopT > 0 ? -0.2 : -sw; u.armR.rotation.x = p.hopT > 0 ? -0.2 : sw; }
function lassoBandit(p) {
  if (p.hopT > 0) return; p.hopT = 6; SFX.rope(); SFX.cheer();
  const T = G.thief, h = T.horse; h.stolen = false; h.stolenTied = false; h.tied = null; h.home = [h.pos.x, h.pos.z];
  addGold(15, p.pos.x, p.pos.y + 1, p.pos.z);
  toast(`🪢 Got him! Coyote Pete hops around all tied up: "Okay, okay! Take your horse!" ${h.name} is free, and you found a sack with 15 gold!`);
  jobEvent("thief", p); }

function updateGadgets(dt) { rifleT -= dt; updateRope(); updateSpyglass(dt); updateThief(dt); updatePan(dt); }
