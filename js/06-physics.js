// ============================================================================
// 06-physics.js — voxel collision (axis-by-axis, like Sakura's moveEntity), block raycast,
// the walking player, mining and building, and the "one smart button" action logic.
// ============================================================================
"use strict";
const GRAV = 28, JUMP = 9.2;
const P = G.player = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), hw: 0.3, h: 1.75, yaw: 0, pitch: -0.1,
  onGround: false, riding: null, hp: 10, maxHp: 10, spawn: null, stepT: 0, inWater: false };

// ---------- Collision ----------
function solidAt(x, y, z) { return SOLID[get(x, y, z)] === 1; }
function boxHits(px, py, pz, hw, h) {
  const x0 = Math.floor(px - hw), x1 = Math.floor(px + hw), y0 = Math.floor(py), y1 = Math.floor(py + h - 1e-3), z0 = Math.floor(pz - hw), z1 = Math.floor(pz + hw);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) if (solidAt(x, y, z)) return true;
  return false; }
// moves an entity { pos, vel, hw, h } through the blocks. stepUp: climb 1-block ledges automatically (horses, animals).
function moveEntity(e, dt, stepUp = false) {
  e.onGround = false; e.hitWall = false;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(e.vel.x), Math.abs(e.vel.y), Math.abs(e.vel.z)) * dt / 0.4)), d = dt / steps, p = e.pos;
  for (let s = 0; s < steps; s++) {
    let ny = p.y + e.vel.y * d;
    if (boxHits(p.x, ny, p.z, e.hw, e.h)) { if (e.vel.y < 0) { p.y = Math.floor(ny) + 1; e.onGround = true; if (boxHits(p.x, p.y, p.z, e.hw, e.h)) p.y = Math.floor(ny) + 1; } else p.y = Math.floor(ny + e.h) - e.h - 1e-3; e.vel.y = 0; }
    else p.y = ny;
    for (const ax of ["x", "z"]) { const v = e.vel[ax]; if (!v) continue; const old = p[ax]; p[ax] += v * d;
      if (boxHits(p.x, p.y, p.z, e.hw, e.h)) {
        if (stepUp && (e.onGround || e.wasGround) && !boxHits(p.x, p.y + 1.05, p.z, e.hw, e.h)) { p.y += 1.05; e.stepped = 0.15; continue; }
        p[ax] = old; e.vel[ax] = 0; e.hitWall = true; } }
  }
  e.wasGround = e.onGround;
  p.x = clamp(p.x, 1, WX - 1); p.z = clamp(p.z, 1, WZ - 1);
  if (p.y < -5) { p.y = surfaceY(Math.floor(p.x), Math.floor(p.z)) + 0.5; e.vel.set(0, 0, 0); }
}
function liquidAt(x, y, z) { return LIQUID[get(Math.floor(x), Math.floor(y), Math.floor(z))]; }

// ---------- Raycast through blocks (DDA) ----------
function raycastBlock(o, d, max) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const tdx = sx ? Math.abs(1 / d.x) : Infinity, tdy = sy ? Math.abs(1 / d.y) : Infinity, tdz = sz ? Math.abs(1 / d.z) : Infinity;
  let tx = sx > 0 ? (x + 1 - o.x) * tdx : sx < 0 ? (o.x - x) * tdx : Infinity;
  let ty = sy > 0 ? (y + 1 - o.y) * tdy : sy < 0 ? (o.y - y) * tdy : Infinity;
  let tz = sz > 0 ? (z + 1 - o.z) * tdz : sz < 0 ? (o.z - z) * tdz : Infinity;
  let n = [0, 0, 0], t = 0;
  while (t <= max) {
    const b = get(x, y, z);
    if (b && !LIQUID[b]) return { x, y, z, n, t, b };
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; n = [-sx, 0, 0]; }
    else if (ty < tz) { y += sy; t = ty; ty += tdy; n = [0, -sy, 0]; }
    else { z += sz; t = tz; tz += tdz; n = [0, 0, -sz]; }
  }
  return null; }
// ray vs axis-aligned box: distance or null
function rayBox(o, d, mn, mx) {
  let t0 = 0, t1 = 1e9; const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z];
  for (let a = 0; a < 3; a++) { if (Math.abs(D[a]) < 1e-9) { if (O[a] < mn[a] || O[a] > mx[a]) return null; continue; }
    let ta = (mn[a] - O[a]) / D[a], tb = (mx[a] - O[a]) / D[a]; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return null; }
  return t0; }

