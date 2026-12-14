// ============================================================================
// 09d-arsenal.js — the Tombstone Gunsmith's special weapons, built from GUN PARTS you find around the map.
//   Coach shotgun   — KA-BOOM: knocks the hats off every outlaw in a wide cone, up close.
//   Gaucho bolas    — spinning weighted cords that wrap an outlaw's legs from 35 steps (a long-range lasso).
//   Sharps + scope  — hold to look through the brass scope, let go to shoot: hat-shots from 120 steps.
//   Paired six-shooters — a second engraved revolver: both hands, twice as fast.
// Cartoon only, like everything else: hats fly, outlaws get tied up or run off, nobody gets hurt.
// Each weapon needs 2 parts + some gold. The 8 parts sit in glinting crates (a golden beam shows from afar);
// the Gunsmith gives a clue for each. The guns also hang on the shop's back wall (models from 09c-guns.js).
// ============================================================================
"use strict";
G.gunParts = [];
const ARMS = [
  { k: "shotgun", icon: "💥", name: "Coach Shotgun", cost: 40, parts: ["barrels", "shellplate"], text: "KA-BOOM! Knocks the hats off every outlaw in a wide cone up close. Break-open reload." },
  { k: "bolas", icon: "🪀", name: "Gaucho Bolas", cost: 25, parts: ["cords", "weights"], text: "Throw spinning weighted cords that wrap an outlaw's legs from 35 steps away: a long-range lasso!" },
  { k: "sharps", icon: "🔭", name: "Sharps Long Rifle", cost: 60, parts: ["lens", "longbarrel"], text: "HOLD the button to look through the brass scope, LET GO to shoot. Hat-shots from 120 steps." },
  { k: "dual", icon: "🔫", name: "Paired Six-Shooters", cost: 50, parts: ["grips", "cylinder"], text: "A second engraved six-shooter for your other hand: twice as fast. (Needs the trick-shot six-shooter.)" },
];
// where each part waits: an anchor (landmark / ranch) and a step away from it, on the ground
const GPARTS = {
  barrels: { name: "Twin Barrels", at: () => { const r = RANCHES.find(r => r.key === "windmill"); return [r.cx + 6, r.cz - 5]; }, clue: "An old coach gun's barrels were left by the windmill at the Windmill Silver Ranch (Arizona)." },
  shellplate: { name: "Brass Shell Plate", at: () => [LM.hell.cx + 12, LM.hell.cz + 9], clue: "Fossil hunters dropped a brass plate in the Hell Creek badlands (far north, Montana)." },
  cords: { name: "Rawhide Cords", at: () => { const r = RANCHES.find(r => r.key === "bigsky"); return [r.cx - 6, r.cz + 6]; }, clue: "The cowhands at the Big Sky Cattle Ranch (Montana) braid the best rawhide cords." },
  weights: { name: "Iron Weights", at: () => [LM.dragoon.cx - 14, LM.dragoon.cz + 10], clue: "A prospector's iron weights lie at the foot of the Dragoon Mountains, north-east of Tombstone." },
  lens: { name: "Scope Lens", at: () => [LM.yellow.cx + 12, LM.yellow.cz - 10], clue: "A surveyor lost his telescope lens by the geysers of Yellowstone (Wyoming). Mind the hot water!" },
  longbarrel: { name: "Long Octagon Barrel", at: () => [LM.monument.cx + 16, LM.monument.cz + 14], clue: "A buffalo hunter's long barrel was buried in the sand below the Monument Valley buttes." },
  grips: { name: "Engraved Ivory Grips", at: () => [LM.tent.cx - 12, LM.tent.cz + 10], clue: "Fancy ivory grips were hidden between the cone-shaped Tent Rocks (New Mexico)." },
  cylinder: { name: "Silver Cylinder", at: () => [LM.ghost.cx + 10, LM.ghost.cz + 14], clue: "A silver revolver cylinder was dropped below the striped Ghost Ranch cliffs, near the waterfall." },
};
const PART_FX = {};   // key → { pos, g }

