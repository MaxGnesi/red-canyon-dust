// ============================================================================
// 09c-guns.js — the guns you SEE: detailed little models of the repeater rifle, six-shooter (one or a pair),
// coach shotgun, Sharps long rifle with its brass scope, and the bolas. In first person they are drawn in their
// own pass on top of the world (own camera + lights), so they never poke into walls. They sway as you walk, kick
// on every shot with a muzzle flash, the rifle works its lever, the shotgun breaks open to reload, the cylinder
// turns. A small ✕ hit marker / "HAT SHOT!" pops near the crosshair on a hit. Cartoon only: guns shoot hats.
// The same models hang on the wall of the Tombstone Gunsmith (09d-arsenal.js). All 20 golden stars: GOLD guns.
// ============================================================================
"use strict";
const GUN_KINDS = ["rifle", "revolver", "shotgun", "sharps", "bolas"];
const GUNV = { scene: null, cam: null, g: null, models: {}, rec: 0, recL: 0, lever: -1, brk: -1, phase: 0, flashT: 0, flashOn: null, tracer: null, tracerT: 0, thrownT: 0, alt: false, show: false };

// ---------- materials & parts ----------
const _gm = {};
function gmat(col, kind = "matte") { const key = col + kind; if (_gm[key]) return _gm[key];
  const o = { color: col, specular: 0x111111, shininess: 8 };
  if (kind === "steel") Object.assign(o, { specular: 0x8a929c, shininess: 70 });
  if (kind === "brass") Object.assign(o, { specular: 0xffe2a0, shininess: 90 });
  if (kind === "wood") Object.assign(o, { specular: 0x3a2410, shininess: 22 });
  if (kind === "glass") Object.assign(o, { specular: 0xffffff, shininess: 140, emissive: 0x0c3048 });
  return (_gm[key] = new THREE.MeshPhongMaterial(o)); }
function gunPal(gold) { return gold
  ? { gold: true, steel: 0xd9a520, dark: 0xb88a18, blue: 0xc89a1c, brass: 0xf2c440, brass2: 0xffe080, wood: 0x8a5a1a, wood2: 0xa8702a, grip: 0xf2e6c8, case: 0xe0b030, leather: 0x8a5a2a }
  : { gold: false, steel: 0x8a929c, dark: 0x2a2d33, blue: 0x30363f, brass: 0xc9a040, brass2: 0xe6c470, wood: 0x6e3f1c, wood2: 0x8a5228, grip: 0xe8dcc0, case: 0x6a5a48, leather: 0x6a4428 }; }
function gunParts(parent) {
  const box = (w, h, d, col, kind, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gmat(col, kind)); m.position.set(x, y, z); m.rotation.x = rx; parent.add(m); return m; };
  const cyl = (r, len, col, kind, x, y, z, seg = 12, axis = "z") => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), gmat(col, kind));
    if (axis === "z") m.rotation.x = Math.PI / 2; else if (axis === "x") m.rotation.z = Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m; };
  const ball = (r, col, kind, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), gmat(col, kind)); m.position.set(x, y, z); parent.add(m); return m; };
  return { box, cyl, ball }; }

