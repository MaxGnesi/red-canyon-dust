// ============================================================================
// 07-horses.js — wild mustangs: taming by staying on while they buck (trust, as in Sakura),
// riding (walk / trot / gallop / jump), the whistle that calls your horse, and hitching posts.
// Mustangs are entities like the other animals (07b-wildlife.js moves them when nobody rides them).
// ============================================================================
"use strict";
const COATS = [
  { name: "bay", body: 0x7a4a2a, mane: 0x1e1612, legs: 0x2a1e16, blaze: true },
  { name: "chestnut", body: 0x9a5a30, mane: 0x6a3a1e, legs: 0x8a4e28, blaze: true, socks: true },
  { name: "palomino", body: 0xd9b060, mane: 0xf2ead2, legs: 0xd0a458, blaze: true },
  { name: "black", body: 0x2a2420, mane: 0x141210, legs: 0x221c18, socks: true },
  { name: "grey", body: 0xb8b4ae, mane: 0x6a6662, legs: 0x9a9690 },
  { name: "pinto", body: 0xf0ece4, mane: 0x3a2618, legs: 0xf0ece4, patch: 0x7a4a2a },
  { name: "buckskin", body: 0xc9a46a, mane: 0x1e1612, legs: 0x2a1e16 },
];
const HORSE_NAMES = ["Dusty", "Pepper", "Biscuit", "Comet", "Sagebrush", "Mesa", "Thunder", "Cinnamon", "Paloma", "Rio", "Juniper", "Blaze", "Sundance", "Pinto Bean", "Cactus Jack", "Luna"];
const TAME_TRUST = 7;
// Three kinds of riding animals. speed: walk/trot, gallop: top speed, tame: seconds of riding to earn trust, seat: saddle height
const BREEDS = {
  mustang: { name: "mustang", trot: 7.5, gallop: 13, jump: 10.8, tame: 7, buck: 0.32, seat: 1.12, eye: 2.85, coats: [0, 1, 2, 3, 4, 5, 6],
    fact: "Mustangs are free-roaming horses descended from horses brought by the Spanish more than 400 years ago." },
  quarter: { name: "quarter horse", trot: 8.5, gallop: 16, jump: 10, tame: 9, buck: 0.38, seat: 1.2, eye: 2.95, coats: [0, 1, 2, 3, 6],
    fact: "Quarter horses are named for winning quarter-mile races: no horse sprints faster. Cowboys loved them for working cattle." },
  burro: { name: "burro", trot: 5, gallop: 8, jump: 8, tame: 3, buck: 0.2, seat: 0.6, eye: 2.25, coats: [7, 8],
    fact: "Burros (donkeys) came to the Southwest with Spanish settlers. They're slow but sure-footed on rocky trails, and very loyal." },
};
COATS.push({ name: "grey burro", body: 0x8a8580, mane: 0x3a3632, legs: 0x6a6662, muzzle: 0xe8e4dc }, { name: "brown burro", body: 0x6a5240, mane: 0x2a1e16, legs: 0x5a4434, muzzle: 0xe0d6c8 });

function makeHorse(x, z, coatIdx, tame = false, breed = "mustang") {
  const y = surfaceY(Math.floor(x), Math.floor(z)), br = BREEDS[breed] || BREEDS.mustang;
  if (!br.coats.includes(coatIdx)) coatIdx = br.coats[Math.floor(Math.random() * br.coats.length)];
  const coat = COATS[coatIdx];
  const e = { kind: "horse", breed, br, sp: SPECIES[breed], pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), hw: breed === "burro" ? 0.4 : 0.5, h: breed === "burro" ? 1.3 : 1.6, yaw: Math.random() * 6.28,
    tame, trust: tame ? br.tame : 0, coat: coatIdx, name: tame ? HORSE_NAMES[coatIdx % HORSE_NAMES.length] : null, walk: 0, wanderT: 0, phase: 0, hp: 20 };
  e.mesh = horseMesh(breed, coat);
  setSaddle(e); G.scene.add(e.mesh.g); G.entities.push(e); return e; }
