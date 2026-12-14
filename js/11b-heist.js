"use strict";
// 11b-heist.js — Act 2 "Under the Vault": Railroad Gap #1 (the Red Canyon rockslide), the heist kit
// (cartoon TNT, smoke bombs, the trick-shot six-shooter, Dead Eye), and the Tombstone Frontier Bank heist:
// Baron's guards with ?/! vision cones, three ways in (mine tunnel, skylight, TNT the cracked wall),
// a dial safe, then a Wanted posse to outride or hide from. Nobody gets hurt: guards and riders only catch you.

G.act2 = { gap1: false, rails: false, heistDone: false, vaultOpen: false, combo: null };
G.kit = { tnt: 0, smoke: 0, revolver: false };
G.heat = 0; G.deadEye = 0; G.deadEyeOn = false;
const HST = { loot: false, alarm: false, pendingT: 0, seenT: 0, guards: [], posse: [] };

// ---------- Railroad Gap #1: the Red Canyon rockslide (between Santa Fe and Tombstone) ----------
const GAP1 = { rails: [], bed: [] };
function buildRockslide() {
  const S = TRACK.samples; let i0 = 0, bd = 1e9;
  for (let i = 0; i < S.length; i++) { const d = Math.hypot(S[i].x - 232, S[i].z - 474); if (d < bd) { bd = d; i0 = i; } }
  const s0 = S[i0]; GAP1.x = s0.x; GAP1.z = s0.z; GAP1.y = s0.y;
  const seen = new Set();
  for (let i = i0 - 6; i <= i0 + 6; i++) { const s = S[(i + S.length) % S.length];
    for (let o = -2; o <= 2; o += 0.5) { const x = Math.floor(s.x - s.dz * o), z = Math.floor(s.z + s.dx * o), k = x + z * WX; if (seen.has(k)) continue; seen.add(k);
      const c = TRACK.cells.get(k); if (!c || c.kind < 1) continue; (c.kind === 2 ? GAP1.rails : GAP1.bed).push(c); } }
  const R = 9, cx = Math.floor(GAP1.x), cz = Math.floor(GAP1.z), Y = GAP1.y;
  info(cx + 6, Y + 2, cz + 6, "Red Canyon rockslide", "A rockslide buried the railroad! Mine or blast the boulders off the track, then lay rails in the gaps.");
  addFeature(cx - R, cz - R, cx + R, cz + R, ctx => { if (G.act2.gap1) return;                 // already cleared in this save: plain track (the player's own edits still apply)
    for (let x = cx - R; x <= cx + R; x++) for (let z = cz - R; z <= cz + R; z++) {
      const d = Math.hypot(x - cx, z - cz) + (hash2(x, z, 31) - 0.5) * 2.2; if (d > R) continue;
      const tc = TRACK.cells.get(x + z * WX), base = tc && tc.kind >= 1 ? tc.y : Math.max(Y, ctx.h(x, z));
      const top = Y + Math.round((R - d) * 0.55 + hash2(x, z, 32) * 1.5);
      for (let y = base; y <= top; y++) ctx.set(x, y, z, hash3(x, y, z, 33) < 0.25 ? B.SANDSTONE : B.REDROCK); }
    for (const c of GAP1.rails) ctx.set(c.x, c.y, c.z, B.REDROCK); }); }                        // the rails are buried (and broken)
function gapLeft() { let left = 0;
  for (const c of GAP1.rails) { const b = get(c.x, c.y, c.z); if (!isRail(b)) left++; if (SOLID[get(c.x, c.y + 1, c.z)] || SOLID[get(c.x, c.y + 2, c.z)]) left++; }
  for (const c of GAP1.bed) if (SOLID[get(c.x, c.y + 1, c.z)] || SOLID[get(c.x, c.y + 2, c.z)]) left++;
  return left; }
function checkGap1() {
  if (G.act2.gap1 || !GAP1.rails.length || Math.hypot(P.pos.x - GAP1.x, P.pos.z - GAP1.z) > 30) return;
  if (gapLeft() === 0) { G.act2.gap1 = true; SFX.trainWhistle(); celebrate(GAP1.x, GAP1.z, "The line's open!"); G.saveDirty = true;
    toast("🚂 Railroad Gap #1 repaired! The line between Santa Fe and Tombstone is open again."); storyEvent("gap1"); } }
function railFor(x, z) { const tc = TRACK.cells.get(x + z * WX); if (tc && tc.kind === 2) return B.TRACKBED; return Math.abs(Math.sin(P.yaw)) > Math.abs(Math.cos(P.yaw)) ? B.RAIL_X : B.RAIL_Z; }