// ---------- Where the player is looking ----------
function lookDir() { const cp = Math.cos(P.pitch); return new THREE.Vector3(-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp); }
function eyePos() { return new THREE.Vector3(P.pos.x, P.pos.y + (P.riding ? (P.riding.br ? P.riding.br.eye : 2.55) : 1.6), P.pos.z); }
// the ray used for aiming starts at the camera (works in 1st and 3rd person) but only counts things in front of the player
function aimRay() { const o = G.camera.position.clone(), d = new THREE.Vector3(); if (G.tapDir) d.copy(G.tapDir); else G.camera.getWorldDirection(d);
  const skip = G.view === 3 ? Math.max(0, o.distanceTo(eyePos()) - 0.3) : 0; return { o, d, skip }; }
function targetBlock(reach = 6) { const { o, d, skip } = aimRay(); const h = raycastBlock(o, d, reach + skip); return h && h.t >= skip - 0.5 ? h : null; }
function targetEntity(reach = 5) { // nearest horse / animal under the crosshair
  const { o, d, skip } = aimRay(), tp = G.view === 3 && !G.tapDir, close = reach <= 6; let best = null, bt = reach + (tp && close ? 2 : 0) + skip;
  for (const e of G.entities) { if (e === P.riding || e.gone) continue; const hw = e.hw + (tp ? 0.45 : 0.15), top = tp ? 0.3 : 0;
    const t = rayBox(o, d, [e.pos.x - hw, e.pos.y - top, e.pos.z - hw], [e.pos.x + hw, e.pos.y + e.h + top, e.pos.z + hw]); if (t !== null && t < bt && t >= skip - 1) { bt = t; best = e; } }
  if (best) return { e: best, t: bt - skip };
  if (!tp || !close) return null;
  // third person helping hand: nothing exactly under the cross, so take the nearest one just in front of the hero
  let bd = 4.5; for (const e of G.entities) { if (e === P.riding || e.gone || Math.abs(e.pos.y - P.pos.y) > 3) continue;
    const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, dist = Math.hypot(dx, dz) - e.hw; if (dist >= bd) continue;
    const ang = Math.atan2(-dx, -dz) - P.yaw; if (Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))) < 0.6) { bd = dist; best = e; } }
  return best ? { e: best, t: bd } : null; }

// ---------- Walking ----------
function updatePlayer(dt) {
  const I = G.input;
  if (P.riding) return updateRiding(dt); // 07-horses.js
  const wet = liquidAt(P.pos.x, P.pos.y + 0.4, P.pos.z); P.inWater = !!wet;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  let wx = fx * I.fwd + rx * I.strafe, wz = fz * I.fwd + rz * I.strafe; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
  const speed = wet ? 3 : I.run ? 7.6 : 4.6, acc = P.onGround ? 14 : wet ? 6 : 4;
  P.vel.x += (wx * speed - P.vel.x) * Math.min(1, dt * acc); P.vel.z += (wz * speed - P.vel.z) * Math.min(1, dt * acc);
  if ((wet || P.riding) && P.gliding) closeGlider();
  if (wet) { P.vel.y = Math.max(-3, P.vel.y - 9 * dt); if (I.jump) P.vel.y = Math.min(4, P.vel.y + 22 * dt); }
  else if ([P.pos.y - 1.2, P.pos.y - 0.2, P.pos.y + 0.5].some(yy => get(Math.floor(P.pos.x), Math.floor(yy), Math.floor(P.pos.z)) === B.LADDER)) P.vel.y = I.jump || I.fwd > 0.2 ? 3.2 : Math.max(P.vel.y - GRAV * dt, -2);
  else if (!(typeof gliderTick === "function" && gliderTick(dt, I, fx, fz, rx, rz))) { P.vel.y -= GRAV * dt; if (I.jump && P.onGround) { P.vel.y = JUMP; } }
  // little auto-jump for touch and controller players walking into a 1-block step
  const before = P.pos.clone();
  moveEntity(P, dt, false);
  if (typeof propPush === "function") propPush(P, P.hw || 0.3);
  if (P.hitWall && P.onGround && wl > 0.3 && G.autoJump && !solidAt(Math.floor(P.pos.x + wx * 0.6), Math.floor(P.pos.y + 1.2), Math.floor(P.pos.z + wz * 0.6))) P.vel.y = JUMP;
  // the colourful hot springs are scalding: stay on the boardwalk!
  if (get(Math.floor(P.pos.x), Math.floor(P.pos.y), Math.floor(P.pos.z)) === B.HOTSPRING || get(Math.floor(P.pos.x), Math.floor(P.pos.y - 0.5), Math.floor(P.pos.z)) === B.HOTSPRING) {
    P.pos.copy(before); P.vel.set(-wx * 4, 5, -wz * 4); tip("♨️ Too hot! Yellowstone's springs are scalding. Stay on the boardwalk."); }
  // footsteps
  const sp = Math.hypot(P.vel.x, P.vel.z); if (P.onGround && sp > 1) { P.stepT -= dt * sp; if (P.stepT <= 0) { P.stepT = 2.2; SFX.step(); } }
  P.walkPhase = (P.walkPhase || 0) + dt * sp * 1.6; P.speed = sp; P.jumpHeld = !!I.jump;
}

