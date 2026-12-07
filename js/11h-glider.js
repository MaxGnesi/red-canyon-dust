"use strict";
// 11h-glider.js — the Canyon Glider: a frontier inventor's hickory-and-canvas hang-glider, forged at any Town Board.
// Jump off something high, press jump again in mid-air to open the wings, steer with the camera, sink slowly.
// Hot springs and erupting geysers push warm air up (thermals): glide over them to climb back into the sky.
const GLIDER_COST = { gold: 15, [B.PLANKS]: 16, [B.COAL_ORE]: 4 };
P.gliding = false; P.jumpHeld = false;

// ---------- Forge (added to the Blacksmith's Forge on the Town Board) ----------
function gliderForgeHtml() {
  const cost = Object.entries(GLIDER_COST).map(([k, v]) => k === "gold" ? `${v} gold` : `${v} ${BLOCK[k].name.toLowerCase()}`).join(" + "), can = canForge({ cost: GLIDER_COST });
  return `<div class="row ${G.perks.glider ? "done" : ""}">🪁 <b>Canyon Glider</b> <span class="small">A hickory frame riveted with iron and covered with an old wagon canvas. Jump off something high, then press jump again in mid-air to fly!</span> ${G.perks.glider ? "✅" : `<button data-act="glider" ${can ? "" : "disabled"}>Forge: ${cost}</button>`}</div>`; }
function forgeGlider() {
  if (G.perks.glider || !canForge({ cost: GLIDER_COST })) return;
  for (const [k, v] of Object.entries(GLIDER_COST)) { if (k === "gold") G.gold -= v; else G.inv[k] -= v; }
  G.perks.glider = true; SFX.fanfare(); refreshHotbar(); refreshHud(); G.saveDirty = true;
  toast(`🔨 Clang, clang! You forged a CANYON GLIDER! Jump off a cliff, roof or tower, then press ${G.touch ? "the jump button" : G.pad ? "A" : "Space"} again in mid-air to open the wings.`); }

// ---------- Your own anvil: buy one at a Trading Post / Town Board, put it at your camp or hideout, click it to forge ----------
function openAnvil() {
  const h = forgeHtml() + gliderForgeHtml() + `<p class="small">⚒️ Your own anvil: the same forge as on every Town Board, right where you put it.</p><button class="close" data-act="close">Close (Esc)</button>`;
  openPanel(h, (act, k) => { if (act === "close") return closePanel(); if (act === "forge") forge(+k); if (act === "glider") forgeGlider(); openAnvil(); });
  tone("square", 880, 860, 0.08, 0.04); }                                                                  // ting!

// ---------- Flying (called from updatePlayer instead of normal gravity) ----------
function thermalLift() { let lift = 0;
  for (const g of GEYSERS) { const d = Math.hypot(g.x - P.pos.x, g.z - P.pos.z), above = P.pos.y - g.y;
    if (g.steam) { if (d < 14 && above < 45) lift = Math.max(lift, 3.2); }                                  // warm air over the hot springs
    else if (g.t <= 0 && g.t > -7) { if (d < 7 && above < 60) lift = Math.max(lift, 11); }               // an eruption: whoosh, straight up!
    else if (d < 6 && above < 25) lift = Math.max(lift, 1.5); }
  return lift; }
function gliderTick(dt, I, fx, fz, rx, rz) {
  let edge = I.jump && !P.jumpHeld;
  if (!P.gliding) {
    if (!edge || !G.perks.glider || P.onGround || P.inWater || P.vel.y > 3) return false;
    if (P.pos.y - surfaceY(Math.floor(P.pos.x), Math.floor(P.pos.z)) < 2.5) return false;               // too close to the ground to open the wings
    P.gliding = true; P.vel.y = Math.max(P.vel.y, -1.5); noiseBurst(0.35, 0.18, 900); tone("triangle", 330, 520, 0.18, 0.05);
    if (!G.glideTold) { G.glideTold = true; tip("🪁 Wings open! Look where you want to go. Hot springs and geysers lift you up. Press jump again to fold the wings."); } edge = false; }
  if (P.onGround || P.inWater || edge) { closeGlider(); return false; }
  const lift = thermalLift(), want = 6.5 + 4 * Math.max(0, I.fwd) - 3.5 * Math.max(0, -I.fwd);
  P.vel.x += (fx * want + rx * I.strafe * 3 - P.vel.x) * Math.min(1, dt * 1.6); P.vel.z += (fz * want + rz * I.strafe * 3 - P.vel.z) * Math.min(1, dt * 1.6);
  const sink = lift ? lift : -2.1 + Math.max(0, -P.pitch) * -2.5;                                         // dive (look down) to go faster and lower
  P.vel.y += (sink - P.vel.y) * Math.min(1, dt * (lift ? 1.5 : 3));
  if (lift && Math.random() < dt * 6) burst(P.pos.x + (Math.random() - 0.5) * 3, P.pos.y - 1, P.pos.z + (Math.random() - 0.5) * 3, [235, 240, 245], 1, 0.4, 2);
  return true; }