// ---------- The heist kit (Tombstone Gunsmith, on the Town Board) ----------
const KIT = [
  { k: "revolver", icon: "🔫", name: "Trick-shot six-shooter", text: "Fires harmless trick shots! Pops hats off guards and posse riders (dizzy for 6 s). Unlocks Dead Eye: press X (or 🎯) to slow time.", cost: 15 },
  { k: "tnt", icon: "🧨", name: "Cartoon TNT ×3", text: "Blasts boulders and cracked brick. LOUD: guards will hear it!", cost: 8 },
  { k: "smoke", icon: "💨", name: "Smoke bombs ×3", text: "A thick cloud for 7 s. Guards and riders can't see through it.", cost: 6 },
];
function addTool(name) { if (!G.hotbar.includes(name)) { const at = Math.max(0, G.hotbar.findIndex(x => typeof x === "number")); G.hotbar.splice(at < 0 ? G.hotbar.length : at, 0, name); G.hotbar = G.hotbar.slice(0, 12); } refreshHotbar(); }
function kitHtml(town) {
  if (town !== "tombstone") return `<p class="small">🔫 The Gunsmith in Tombstone sells the heist kit: six-shooter, TNT and smoke bombs.</p>`;
  let h = `<h3>🔫 Gunsmith: heist kit</h3><p class="small">You have ${G.kit.tnt} TNT and ${G.kit.smoke} smoke bombs.</p>`;
  for (const it of KIT) { const owned = it.k === "revolver" && G.kit.revolver;
    h += `<div class="row ${owned ? "done" : ""}">${it.icon} <b>${it.name}</b> <span class="small">${it.text}</span> ${owned ? "✅" : `<button data-act="kit" data-k="${it.k}" ${G.gold < it.cost ? "disabled" : ""}>Buy: ${it.cost} gold</button>`}</div>`; }
  return h; }
function buyKit(k) { const it = KIT.find(i => i.k === k); if (!it || G.gold < it.cost || (k === "revolver" && G.kit.revolver)) return;
  G.gold -= it.cost; SFX.coin();
  if (k === "revolver") { G.kit.revolver = true; G.deadEye = 1; addTool("revolver"); tip("🔫 Six-shooter! Pop hats off guards. Press X (or 🎯) for Dead Eye slow motion."); }
  else { G.kit[k] += 3; addTool(k); }
  G.saveDirty = true; storyEvent("kit"); }

// ---------- Cartoon TNT ----------
const TNTS = [];
function useTNT() {
  if (G.kit.tnt <= 0) { tip("🧨 Out of TNT. The Tombstone Gunsmith sells more."); return; }
  const h = targetBlock(5); let x, y, z;
  if (h) { x = h.x + h.n[0]; y = h.y + h.n[1]; z = h.z + h.n[2]; }
  else { x = Math.floor(P.pos.x - Math.sin(P.yaw) * 1.5); z = Math.floor(P.pos.z - Math.cos(P.yaw) * 1.5); y = Math.floor(P.pos.y); }
  if (SOLID[get(x, y, z)]) return;
  while (y > 1 && !SOLID[get(x, y - 1, z)] && get(x, y - 1, z) !== B.LADDER) y--;
  const g = new THREE.Group(); for (let i = -1; i <= 1; i++) g.add(boxMesh(0.16, 0.5, 0.16, 0xc0392b, i * 0.17, 0.25, 0)); g.add(boxMesh(0.55, 0.08, 0.2, 0x3a2414, 0, 0.3, 0));
  const spark = boxMesh(0.08, 0.08, 0.08, 0xffe060, 0, 0.6, 0); g.add(spark); g.position.set(x + 0.5, y, z + 0.5); G.scene.add(g);
  TNTS.push({ x: x + 0.5, y, z: z + 0.5, t: 2.6, g, spark }); G.kit.tnt--; refreshHotbar(); SFX.fire(); tip("🧨 Fuse lit! Run!"); G.saveDirty = true; }
function explode(x, y, z) {
  const r = 2.6;
  for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++) { if (dx * dx + dy * dy + dz * dz > r * r) continue;
    const bx = Math.floor(x) + dx, by = Math.floor(y) + dy, bz = Math.floor(z) + dz, b = get(bx, by, bz);
    if (!b || LIQUID[b] || b === B.BEDROCK || isRail(b) || b === B.VAULT_STEEL || b === B.VAULT_DOOR || b === B.TOWN_BOARD) continue;
    if (BLOCK[b].hard === Infinity && b !== B.CRACKED_BRICK) continue;
    const m = monumentAt(bx, by, bz); if (m && !m.allow.has(b)) continue;
    setBlock(bx, by, bz, 0); }
  burst(x, y + 0.5, z, [255, 160, 60], 50, 7, 2); burst(x, y + 0.5, z, [110, 100, 90], 40, 5, 1);
  noiseBurst(0.8, 0.4, 160); tone("sine", 90, 30, 0.6, 0.2); SFX.poof();
  if (Math.hypot(P.pos.x - x, P.pos.y - y, P.pos.z - z) < 3) hurtPlayer(2, { pos: new THREE.Vector3(x, y, z) }, "Too close to the TNT! Light it and run.");
  for (const e of [...HST.guards, ...HST.posse]) if (!e.gone && Math.hypot(e.pos.x - x, e.pos.z - z) < 3.5) e.dizzyT = 5;
  heistNoise(x, z, 20, 1.2); if (typeof finaleBlast === "function") finaleBlast(x, y, z); }

// ---------- Smoke bombs ----------
const SMOKES = [];
function useSmoke() {
  if (G.kit.smoke <= 0) { tip("💨 Out of smoke bombs. The Tombstone Gunsmith sells more."); return; }
  const h = targetBlock(12); let x, y, z;
  if (h) { x = h.x + h.n[0] + 0.5; y = h.y + h.n[1]; z = h.z + h.n[2] + 0.5; }
  else { x = P.pos.x - Math.sin(P.yaw) * 8; z = P.pos.z - Math.cos(P.yaw) * 8; y = surfaceY(Math.floor(x), Math.floor(z)); }
  const puffs = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ color: 0xb8b4ae, transparent: true, opacity: 0.6, depthWrite: false }));
    m.userData.o = [(Math.random() - 0.5) * 3.4, Math.random() * 2.2, (Math.random() - 0.5) * 3.4]; G.scene.add(m); puffs.push(m); }
  SMOKES.push({ x, y, z, t: 7, puffs }); G.kit.smoke--; refreshHotbar(); noiseBurst(0.6, 0.12, 500); G.saveDirty = true; }