// ---------- Mining & building ----------
G.mine = null; // { x, y, z, t, need }
function hardness(b) { const it = heldItem(); const h = BLOCK[b].hard; return it === "pick" ? h / (G.perks.steelpick ? 6 : 3) : h; } // the forged steel pickaxe is twice as fast
function breakBlock(x, y, z) {
  const b = get(x, y, z); if (!b) return;
  if ((b === B.COAL_ORE || b === B.TURQUOISE) && typeof trailDig === "function") trailDig();
  setBlock(x, y, z, 0); SFX.breakBlock(); burst(x + 0.5, y + 0.5, z + 0.5, TOPCOL[b], 10, 3);
  if (b === B.GOLD_ORE) { addGold(3, x, y, z); toast("✨ Gold nuggets! +3 gold"); }
  else if (b === B.SILVER_ORE) { addGold(2, x, y, z); addInv(B.SILVER_ORE, 1); toast("🥈 Silver! +2 gold, and a chunk of silver ore for the forge"); jobEvent("silver"); }
  else if (b === B.GOLD_GRAVEL) { addGold(1, x, y, z); addInv(B.GRAVEL, 1); toast("✨ A gold flake in the creek gravel! +1 gold"); }
  else if (b === B.FOSSIL) { G.fossils++; addItemInv("fossil", 1); toast("🦴 A fossil! Sell it at a Town Board, or keep digging."); jobEvent("fossil"); }
  else if (b === B.TURQUOISE) { addItemInv("turquoise", 1); toast("💎 Turquoise! The Pueblo peoples of New Mexico have treasured it for over 1,000 years."); }
  else if (b === B.COAL_ORE) { addInv(B.COAL_ORE, 1); }
  else if (b === B.AGAVE) { addItemInv("agave heart", 1); jobEvent("agave"); toast(G.items["agave heart"] === 1 ? "🌵 An agave heart (a piña)! Did you know? Agave isn't a cactus: it's related to asparagus. Roast it at a campfire." : "🌵 Agave heart! Roast it at a campfire."); }
  else if (b === B.PRICKLY_PEAR) { const n = 1 + (hash2(x, z, 5) < 0.4 ? 1 : 0); addItemInv("prickly pear fruit", n); toast(`🍐 ${n} prickly pear fruit! Careful of the spines. Boil them at a campfire into candy.`); }
  else { const drop = BLOCK[b].drop; if (drop) addInv(drop, 1); }
  // a block hanging in the air with nothing under it (waterfall water etc.) is left as is: no physics for blocks
}
function placeBlock(hit, id) {
  const x = hit.x + hit.n[0], y = hit.y + hit.n[1], z = hit.z + hit.n[2];
  if (y < 1 || y >= H) return false; const cur = get(x, y, z); if (cur && !LIQUID[cur] && cur !== B.SAGE && cur !== B.FLOWER) return false;
  // don't place a solid block inside the player or a horse
  if (SOLID[id]) { const hitsBox = (e) => x + 1 > e.pos.x - e.hw && x < e.pos.x + e.hw && z + 1 > e.pos.z - e.hw && z < e.pos.z + e.hw && y + 1 > e.pos.y && y < e.pos.y + e.h;
    if (hitsBox(P) || G.entities.some(e => !e.gone && hitsBox(e))) return false; }
  if ((G.inv[id] || 0) <= 0) { toast(`You're out of ${BLOCK[id].name}. Mine some, or buy more at a Town Board.`); return false; }
  setBlock(x, y, z, id === B.RAIL_X || id === B.RAIL_Z ? railFor(x, z) : id); G.inv[id]--; SFX.place(); refreshHotbar(); return true; }
