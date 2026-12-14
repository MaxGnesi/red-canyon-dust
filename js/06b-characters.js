// ============================================================================
// 06b-characters.js — the four playable heroes (2 cowboys, 2 cowgirls, all wearing the
// Canyon Mask) as little voxel figures, their walk/ride animation, the third-person
// camera, and the 2D portraits used on the character-select screen.
// ============================================================================
"use strict";
function boxMesh(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); return m; }

// Merges every mesh under g (except subgroups marked userData.keep) into one vertex-coloured mesh (+ one for glowing parts): far fewer draw calls
function bakeGroup(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), BK = { lit: { p: [], n: [], c: [] }, glow: { p: [], n: [], c: [] } }, gone = [], v = new THREE.Vector3();
  const walk = o => { if (o !== g && o.userData.keep) return; for (const ch of o.children) walk(ch); if (!o.isMesh) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(m), geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, idx = geo.index;
    const col = o.material.color, b = o.material.isMeshBasicMaterial ? BK.glow : BK.lit, n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i++) { const j = idx ? idx.getX(i) : i; v.fromBufferAttribute(pos, j).applyMatrix4(m); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(nor, j).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); b.c.push(col.r, col.g, col.b); }
    gone.push(o); };
  walk(g);
  for (const o of gone) { o.parent.remove(o); o.geometry.dispose(); o.material.dispose(); }
  for (const k of ["lit", "glow"]) { const b = BK[k]; if (!b.p.length) continue; const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
    g.add(new THREE.Mesh(geo, k === "lit" ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshBasicMaterial({ vertexColors: true }))); }
  return g; }
// a soft dark oval on the ground under a figure, sized from its footprint, so nothing looks like it floats
let SHADOW_GEO = null, SHADOW_MAT = null;
function addShadow(g, k = 1) {
  if (!SHADOW_GEO) { SHADOW_GEO = new THREE.CircleGeometry(1, 18); SHADOW_MAT = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false }); }
  const ry = g.rotation.y, rx = g.rotation.x; g.rotation.set(0, 0, g.rotation.z); const p = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g), sz = bb.getSize(new THREE.Vector3()); g.rotation.set(rx, ry, g.rotation.z); g.position.copy(p);
  const s = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT); s.rotation.x = -Math.PI / 2; s.position.set((bb.min.x + bb.max.x) / 2, 0.04, (bb.min.z + bb.max.z) / 2);
  s.scale.set(Math.max(0.25, Math.min(sz.x, 4) * 0.5 * k), Math.max(0.3, Math.min(sz.z, 7) * 0.45 * k), 1); s.renderOrder = 1; s.userData.keep = true; g.add(s); return s; }