function inSmoke(x, y, z) { for (const s of SMOKES) if (s.t > 0 && Math.hypot(x - s.x, (y - s.y - 1) * 0.8, z - s.z) < 3) return true; return false; }
function updateSmoke(dt) {
  for (let i = SMOKES.length - 1; i >= 0; i--) { const s = SMOKES[i]; s.t -= dt; const grow = Math.min(1, (7 - s.t) * 2), fade = Math.min(1, s.t / 1.5);
    for (const m of s.puffs) { const o = m.userData.o; m.position.set(s.x + o[0], s.y + 0.6 + o[1] + (7 - s.t) * 0.08, s.z + o[2]); m.scale.setScalar(0.5 + grow * 1.1); m.material.opacity = 0.6 * fade; }
    if (s.t <= 0) { s.puffs.forEach(m => { G.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); SMOKES.splice(i, 1); } }
  for (let i = TNTS.length - 1; i >= 0; i--) { const b = TNTS[i]; b.t -= dt; b.spark.visible = Math.sin(G.clock * 30) > 0; if (Math.random() < dt * 12) burst(b.x, b.y + 0.65, b.z, [255, 220, 80], 1, 1);
    if (b.t <= 0) { G.scene.remove(b.g); TNTS.splice(i, 1); explode(b.x, b.y, b.z); } } }

// ---------- The trick-shot six-shooter & Dead Eye ----------
let revT = 0;
function shootRevolver() {
  if (revT > 0) return; revT = revDelay() * (G.kit.dual ? 0.5 : 1); G.revShooting = true; SFX.revolver();
  const te = targetEntity(45); gunFire("revolver", te && te.e);
  if (galleryShot()) return;
  heistNoise(P.pos.x, P.pos.z, 6, 0.3);
  if (!te) return; const e = te.e; if (e.kind !== "folk" || e.role === "gang") if (e.kind !== "lookout" && e.kind !== "hostage") hitMarker();
  if (e.kind === "baron") return baronShot(e);
  if (e.kind === "outlaw") return shopPop(e);
  if (e.kind === "lookout") { tip("🙅 Leave the lookout be! Your trick shots are for outlaws' hats."); return; }
  if (e.kind === "guard" || e.kind === "posse") return trickShot(e);
  if (e.kind === "boss") return e.role === "crony" ? ranchLasso(e) : ranchShot(e);
  if (e.kind === "folk" && e.role === "gang") return shooGang(e);
  tip(e.kind === "folk" ? "🙅 Never aim at friendly folks!" : "🍾 The six-shooter is only for trick shots on hats, not animals."); }
function trickShot(e) {
  if (e.dizzyT > 0) return; tossHat(e.pos.x, e.pos.y + (e.kind === "posse" ? 3 : 2), e.pos.z, 0x18181c); e.dizzyT = 6; SFX.twang(); hatMark();
  G.deadEye = Math.min(1, G.deadEye + 0.15); if (e.kind === "posse") e.beaten = true; say(e, e.kind === "posse" ? "My hat! That's it, I'm ridin' home!" : "Huh?! My HAT!", 1.5); }
function toggleDeadEye() {
  if (!G.kit.revolver) { tip("🎯 Dead Eye comes with the trick-shot six-shooter (Tombstone Gunsmith)."); return; }
  if (G.rodeo) return; if (QD && QD.phase !== "draw") { tip("🎯 In a duel, Dead Eye only works after the DRAW! bell."); return; }
  if (!G.deadEyeOn && G.deadEye < 0.15) { tip("🎯 Dead Eye is still recharging. Trick shots fill it faster."); return; }
  G.deadEyeOn = !G.deadEyeOn; tone("sine", G.deadEyeOn ? 300 : 600, G.deadEyeOn ? 120 : 900, 0.3, 0.08); }
function updateDeadEye(dt) { revT -= dt; hatSlowTick(dt);
  if (G.deadEyeOn) { G.deadEye -= dt * 0.3; if (G.deadEye <= 0) { G.deadEye = 0; G.deadEyeOn = false; } } else if (G.kit.revolver) G.deadEye = Math.min(1, G.deadEye + dt * deadEyeRate());
  const el = $("deadeye"); if (el) el.style.display = G.deadEyeOn ? "block" : "none"; }
function worldDt(dt) { return dt * (G.deadEyeOn ? 0.35 : G.hatSlowT > 0 ? 0.3 : 1); } // Dead Eye, or the short slow-mo after a clean hat-shot

// ---------- The Frontier Bank: geometry helpers ----------
function bankT() { return TOWNS.find(t => t.key === "tombstone"); }
function inVault(p) { const t = bankT(); return p.x >= t.cx - 34 && p.x < t.cx - 29 && p.z >= t.cz + 17 && p.z < t.cz + 21 && p.y >= t.L + 0.5 && p.y < t.L + 4; }
function restricted(p) { const t = bankT(), x = p.x - t.cx, z = p.z - t.cz, y = p.y - t.L;
  if (x >= -36 && x < -21 && z >= 15 && z < 22 && y >= 0.5 && y < 6) return true;                                        // behind the teller cage, and the vault
  if (x >= -37 && x < -21 && z >= 10 && z < 23 && y >= 6) return true;                                                   // the roof
  return x >= -38 && x < -20 && z >= 22.5 && z < 27 && y > -1; }                                                         // the back alley
const GUARD_PATHS = t => [
  { y: t.L + 1, pts: [[t.cx - 34.5, t.cz + 15.5], [t.cx - 23.5, t.cz + 15.5]] },
  { y: null, pts: [[t.cx - 38.5, t.cz + 24.5], [t.cx - 19.5, t.cz + 24.5]] },
  { y: t.L + 7, pts: [[t.cx - 34.5, t.cz + 11.5], [t.cx - 23.5, t.cz + 11.5], [t.cx - 23.5, t.cz + 20.5], [t.cx - 34.5, t.cz + 20.5]] },
];
const MARKS = {};
function markSprite(ch, col) { if (!MARKS[ch]) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    g.font = "bold 54px Georgia"; g.textAlign = "center"; g.lineWidth = 6; g.strokeStyle = "#2a1408"; g.strokeText(ch, 32, 52); g.fillStyle = col; g.fillText(ch, 32, 52);
    MARKS[ch] = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }); }
  const s = new THREE.Sprite(MARKS[ch]); s.scale.set(0.7, 0.7, 1); return s; }
