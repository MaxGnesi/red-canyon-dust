// ============================================================================
// 07-horses.js — wild mustangs: taming by staying on while they buck (trust, as in Sakura),
// riding (walk / trot / gallop / jump), the whistle that calls your horse, and hitching posts.
// Mustangs are entities like the other animals (07b-wildlife.js moves them when nobody rides them).
// ============================================================================
"use strict";
const COATS = [
  { name: "bay", body: 0x7a4a2a, mane: 0x1e1612, legs: 0x2a1e16 },
  { name: "chestnut", body: 0x9a5a30, mane: 0x6a3a1e, legs: 0x8a4e28 },
  { name: "palomino", body: 0xd9b060, mane: 0xf2ead2, legs: 0xd0a458 },
  { name: "black", body: 0x2a2420, mane: 0x141210, legs: 0x221c18 },
  { name: "grey", body: 0xb8b4ae, mane: 0x6a6662, legs: 0x9a9690 },
  { name: "pinto", body: 0xf0ece4, mane: 0x3a2618, legs: 0xf0ece4, patch: 0x7a4a2a },
  { name: "buckskin", body: 0xc9a46a, mane: 0x1e1612, legs: 0x2a1e16 },
];
const HORSE_NAMES = ["Dusty", "Pepper", "Biscuit", "Comet", "Sagebrush", "Mesa", "Thunder", "Cinnamon", "Paloma", "Rio", "Juniper", "Blaze", "Sundance", "Pinto Bean", "Cactus Jack", "Luna"];
const TAME_TRUST = 7;
// Three kinds of riding animals. speed: walk/trot, gallop: top speed, tame: seconds of riding to earn trust, seat: saddle height
const BREEDS = {
  mustang: { name: "mustang", trot: 7.5, gallop: 13, jump: 10.5, tame: 7, buck: 0.32, seat: 1.05, eye: 2.55, coats: [0, 1, 2, 3, 4, 5, 6],
    fact: "Mustangs are free-roaming horses descended from horses brought by the Spanish more than 400 years ago." },
  quarter: { name: "quarter horse", trot: 8.5, gallop: 16, jump: 10, tame: 9, buck: 0.38, seat: 1.1, eye: 2.65, coats: [0, 1, 2, 3, 6],
    fact: "Quarter horses are named for winning quarter-mile races: no horse sprints faster. Cowboys loved them for working cattle." },
  burro: { name: "burro", trot: 5, gallop: 8, jump: 8, tame: 3, buck: 0.2, seat: 0.78, eye: 2.2, coats: [7, 8],
    fact: "Burros (donkeys) came to the Southwest with Spanish settlers. They're slow but sure-footed on rocky trails, and very loyal." },
};
COATS.push({ name: "grey burro", body: 0x8a8580, mane: 0x3a3632, legs: 0x6a6662, muzzle: 0xe8e4dc }, { name: "brown burro", body: 0x6a5240, mane: 0x2a1e16, legs: 0x5a4434, muzzle: 0xe0d6c8 });

function makeHorse(x, z, coatIdx, tame = false, breed = "mustang") {
  const y = surfaceY(Math.floor(x), Math.floor(z)), br = BREEDS[breed] || BREEDS.mustang;
  if (!br.coats.includes(coatIdx)) coatIdx = br.coats[Math.floor(Math.random() * br.coats.length)];
  const coat = COATS[coatIdx];
  const e = { kind: "horse", breed, br, sp: SPECIES[breed], pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), hw: breed === "burro" ? 0.4 : 0.5, h: breed === "burro" ? 1.3 : 1.6, yaw: Math.random() * 6.28,
    tame, trust: tame ? br.tame : 0, coat: coatIdx, name: tame ? HORSE_NAMES[coatIdx % HORSE_NAMES.length] : null, walk: 0, wanderT: 0, phase: 0, hp: 20 };
  e.mesh = breed === "burro" ? buildQuadruped({ len: 1.4, ht: 0.78, legH: 0.62, col: coat.body, col2: coat.mane, legCol: coat.legs, neck: true, mane: true, tail: true, longEars: true, muzzle: coat.muzzle })
    : buildQuadruped({ len: breed === "quarter" ? 1.95 : 1.9, ht: breed === "quarter" ? 1.08 : 1.0, legH: 0.85, col: coat.body, col2: coat.mane, legCol: coat.legs, neck: true, mane: true, tail: true, patch: coat.patch, wide: breed === "quarter" });
  setSaddle(e); G.scene.add(e.mesh.g); G.entities.push(e); return e; }