function bakeRig(g, parts) { for (const p of parts) if (p) { bakeGroup(p); p.userData.keep = true; } return bakeGroup(g); }
// Builds a figure. Origin at the feet, facing -Z (same as the camera at yaw 0).
function buildCharacter(c) {
  const g = new THREE.Group(), s = 1 / 16; // 1 pixel = 1/16 block
  const part = (w, h, d, col, x, y, z) => boxMesh(w * s, h * s, d * s, col, x * s, y * s, z * s);
  const angry = !!c.angry, dk = shadeHex(c.hair, 0.55), lea = 0x3a2414, silver = 0xc8ccd2;
  const hipL = new THREE.Group(), hipR = new THREE.Group(); hipL.position.set(-2 * s, 12 * s, 0); hipR.position.set(2 * s, 12 * s, 0);
  for (const hp of [hipL, hipR]) { hp.add(part(4, 9, 4, c.pants, 0, -4.5, 0), part(4.4, 3.5, 5, c.boots, 0, -10.2, -0.4), part(4.6, 0.8, 5.4, shadeHex(c.boots, 0.6), 0, -11.6, -0.4));
    hp.add(part(4.5, 1, 4.6, shadeHex(c.boots, 1.25), 0, -8.4, -0.2));                                            // boot top
    hp.add(part(0.6, 0.6, 1.6, silver, 0, -10.6, 2.6), part(0.4, 1.4, 1.4, silver, 0, -10.6, 3.5)); }              // spurs
  const body = new THREE.Group(); body.position.y = 12 * s;
  body.add(part(8, 11, 4.4, c.shirt, 0, 5.5, 0));
  for (const sx of [-1, 1]) body.add(part(2.9, 9, 1, c.vest, sx * 2.75, 5.5, -2.2));                              // open vest: two front panels…
  body.add(part(8.4, 9, 1, c.vest, 0, 5.5, 2.2));                                                                  // …and the back
  for (const y of [3.4, 5.6, 7.8]) body.add(part(0.7, 0.7, 0.4, 0xeee4cc, 0, y, -2.35));                           // shirt buttons
  body.add(part(1.6, 1.2, 0.4, shadeHex(c.shirt, 0.8), -2.2, 7.6, -2.75));                                         // a little pocket flap on the vest
  body.add(part(8.6, 1.5, 4.8, lea, 0, 0.6, 0)); body.add(part(2, 1.6, 0.6, 0xd9b44a, 0, 0.6, -2.5));              // belt and buckle
  body.add(part(6, 2.4, 4.8, c.bandana, 0, 10.6, -0.2));                                                           // bandana around the neck…
  if (!c.bandit) { body.add(part(4.4, 1.2, 0.5, c.bandana, 0, 9.0, -2.75), part(2.8, 1.2, 0.5, c.bandana, 0, 7.9, -2.75), part(1.2, 1.0, 0.5, c.bandana, 0, 6.9, -2.75)); } // …tied in a triangle at the front
  if (c.mask !== c.skin || c.holster || angry) { body.add(part(1.6, 3.8, 2.2, 0x5a3418, 4.9, -1.4, -0.3), part(1.1, 2, 1.2, 0x2a1e16, 4.9, 1.2, 0.1)); } // holster + revolver grip
  if (c.kind === "cowgirl") body.add(part(9, 4, 5, c.shirt, 0, -1.2, 0)); // a riding skirt over the trousers
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-5.4 * s, 22 * s, 0); armR.position.set(5.4 * s, 22 * s, 0);
  for (const a of [armL, armR]) a.add(part(3, 10, 3, c.shirt, 0, -5, 0), part(3.3, 1, 3.3, shadeHex(c.shirt, 0.85), 0, -9.4, 0), part(3, 2, 3, c.skin, 0, -10.6, 0));
  const head = new THREE.Group(); head.position.y = 23 * s;
  head.add(part(7, 7, 7, c.skin, 0, 3.5, 0));
  head.add(part(7.4, 2, 7.4, c.mask, 0, 4.4, 0));            // the Canyon Mask (folk: same as skin)
  for (const sx of [-1, 1]) { head.add(part(1.5, 1.3, 0.4, 0xffffff, sx * 1.8, 4.4, -3.8), part(0.8, 1.0, 0.3, 0x2a1a10, sx * 1.6, 4.3, -4.05), part(0.35, 0.35, 0.2, 0xffffff, sx * 1.4, 4.65, -4.2));
    const br = part(2.2, 0.6, 0.5, dk, sx * 1.8, 5.6, -3.85); br.rotation.z = angry ? sx * 0.38 : sx * -0.12; head.add(br); }  // brows: V for villains, relaxed for friends
  head.add(part(1.2, 1.6, 1.0, shadeHex(c.skin, 0.88), 0, 3.0, -3.95));                                           // nose
  if (c.bandit) head.add(part(7.6, 3.6, 7.6, c.bandana, 0, 1.6, -0.1), part(3, 2, 0.5, c.bandana, 0, -0.6, -3.7));  // bandana pulled up over the face
  else { if (angry) head.add(part(2.6, 0.5, 0.3, 0x5a2018, 0, 1.4, -3.6), part(0.5, 0.5, 0.3, 0x5a2018, -1.3, 1.0, -3.6), part(0.5, 0.5, 0.3, 0x5a2018, 1.3, 1.0, -3.6)); // scowl
    else head.add(part(2.4, 0.5, 0.3, 0x8a3a2a, 0, 1.3, -3.6), part(0.5, 0.5, 0.3, 0x8a3a2a, -1.4, 1.7, -3.6), part(0.5, 0.5, 0.3, 0x8a3a2a, 1.4, 1.7, -3.6)); // smile
    if (c.beard) head.add(part(7.2, 2.6, 1.0, c.hair, 0, 0.9, -3.4), part(1, 4.4, 6.4, c.hair, -3.5, 2.0, -0.2), part(1, 4.4, 6.4, c.hair, 3.5, 2.0, -0.2));
    if (c.stache || c.beard) head.add(part(3.8, 0.9, 0.6, shadeHex(c.hair, 0.9), 0, 2.05, -3.85), part(0.9, 1.4, 0.6, shadeHex(c.hair, 0.9), -1.6, 1.5, -3.85), part(0.9, 1.4, 0.6, shadeHex(c.hair, 0.9), 1.6, 1.5, -3.85)); }
  head.add(part(7.4, 2.2, 7.4, c.hair, 0, 6.4, 0.2));
  if (c.hairLong) { head.add(part(7.4, 8, 2, c.hair, 0, 1.5, 3.4)); head.add(part(2, 6, 2, c.hair, 0, -3, 4.2)); } // ponytail / braid
  // the hat lives in its own group at the brim height (the quick-draw pops it off)
  const hat = new THREE.Group(); hat.position.y = 7.4 * s; const hp = (w, h, d, col, x, y, z) => part(w, h, d, col, x, y - 7.4, z);
  hat.add(hp(13, 0.8, 13, c.hat, 0, 7.4, 0));                                                                       // brim
  hat.add(hp(7, 3.2, 7, c.hat, 0, 9.4, 0), hp(6, 1, 6.4, c.hat, 0, 11.4, 0.2)); hat.add(hp(7.2, 1, 7.2, c.band, 0, 8.3, 0)); // crown (pinched at the top) and band
  hat.add(hp(1.2, 0.5, 5, shadeHex(c.hat, 0.7), 0, 11.95, 0.3), hp(1.4, 1.4, 0.4, shadeHex(c.hat, 0.8), -2.2, 10.8, -3.4), hp(1.4, 1.4, 0.4, shadeHex(c.hat, 0.8), 2.2, 10.8, -3.4)); // the crease and front pinches
  hat.add(hp(13, 0.6, 1.4, c.hat, 0, 8.0, -6.4)); hat.add(hp(13, 0.6, 1.4, c.hat, 0, 8.0, 6.4)); // brim curled up at the sides
  head.add(hat);
  const hand = new THREE.Group(); hand.position.set(0, -11.4 * s, -0.4 * s); armR.add(hand);
  g.add(hipL, hipR, body, armL, armR, head);
  g.userData = { hipL, hipR, armL, armR, head, body, hand, hat };
  bakeGroup(hat); hat.userData.keep = true; hand.userData.keep = true;
  bakeRig(g, [hipL, hipR, body, armL, armR, head]); return g; }