function horseMesh(breed, coat) { return buildHorse(breed === "burro" ? { k: 0.92, ls: 0.8, burro: true, coat } : breed === "quarter" ? { k: 1.25, wide: 1.1, coat } : { k: 1.2, coat }); }
// The horse model: Sakura World's sleek horse, mirrored to face -Z, with a shaped head (eyes, ears, muzzle, blaze),
// a stepped mane, hooves (and socks), a flowing 3-part tail. Rest pose: neck.rotation.x = -0.45 (leaning forward).
// k: overall scale, ls: leg length, wide: body width. The animated parts (legs, neck, tail) are baked separately.
function buildHorse(o) {
  const C = o.coat, k = o.k || 1.2, ls = o.ls || 1, dy = -0.85 * (1 - ls), W = o.wide || 1, g = new THREE.Group(), m = { g, legs: [] };
  const box = (w, h, d, col, x, y, z, par) => { const b = boxMesh(w * k, h * k, d * k, col, x * k, y * k, z * k); (par || g).add(b); return b; };
  const body = C.body, mane = C.mane, dark = 0x1e1712, light = ((body >> 16) & 255) + ((body >> 8) & 255) + (body & 255) > 480;
  const muz = C.muzzle || shadeHex(body, light ? 0.72 : 0.6), shade = shadeHex(body, 0.86);
  // barrel, with a rounder chest and rump and a lighter-shaded belly line
  box(0.62 * W, 0.62, 1.35, body, 0, 1.15 + dy, 0); box(0.56 * W, 0.5, 0.16, body, 0, 1.13 + dy, -0.72); box(0.58 * W, 0.54, 0.14, body, 0, 1.17 + dy, 0.72);
  box(0.5 * W, 0.08, 1.05, shade, 0, 0.81 + dy, 0); box(0.3, 0.1, 0.36, body, 0, 1.49 + dy, -0.44);                       // belly shade, withers
  box(0.635 * W, 0.5, 0.42, shadeHex(body, 1.07), 0, 1.17 + dy, -0.42); box(0.635 * W, 0.52, 0.44, shadeHex(body, 0.94), 0, 1.18 + dy, 0.43);   // shoulder and hip muscles
  if (C.patch) { box(0.64 * W, 0.36, 0.42, C.patch, 0, 1.24 + dy, -0.22); box(0.64 * W, 0.3, 0.3, C.patch, 0, 1.12 + dy, 0.42); box(0.64 * W, 0.2, 0.2, C.patch, 0, 1.36 + dy, 0.12); }
  // neck + head
  const neck = new THREE.Group(); neck.position.set(0, (1.32 + dy) * k, -0.56 * k); neck.rotation.x = -0.45; g.add(neck);
  box(0.3, 0.8, 0.36, body, 0, 0.38, 0, neck); box(0.32, 0.3, 0.3, body, 0, 0.0, 0.02, neck);
  for (let i = 0; i < 5; i++) box(0.14, 0.2, 0.13 + (i % 2) * 0.05, i === 2 ? shadeHex(mane, 0.82) : mane, (i % 2 ? 0.012 : -0.012), 0.1 + i * 0.16, 0.23 + (i % 2) * 0.02, neck);
  const head = new THREE.Group(); head.position.set(0, 0.8 * k, -0.16 * k); head.rotation.x = -0.3; neck.add(head);
  box(0.3, 0.32, 0.36, body, 0, 0.02, 0.06, head); box(0.26, 0.26, 0.34, body, 0, -0.02, -0.26, head);                    // skull, tapering face
  box(o.burro ? 0.29 : 0.28, 0.2, 0.15, o.burro ? (C.muzzle || 0xe8e4dc) : muz, 0, -0.05, -0.44, head);                   // muzzle
  box(0.31, 0.12, 0.2, body, 0, -0.12, 0.02, head);                                                                        // jaw
  for (const sx of [-1, 1]) { box(0.05, 0.05, 0.02, 0x120c08, sx * 0.065, -0.02, -0.52, head); box(0.1, 0.02, 0.02, 0x3a2418, sx * 0.05, -0.11, -0.52, head);
    box(0.02, 0.08, 0.1, 0xf4efe6, sx * 0.152, 0.07, 0.02, head); box(0.022, 0.07, 0.055, 0x120c08, sx * 0.158, 0.065, 0.0, head); box(0.024, 0.024, 0.024, 0xffffff, sx * 0.162, 0.085, -0.01, head);
    const ear = box(0.07, o.burro ? 0.36 : 0.16, 0.06, body, sx * 0.093, o.burro ? 0.33 : 0.24, 0.16, head); ear.rotation.z = sx * (o.burro ? -0.28 : -0.15); ear.rotation.x = 0.2;
    box(0.035, o.burro ? 0.26 : 0.1, 0.02, shadeHex(body, 0.5), sx * 0.093, o.burro ? 0.33 : 0.24, 0.125, head).rotation.z = ear.rotation.z; }
  if (o.burro) box(0.31, 0.06, 0.06, 0x2a1e16, 0, 0.1, -0.06, head);                                                     // burros have a dark cross over the face
  else box(0.14, 0.1, 0.12, mane, 0, 0.2, 0.0, head);                                                                     // forelock
  if (C.blaze) { box(0.08, 0.02, 0.44, 0xf6f2ea, 0, 0.11, -0.2, head); box(0.08, 0.14, 0.02, 0xf6f2ea, 0, 0.05, -0.12, head); }
  const bridle = new THREE.Group(); head.add(bridle); m.bridle = bridle; const lea = 0x4a2a14;
  box(0.275, 0.21, 0.04, lea, 0, -0.04, -0.36, bridle); box(0.32, 0.04, 0.04, lea, 0, 0.17, 0.1, bridle);
  for (const sx of [-1, 1]) { box(0.02, 0.32, 0.04, lea, sx * 0.155, 0.02, 0.05, bridle); box(0.03, 0.05, 0.05, 0xc8c8c8, sx * 0.14, -0.1, -0.4, bridle);
  }
  const reins = new THREE.Group(); neck.add(reins); m.reins = reins;
  for (const sx of [-1, 1]) box(0.025, 0.025, 1.0, lea, sx * 0.16, 0.3, -0.12, reins).rotation.x = 0.66;
  // tail
  const tail = new THREE.Group(); tail.position.set(0, (1.4 + dy) * k, 0.68 * k); tail.rotation.x = -0.35; g.add(tail);
  box(0.14, 0.24, 0.14, mane, 0, -0.12, 0, tail); box(0.18, 0.26, 0.16, mane, 0, -0.34, 0.01, tail); box(0.15, 0.24, 0.13, shadeHex(mane, 0.84), 0, -0.57, 0.02, tail);
  if (o.burro) box(0.1, 0.4, 0.1, mane, 0, -0.2, 0, tail);
  // legs: upper (thicker), lower, white socks on some coats, dark hooves
  const L = 0.85 * ls, legCol = C.legs || body;
  for (const [x, z, back] of [[-0.19, -0.5, 0], [0.19, -0.5, 0], [-0.19, 0.5, 1], [0.19, 0.5, 1]]) { const piv = new THREE.Group(); piv.position.set(x * W * k, L * k, z * k); g.add(piv);
    box(back ? 0.22 : 0.2, L * 0.5, back ? 0.26 : 0.22, body, 0, -L * 0.25, back ? 0.02 : 0, piv);
    const knee = new THREE.Group(); knee.position.set(0, -L * 0.48 * k, 0); piv.add(knee); // knee (front) / hock (back): the lower leg folds here
    box(0.16, L * 0.48, 0.17, legCol, 0, -L * 0.24, 0, knee);
    if (C.socks && back) box(0.17, L * 0.26, 0.18, 0xf4f0e8, 0, -L * 0.35, 0, knee);
    box(0.19, 0.11, 0.21, dark, 0, -L * 0.52 + 0.055, -0.01, knee); m.legs.push(piv); (m.knees = m.knees || []).push(knee); }
  m.neck = neck; m.head = head; m.tail = tail; m.k = k; m.top = (1.46 + dy) * k; m.horse = true;
  for (const q of [bridle, reins]) { bakeGroup(q); q.userData.keep = true; q.visible = false; }
  bakeRig(g, [...m.knees, ...m.legs, neck, tail]); return m; }