// ---------- the models (meters, pointing down −z, origin at the receiver) ----------
function makeRifle(c) { const g = new THREE.Group(), { box, cyl } = gunParts(g);
  cyl(0.018, 0.62, c.blue, "steel", 0, 0.03, -0.5, 8); cyl(0.021, 0.02, c.dark, "steel", 0, 0.03, -0.81, 8);        // octagon barrel + crown
  cyl(0.014, 0.5, c.dark, "steel", 0, -0.008, -0.42); cyl(0.026, 0.016, c.dark, "steel", 0, 0.012, -0.66);         // magazine tube, barrel band
  box(0.05, 0.045, 0.26, c.wood, "wood", 0, 0.005, -0.27); box(0.051, 0.006, 0.24, c.wood2, "wood", 0, 0.018, -0.27);   // forend with grain
  box(0.062, 0.1, 0.2, c.brass, "brass", 0, 0, -0.03); box(0.064, 0.05, 0.12, c.brass2, "brass", 0, -0.005, -0.03);  // brass receiver, engraved panel
  box(0.066, 0.018, 0.045, c.dark, "steel", 0, -0.022, -0.075);                                                       // loading gate
  box(0.03, 0.012, 0.01, c.dark, "steel", 0, 0.052, -0.2); box(0.006, 0.02, 0.01, c.brass2, "brass", 0, 0.055, -0.79);   // rear + front sight
  const hammer = box(0.014, 0.04, 0.02, c.dark, "steel", 0, 0.065, 0.065, -0.3);
  const lever = new THREE.Group(); lever.position.set(0, -0.05, 0.04); g.add(lever); const L = gunParts(lever);
  L.box(0.014, 0.07, 0.014, c.dark, "steel", 0, -0.035, -0.03); L.box(0.014, 0.014, 0.12, c.dark, "steel", 0, -0.07, 0.02); L.box(0.014, 0.05, 0.014, c.dark, "steel", 0, -0.045, 0.075);
  L.box(0.008, 0.03, 0.008, c.steel, "steel", 0, -0.02, -0.005);                                                     // trigger
  box(0.045, 0.07, 0.1, c.wood, "wood", 0, -0.02, 0.11, 0.25);                                                        // wrist
  box(0.055, 0.1, 0.26, c.wood, "wood", 0, -0.045, 0.26, 0.12); box(0.056, 0.01, 0.24, c.wood2, "wood", 0, -0.01, 0.26, 0.12);   // stock + grain
  box(0.058, 0.11, 0.012, c.brass, "brass", 0, -0.064, 0.392, 0.12);                                                  // brass butt plate
  g.userData = { lever, hammer, muzzle: new THREE.Vector3(0, 0.03, -0.83), rest: [0.15, -0.15, -0.42], kick: [0.05, 0.28], scale: 0.48 }; return g; }

function makeRevolver(c) { const g = new THREE.Group(), { box, cyl } = gunParts(g);
  cyl(0.013, 0.2, c.blue, "steel", 0, 0.035, -0.17, 8); cyl(0.007, 0.15, c.dark, "steel", 0.012, 0.014, -0.15, 8);  // barrel, ejector housing
  box(0.005, 0.014, 0.01, c.dark, "steel", 0, 0.052, -0.265);                                                         // front sight
  box(0.036, 0.06, 0.1, c.case, "steel", 0, 0.02, -0.01); box(0.03, 0.01, 0.1, c.blue, "steel", 0, 0.056, -0.01);     // frame, top strap
  const cylG = new THREE.Group(); cylG.position.set(0, 0.02, -0.02); g.add(cylG); const C = gunParts(cylG);           // the cylinder turns
  C.cyl(0.034, 0.075, c.steel, "steel", 0, 0, 0, 6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; C.cyl(0.0075, 0.006, 0x111114, "matte", Math.cos(a) * 0.02, Math.sin(a) * 0.02, -0.038, 8); C.cyl(0.0045, 0.006, c.brass, "brass", Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0.037, 8); }
  const hammer = new THREE.Group(); hammer.position.set(0, 0.05, 0.04); g.add(hammer); const H = gunParts(hammer);
  H.box(0.012, 0.035, 0.015, c.dark, "steel", 0, 0.012, 0.006, -0.4); H.box(0.016, 0.008, 0.02, c.dark, "steel", 0, 0.03, 0.016, -0.4);
  box(0.01, 0.008, 0.055, c.brass, "brass", 0, -0.032, 0.0); box(0.01, 0.028, 0.008, c.brass, "brass", 0, -0.02, -0.027);   // brass trigger guard
  box(0.006, 0.024, 0.006, c.steel, "steel", 0, -0.016, 0.006);                                                       // trigger
  const grip = new THREE.Group(); grip.position.set(0, -0.02, 0.05); grip.rotation.x = 0.35; g.add(grip); const R = gunParts(grip);
  R.box(0.03, 0.1, 0.045, c.blue, "steel", 0, -0.045, 0); R.box(0.036, 0.085, 0.038, c.grip, "wood", 0, -0.05, 0.002);   // backstrap + ivory grips
  R.cyl(0.005, 0.04, c.brass, "brass", 0, -0.045, 0, 8, "x"); R.box(0.034, 0.01, 0.05, c.brass, "brass", 0, -0.098, 0);
  g.userData = { cyl: cylG, hammer, muzzle: new THREE.Vector3(0, 0.035, -0.275), rest: [0.16, -0.14, -0.38], kick: [0.04, 0.45], scale: 0.62 }; return g; }