// average colour of a block's side tile (for the little block the hero carries)
const _bcol = {}; function blockAvgCol(id) { if (_bcol[id] != null) return _bcol[id]; let c = 0x9a8a6a;
  try { const t = Array.isArray(TILE[id]) ? TILE[id][1] ?? TILE[id][0] : TILE[id], d = actx.getImageData((t % AT) * TS, Math.floor(t / AT) * TS, TS, TS).data; let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } if (n) c = (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n); } catch (e) {}
  return (_bcol[id] = c); }
// What the hero holds in the right hand in third person
function heldPropMesh(it) { const g = new THREE.Group(), s = 1 / 16, P_ = (w, h, d, col, x, y, z) => g.add(boxMesh(w * s, h * s, d * s, col, x * s, y * s, z * s));
  if (it === "revolver") { P_(1, 1.2, 4.4, 0x3a3a40, 0, 0.6, -2.6); P_(1.6, 1.6, 1.8, 0x5a5a62, 0, 0.4, -1.2); P_(1, 2.6, 1.2, 0x6a4020, 0, -0.8, -0.3); }
  else if (it === "rifle") { P_(0.9, 1, 12, 0x3a3a40, 0, 0.6, -5); P_(1.2, 1.6, 6, 0x7a4a22, 0, 0, 2); P_(1.2, 2.4, 2, 0x7a4a22, 0, -0.6, 4.6); }
  else if (it === "shotgun") { P_(1.2, 1.2, 8, 0x30363f, 0, 0.6, -4); P_(1.4, 1.6, 2, 0x8a929c, 0, 0.3, -0.4); P_(1.2, 2.2, 4, 0x6e3f1c, 0, -0.4, 2.4); }
  else if (it === "sharps") { P_(1, 1, 14, 0x30363f, 0, 0.6, -6); P_(0.6, 0.6, 9, 0xc9a040, 0, 1.6, -4); P_(1.2, 1.6, 7, 0x6e3f1c, 0, 0, 2); P_(1.2, 2.4, 2, 0x6e3f1c, 0, -0.6, 5.2); }
  else if (it === "bolas") { for (let i = 0; i < 3; i++) P_(1.3, 1.3, 1.3, 0x6a4428, Math.cos(i * 2.1) * 1.6, -3 - i * 0.4, -0.6 + Math.sin(i * 2.1) * 1.6); }
  else if (it === "pick") { P_(0.9, 11, 0.9, 0x8a5a2a, 0, 3, -0.6); P_(1, 1.2, 8, 0x9a9aa2, 0, 8.4, -0.6); }
  else if (it === "lasso") { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; P_(0.8, 0.8, 0.8, 0xc8a060, Math.cos(a) * 2.6, -0.6 + Math.sin(a) * 2.6, -0.6); } }
  else if (it === "spyglass") { P_(1.4, 1.4, 6, 0xb08a3a, 0, 0.4, -2); P_(1.8, 1.8, 1, 0x3a2a1a, 0, 0.4, -5); }
  else if (it === "pan") { P_(6, 0.6, 6, 0x5a5a5a, 0, 0, -3); P_(6.4, 1.2, 0.6, 0x4a4a4a, 0, 0.4, -6); }
  else if (it === "tnt") { P_(1.6, 4, 1.6, 0xc0302a, 0, 0.4, -1); P_(0.3, 1.4, 0.3, 0xe8e0c8, 0, 3, -1); }
  else if (it === "camp") { P_(4, 3, 3, 0xd8c8a0, 0, -0.6, -0.4); }
  else if (typeof it === "number" && it > 0) { const col = blockAvgCol(it); P_(3.2, 3.2, 3.2, col, 0, 0, -1.4); }
  return bakeGroup(g); }