// Tame horses get tack: a striped Navajo-style blanket, a leather Western saddle with horn, fenders and stirrups, a cinch, and the bridle + reins
// 🏆 Thunder: Captain Vance's black stallion, your reward for freeing the Plains Stagecoach Relay. Faster than any
// other horse, jumps higher, golden saddle. Saved as a normal tame horse with champ: true.
function makeChampion(h) { h.champ = true; h.name = "Thunder"; h.br = Object.assign({}, BREEDS.quarter, { name: "champion stallion", trot: 9.5, gallop: 19, jump: 11.5, buck: 0 }); setSaddle(h); return h; }
function setSaddle(e) { const m = e.mesh; if (m.saddle) m.g.remove(m.saddle); if (m.bridle) m.bridle.visible = m.reins.visible = !!e.tame; m.saddle = null; if (!e.tame) return;
  const k = m.k || 1.2, t = m.top || 1.75, s = new THREE.Group(), B = (w, h, d, col, x, y, z) => { const b = boxMesh(w * k, h * k, d * k, col, x * k, 0, z * k); b.position.y = t + y * k; s.add(b); return b; };
  const W = e.breed === "quarter" ? 1.1 : 1, BL = e.champ ? [0x1a2a6a, 0xf2c440, 0xb8322a, 0xf2c440] : [0xb8322a, 0xf2c440, 0x1f4f8a, 0xf4ecdc], lea = e.champ ? 0xc8961e : 0x7a4420, dk = e.champ ? 0x8a6410 : 0x4a2812;   // Thunder: golden saddle
  B(0.66 * W, 0.04, 0.72, BL[0], 0, 0.015, 0.0); for (const [z, c] of [[-0.3, BL[1]], [-0.18, BL[2]], [0.18, BL[2]], [0.3, BL[1]], [0, BL[3]]]) B(0.67 * W, 0.045, 0.06, c, 0, 0.016, z);
  for (const sx of [-1, 1]) { B(0.02, 0.26, 0.72, BL[0], sx * 0.33 * W, -0.11, 0); for (const [z, c] of [[-0.3, BL[1]], [-0.18, BL[2]], [0.18, BL[2]], [0.3, BL[1]]]) B(0.025, 0.26, 0.05, c, sx * 0.33 * W, -0.11, z);
    B(0.026, 0.05, 0.72, BL[3], sx * 0.33 * W, -0.22, 0);
    B(0.03, 0.36, 0.17, lea, sx * 0.345 * W, -0.15, -0.04); B(0.07, 0.05, 0.14, 0x5a3a1a, sx * 0.36 * W, -0.36, -0.04); B(0.07, 0.1, 0.03, 0x5a3a1a, sx * 0.36 * W, -0.31, -0.1); B(0.07, 0.1, 0.03, 0x5a3a1a, sx * 0.36 * W, -0.31, 0.02); }
  B(0.5, 0.08, 0.52, lea, 0, 0.07, 0.02); B(0.46, 0.14, 0.07, lea, 0, 0.15, 0.25); B(0.3, 0.12, 0.1, lea, 0, 0.14, -0.24);   // seat, cantle, pommel
  B(0.07, 0.12, 0.07, dk, 0, 0.26, -0.26); B(0.13, 0.03, 0.13, dk, 0, 0.33, -0.26);                                         // the horn
  B(0.64 * W, 0.62, 0.07, dk, 0, -0.31, -0.14);                                                                               // cinch strap around the belly
  bakeGroup(s); s.userData.keep = true; m.g.add(s); m.saddle = s; }