const CONE_R = 8, CONE_HALF = 0.6;
function makeGuard(i, path) {
  const o = outfit({ shirt: 0x2a3048, vest: 0x1a1a22, pants: 0x22222a, hat: 0x18181c, band: 0xd9b44a, bandana: 0x8a1a1a, boots: 0x141414, angry: true }, 900 + i);
  const g = personMesh(o), [x, z] = path.pts[0], y = path.y ?? surfaceY(Math.floor(x), Math.floor(z));
  const cone = new THREE.Mesh(new THREE.CircleGeometry(CONE_R, 20, Math.PI / 2 - CONE_HALF, CONE_HALF * 2), new THREE.MeshBasicMaterial({ color: 0xffe060, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  cone.rotation.x = -Math.PI / 2; cone.position.y = 0.08; g.add(cone);
  const e = { kind: "guard", pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), yaw: 0, hw: 0.35, h: 1.8, mesh: { g }, path, pi: 0, dir: 1, wait: 1, sus: 0, state: "patrol", dizzyT: 0, tiedT: 0, lostT: 9, cone, bubbleY: 2.3 };
  g.position.copy(e.pos); G.scene.add(g); G.entities.push(e); return e; }
function clearLine(ax, ay, az, bx, by, bz) { const d = Math.hypot(bx - ax, by - ay, bz - az), n = Math.ceil(d / 0.25);
  for (let i = 1; i < n; i++) { const k = i / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k, z = az + (bz - az) * k; if (OPAQUE[get(Math.floor(x), Math.floor(y), Math.floor(z))] || inSmoke(x, y, z)) return false; }
  return true; }
function guardSees(g) {
  if (g.dizzyT > 0 || g.tiedT > 0 || inSmoke(g.pos.x, g.pos.y + 1.5, g.pos.z) || !restricted(P.pos)) return 0;
  const dx = P.pos.x - g.pos.x, dz = P.pos.z - g.pos.z, d = Math.hypot(dx, dz), R = G.night ? 6.5 : CONE_R; if (d > R || Math.abs(P.pos.y - g.pos.y) > 4) return 0;
  if (d > 1.2 && (dx * -Math.sin(g.yaw) + dz * -Math.cos(g.yaw)) / d < Math.cos(CONE_HALF)) return 0;
  return clearLine(g.pos.x, g.pos.y + 1.5, g.pos.z, P.pos.x, P.pos.y + 1.4, P.pos.z) ? 1 - d / R : 0; }
function guardStep(g, tx, tz, sp, dt) { const a = Math.atan2(-(tx - g.pos.x), -(tz - g.pos.z)), dd = Math.hypot(tx - g.pos.x, tz - g.pos.z); g.yaw = a; if (dd < 0.15) return true;
  const st = Math.min(dd, sp * dt), nx = g.pos.x - Math.sin(a) * st, nz = g.pos.z - Math.cos(a) * st, fy = Math.floor(g.pos.y + 0.2);
  if (SOLID[get(Math.floor(nx), fy, Math.floor(nz))] || SOLID[get(Math.floor(nx), fy + 1, Math.floor(nz))]) return true;
  g.pos.x = nx; g.pos.z = nz; if (g.path.y == null) g.pos.y = surfaceY(Math.floor(nx), Math.floor(nz)); g.walk = true; return false; }
function setMark(e, ch, col) { if (e.markCh === ch) return; if (e.mark) e.mesh.g.remove(e.mark); e.mark = ch ? markSprite(ch, col) : null; e.markCh = ch; if (e.mark) { e.mark.position.y = 2.55; e.mesh.g.add(e.mark); } }
function heistNoise(x, z, r, amt) { for (const g of HST.guards) { if (g.gone || g.tiedT > 0 || Math.hypot(g.pos.x - x, g.pos.z - z) > r) continue;
  g.sus = Math.max(g.sus, amt); g.last = new THREE.Vector3(x, g.pos.y, z); if (amt >= 1) raiseAlarm(); } }
function raiseAlarm() {
  for (const g of HST.guards) if (!g.gone && g.tiedT <= 0 && g.state !== "alert") { g.state = "alert"; g.sus = Math.max(g.sus, 1); g.haltT = 0.8; say(g, "HALT! Stop right there!", 1.2); }
  if (HST.alarm) return; HST.alarm = true; bell(880, 0, 0.1); bell(880, 0.35, 0.1); bell(880, 0.7, 0.1); whistleNote(1400, 0, 0.6, 0.08);
  if (DIAL.open) closeDial(); toast("🔔 ALARM! The Baron's guards spotted you! A posse is saddling up: outride them, or hide (smoke, a hay bale, a cave or a canyon)!");
  setHeat(Math.max(G.heat, 2)); }
function updateGuard(g, dt) {
  const u = g.mesh.g.userData; g.walk = false;
  if (g.tiedT > 0) { g.tiedT -= dt; g.mesh.g.position.y = g.pos.y + Math.abs(Math.sin(G.clock * 6)) * 0.3; g.cone.visible = false; setMark(g, "🪢", "#fff"); if (g.tiedT <= 0) { g.sus = 0.5; g.state = "sus"; } return; }
  if (g.dizzyT > 0) { g.dizzyT -= dt; g.yaw += dt * 4; g.cone.visible = false; setMark(g, "★", "#ffe060"); g.mesh.g.rotation.y = g.yaw; g.mesh.g.position.copy(g.pos); return; }
  g.cone.visible = true;
  if (inSmoke(g.pos.x, g.pos.y + 1.5, g.pos.z) && !g.bubble) say(g, "*cough cough* I can't see!", 1.5);
  const seen = guardSees(g), d = Math.hypot(P.pos.x - g.pos.x, P.pos.z - g.pos.z);
  if (seen > 0) { g.sus = Math.min(1.2, g.sus + dt * (0.8 + 2.4 * seen) * (P.riding ? 1.5 : 1)); g.last = P.pos.clone(); g.lostT = 0; } else { g.sus = Math.max(0, g.sus - dt * 0.25); g.lostT += dt; }
  if (g.state !== "alert") { if (g.sus >= 1) raiseAlarm(); else if (g.sus > 0.35) { if (g.state !== "sus") { g.state = "sus"; say(g, "Hm? Who's there?", 1.5); } } else if (g.state === "sus" && g.sus < 0.15) g.state = "patrol"; }
  if (g.state === "patrol") { const [tx, tz] = g.path.pts[g.pi];
    if (g.wait > 0) g.wait -= dt; else if (guardStep(g, tx, tz, 1.6, dt)) { g.wait = 1.4; const n = g.path.pts.length;
      if (n === 2) { g.pi += g.dir; if (g.pi >= n || g.pi < 0) { g.dir = -g.dir; g.pi += g.dir * 2; } } else g.pi = (g.pi + 1) % n; } }
  else if (g.state === "sus") { if (g.last && Math.hypot(g.last.x - g.pos.x, g.last.z - g.pos.z) > 1.5) guardStep(g, g.last.x, g.last.z, 1.1, dt); else if (g.last) g.yaw = Math.atan2(-(g.last.x - g.pos.x), -(g.last.z - g.pos.z)); }
  else if (g.state === "alert") { const tgt = seen > 0 ? P.pos : g.last;
    if (g.haltT > 0) { g.haltT -= dt; if (tgt) g.yaw = Math.atan2(-(tgt.x - g.pos.x), -(tgt.z - g.pos.z)); } else if (tgt && g.lostT < 3) guardStep(g, tgt.x, tgt.z, 4, dt);
    if (d < 1.1 && Math.abs(P.pos.y - g.pos.y) < 1.5) return caught("A guard grabbed you!");
    if (g.lostT > 8) { g.state = "sus"; g.sus = 0.5; } }
  setMark(g, g.state === "alert" ? "!" : g.state === "sus" ? "?" : null, g.state === "alert" ? "#ff4030" : "#ffd040");
  g.cone.material.color.setHex(g.state === "alert" ? 0xff3020 : g.state === "sus" ? 0xffa030 : 0xffe060); g.cone.material.opacity = g.state === "patrol" ? 0.18 : 0.3;
  g.mesh.g.position.copy(g.pos); g.mesh.g.rotation.y = g.yaw; legSwing(u, g.walk ? Math.sin(G.clock * 8) * 0.6 : 0); tickBubble(g, dt); }
function lassoGuard(e) {
  if (e.kind === "posse") { burst(e.pos.x, e.pos.y + 2, e.pos.z, [200, 170, 120], 14, 3); SFX.rope(); toast("🪢 You roped a rider right out of the saddle! He'll be untangling that for a while."); removeEntity(e); HST.posse = HST.posse.filter(p => p !== e); return; }
  e.tiedT = 20; e.state = "patrol"; e.sus = 0; SFX.rope(); say(e, "Hey! Untie me!", 2); toast("🪢 Guard tied up for 20 seconds!"); }

// ---------- Wanted heat & the posse ----------
function setHeat(n) { G.heat = clamp(n, 0, 3); HST.seenT = 0; const t = bankT();
  while (HST.posse.length < G.heat) { const a = Math.random() * 6.28, far = Math.hypot(P.pos.x - t.cx, P.pos.z - t.cz) > 110;
    const x = far ? P.pos.x + Math.sin(a) * 55 : t.cx - 32 + Math.sin(a) * 4, z = far ? P.pos.z + Math.cos(a) * 55 : t.cz - 12 + Math.cos(a) * 4;
    const o = outfit({ shirt: 0x6a5a3a, vest: 0x3a2a1a, hat: 0x5a3a1a, bandana: 0x2a2a2a }, 950 + HST.posse.length), m = riderMesh(o, 1 + HST.posse.length % 3);
    m.person.userData.body.add(boxMesh(0.3, 0.3, 0.06, 0xe8c040, 0, 0.5, -0.24));                                      // a tin star
    const e = { kind: "posse", pos: new THREE.Vector3(clamp(x, 4, WX - 4), 0, clamp(z, 4, WZ - 4)), vel: new THREE.Vector3(), yaw: 0, hw: 0.55, h: 2.6, mesh: { g: m.g }, legs: m.legs, horse: m.horse, person: m.person, dizzyT: 0, last: P.pos.clone(), bubbleY: 3.4 };
    e.pos.y = surfaceY(Math.floor(e.pos.x), Math.floor(e.pos.z)); m.g.position.copy(e.pos); G.scene.add(m.g); G.entities.push(e); HST.posse.push(e); SFX.neigh(); }
  refreshWanted(); }
function playerHidden() {
  if (restricted(P.pos) || inVault(P.pos)) return false;
  if (inSmoke(P.pos.x, P.pos.y + 1, P.pos.z)) return true;
  if (!P.riding && findNear(P.pos, 1, b => b === B.HAY)) return true;                                                // crouched behind a hay bale
  const x = Math.floor(P.pos.x), z = Math.floor(P.pos.z); for (let y = Math.floor(P.pos.y) + 2; y < P.pos.y + 14 && y < H; y++) if (OPAQUE[get(x, y, z)]) return true; // a cave, overhang or roof
  return false; }
function updatePosse(dt) {
  for (const e of HST.posse) { if (e.gone) continue; const d = Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z);
    if (e.dizzyT > 0) { e.dizzyT -= dt; e.yaw += dt * 3; if (e.dizzyT <= 0 && e.beaten) { burst(e.pos.x, e.pos.y + 1.5, e.pos.z, [200, 160, 110], 16, 4, 1); SFX.poof(); removeEntity(e); continue; } } // hatless riders head home
    else { const sees = d < 7 || (d < 45 && !playerHidden()); if (sees) { e.last = P.pos.clone(); HST.seenT = 0; }
      let tx = e.last.x, tz = e.last.z; if (!sees && Math.hypot(tx - e.pos.x, tz - e.pos.z) < 2) { e.last.x += (Math.random() - 0.5) * 16; e.last.z += (Math.random() - 0.5) * 16; }
      const a = Math.atan2(-(tx - e.pos.x), -(tz - e.pos.z)); let dy = a - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += clamp(dy, -3 * dt, 3 * dt);
      const sp = (sees ? 8.5 + G.heat * 1.2 : 6) * (liquidAt(e.pos.x, e.pos.y + 0.5, e.pos.z) ? 0.5 : 1);
      e.pos.x = clamp(e.pos.x - Math.sin(e.yaw) * sp * dt, 3, WX - 3); e.pos.z = clamp(e.pos.z - Math.cos(e.yaw) * sp * dt, 3, WZ - 3); e.pos.y = surfaceY(Math.floor(e.pos.x), Math.floor(e.pos.z));
      if (d < 1.8 && Math.abs(P.pos.y - e.pos.y) < 2.5) return caught("The posse caught up with you!");
      if (sees && Math.random() < dt * 0.25 && !e.bubble) say(e, ["Halt, in the name of the Baron!", "There goes the masked rider!", "Head 'em off at the pass!"][Math.floor(Math.random() * 3)], 2); }
    if (e.horse && e.horse.knees) { const pp = e.pp || (e.pp = e.pos.clone()), v = Math.hypot(e.pos.x - pp.x, e.pos.z - pp.z) / Math.max(dt, 1e-3); pp.copy(e.pos); horseGait(e, e.horse, Math.min(v, 16), dt); e.horse.g.position.y = e.gaitBob || 0; e.horse.g.rotation.x = e.gaitRock || 0; }
    else e.legs.forEach((l, i) => l.rotation.x = Math.sin(G.clock * 14 + i * 1.6) * 0.7); e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = e.yaw; tickBubble(e, dt); }
  if (HST.posse.length && HST.posse.every(p => p.gone)) { HST.posse = []; if (G.heat > 0) { G.heat = 0; refreshWanted(); SFX.cheer(); toast("🎩 Every rider lost his hat and rode home. The posse gave up!"); } }
  if (G.heat > 0) { HST.seenT += dt;
    if (HST.seenT > 7) { G.heat--; HST.seenT = 0; const far = HST.posse.filter(p => !p.gone).sort((a, b) => Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z) - Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z))[0];
      if (far) { removeEntity(far); HST.posse = HST.posse.filter(p => p !== far); }
      toast(G.heat ? `★ The posse is losing your trail... (${"★".repeat(G.heat)})` : "🌵 The posse gave up and rode home!"); refreshWanted(); } } }