function setCharacter(i) {
  G.character = i; if (G.hero) { G.scene.remove(G.hero); }
  G.hero = buildCharacter(CHARACTERS[i]); G.scene.add(G.hero); }

function animateHero(dt) {
  const h = G.hero; if (!h) return; const u = h.userData;
  if (!u.shadow) u.shadow = addShadow(h, 1.1); const gy = surfaceY(Math.floor(P.pos.x), Math.floor(P.pos.z)); u.shadow.visible = !P.riding && P.pos.y - gy < 4; u.shadow.position.y = gy - P.pos.y + 0.04;
  h.visible = G.view === 3 && G.started;
  if (P.riding) { const r = P.riding; h.position.set(r.pos.x, (r.smy ?? r.pos.y) + (r.br ? r.br.seat : 1.05) + (r.bob || 0), r.pos.z); h.rotation.y = r.mesh.g.rotation.y; h.rotation.z = G.rodeoLean || 0;
    seatPose(u); u.body.rotation.x = 0.06; u.head.rotation.x = -P.pitch * 0.4;
    const it = heldItem(), armed = it === "revolver" || it === "rifle" || it === "shotgun" || it === "sharps" || it === "bolas" || it === "lasso" || it === "spyglass"; // left hand keeps the reins, right hand holds the gear
    if (armed) u.armR.rotation.set(G.input && G.input.act ? 1.45 : 1.2, 0, -0.05);
    if (u.hand && u.handIt !== it) { u.handIt = it; for (const ch of [...u.hand.children]) { u.hand.remove(ch); ch.geometry && ch.geometry.dispose(); } u.hand.add(heldPropMesh(it)); }
    return; }
  h.rotation.z = 0; h.scale.y = P.onTrain && G.input.duck ? 0.6 : 1; h.position.set(P.pos.x, P.pos.y, P.pos.z); let dy = P.yaw - h.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); h.rotation.y += dy * Math.min(1, dt * 12);
  const sw = Math.min(0.9, (P.speed || 0) * 0.14) * Math.sin(P.walkPhase || 0);
  u.hipL.rotation.set(sw, 0, 0); u.hipR.rotation.set(-sw, 0, 0); u.body.rotation.x = 0;
  u.armL.rotation.x = -sw * 0.8; u.armR.rotation.x = G.input && G.input.act ? -1.3 + Math.sin(G.clock * 18) * 0.4 : sw * 0.8;
  u.head.rotation.x = -P.pitch * 0.4;
  const it = heldItem(); if (u.hand && u.handIt !== it) { u.handIt = it; for (const ch of [...u.hand.children]) { u.hand.remove(ch); ch.geometry && ch.geometry.dispose(); } u.hand.add(heldPropMesh(it)); } }