function makeShotgun(c) { const g = new THREE.Group(), { box, cyl } = gunParts(g);
  const brk = new THREE.Group(); brk.position.set(0, 0, -0.09); g.add(brk); const K = gunParts(brk);                 // barrels swing down on the hinge to reload
  for (const x of [-0.019, 0.019]) { K.cyl(0.019, 0.5, c.blue, "steel", x, 0.03, -0.27, 14); K.cyl(0.0135, 0.004, 0x0c0c0e, "matte", x, 0.03, -0.521, 12); }
  K.box(0.01, 0.008, 0.48, c.dark, "steel", 0, 0.052, -0.27); K.ball(0.005, c.brass2, "brass", 0, 0.06, -0.5);        // rib, brass bead
  K.box(0.066, 0.032, 0.2, c.wood, "wood", 0, -0.002, -0.13); K.box(0.067, 0.006, 0.18, c.wood2, "wood", 0, 0.012, -0.13);   // forend
  box(0.072, 0.07, 0.12, c.steel, "steel", 0, 0.02, -0.03); box(0.074, 0.04, 0.07, c.brass2, "brass", 0, 0.015, -0.03);      // engraved receiver
  cyl(0.012, 0.078, c.dark, "steel", 0, 0, -0.09, 10, "x");                                                            // hinge pin
  const hams = []; for (const x of [-0.022, 0.022]) hams.push(box(0.012, 0.035, 0.018, c.dark, "steel", x, 0.068, 0.025, -0.35));
  box(0.006, 0.022, 0.006, c.steel, "steel", -0.006, -0.03, -0.01); box(0.006, 0.022, 0.006, c.steel, "steel", 0.006, -0.03, 0.01);   // double triggers
  box(0.01, 0.008, 0.07, c.dark, "steel", 0, -0.045, 0.0);
  box(0.05, 0.08, 0.1, c.wood, "wood", 0, -0.03, 0.09, 0.3); box(0.055, 0.095, 0.2, c.wood, "wood", 0, -0.04, 0.22, 0.12);
  box(0.056, 0.008, 0.18, c.wood2, "wood", 0, -0.002, 0.22, 0.12); box(0.058, 0.1, 0.012, c.brass, "brass", 0, -0.055, 0.322, 0.12);
  g.userData = { brk, hams, muzzle: new THREE.Vector3(0, 0.03, -0.62), rest: [0.15, -0.15, -0.4], kick: [0.08, 0.5], scale: 0.5 }; return g; }