function setSaddle(e) { if (e.mesh.saddle) e.mesh.g.remove(e.mesh.saddle); if (!e.tame) return;
  const s = new THREE.Group(); const sy = e.breed === "burro" ? 1.45 : e.breed === "quarter" ? 1.97 : 1.92; s.add(boxMesh(0.62, 0.12, 0.7, 0x5a3418, 0, sy, 0.05), boxMesh(0.7, 0.3, 0.06, 0x8a2a1a, 0, sy - 0.17, 0.05), boxMesh(0.1, 0.18, 0.1, 0x3a2010, 0, sy + 0.13, -0.25));
  e.mesh.g.add(s); e.mesh.saddle = s; }

// ---------- Mounting ----------
function mount(h) {
  if (h.led) releaseLasso(); if (h.tied) { h.tied = null; }
  P.riding = h; h.walk = 0; P.vel.set(0, 0, 0); h.buckT = 1.2; h.thrownT = 0;
  if (h.bronco) { /* the rodeo has its own intro */ } else if (!h.tame) tip(`🐎 A wild ${h.br.name}! Hold on while it bucks. Every second you stay on, it trusts you more.`);
  else { toast(`🐎 ${h.name} the ${h.br.name} is happy to see you.`); if (!h.bronco) G.myHorse = h; }
  SFX.neigh(); }
function dismount(push = 0) {
  const h = P.riding; if (!h) return; P.riding = null;
  const side = new THREE.Vector3(Math.cos(h.yaw), 0, -Math.sin(h.yaw));
  P.pos.set(h.pos.x + side.x * 1.2, h.pos.y + 0.6, h.pos.z + side.z * 1.2);
  if (boxHits(P.pos.x, P.pos.y, P.pos.z, P.hw, P.h)) P.pos.set(h.pos.x, h.pos.y + 1.7, h.pos.z);
  P.vel.set(side.x * push, push ? 6 : 0, side.z * push);
  if (h.tame) { h.home = [h.pos.x, h.pos.z];
    const post = findNear(h.pos, 3, b => b === B.HITCH_POST || b === B.FENCE);
    if (post) { h.tied = post; toast(`🪢 ${h.name} is tied to the post. Tied horses are much safer from horse thieves!`); } } }
function findNear(p, r, test) { const x0 = Math.floor(p.x), y0 = Math.floor(p.y), z0 = Math.floor(p.z);
  for (let x = x0 - r; x <= x0 + r; x++) for (let z = z0 - r; z <= z0 + r; z++) for (let y = y0 - 1; y <= y0 + 2; y++) if (test(get(x, y, z))) return [x, y, z]; return null; }