// ---------- the parts out in the world ----------
function partMesh(k) { const g = new THREE.Group(), { box } = gunParts(g), c = gunPal(false);
  box(0.62, 0.42, 0.42, 0x8a5a2a, "wood", 0, 0.21, 0); box(0.64, 0.06, 0.44, 0x5a3a1a, "wood", 0, 0.38, 0); box(0.64, 0.06, 0.44, 0x5a3a1a, "wood", 0, 0.04, 0);   // little crate
  const top = new THREE.Group(); top.position.y = 0.62; g.add(top); const T = gunParts(top);
  if (k === "barrels" || k === "longbarrel") { T.cyl(0.03, 0.55, c.blue, "steel", -0.03, 0, 0, 8); if (k === "barrels") T.cyl(0.03, 0.55, c.blue, "steel", 0.03, 0, 0, 8); }
  else if (k === "lens") { T.cyl(0.07, 0.03, 0x7fc8f0, "glass", 0, 0, 0, 16); T.cyl(0.08, 0.02, c.brass, "brass", 0, 0, -0.02, 16); }
  else if (k === "cylinder") T.cyl(0.08, 0.12, 0xdde4ea, "steel", 0, 0, 0, 6);
  else if (k === "grips") { T.box(0.08, 0.2, 0.05, c.grip, "wood", -0.05, 0, 0, 0.3); T.box(0.08, 0.2, 0.05, c.grip, "wood", 0.05, 0, 0, 0.3); }
  else if (k === "cords") for (let i = 0; i < 3; i++) T.cyl(0.08 - i * 0.015, 0.02, 0xd8b878, "matte", 0, i * 0.025, 0, 12, "y");
  else if (k === "weights") for (let i = 0; i < 3; i++) T.ball(0.07, 0x4a4e56, "steel", Math.cos(i * 2.1) * 0.1, 0, Math.sin(i * 2.1) * 0.1);
  else T.box(0.24, 0.05, 0.16, c.brass, "brass", 0, 0, 0);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 9, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd860, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  beam.position.y = 5; g.add(beam); g.userData = { top, beam }; return g; }
function updateGunParts(dt) {
  if (!G.worldReady) return;
  for (const k in GPARTS) { const have = G.gunParts.includes(k), F = PART_FX[k] || (PART_FX[k] = {});
    if (have) { if (F.g) { G.scene.remove(F.g); F.g = null; } continue; }
    if (!F.xz) F.xz = GPARTS[k].at(); const d = Math.hypot(P.pos.x - F.xz[0], P.pos.z - F.xz[1]);
    if (d > 90) { if (F.g) F.g.visible = false; continue; }
    if (!F.pos) { const x = Math.floor(F.xz[0]), z = Math.floor(F.xz[1]); F.pos = new THREE.Vector3(x + 0.5, surfaceY(x, z), z + 0.5); }
    if (!F.g) { F.g = partMesh(k); F.g.position.copy(F.pos); G.scene.add(F.g); }
    F.g.visible = true; F.g.userData.top.rotation.y += dt * 1.5; F.g.userData.top.position.y = 0.62 + Math.sin(G.clock * 2.5) * 0.05; F.g.userData.beam.material.opacity = 0.16 + Math.sin(G.clock * 3) * 0.07;
    if (Math.random() < dt * 4) burst(F.pos.x + (Math.random() - 0.5), F.pos.y + 0.8, F.pos.z + (Math.random() - 0.5), [255, 236, 120], 1, 0.4, 0.3);
    if (d < 30 && !F.told) { F.told = true; tip(`✨ Something glints nearby... follow the golden beam! (a gun part: ${GPARTS[k].name})`); }
    if (Math.hypot(P.pos.x - F.pos.x, P.pos.y - F.pos.y, P.pos.z - F.pos.z) < 2.2) pickPart(k); } }
function pickPart(k) { const F = PART_FX[k]; G.gunParts.push(k); G.saveDirty = true; SFX.partFound(); burst(F.pos.x, F.pos.y + 0.8, F.pos.z, [255, 220, 80], 24, 3, 1.2);
  const a = ARMS.find(a => a.parts.includes(k)), done = a.parts.every(p => G.gunParts.includes(p));
  toast(`🔩 Found a gun part: ${GPARTS[k].name}! ${done ? `That's everything for the ${a.name}: take it to the Tombstone Gunsmith!` : `It's one of 2 parts for the ${a.name}.`} (${G.gunParts.length}/8 parts)`); }