function makeSharps(c) { const g = new THREE.Group(), { box, cyl } = gunParts(g);
  cyl(0.02, 0.8, c.blue, "steel", 0, 0.03, -0.5, 8); cyl(0.022, 0.02, c.dark, "steel", 0, 0.03, -0.9, 8);           // long octagon barrel
  cyl(0.012, 0.62, c.brass, "brass", 0, 0.088, -0.4, 14); cyl(0.018, 0.06, c.brass, "brass", 0, 0.088, -0.73, 14);   // brass scope tube + objective bell
  cyl(0.015, 0.05, c.brass, "brass", 0, 0.088, -0.07, 14); cyl(0.015, 0.003, 0x7fc8f0, "glass", 0, 0.088, -0.762, 14); cyl(0.012, 0.003, 0x7fc8f0, "glass", 0, 0.088, -0.044, 14);
  for (const z of [-0.18, -0.62]) box(0.014, 0.034, 0.018, c.dark, "steel", 0, 0.062, z);                             // scope mounts
  cyl(0.006, 0.02, c.brass2, "brass", 0.016, 0.088, -0.18, 8, "x");                                                    // adjuster knob
  box(0.062, 0.09, 0.14, c.case, "steel", 0, 0.01, 0.0);                                                               // case-hardened receiver, with mottling
  for (const [x, y, z, col] of [[0.032, 0.03, -0.03, 0x8a6a40], [0.032, -0.01, 0.04, 0x4a5a6a], [-0.032, 0.02, 0.02, 0x8a6a40], [-0.032, -0.02, -0.04, 0x4a5a6a]]) box(0.002, 0.03, 0.035, c.gold ? c.brass2 : col, "steel", x, y, z);
  const hammer = box(0.016, 0.045, 0.022, c.dark, "steel", 0, 0.07, 0.055, -0.3);
  const lever = new THREE.Group(); lever.position.set(0, -0.045, -0.02); g.add(lever); const L = gunParts(lever);
  L.box(0.014, 0.014, 0.14, c.dark, "steel", 0, -0.035, 0.05); L.box(0.014, 0.04, 0.014, c.dark, "steel", 0, -0.02, 0.12); L.box(0.008, 0.03, 0.008, c.steel, "steel", 0, -0.005, 0.03);
  box(0.052, 0.045, 0.32, c.wood, "wood", 0, 0.0, -0.3); box(0.054, 0.05, 0.03, 0x1a1210, "wood", 0, 0.0, -0.475);      // forend, ebony tip
  box(0.046, 0.075, 0.11, c.wood, "wood", 0, -0.02, 0.12, 0.25);
  for (let i = 0; i < 4; i++) box(0.047, 0.004, 0.08, 0x3a2210, "wood", 0, -0.035 + i * 0.012, 0.12, 0.25);            // checkering
  box(0.058, 0.108, 0.32, c.wood, "wood", 0, -0.05, 0.3, 0.12); box(0.059, 0.01, 0.3, c.wood2, "wood", 0, -0.01, 0.3, 0.12);
  box(0.06, 0.03, 0.08, c.brass, "brass", 0, -0.04, 0.3, 0.12); box(0.062, 0.115, 0.012, c.brass, "brass", 0, -0.07, 0.462, 0.12);   // patchbox, butt plate
  g.userData = { lever, hammer, muzzle: new THREE.Vector3(0, 0.03, -0.92), rest: [0.15, -0.16, -0.42], kick: [0.07, 0.34], scale: 0.46 }; return g; }

function makeBolas(c) { const g = new THREE.Group(), { ball } = gunParts(g);
  ball(0.016, c.leather, "wood", 0, 0, 0);                                                                             // the knot in your hand
  const spin = new THREE.Group(); g.add(spin); const S = gunParts(spin);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, dx = Math.cos(a) * 0.09, dy = -0.2 - i * 0.03, dz = Math.sin(a) * 0.09, len = Math.hypot(dx, dy, dz);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, len, 5), gmat(0xd8b878, "matte")); cord.position.set(dx / 2, dy / 2, dz / 2);
    cord.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); spin.add(cord);
    S.ball(0.036, c.leather, "wood", dx, dy, dz); S.box(0.074, 0.008, 0.02, c.brass, "brass", dx, dy, dz); }            // leather balls with a brass band
  g.userData = { spin, muzzle: new THREE.Vector3(0, 0, -0.1), rest: [0.2, -0.02, -0.5], kick: [0.06, 0.6], scale: 0.45 }; return g; }

function makeGun(kind, gold) { const c = gunPal(gold);
  return ({ rifle: makeRifle, revolver: makeRevolver, shotgun: makeShotgun, sharps: makeSharps, bolas: makeBolas })[kind](c); }