// ---------- Riding ----------
function updateRiding(dt) {
  const h = P.riding, I = G.input;
  // wild horses buck: the longer you stay on, the more they trust you
  if (!h.tame) {
    h.trust += dt; h.buckT -= dt; const need = h.br.tame;
    if (h.buckT <= 0) { h.buckT = 1.1 + Math.random() * 0.8; const throwChance = h.br.buck * (1 - h.trust / need) * (G.rodeo ? 0 : 1) * (G.perks.irongrip ? 0.5 : 1);
      if (Math.random() < throwChance) { const hearts = "♥".repeat(Math.round(h.trust / need * 5)).padEnd(5, "♡");
        dismount(5); SFX.neigh(); toast(`💨 Whoa! Thrown off! Try again: trust ${hearts}`); h.walk = 1; h.yaw += Math.PI; h.wanderT = 2; return; } }
    if (h.trust >= need && !h.bronco) tameHorse(h);
  }
  const wet = liquidAt(h.pos.x, h.pos.y + 0.6, h.pos.z);
  // the horse turns to where you look; forward = the camera's direction
  let tgt = h.speed || 0; const want = I.fwd > 0.2 ? (I.run ? h.br.gallop * (G.perks.spurs ? 1.15 : 1) : h.br.trot) * Math.min(1, I.fwd * 1.2) : I.fwd < -0.2 ? -2.5 : 0;
  if (!h.tame) tgt = lerp(tgt, want * 0.6, Math.min(1, dt * 2)); else tgt = lerp(tgt, want, Math.min(1, dt * (want > tgt ? 1.6 : 3)));
  if (wet) tgt = Math.min(tgt, 3.5); if (G.rodeo) tgt = 0; h.speed = tgt;
  let dyaw = P.yaw - h.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); const turn = (Math.abs(I.fwd) > 0.2 ? 3.2 : 1.6) - Math.min(1.5, tgt * 0.08);
  h.yaw += clamp(dyaw, -turn * dt, turn * dt) + I.strafe * -1.6 * dt * (Math.abs(I.fwd) < 0.2 && !G.rodeo ? 1 : 0);
  if (!h.tame) h.yaw += Math.sin(G.clock * 3.1) * dt * 0.8; // a wild one doesn't go quite where you want
  const fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw);
  h.vel.x = fx * tgt; h.vel.z = fz * tgt;
  if (wet) h.vel.y = Math.min(3, h.vel.y + 18 * dt); else h.vel.y -= GRAV * dt;
  if (I.jump && h.onGround && !wet && !G.rodeo) { h.vel.y = h.br.jump + (G.perks.spurs ? 1.5 : 0); h.breed === "burro" ? SFX.bray() : SFX.neigh(); }
  moveEntity(h, dt, true);
  if (h.hitWall && h.onGround && tgt > 2) h.vel.y = 8; // hop small obstacles
  P.pos.copy(h.pos); P.vel.copy(h.vel); P.speed = Math.abs(tgt);
  // hooves and bobbing
  const sp = Math.abs(tgt); h.phase += dt * (2 + sp * 1.4); h.bob = Math.sin(h.phase * 2) * Math.min(0.12, sp * 0.012) + (!h.tame ? Math.abs(Math.sin(G.clock * 9)) * 0.25 : 0);
  if (sp > 0.8 && h.onGround) { h.hoofT = (h.hoofT || 0) - dt; if (h.hoofT <= 0) { h.hoofT = sp > 10 ? 0.11 : sp > 5 ? 0.2 : 0.32; SFX.hoof(sp > 10 ? 1.2 : 0.8); } }
  if (G.input.dismount) { G.input.dismount = false; dismount(); }
}
function tameHorse(h) {
  h.tame = true; h.trust = h.br.tame; h.name = HORSE_NAMES[Math.floor(Math.random() * HORSE_NAMES.length)]; setSaddle(h);
  G.myHorse = h; G.saveDirty = true; SFX.fanfare(); burst(h.pos.x, h.pos.y + 2, h.pos.z, [255, 120, 160], 20, 3);
  toast(`🎉 You tamed a ${COATS[h.coat].name.replace(" burro", "")} ${h.br.name}! Its name is ${h.name}. ${h.br.fact} Press R (or 📣) to whistle for ${h.name}.`);
  jobEvent("tame", h); }

// ---------- Whistle ----------
function whistle() {
  SFX.whistle(); const h = G.myHorse;
  if (!h || h.gone) { tip("🎶 You whistle... but you don't have a horse yet. Tame a wild mustang first!"); return; }
  if (P.riding === h) return; if (h.stolen) { tip(`🎶 ${h.name} doesn't come... Follow the glowing hoofprints!`); return; }
  h.tied = null; h.penned = null;
  const d = Math.hypot(h.pos.x - P.pos.x, h.pos.z - P.pos.z);
  if (d > 70) { // far away: it arrives from just out of sight behind you
    const a = P.yaw + (Math.random() - 0.5) * 0.8, x = clamp(P.pos.x + Math.sin(a) * 30, 2, WX - 2), z = clamp(P.pos.z + Math.cos(a) * 30, 2, WZ - 2);
    h.pos.set(x, surfaceY(Math.floor(x), Math.floor(z)), z); }
  h.callT = 20; setTimeout(SFX.neigh, 500); toast(`🎶 ${h.name} heard you and is on the way!`); }
// called from the animal AI for an unridden horse that was whistled for
function horseComeToPlayer(h, dt) {
  const dx = P.pos.x - h.pos.x, dz = P.pos.z - h.pos.z, d = Math.hypot(dx, dz);
  if (d < 3) { h.callT = 0; h.walk = 0; h.home = [h.pos.x, h.pos.z]; return; }
  h.yaw = Math.atan2(-dx, -dz); h.walk = d > 12 ? 12 : 5; h.callT -= dt; }