// ---------- Mounting ----------
function mount(h) {
  if (h.led) releaseLasso(); if (h.tied) { h.tied = null; }
  P.riding = h; h.walk = 0; P.vel.set(0, 0, 0); h.buckT = 1.2; h.thrownT = 0;
  if (h.bronco) { /* the rodeo has its own intro */ } else if (!h.tame) tip(`🐎 A wild ${h.br.name}! Hold on while it bucks. Every second you stay on, it trusts you more.`);
  else { toast(`🐎 ${h.name} the ${h.br.name} is happy to see you.`); if (!h.bronco) G.myHorse = h; }
  SFX.neigh(); }
function dismount(push = 0) {
  const h = P.riding; if (!h) return; P.riding = null;
  if (h.tame && !G.story.whistleTip) { G.story.whistleTip = true; setTimeout(() => tip("🐎 Your horse waits here. Press R (or the 🐎 button) anytime to whistle it over!"), 800); }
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
  let tgt = h.speed || 0; const want = I.fwd > 0.2 ? (I.run ? h.br.gallop * (G.perks.spurs ? 1.15 : 1) * (G.perks.horseshoes ? 1.1 : 1) : h.br.trot) * Math.min(1, I.fwd * 1.2) : I.fwd < -0.2 ? -2.5 : 0;
  if (!h.tame) tgt = lerp(tgt, want * 0.6, Math.min(1, dt * 2)); else tgt = lerp(tgt, want, Math.min(1, dt * (want > tgt ? 1.6 : 3)));
  if (wet) tgt = Math.min(tgt, 3.5); if (G.rodeo) tgt = 0; h.speed = tgt;
  let dyaw = P.yaw - h.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); const turn = (Math.abs(I.fwd) > 0.2 ? 3.2 : 1.6) - Math.min(1.5, tgt * 0.08);
  if (Math.abs(I.fwd) > 0.2 && !G.rodeo && I.strafe) P.yaw -= I.strafe * 1.3 * dt; // A/D steers gently while moving: the view swings with the horse
  // turn rate eases in and out (no snapping left-right): aim at the view, slow down as you line up
  const kY = G.view === 1 ? 4 : 2.5; h.yawV = lerp(h.yawV || 0, clamp(dyaw * kY, -turn, turn), Math.min(1, dt * kY * 4)); // first person: the head keeps up with your view // critically damped: settles without wobbling
  h.yaw += h.yawV * dt + I.strafe * -1.6 * dt * (Math.abs(I.fwd) < 0.2 && !G.rodeo ? 1 : 0);
  if (!h.tame) h.yaw += Math.sin(G.clock * 3.1) * dt * 0.8; // a wild one doesn't go quite where you want
  const fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw);
  h.vel.x = fx * tgt; h.vel.z = fz * tgt;
  if (wet) h.vel.y = Math.min(3, h.vel.y + 18 * dt); else h.vel.y -= GRAV * dt;
  if (I.jump && h.onGround && !wet && !G.rodeo) { h.vel.y = h.br.jump + (G.perks.spurs ? 1.5 : 0) + (G.perks.horseshoes ? 1.2 : 0); h.breed === "burro" ? SFX.bray() : SFX.neigh(); }
  // the horse's head sticks out in front of its body box: stop at walls instead of poking the head through them
  if (tgt > 0) for (const f of [0.9, 1.35]) { const bx = Math.floor(h.pos.x + fx * f), bz = Math.floor(h.pos.z + fz * f);
    if ((f < 1 && SOLID[get(bx, Math.floor(h.pos.y + 1.4), bz)]) || SOLID[get(bx, Math.floor(h.pos.y + 2.0), bz)]) { h.vel.x = h.vel.z = 0; h.speed = 0; P.speed = 0; break; } }
  moveEntity(h, dt, true);
  if (typeof propPush === "function") propPush(h, (h.hw || 0.5) + 0.2);
  if (h.hitWall && h.onGround && tgt > 2) h.vel.y = 8; // hop small obstacles
  P.pos.copy(h.pos); P.vel.copy(h.vel); P.speed = Math.abs(tgt);
  // hooves and bobbing
  const sp = Math.abs(tgt); h.bob = (h.gaitBob || 0) + (!h.tame ? Math.abs(Math.sin(G.clock * 9)) * 0.25 : 0); // gaitBob: from horseGait()
  if (sp > 9 && h.onGround && Math.random() < dt * 16) { const bx = h.pos.x + Math.sin(h.yaw) * 1.1 + (Math.random() - 0.5) * 0.8, bz = h.pos.z + Math.cos(h.yaw) * 1.1 + (Math.random() - 0.5) * 0.8; burst(bx, h.pos.y + 0.15, bz, [190, 120, 86], 3, 1.2, 0.8); } // hoof dust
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
  if (d > 70) horseArrive(h, 30); // far away: it arrives from just out of sight behind you
  h.callT = 20; h.callBest = 1e9; h.stuckT = 0; setTimeout(SFX.neigh, 500); toast(`🎶 ${h.name} heard you and is on the way!`); }