// ---------- Camera ----------
const _camT = new THREE.Vector3();
function updateCamera(dt) {
  const cam = G.camera, eye = eyePos();
  cam.rotation.set(P.pitch, P.yaw, G.camRoll || 0, "YXZ"); const duck = P.onTrain && G.input.duck ? 0.75 : 0;
  eye.y -= duck; if (G.view === 1) { cam.position.copy(eye);
    if (P.riding) { // first person in the saddle: half the bob, and steps up/down ease in instead of jolting
      const want = eye.y + (P.riding.bob || 0) * 0.5; G.rideY = G.rideY == null || Math.abs(G.rideY - want) > 3 ? want : lerp(G.rideY, want, Math.min(1, dt * 9)); cam.position.y = G.rideY; }
    else G.rideY = null; return; }
  const back = new THREE.Vector3(Math.sin(P.yaw) * Math.cos(P.pitch), -Math.sin(P.pitch), Math.cos(P.yaw) * Math.cos(P.pitch));
  const want = (P.riding ? 6 : 4.2 + (G.glideCam || 0) * 1.6) * (G.camZoom || 1); let dist = want;
  _camT.copy(eye); G.glideCam = lerp(G.glideCam || 0, P.gliding ? 1 : 0, Math.min(1, dt * 3)); _camT.y += 0.25 + G.glideCam * 1.9; // gliding: look down onto the canvas wings
  // over-the-shoulder: shift right so the hero never hides the crosshair (stop short of walls)
  const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw), sh = G.rodeo ? 0 : P.riding ? 1.0 : 0.8; let so = 0;
  for (let d = 0.2; d <= sh + 0.01; d += 0.2) { if (OPAQUE[get(Math.floor(_camT.x + rx * (d + 0.3)), Math.floor(_camT.y), Math.floor(_camT.z + rz * (d + 0.3)))]) break; so = d; }
  G.camSide = lerp(G.camSide ?? so, so, Math.min(1, dt * 6)); _camT.x += rx * G.camSide; _camT.z += rz * G.camSide;
  for (let d = 0.3; d <= want; d += 0.25) { const x = _camT.x + back.x * d, y = _camT.y + back.y * d, z = _camT.z + back.z * d; if (OPAQUE[get(Math.floor(x), Math.floor(y), Math.floor(z))]) { dist = Math.max(0.4, d - 0.35); break; } }
  G.camDist = lerp(G.camDist || dist, dist, dist < (G.camDist || dist) ? (P.onTrain || P.gliding || (P.riding && (P.riding.speed || 0) > 9) ? Math.min(1, dt * 9) : 1) : Math.min(1, dt * 4)); // moving fast (train roof, gliding, galloping), walls and trees flash past: ease in instead of snapping into the hero's back
  cam.position.set(_camT.x + back.x * G.camDist, _camT.y + back.y * G.camDist, _camT.z + back.z * G.camDist); }