// ---------- the walk-in Gunsmith (Tombstone, Allen Street) ----------
function gunsmithRoom() { const t = TOWNS.find(t => t.key === "tombstone"); return { x0: t.cx + 12, x1: t.cx + 18, back: t.cz - 24, L: t.L }; }
let gunWall = null;
function updateGunWall() { const R = gunsmithRoom(), d = Math.hypot(P.pos.x - (R.x0 + R.x1) / 2, P.pos.z - R.back);
  if (d > 60) { if (gunWall) { G.scene.remove(gunWall); gunWall = null; } return; } if (gunWall) return;
  gunWall = new THREE.Group(); const zc = R.back + 7;                                                  // guns hang on both side walls as you walk in
  const hang = (k, x, y, z, s, flip) => { const m = makeGun(k, false); m.scale.setScalar(s); if (flip) m.rotation.y = Math.PI; m.position.set(x, y, z); gunWall.add(m); return m; };
  const xl = R.x0 + 1.07, xr = R.x1 - 0.07;
  for (const [y, z] of [[R.L + 2.0, zc], [R.L + 2.8, zc + 3.2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 2.0), gmat(0x4a2e16, "wood")); b.position.set(xl - 0.04, y + 0.25, z); gunWall.add(b); }   // rack boards
  hang("sharps", xl + 0.05, R.L + 2.35, zc, 1.3); hang("rifle", xl + 0.05, R.L + 2.0, zc, 1.3); hang("shotgun", xl + 0.05, R.L + 3.1, zc + 3.2, 1.4); hang("rifle", xl + 0.05, R.L + 2.75, zc + 3.2, 1.3);
  hang("revolver", xr - 0.05, R.L + 2.6, zc - 0.6, 1.8, true); hang("revolver", xr - 0.05, R.L + 2.6, zc + 0.6, 1.8, true); hang("bolas", xr - 0.12, R.L + 3.5, zc + 3, 1.6);
  hang("shotgun", xr - 0.05, R.L + 2.2, zc + 3.6, 1.4, true);
  const lamp = new THREE.PointLight(0xffc880, 1.4, 9, 1.5); lamp.position.set((R.x0 + R.x1 + 1) / 2, R.L + 3.6, zc + 1.5); gunWall.add(lamp);
  G.scene.add(gunWall); }
function openGunsmith() {
  const have = k => k === "dual" ? G.kit.dual : !!G.kit[k], part = p => G.gunParts.includes(p);
  let h = `<h2>🔫 Tombstone Gunsmith</h2><p>"Bring me the parts and I'll build you somethin' special. Every gun I make shoots <b>trick shots</b>: hats fly, nobody gets hurt!"</p>`;
  for (const a of ARMS) { const ready = a.parts.every(part), needRev = a.k === "dual" && !G.kit.revolver;
    h += `<div class="row" style="display:block;text-align:left;margin:8px 0;padding:8px;border:2px solid #6a4a2a;border-radius:8px;background:rgba(255,240,210,.06)">
      <b>${a.icon} ${a.name}</b> ${have(a.k) ? "✅ <i>yours!</i>" : `· ${a.cost} gold`}<br><span class="small">${a.text}</span>`;
    if (!have(a.k)) { h += a.parts.map(p => `<br><span class="small">${part(p) ? "✅" : "❓"} <b>${GPARTS[p].name}</b>${part(p) ? "" : `: ${GPARTS[p].clue}`}</span>`).join("");
      h += `<br><button data-act="build" data-k="${a.k}" ${!ready || G.gold < a.cost || needRev ? "disabled" : ""}>🔨 Build it (${a.cost} gold)</button>${needRev ? ` <span class="small">First buy the six-shooter (heist kit).</span>` : ""}`; }
    h += `</div>`; }
  h += `<div class="row"><button data-act="kit">🧨 Heist kit: six-shooter, TNT, smoke bombs</button></div><button class="close" data-act="close">Close (Esc)</button>`;
  openPanel(h, (act, k) => {
    if (act === "close") return closePanel();
    if (act === "kit") { closePanel(); const R = gunsmithRoom(); return openBoard(nearestBoard(R.x0, R.back)); }
    if (act === "build") { const a = ARMS.find(a => a.k === k); if (!a || have(k) || G.gold < a.cost || !a.parts.every(part)) return;
      G.gold -= a.cost; G.kit[k] = true; G.saveDirty = true; refreshHud(); SFX.fanfare();
      if (k === "dual") { SFX.spin(); toast("🔫🔫 Paired six-shooters! Hold the six-shooter and fire: left, right, left, twice as fast!"); }
      else { addTool(k); toast(`${a.icon} The ${a.name} is yours! ${a.text}`); }
      openGunsmith(); } }); }

// ---------- what a trick shot does to whoever it hits (shared by the shotgun and the Sharps) ----------
function trickHit(e) {
  if (e.kind === "boss") { ranchShot(e); return true; }
  if (e.kind === "outlaw") { shopPop(e); return true; }
  if (e.kind === "guard" || e.kind === "posse") { trickShot(e); return true; }
  if (e.kind === "folk" && e.role === "gang") { shooGang(e); return true; }
  if (e.kind === "baron") { baronShot(e); return true; }
  return false; }