function updateMining(dt) {
  if (!G.input.act || G.uiOpen) { G.mine = null; return; }
  const it = heldItem(); if (it !== "pick" && typeof it !== "number" && it !== null) { G.mine = null; return; }
  if (typeof it === "number" && G.actHeld < 0.25) return; // a quick click with a block places it; holding breaks
  const h = targetBlock(); if (!h) { G.mine = null; return; }
  if (h.b === B.CRACKED_BRICK) { tip("🧱 Cracked brick: too tough for a pickaxe... but a bit of cartoon TNT would crumble it."); G.mine = null; return; }
  if (!G.mine || G.mine.x !== h.x || G.mine.y !== h.y || G.mine.z !== h.z) G.mine = { x: h.x, y: h.y, z: h.z, t: 0, need: hardness(h.b) };
  const mw = magicWall(h.x, h.y, h.z, h.b);
  if (mw) { tip(`🏛️ ${mw.title} is a protected landmark: it can't be broken. ${mw.text}`); G.mine = null; return; }
  if (!isFinite(G.mine.need)) { tip(isRail(h.b) ? "🚂 The railroad tracks can't be broken: the train needs them!" : `${BLOCK[h.b].name} can't be broken.`); G.mine = null; return; }
  G.mine.t += dt; G.digT = (G.digT || 0) - dt; if (G.digT <= 0) { G.digT = 0.22; SFX.dig(); }
  if (G.mine.t >= G.mine.need) { breakBlock(h.x, h.y, h.z); G.mine = null; } }

// ---------- The one smart button (laptops & touch don't need a right click) ----------
// Called when the action button goes down. Things in front of you win over blocks.
function actionDown() {
  if (G.uiOpen || !G.started) return; G.actHeld = 0; G.actUsed = false;
  if (typeof finaleAction === "function" && finaleAction()) { G.actUsed = true; return; }
  if (typeof duelAction === "function" && duelAction()) { G.actUsed = true; return; }
  if (typeof trainAction === "function" && trainAction()) { G.actUsed = true; return; }
  if (typeof shopAction === "function" && shopAction()) { G.actUsed = true; return; }
  if (typeof barrelAction === "function" && barrelAction()) { G.actUsed = true; return; }
  const it = heldItem();
  if (it === "rifle") { G.actUsed = true; return shootRifle(); }   // 09-gadgets.js
  if (it === "lasso") { G.actUsed = true; return throwLasso(); }
  if (it === "camp") { G.actUsed = true; return campClick(); }
  if (it === "pan") { G.actUsed = true; return panClick(); }
  if (it === "revolver") { G.actUsed = true; return shootRevolver(); }
  if (it === "tnt") { G.actUsed = true; return useTNT(); }
  if (it === "smoke") { G.actUsed = true; return useSmoke(); }
  if (it === "shotgun") { G.actUsed = true; return shootShotgun(); }   // 09d-arsenal.js
  if (it === "bolas") { G.actUsed = true; return throwBolas(); }
  if (it === "sharps") { G.actUsed = true; return sharpsDown(); }      // fires on release (hold = scope)
  const te = targetEntity(5); if (te) { G.actUsed = true; return interactEntity(te.e); }
  const h = targetBlock(5.5); if (h && useBlock(h)) { G.actUsed = true; return; }
}
function actionUp() { // a short click with a block in hand places it
  if (typeof sharpsRelease === "function" && sharpsRelease()) { G.actUsed = false; return; }
  if (G.uiOpen) return; const it = heldItem();
  if (!G.actUsed && typeof it === "number" && G.actHeld < 0.25) { const h = targetBlock(); if (h) placeBlock(h, it); }
  G.actUsed = false; }
function secondaryAction() { // right click / ZL / ✋: use, or place
  if (G.uiOpen || !G.started) return;
  const te = targetEntity(5); if (te) return interactEntity(te.e);
  const h = targetBlock(); if (!h) return; if (useBlock(h)) return;
  const it = heldItem(); if (typeof it === "number") placeBlock(h, it); }
function useBlock(h) {
  if (h.b === B.VAULT_DOOR) { openDial(); return true; }
  const mw = typeof heldItem() !== "number" && magicWall(h.x, h.y, h.z, h.b);
  if (mw && (G.monT || 0) < G.clock) { G.monT = G.clock + 2; toast(`🏛️ ${mw.title}: ${mw.text}`); return true; }
  if (h.b === B.TOWN_BOARD) { openBoard(nearestBoard(h.x, h.z)); return true; }
  if (h.b === B.FORGE) { openForge(); return true; }
  if (typeof galleryUse === "function" && galleryUse(h)) return true;
  if (useSluice(h)) return true;
  const shp = SHOP_SPOTS.get(`${h.x},${h.y},${h.z}`); if (shp) { openShopCounter(shp, h); return true; }
  const sp = SALOON_SPOTS.get(`${h.x},${h.y},${h.z}`); if (sp === "bar") { openBar(h); return true; } if (sp === "piano") { playPiano(); return true; } if (sp === "rumors") { readRumors(); return true; }
  if (h.b === B.WANTED) { wantedPoster(); return true; }
  if (h.b === B.CAMPFIRE && cookAtFire()) return true;
  if (h.b === B.CAMPFIRE || h.b === B.CANVAS) { campClick(h); return true; }
  return false; }