// ---------- first-person view: its own little scene, drawn after the world ----------
function buildGunModels() {
  if (!GUNV.scene) { GUNV.scene = new THREE.Scene(); GUNV.cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 10);
    GUNV.hemi = new THREE.HemisphereLight(0xfff4e0, 0x5a4a3a, 1.1); GUNV.sun = new THREE.DirectionalLight(0xfff0d8, 1.6); GUNV.sun.position.set(-0.5, 1, 0.6);
    GUNV.scene.add(GUNV.hemi, GUNV.sun); }
  if (GUNV.g) GUNV.scene.remove(GUNV.g); GUNV.g = new THREE.Group(); GUNV.scene.add(GUNV.g); GUNV.models = {};
  for (const k of GUN_KINDS) { const m = makeGun(k, G.goldGuns); m.scale.setScalar(m.userData.scale); m.visible = false; GUNV.g.add(m); GUNV.models[k] = m; }
  const L = makeGun("revolver", G.goldGuns), u = L.userData; L.scale.set(-u.scale, u.scale, u.scale); u.rest = [-u.rest[0], u.rest[1], u.rest[2]]; L.visible = false; GUNV.g.add(L); GUNV.models.revolverL = L;   // the second six-shooter
  const fm = new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const flash = new THREE.Group(); for (const ry of [0, Math.PI / 2]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), fm); q.rotation.y = ry; flash.add(q); }
  flash.add(new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), fm)); flash.visible = false; GUNV.g.add(flash); GUNV.flash = flash; }
function renderGunView() { if (!GUNV.show || !GUNV.scene) return; const r = G.renderer;
  GUNV.cam.aspect = innerWidth / innerHeight; GUNV.cam.updateProjectionMatrix();
  if (G.hemi) { GUNV.hemi.intensity = 0.35 + G.hemi.intensity * 0.75; GUNV.sun.intensity = 0.4 + (G.sun ? G.sun.intensity : 1.6) * 0.7; }
  r.autoClear = false; r.clearDepth(); r.render(GUNV.scene, GUNV.cam); r.autoClear = true; }

function gunHeld() { const it = heldItem(); return GUN_KINDS.includes(it) ? it : null; }
function gunVisible() { return G.view === 1 && G.started && !G.uiOpen && !P.gliding && !P.dead && !!gunHeld() && !G.scoped; }

// world point of the muzzle (for the tracer): where the view model's muzzle sits, carried into the world camera
function muzzleWorld(kind) { const { o, d } = aimRay(), m = GUNV.models[kind]; if (!m || !gunVisible()) return new THREE.Vector3(o.x + d.x * 0.9, o.y + d.y * 0.9 - 0.15, o.z + d.z * 0.9);
  m.updateMatrixWorld(true); return m.userData.muzzle.clone().applyMatrix4(m.matrixWorld).applyMatrix4(G.camera.matrixWorld); }

