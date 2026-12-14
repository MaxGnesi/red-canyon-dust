// ============================================================================
// 09c-guns.js — the gun you SEE in first person (repeater rifle / six-shooter): it sways as you walk, kicks back
// on every shot with a muzzle flash, a smoke puff and a quick tracer, the rifle works its lever, and a small ✕ hit
// marker / "HAT SHOT!" pop near the crosshair confirms a hit. Cartoon only: the guns shoot hats, never people.
// After all 20 golden stars (11l-stars.js) both guns turn gold.
// ============================================================================
"use strict";
const GUNV = { g: null, models: {}, cur: null, rec: 0, lever: -1, phase: 0, flashT: 0, tracer: null, tracerT: 0 };
function gunMat(col, emis) { const m = new THREE.MeshLambertMaterial({ color: col, emissive: emis || 0x000000 }); m.depthTest = false; m.depthWrite = false; return m; }
function gunBox(parent, w, h, d, col, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gunMat(col)); m.position.set(x, y, z); m.renderOrder = 999; parent.add(m); return m; }
function buildGunModels() {
  const gold = G.goldGuns, steel = gold ? 0xd9a520 : 0x3a3d44, brass = gold ? 0xf2c440 : 0xc9a040, wood = gold ? 0xb8860b : 0x7a4a22;
  if (GUNV.g) { G.camera.remove(GUNV.g); } GUNV.g = new THREE.Group(); G.camera.add(GUNV.g); GUNV.models = {};
  // repeater rifle (pointing down −z)
  const r = new THREE.Group(); GUNV.g.add(r); GUNV.models.rifle = r;
  gunBox(r, 0.035, 0.035, 0.78, steel, 0, 0.02, -0.47); gunBox(r, 0.028, 0.028, 0.62, steel, 0, -0.015, -0.4);   // barrel + magazine tube
  gunBox(r, 0.05, 0.05, 0.3, wood, 0, -0.005, -0.25); gunBox(r, 0.07, 0.1, 0.2, brass, 0, 0, -0.02);              // forend, brass receiver
  const stock = gunBox(r, 0.06, 0.11, 0.34, wood, 0, -0.04, 0.22); stock.rotation.x = 0.12;
  gunBox(r, 0.012, 0.03, 0.012, steel, 0, 0.05, -0.84);                                                             // front sight
  const lever = new THREE.Group(); lever.position.set(0, -0.05, 0.04); r.add(lever); gunBox(lever, 0.018, 0.09, 0.018, steel, 0, -0.045, 0); gunBox(lever, 0.018, 0.018, 0.1, steel, 0, -0.09, -0.04);
  r.userData = { lever, muzzle: new THREE.Vector3(0, 0.02, -0.88), rest: [0.16, -0.16, -0.46] }; r.scale.setScalar(0.5);
  // six-shooter
  const v = new THREE.Group(); GUNV.g.add(v); GUNV.models.revolver = v;
  gunBox(v, 0.035, 0.04, 0.24, steel, 0, 0.03, -0.2); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 10), gunMat(gold ? 0xf2c440 : 0x9aa4ae));
  cyl.rotation.x = Math.PI / 2; cyl.position.set(0, 0.02, -0.04); cyl.renderOrder = 999; v.add(cyl);
  gunBox(v, 0.045, 0.06, 0.1, steel, 0, 0.02, 0.04); const grip = gunBox(v, 0.045, 0.13, 0.06, gold ? 0xf2e0a0 : 0x6a3a1a, 0, -0.07, 0.1); grip.rotation.x = 0.35;
  const hammer = gunBox(v, 0.015, 0.04, 0.02, steel, 0, 0.07, 0.08); gunBox(v, 0.012, 0.025, 0.012, steel, 0, 0.06, -0.31);
  v.userData = { cyl, hammer, muzzle: new THREE.Vector3(0, 0.03, -0.33), rest: [0.17, -0.15, -0.42] }; v.scale.setScalar(0.6);
  // muzzle flash: two crossed bright quads, shown for a blink
  const fm = new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const flash = new THREE.Group(); for (const ry of [0, Math.PI / 2]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), fm); q.rotation.y = ry; q.renderOrder = 1000; flash.add(q); }
  const core = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), fm); core.renderOrder = 1000; flash.add(core); flash.visible = false; GUNV.g.add(flash); GUNV.flash = flash;
  for (const k in GUNV.models) GUNV.models[k].visible = false; }

function gunHeld() { const it = heldItem(); return it === "rifle" || it === "revolver" ? it : null; }
function gunVisible() { return G.view === 1 && G.started && !G.uiOpen && !P.gliding && !P.dead && !!gunHeld(); }