function refreshWanted() { const el = $("wanted"); if (!el) return; el.style.display = G.heat > 0 ? "block" : "none"; el.textContent = `WANTED ${"★".repeat(G.heat)}${"☆".repeat(3 - G.heat)}`; }
function clearPosse() { HST.posse.forEach(e => !e.gone && removeEntity(e)); HST.posse = []; G.heat = 0; refreshWanted(); }
function caught(why) {
  if (DIAL.open) closeDial(); const onTrainJob = HST.job === "train", t = onTrainJob ? nearestTown(P.pos.x, P.pos.z) : bankT(), lost = Math.floor(G.gold / 2); HST.job = null; if (onTrainJob && !G.act3.trainDone) TR.looted = false;
  G.gold -= lost; HST.loot = false; HST.alarm = false; HST.pendingT = 0; clearPosse();
  for (const g of HST.guards) { const [x, z] = g.path.pts[0]; g.pos.set(x, g.path.y ?? surfaceY(Math.floor(x), Math.floor(z)), z); g.state = "patrol"; g.sus = 0; g.pi = 0; g.dir = 1; }
  if (P.riding) dismount(); P.onTrain = null; if (onTrainJob) P.pos.set(t.cx + 0.5, surfaceY(t.cx, t.cz), t.cz + 0.5); else P.pos.set(t.cx - 33.5, t.L + 1, t.cz - 4.5); P.vel.set(0, 0, 0);
  if (G.myHorse && !G.myHorse.gone) { if (onTrainJob) G.myHorse.pos.set(t.cx + 2.5, surfaceY(t.cx + 2, t.cz + 2), t.cz + 2.5); else G.myHorse.pos.set(t.cx - 31.5, t.L + 1, t.cz - 3.5); G.myHorse.tied = null; }
  SFX.poof(); toast(`🤠 ${why} The sheriff marches you into town, takes back the loot and ${lost} gold. Try another way in!`); refreshHud(); }