// called by every shot: kick, flash, smoke, tracer, camera recoil; hit = the target entity (or null)
function gunFire(kind, hit, noTracer) {
  if (!GUNV.g) buildGunModels();
  let side = kind; if (kind === "revolver" && G.kit.dual) { GUNV.alt = !GUNV.alt; if (GUNV.alt) side = "revolverL"; }
  if (side === "revolverL") GUNV.recL = 1; else GUNV.rec = 1;
  GUNV.flashT = kind === "bolas" ? 0 : kind === "shotgun" ? 0.08 : 0.05; GUNV.flashOn = side;
  if (kind === "rifle" || kind === "sharps") GUNV.lever = 0; if (kind === "shotgun") GUNV.brk = 0; if (kind === "bolas") GUNV.thrownT = 0.8;
  P.pitch = Math.min(1.5, P.pitch + ({ rifle: 0.03, revolver: 0.022, shotgun: 0.06, sharps: 0.045, bolas: 0 })[kind]);
  if (kind === "bolas" || noTracer) return;
  const { o, d } = aimRay(), mw = muzzleWorld(side);
  burst(o.x + d.x * 5, o.y + d.y * 5 - 0.3, o.z + d.z * 5, [215, 212, 205], kind === "shotgun" ? 6 : 3, 0.6, 0.4);   // smoke puff (out in front, not in your face)
  const len = hit ? Math.min(120, Math.hypot(hit.pos.x - o.x, hit.pos.y + (hit.h || 1.6) * 0.8 - o.y, hit.pos.z - o.z)) : 45;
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
  if (GUNV.tracerT > 0 && (GUNV.tracerT -= dt) <= 0) GUNV.tracer.visible = false;
  const vis = gunVisible(); GUNV.show = vis; if (!vis) return; if (!GUNV.g) buildGunModels();
  const held = gunHeld(), dual = held === "revolver" && G.kit.dual;
  for (const k in GUNV.models) GUNV.models[k].visible = k === held || (k === "revolverL" && dual);
  const sp = Math.hypot(P.vel.x, P.vel.z), walk = P.riding ? Math.min(1, P.riding.speed / 8 || 0) : Math.min(1, sp / 4);
  GUNV.phase += dt * (P.riding ? 9 : 7) * walk; GUNV.rec *= Math.exp(-dt * 12); GUNV.recL *= Math.exp(-dt * 12);
  const bobX = Math.sin(GUNV.phase) * 0.012 * walk, bobY = -Math.abs(Math.cos(GUNV.phase)) * 0.012 * walk, breathe = Math.sin(G.clock * 1.6) * 0.003;
  const place = (m, rec) => { const u = m.userData; m.position.set(u.rest[0] + bobX, u.rest[1] + bobY + breathe - rec * 0.006, u.rest[2] + rec * u.kick[0]); m.rotation.set(rec * u.kick[1], (u.rest[0] > 0 ? 0.05 : -0.05) + bobX * 0.6, 0); };
  const m = GUNV.models[held], u = m.userData; place(m, GUNV.rec); if (dual) place(GUNV.models.revolverL, GUNV.recL);
  if ((held === "rifle" || held === "sharps") && GUNV.lever >= 0) { GUNV.lever += dt; const t = clamp((GUNV.lever - 0.12) / (held === "sharps" ? 0.45 : 0.32), 0, 1), s = Math.sin(t * Math.PI);
    u.lever.rotation.x = s * (held === "sharps" ? 0.6 : 0.9); m.rotation.z = -s * 0.12; u.hammer.rotation.x = -0.3 - s * 0.5; if (t >= 1) GUNV.lever = -1; }
  if (held === "shotgun" && GUNV.brk >= 0) { GUNV.brk += dt; const t = clamp((GUNV.brk - 0.25) / 0.6, 0, 1), s = Math.sin(t * Math.PI);
    u.brk.rotation.x = -s * 0.55; m.rotation.x += s * 0.25; m.rotation.z = s * 0.2; for (const h of u.hams) h.rotation.x = -0.35 - s * 0.6; if (t >= 1) GUNV.brk = -1; }
  if (held === "revolver") for (const r of dual ? [m, GUNV.models.revolverL] : [m]) { const rec = r === m ? GUNV.rec : GUNV.recL; r.userData.cyl.rotation.z += dt * rec * 25; r.userData.hammer.rotation.x = -rec * 0.8; }
  if (held === "bolas") { if (GUNV.thrownT > 0) GUNV.thrownT -= dt; m.visible = GUNV.thrownT <= 0; u.spin.rotation.y += dt * (G.input.act ? 14 : 1.5); }
  if (GUNV.flashT > 0) { GUNV.flashT -= dt; const fm = GUNV.models[GUNV.flashOn] || m; fm.updateMatrix(); GUNV.flash.visible = true; GUNV.flash.position.copy(fm.userData.muzzle).applyMatrix4(fm.matrix);
    GUNV.flash.rotation.z = Math.random() * 3; GUNV.flash.scale.setScalar((held === "shotgun" ? 0.9 : 0.5) + Math.random() * 0.35); }
  else GUNV.flash.visible = false; }