// ---------- Portraits for the character select screen ----------
// the real 3D voxel hero, head and shoulders, lit like a studio photo (cached; falls back to the flat drawing below)
const _portraits = new Map(); let _pr = null;
function portrait(c, size = 96) {
  const key = c.name + size; if (_portraits.has(key)) return _portraits.get(key);
  let url = null; try { url = portrait3D(c, 256); } catch (e) { console.warn("3D portrait failed", e); }
  url = url || portrait2D(c, size); _portraits.set(key, url); return url; }
function portrait3D(c, S) {
  if (!_pr) { _pr = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); _pr.setSize(S, S); _pr.setPixelRatio(1); }
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  sc.add(new THREE.HemisphereLight(0xfff4e0, 0x6a4a30, 1.5));
  const key = new THREE.DirectionalLight(0xffe2b0, 2.2); key.position.set(-2.5, 3.5, -3); sc.add(key);
  const rim = new THREE.DirectionalLight(0xffa060, 1.4); rim.position.set(3, 2, 2.5); sc.add(rim);
  const hero = buildCharacter(c); hero.rotation.y = 0.38; sc.add(hero);
  const u = hero.userData; if (u.armR) u.armR.rotation.set(0.15, 0, -0.08); if (u.armL) u.armL.rotation.set(-0.1, 0, 0.08); if (u.head) u.head.rotation.set(0.05, 0.12, 0);
  cam.position.set(-0.55, 1.78, -3.3); cam.lookAt(0.05, 1.62, 0);
  _pr.setClearColor(0x000000, 0); _pr.render(sc, cam);
  const cv = document.createElement("canvas"); cv.width = cv.height = S; const g = cv.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, S); sky.addColorStop(0, "#f6c27a"); sky.addColorStop(0.62, "#f3dcae"); sky.addColorStop(0.63, "#d08a52"); sky.addColorStop(1, "#a85a34");
  g.fillStyle = sky; g.fillRect(0, 0, S, S);
  g.fillStyle = "rgba(150,70,40,0.55)"; g.beginPath(); g.moveTo(0, S * 0.63); g.lineTo(S * 0.12, S * 0.5); g.lineTo(S * 0.3, S * 0.5); g.lineTo(S * 0.36, S * 0.63); g.fill(); // a little mesa
  g.beginPath(); g.moveTo(S * 0.7, S * 0.63); g.lineTo(S * 0.76, S * 0.46); g.lineTo(S * 0.95, S * 0.46); g.lineTo(S, S * 0.55); g.lineTo(S, S * 0.63); g.fill();
  g.drawImage(_pr.domElement, 0, 0, S, S);
  sc.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  return cv.toDataURL(); }
function portrait2D(c, size = 96) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const g = cv.getContext("2d"), k = size / 16;
  const col = n => "#" + n.toString(16).padStart(6, "0"), r = (x, y, w, h, n) => { g.fillStyle = col(n); g.fillRect(x * k, y * k, w * k, h * k); };
  r(0, 0, 16, 16, 0xf3d9a4); r(0, 11, 16, 5, 0xd9a86a);           // sky and desert behind
  if (c.hairLong) r(3, 6, 10, 8, c.hair);
  r(2, 12, 12, 4, c.shirt); r(3, 12, 3, 4, c.vest); r(10, 12, 3, 4, c.vest); r(5, 11, 6, 2, c.bandana);
  r(4, 5, 8, 7, c.skin); r(4, 6.5, 8, 2, c.mask); r(5.2, 7, 1.4, 1, 0xffffff); r(9.4, 7, 1.4, 1, 0xffffff);
  r(4, 4.6, 8, 1.6, c.hair); r(1, 4, 14, 1.2, c.hat); r(4, 1, 8, 3.2, c.hat); r(4, 3, 8, 0.8, c.band);
  r(7, 10, 2, 0.6, 0x9a4a3a);
  return cv.toDataURL(); }