// ---------- The vault dial (safe-cracking) ----------
const DIAL = { open: false, v: 0, k: 0, shake: 0 };
function dialCombo() { const st = DIAL.t === "train" ? G.act3 : G.act2; if (!st.combo) { st.combo = [0, 0, 0].map(() => 3 + Math.floor(Math.random() * 34)); G.saveDirty = true; } return st.combo; }
function openDial(t = "bank") {
  DIAL.t = t; if (t === "bank" && G.act2.vaultOpen) return; dialCombo();
  DIAL.open = true; DIAL.k = 0; drawDial(); }
function closeDial() { DIAL.open = false; closePanel(); }
function drawDial() {
  const a = -DIAL.v / 40 * 360, lights = [0, 1, 2].map(i => `<span style="color:${i < DIAL.k ? "#5c5" : "#655"};font-size:28px">●</span>`).join(" ");
  let ticks = ""; for (let i = 0; i < 40; i++) { const r = i * 9 * Math.PI / 180, big = i % 5 === 0; ticks += `<line x1="${100 + Math.sin(r) * 70}" y1="${100 - Math.cos(r) * 70}" x2="${100 + Math.sin(r) * (big ? 58 : 64)}" y2="${100 - Math.cos(r) * (big ? 58 : 64)}" stroke="#ddd" stroke-width="${big ? 3 : 1.5}"/>`;
    if (big) ticks += `<text x="${100 + Math.sin(r) * 47}" y="${105 - Math.cos(r) * 47}" fill="#eee" font-size="13" text-anchor="middle">${i}</text>`; }
  const h = `<h2>🔒 ${DIAL.t === "train" ? "The Gold Express vault car" : "The Baron's vault"}</h2><p class="small">Turn the dial slowly (◀ ▶ or A / D). Listen and watch: at the right number the lock goes <b>CLICK</b> and the dial shakes. Then press <b>Try</b> (Space). Three numbers open it. A wrong try makes a CLUNK the guards might hear!</p>
    <div style="text-align:center"><svg width="200" height="200" viewBox="0 0 200 200" style="${DIAL.shake > 0 ? "transform:translateX(" + (Math.random() * 6 - 3).toFixed(1) + "px)" : ""}"><circle cx="100" cy="100" r="92" fill="#3a3a40" stroke="#8a8a90" stroke-width="6"/>
    <g transform="rotate(${a} 100 100)">${ticks}</g><polygon points="100,4 93,18 107,18" fill="#e8b830"/><circle cx="100" cy="100" r="22" fill="#5a5a62"/></svg>
    <div style="font-size:28px">${DIAL.v}</div><div>${lights}</div>
    <button data-act="l">◀</button> <button data-act="r">▶</button> <button data-act="try">Try ${DIAL.v}</button></div><button class="close" data-act="close">Step away (Esc)</button>`;
  openPanel(h, act => { if (act === "close") return closeDial(); if (act === "l") turnDial(-1); if (act === "r") turnDial(1); if (act === "try") tryDial(); }); }