// called by shootRifle / shootRevolver: kick, flash, smoke, tracer, camera recoil; hit = the target entity (or null)
function gunFire(kind, hit) {
  if (!GUNV.g) buildGunModels();
  GUNV.rec = 1; GUNV.flashT = 0.05; if (kind === "rifle") GUNV.lever = 0; P.pitch = Math.min(1.5, P.pitch + (kind === "rifle" ? 0.03 : 0.022));
  const { o, d } = aimRay(), m = GUNV.models[kind];
  let mw = new THREE.Vector3(o.x + d.x * 0.9, o.y + d.y * 0.9 - 0.15, o.z + d.z * 0.9);
  if (m && gunVisible()) { m.updateMatrixWorld(true); mw = m.userData.muzzle.clone().applyMatrix4(m.matrixWorld); }
  burst(o.x + d.x * 5, o.y + d.y * 5 - 0.3, o.z + d.z * 5, [215, 212, 205], 3, 0.6, 0.4);         // smoke puff (out in front, not in your face)
  const len = hit ? Math.min(70, Math.hypot(hit.pos.x - o.x, hit.pos.y + (hit.h || 1.6) * 0.8 - o.y, hit.pos.z - o.z)) : 45;
  const end = new THREE.Vector3(o.x + d.x * len, o.y + d.y * len, o.z + d.z * len);
  if (!GUNV.tracer) { GUNV.tracer = new THREE.Line(new THREE.BufferGeometry().setFromPoints([mw, end]), new THREE.LineBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.8 })); G.scene.add(GUNV.tracer); }
  else GUNV.tracer.geometry.setFromPoints([mw, end]);
  GUNV.tracer.visible = true; GUNV.tracerT = 0.06;
  if (!hit && Math.random() < 0.45) SFX.ricochet(); }

// small ✕ around the crosshair, and an optional little word ("HAT SHOT!") under it
function hitMarker(word) { SFX.hitTick(); const el = $("hitmark"); el.classList.remove("go"); void el.offsetWidth; el.classList.add("go");
  if (word) { const w = $("hitword"); w.textContent = word; w.classList.remove("go"); void w.offsetWidth; w.classList.add("go"); } }
function hatMark() { if (!G.revShooting) SFX.ping(); hitMarker("HAT SHOT!"); }   // the six-shooter already pings via hatShotFx (11i-gallery)

function updateGunView(dt) {
  const vis = gunVisible(); if (!vis && !GUNV.g) return; if (!GUNV.g) buildGunModels();
  const held = vis ? gunHeld() : null;
  for (const k in GUNV.models) GUNV.models[k].visible = k === held;
  if (GUNV.tracerT > 0 && (GUNV.tracerT -= dt) <= 0) GUNV.tracer.visible = false;
  if (!held) { GUNV.flash.visible = false; return; }
  const m = GUNV.models[held], u = m.userData, sp = Math.hypot(P.vel.x, P.vel.z), walk = P.riding ? Math.min(1, P.riding.speed / 8 || 0) : Math.min(1, sp / 4);
  GUNV.phase += dt * (P.riding ? 9 : 7) * walk;
  GUNV.rec *= Math.exp(-dt * 12);
  const bobX = Math.sin(GUNV.phase) * 0.012 * walk, bobY = -Math.abs(Math.cos(GUNV.phase)) * 0.012 * walk;
  m.position.set(u.rest[0] + bobX, u.rest[1] + bobY - GUNV.rec * 0.006, u.rest[2] + GUNV.rec * (held === "rifle" ? 0.05 : 0.04));
  m.rotation.set(GUNV.rec * (held === "rifle" ? 0.28 : 0.45), 0.04 + bobX * 0.6, 0);
  if (held === "rifle" && GUNV.lever >= 0) { GUNV.lever += dt; const t = clamp((GUNV.lever - 0.12) / 0.32, 0, 1); u.lever.rotation.x = Math.sin(t * Math.PI) * 0.9; m.rotation.z = -Math.sin(t * Math.PI) * 0.12; if (t >= 1) GUNV.lever = -1; }
  if (held === "revolver") { u.cyl.rotation.y += dt * GUNV.rec * 25; u.hammer.rotation.x = -GUNV.rec * 0.8; }
  if (GUNV.flashT > 0) { GUNV.flashT -= dt; GUNV.flash.visible = true; GUNV.flash.position.copy(u.muzzle).applyMatrix4(m.matrix); GUNV.flash.rotation.z = Math.random() * 3; GUNV.flash.scale.setScalar(0.4 + Math.random() * 0.35); }
  else GUNV.flash.visible = false; }