function closeGlider() { if (!P.gliding) return; P.gliding = false; tone("triangle", 420, 260, 0.12, 0.04); }

// ---------- The wings over the hero's head ----------
function gliderMesh() {
  const g = new THREE.Group(), canvas = new THREE.MeshLambertMaterial({ color: 0xe8dcc0, side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false }), wood = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
  const sail = new THREE.Shape(); sail.moveTo(0, 1.1); sail.lineTo(2.3, -0.7); sail.lineTo(0, -0.35); sail.lineTo(-2.3, -0.7); sail.closePath();   // a big canvas triangle (delta wing)
  const s = new THREE.Mesh(new THREE.ShapeGeometry(sail), canvas); s.rotation.x = -Math.PI / 2; g.add(s);
  for (const k of [-1, 1]) { const spar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 3.0), wood); spar.position.set(k * 1.15, 0.03, -0.2); spar.rotation.y = k * 0.9; g.add(spar);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), wood); strut.position.set(k * 0.35, -0.45, 0); g.add(strut); }
  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.6), wood); keel.position.set(0, 0.04, -0.3); g.add(keel);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), wood); bar.position.set(0, -0.9, 0); g.add(bar);                                     // the bar the hero hangs from
  for (let i = -2; i <= 2; i++) { if (!i) continue; const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 1.2), new THREE.MeshLambertMaterial({ color: 0xb8442c })); st.position.set(i * 0.55, 0.02, -0.15); st.rotation.y = i * 0.35; g.add(st); } // red trim stripes
  return g; }
let gliderRoll = 0, gliderFP = null;
function updateGliderLook(dt) {
  const h = G.hero; if (!h) return; const u = h.userData;
  if (!u.glider) { u.glider = gliderMesh(); u.glider.position.y = 2.75; h.add(u.glider); }
  u.glider.visible = P.gliding && !P.riding;
  if (!gliderFP) { gliderFP = gliderMesh(); gliderFP.position.set(0, 0.55, -0.15); gliderFP.scale.setScalar(0.6); G.camera.add(gliderFP); if (!G.camera.parent) G.scene.add(G.camera); }
  gliderFP.visible = P.gliding && !P.riding && G.view === 1;                                                // first person: the canvas above you
  if (!P.gliding) { gliderRoll = 0; return; }
  gliderRoll = lerp(gliderRoll, -(G.input.strafe || 0) * 0.35 - (G.yawRate || 0) * 0.06, Math.min(1, dt * 4)); u.glider.rotation.z = gliderRoll; u.glider.rotation.x = -0.12;
  u.armL.rotation.set(Math.PI, 0, 0.25); u.armR.rotation.set(Math.PI, 0, -0.25); u.hipL.rotation.x = 0.25; u.hipR.rotation.x = 0.1; // hands up on the bar, legs dangling
  h.rotation.z = gliderRoll * 0.5; }

// ---------- Self-test ----------
function gliderSelfTest() {
  G.gold += 20; G.inv[B.PLANKS] = (G.inv[B.PLANKS] || 0) + 16; G.inv[B.COAL_ORE] = (G.inv[B.COAL_ORE] || 0) + 4; forgeGlider(); if (!G.perks.glider) throw new Error("not forged");
  if (P.riding) dismount(); const g = GEYSERS.find(g => !g.steam); P.pos.set(g.x + 30, g.y + 40, g.z); streamChunks(P.pos.x, P.pos.z, 3000);
  P.vel.set(0, -1, 0); P.onGround = false; P.jumpHeld = false; G.input.jump = true; updatePlayer(0.016); G.input.jump = false;
  if (!P.gliding) throw new Error("wings didn't open");
  const y0 = P.pos.y; for (let i = 0; i < 60; i++) updatePlayer(1 / 60); const sink = y0 - P.pos.y;
  g.t = -1; P.pos.set(g.x, g.y + 20, g.z); P.vel.set(0, -2, 0); const y1 = P.pos.y; for (let i = 0; i < 60; i++) { updatePlayer(1 / 60); P.pos.x = g.x; P.pos.z = g.z; } const rise = P.pos.y - y1;
  G.input.jump = true; P.jumpHeld = false; updatePlayer(0.016); G.input.jump = false; const closed = !P.gliding; g.t = 20;
  if (!(sink > 0.5 && sink < 4) || !(rise > 1) || !closed) throw new Error([sink.toFixed(2), rise.toFixed(2), closed].join());
  return { sinkPerSec: +sink.toFixed(2), geyserRise: +rise.toFixed(2), closed }; }