// put a called horse on open ground r blocks behind you (never on a roof or inside a wall)
function horseArrive(h, r) {
  for (let i = 0; i < 40; i++) {
    const rr = Math.max(3, r - Math.floor(i / 8) * 3), a = P.yaw + ((i % 8) - 3.5) * 0.35, x = clamp(P.pos.x + Math.sin(a) * rr, 2, WX - 2), z = clamp(P.pos.z + Math.cos(a) * rr, 2, WZ - 2), y = surfaceY(Math.floor(x), Math.floor(z));
    if (Math.abs(y - P.pos.y) <= 2.5 && !get(Math.floor(x), y + 1, Math.floor(z)) && !get(Math.floor(x), y + 2, Math.floor(z))) { h.pos.set(x, y, z); h.vel.set(0, 0, 0); return true; } }
  h.pos.set(P.pos.x + Math.sin(P.yaw) * 2, P.pos.y, P.pos.z + Math.cos(P.yaw) * 2); h.vel.set(0, 0, 0); return false; }
// called from the animal AI for an unridden horse that was whistled for
function horseComeToPlayer(h, dt) {
  const dx = P.pos.x - h.pos.x, dz = P.pos.z - h.pos.z, d = Math.hypot(dx, dz);
  if (d < 3) { h.callT = 0; h.walk = 0; h.home = [h.pos.x, h.pos.z]; return; }
  // stuck behind a house, fence or cliff (no progress for 2 s)? it trots round out of sight and appears behind you
  if (d < h.callBest - 1) { h.callBest = d; h.stuckT = 0; } else if ((h.stuckT += dt) > 2) { horseArrive(h, Math.min(14, d)); h.callBest = 1e9; h.stuckT = 0; }
  h.yaw = Math.atan2(-dx, -dz); h.walk = d > 12 ? 12 : 5; h.callT -= dt; }