let shotT = 0, sharpsT = 0, bolasT = 0;
function shootShotgun() {
  if (shotT > 0) return; shotT = 1.1; SFX.shotgun(); G.revShooting = true;
  const { o, d } = aimRay(); let hits = 0, first = null;
  for (const e of G.entities) { if (e.gone || e === P.riding) continue; const v = new THREE.Vector3(e.pos.x - o.x, e.pos.y + (e.h || 1.6) * 0.8 - o.y, e.pos.z - o.z), dist = v.length();
    if (dist > 16 || dist < 0.5 || v.normalize().dot(d) < 0.93) continue;                                 // a ~20° cone, up to 16 steps
    if (trickHit(e)) { hits++; if (!first) first = e; } }
  gunFire("shotgun", first); if (hits) hitMarker(hits > 1 ? `${hits}× HAT SHOT!` : "HAT SHOT!");
  else { const te = targetEntity(16); if (te && te.e.kind === "folk") tip("🙅 Never aim at friendly folks!"); } }
function throwBolas() {
  if (bolasT > 0) return; bolasT = 1.2; SFX.bolas(); const te = targetEntity(35); gunFire("bolas", te && te.e);
  const { o, d } = aimRay(), g = makeGun("bolas", G.goldGuns); g.scale.setScalar(1.6); G.scene.add(g);
  const to = te ? new THREE.Vector3(te.e.pos.x, te.e.pos.y + 0.6, te.e.pos.z) : new THREE.Vector3(o.x + d.x * 25, o.y + d.y * 25, o.z + d.z * 25);
  BOLAS.push({ g, from: new THREE.Vector3(o.x + d.x, o.y + d.y - 0.3, o.z + d.z), to, t: 0, dur: Math.max(0.25, o.distanceTo(to) / 30), e: te ? te.e : null }); }
const BOLAS = [];
function bolasHit(e) {
  if (e.kind === "bandit") return lassoBandit(e);
  if (e.kind === "outlaw") { if (e.state === "hidden" || e.state === "duck") { tip("🪀 He ducked! Wait till he pops up."); return; } return shopRope(e, 0); }
  if (e.kind === "boss") return ranchLasso(e);
  if (e.kind === "guard" || e.kind === "posse") return lassoGuard(e);
  if (e.kind === "folk") { if (e.role === "gang") return shooGang(e); tip("🙅 The bolas are for outlaws, not friendly folks!"); return; }
  if (e.kind === "baron") { say(e, "Ha! These boots were made for HOPPING!", 2); tip("🪀 The Baron hops free! Pop his hat with Dead Eye instead."); return; }
  tip("🪀 The bolas are for outlaws. Use the lasso for animals!"); }
function updateBolas(dt) {
  for (let i = BOLAS.length - 1; i >= 0; i--) { const b = BOLAS[i]; b.t += dt / b.dur; const k = Math.min(1, b.t);
    b.g.position.lerpVectors(b.from, b.to, k); b.g.position.y += Math.sin(k * Math.PI) * 1.2; b.g.rotation.y += dt * 22; b.g.userData.spin.rotation.y += dt * 10;
    if (k >= 1) { G.scene.remove(b.g); BOLAS.splice(i, 1);
      if (b.e && !b.e.gone) { SFX.bolasWrap(); burst(b.to.x, b.to.y, b.to.z, [216, 184, 120], 10, 2, 0.5); hitMarker("WRAPPED!"); bolasHit(b.e); } } } }

// Sharps: hold to scope, release to fire
function sharpsDown() { G.sharpsAim = true; }
function sharpsRelease() { if (heldItem() !== "sharps" || !G.sharpsAim) return false; G.sharpsAim = false; const was = G.scoped; G.scoped = false;
  if (sharpsT > 0) return true; sharpsT = 1.4; SFX.sharps(); G.revShooting = true;
  const te = targetEntity(was ? 120 : 70); gunFire("sharps", te && te.e);
  if (te) { if (trickHit(te.e)) hitMarker(); else if (te.e.kind === "folk" || te.e.kind === "lookout" || te.e.kind === "hostage") tip("🙅 Never aim at friendly folks!"); else tip("🎯 The Sharps is for long-range hat-shots on outlaws, not animals."); }
  return true; }

function updateArsenal(dt) {
  shotT -= dt; sharpsT -= dt; bolasT -= dt; updateBolas(dt); updateGunParts(dt); if (G.worldReady) updateGunWall();
  const scope = heldItem() === "sharps" && G.sharpsAim && G.input.act && !G.uiOpen && (G.actHeld || 0) > 0.15;
  if (heldItem() !== "sharps" || !G.input.act) G.sharpsAim = G.sharpsAim && G.input.act;
  G.scoped = scope; $("scope").style.display = scope ? "block" : "none"; }