function turnDial(s) { DIAL.v = (DIAL.v + s + 40) % 40; const want = dialCombo()[DIAL.k], off = Math.min((DIAL.v - want + 40) % 40, (want - DIAL.v + 40) % 40);
  if (off === 0) { tone("square", 2400, 2200, 0.05, 0.09); tone("square", 1800, 1600, 0.04, 0.07, 0.05); DIAL.shake = 0.3; } else if (off <= 2) tone("triangle", 1500, 1500, 0.03, 0.03); else tone("triangle", 1100, 1100, 0.02, 0.015);
  drawDial(); }
function tryDial() {
  if (DIAL.v === dialCombo()[DIAL.k]) { DIAL.k++; tone("sine", 660, 990, 0.15, 0.08);
    if (DIAL.k >= 3 && DIAL.t === "train") { closeDial(); trainVaultOpen(false); return; }
    if (DIAL.k >= 3) { const t = bankT(); setBlock(t.cx - 32, t.L + 1, t.cz + 16, 0); setBlock(t.cx - 32, t.L + 2, t.cz + 16, 0); G.act2.vaultOpen = true; G.saveDirty = true;
      closeDial(); tone("sawtooth", 120, 60, 0.6, 0.08); toast("🔓 *CLUNK-CLICK-CREEEAK* The vault door swings open!"); return; } }
  else { DIAL.k = 0; tone("square", 120, 80, 0.25, 0.1); toast("🔒 CLUNK! Wrong number. The dial resets to the first number."); if (DIAL.t !== "train") { const t = bankT(); heistNoise(t.cx - 32, t.cz + 15.5, 10, 0.5); } }
  drawDial(); }
addEventListener("keydown", e => { if (!DIAL.open) return; if (!G.uiOpen || !$("panel").innerHTML.includes("vault")) { DIAL.open = false; return; } if (e.code === "KeyA" || e.code === "ArrowLeft") turnDial(-1); else if (e.code === "KeyD" || e.code === "ArrowRight") turnDial(1); else if (e.code === "Space") { e.preventDefault(); tryDial(); } });

// ---------- Heist flow ----------
function updateHeist(dt) {
  updateSmoke(dt);
  const t = bankT(); if (!t || !G.worldReady) return;
  const dBank = Math.hypot(P.pos.x - (t.cx - 29), P.pos.z - (t.cz + 16));
  if (!G.act2.heistDone && dBank < 90 && !HST.guards.length) HST.guards = GUARD_PATHS(t).map((p, i) => makeGuard(i, p));
  if (HST.guards.length && (dBank > 130 || G.act2.heistDone)) { HST.guards.forEach(g => !g.gone && removeEntity(g)); HST.guards = []; }
  for (const g of HST.guards) if (!g.gone) updateGuard(g, dt);
  if (DIAL.shake > 0) DIAL.shake -= dt;
  if (!HST.loot && !G.act2.heistDone && inVault(P.pos)) { HST.loot = true; HST.job = "bank"; SFX.coin(); SFX.fanfare();
    if (HST.alarm) { setHeat(3); toast("📜 You grabbed the stolen town deeds and a sack of the Baron's gold! Now GET OUT and lose that posse!"); }
    else { HST.pendingT = 20; toast("📜 You grabbed the stolen town deeds and a sack of the Baron's gold! Sneak away: the Baron's silent alarm rings in 20 seconds. Get 90 steps from the bank before then and nobody follows!"); } }
  if (HST.loot && HST.pendingT > 0 && G.heat === 0 && dBank > 90) { HST.pendingT = 0; toast("🤫 You slipped away before the silent alarm even rang!"); heistComplete(); return; }
  if (HST.pendingT > 0 && (HST.pendingT -= dt) <= 0) { bell(880, 0, 0.1); bell(880, 0.4, 0.1); toast("🔔 The silent alarm! One posse rider is on your trail."); setHeat(Math.max(G.heat, 1)); }
  updatePosse(dt);
  if (HST.loot && G.heat === 0 && HST.pendingT <= 0) { if (HST.job === "train") { if (Math.hypot(P.pos.x - HST.site.x, P.pos.z - HST.site.z) > 40) trainHeistComplete(); } else if (dBank > 40) heistComplete(); } }
function heistComplete() {
  HST.loot = false; HST.alarm = false; G.act2.heistDone = true; G.saveDirty = true; addGold(80); celebrate(P.pos.x, P.pos.z, "Hooray for the masked rider!");
  toast("🎉 HEIST COMPLETE! You got clean away, returned the stolen deeds to Tombstone's families, and kept 80 gold of the Baron's loot."); storyEvent("heist"); }

// ---------- per frame & story glue ----------
let act2T = 0;
function updateAct2(dt) {
  updateDeadEye(dt);
  if ((act2T -= dt) > 0) return; act2T = 0.5;
  checkGap1();
  const ev = STORY[G.story.step] && STORY[G.story.step].ev;
  if (ev === "gap1" && !G.act2.rails) { G.act2.rails = true; addInv(B.RAIL_X, 16); toast("🛤️ The railroad crew gave you 16 rails. A rockslide buried the line to Tombstone: it's on your map (🪨)!"); }
  if (ev === "gap1" && G.act2.gap1) storyEvent("gap1");
  if (ev === "kit" && (G.kit.revolver || G.kit.tnt || G.kit.smoke)) storyEvent("kit");
  if (ev === "ranch_windmill" && cleared("windmill")) storyEvent("ranch_windmill");
  if (ev === "heist" && G.act2.heistDone) storyEvent("heist"); }
