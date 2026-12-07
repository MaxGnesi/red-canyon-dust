// ============================================================================
// 06b-characters.js — the four playable heroes (2 cowboys, 2 cowgirls, all wearing the
// Canyon Mask) as little voxel figures, their walk/ride animation, the third-person
// camera, and the 2D portraits used on the character-select screen.
// ============================================================================
"use strict";
function boxMesh(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); return m; }

// Builds a figure. Origin at the feet, facing -Z (same as the camera at yaw 0).
function buildCharacter(c) {
  const g = new THREE.Group(), s = 1 / 16; // 1 pixel = 1/16 block
  const part = (w, h, d, col, x, y, z) => boxMesh(w * s, h * s, d * s, col, x * s, y * s, z * s);
  const hipL = new THREE.Group(), hipR = new THREE.Group(); hipL.position.set(-2 * s, 12 * s, 0); hipR.position.set(2 * s, 12 * s, 0);
  hipL.add(part(4, 9, 4, c.pants, 0, -4.5, 0), part(4.4, 3.5, 5, c.boots, 0, -10.2, -0.4)); hipR.add(part(4, 9, 4, c.pants, 0, -4.5, 0), part(4.4, 3.5, 5, c.boots, 0, -10.2, -0.4));
  const body = new THREE.Group(); body.position.y = 12 * s;
  body.add(part(8, 11, 4.4, c.shirt, 0, 5.5, 0));
  body.add(part(8.4, 9, 1, c.vest, 0, 5.5, -2.2 + 0.0)); // vest front
  body.add(part(8.4, 9, 1, c.vest, 0, 5.5, 2.2));
  body.add(part(8.6, 1.5, 4.8, 0x3a2414, 0, 0.6, 0)); body.add(part(2, 1.6, 0.6, 0xd9b44a, 0, 0.6, -2.5)); // belt and buckle
  body.add(part(6, 2.4, 4.8, c.bandana, 0, 10.6, -0.2)); // bandana around the neck
  if (c.kind === "cowgirl") body.add(part(9, 4, 5, c.shirt, 0, -1.2, 0)); // a riding skirt over the trousers
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-5.4 * s, 22 * s, 0); armR.position.set(5.4 * s, 22 * s, 0);
  armL.add(part(3, 10, 3, c.shirt, 0, -5, 0), part(3, 2, 3, c.skin, 0, -10.6, 0)); armR.add(part(3, 10, 3, c.shirt, 0, -5, 0), part(3, 2, 3, c.skin, 0, -10.6, 0));
  const head = new THREE.Group(); head.position.y = 23 * s;
  head.add(part(7, 7, 7, c.skin, 0, 3.5, 0));
  head.add(part(7.4, 2, 7.4, c.mask, 0, 4.4, 0));            // the Canyon Mask
  head.add(part(1.2, 1.2, 0.4, 0xffffff, -1.8, 4.4, -3.8)); head.add(part(1.2, 1.2, 0.4, 0xffffff, 1.8, 4.4, -3.8)); // eyes peeking through
  head.add(part(7.4, 2.2, 7.4, c.hair, 0, 6.4, 0.2));
  if (c.hairLong) { head.add(part(7.4, 8, 2, c.hair, 0, 1.5, 3.4)); head.add(part(2, 6, 2, c.hair, 0, -3, 4.2)); } // ponytail / braid
  head.add(part(13, 0.8, 13, c.hat, 0, 7.4, 0));               // hat brim
  head.add(part(7, 4, 7, c.hat, 0, 9.6, 0)); head.add(part(7.2, 1, 7.2, c.band, 0, 8.3, 0)); // crown and band
  head.add(part(13, 0.6, 1.4, c.hat, 0, 8.0, -6.4)); head.add(part(13, 0.6, 1.4, c.hat, 0, 8.0, 6.4)); // brim curled up at the sides
  g.add(hipL, hipR, body, armL, armR, head);
  g.userData = { hipL, hipR, armL, armR, head, body };
  return g; }

function setCharacter(i) {
  G.character = i; if (G.hero) { G.scene.remove(G.hero); }
  G.hero = buildCharacter(CHARACTERS[i]); G.scene.add(G.hero); }

function animateHero(dt) {
  const h = G.hero; if (!h) return; const u = h.userData;
  h.visible = G.view === 3 && G.started;
  if (P.riding) { const r = P.riding; h.position.set(r.pos.x, r.pos.y + (r.br ? r.br.seat : 1.05) + (r.bob || 0), r.pos.z); h.rotation.y = r.mesh.g.rotation.y; h.rotation.z = G.rodeoLean || 0;
    u.hipL.rotation.x = u.hipR.rotation.x = -1.2; u.hipL.rotation.z = -0.35; u.hipR.rotation.z = 0.35; u.armL.rotation.x = u.armR.rotation.x = -0.7; u.body.rotation.x = 0.1; return; }
  h.rotation.z = 0; h.scale.y = P.onTrain && G.input.duck ? 0.6 : 1; h.position.set(P.pos.x, P.pos.y, P.pos.z); let dy = P.yaw - h.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); h.rotation.y += dy * Math.min(1, dt * 12);
  const sw = Math.min(0.9, (P.speed || 0) * 0.14) * Math.sin(P.walkPhase || 0);
  u.hipL.rotation.set(sw, 0, 0); u.hipR.rotation.set(-sw, 0, 0); u.body.rotation.x = 0;
  u.armL.rotation.x = -sw * 0.8; u.armR.rotation.x = G.input && G.input.act ? -1.3 + Math.sin(G.clock * 18) * 0.4 : sw * 0.8;
  u.head.rotation.x = -P.pitch * 0.4; }

// ---------- Camera ----------
const _camT = new THREE.Vector3();
function updateCamera(dt) {
  const cam = G.camera, eye = eyePos();
  cam.rotation.set(P.pitch, P.yaw, G.camRoll || 0, "YXZ"); const duck = P.onTrain && G.input.duck ? 0.75 : 0;
  eye.y -= duck; if (G.view === 1) { cam.position.copy(eye); if (P.riding) cam.position.y += (P.riding.bob || 0); return; }
  const back = new THREE.Vector3(Math.sin(P.yaw) * Math.cos(P.pitch), -Math.sin(P.pitch), Math.cos(P.yaw) * Math.cos(P.pitch));
  const want = P.riding ? 6 : 4.2; let dist = want;
  _camT.copy(eye); _camT.y += 0.25;
  for (let d = 0.3; d <= want; d += 0.25) { const x = _camT.x + back.x * d, y = _camT.y + back.y * d, z = _camT.z + back.z * d; if (OPAQUE[get(Math.floor(x), Math.floor(y), Math.floor(z))]) { dist = Math.max(0.4, d - 0.35); break; } }
  G.camDist = lerp(G.camDist || dist, dist, dist < (G.camDist || dist) ? 1 : Math.min(1, dt * 4));
  cam.position.set(_camT.x + back.x * G.camDist, _camT.y + back.y * G.camDist, _camT.z + back.z * G.camDist); }

// ---------- Portraits for the character select screen ----------
function portrait(c, size = 96) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const g = cv.getContext("2d"), k = size / 16;
  const col = n => "#" + n.toString(16).padStart(6, "0"), r = (x, y, w, h, n) => { g.fillStyle = col(n); g.fillRect(x * k, y * k, w * k, h * k); };
  r(0, 0, 16, 16, 0xf3d9a4); r(0, 11, 16, 5, 0xd9a86a);           // sky and desert behind
  if (c.hairLong) r(3, 6, 10, 8, c.hair);
  r(2, 12, 12, 4, c.shirt); r(3, 12, 3, 4, c.vest); r(10, 12, 3, 4, c.vest); r(5, 11, 6, 2, c.bandana);
  r(4, 5, 8, 7, c.skin); r(4, 6.5, 8, 2, c.mask); r(5.2, 7, 1.4, 1, 0xffffff); r(9.4, 7, 1.4, 1, 0xffffff);
  r(4, 4.6, 8, 1.6, c.hair); r(1, 4, 14, 1.2, c.hat); r(4, 1, 8, 3.2, c.hat); r(4, 3, 8, 0.8, c.band);
  r(7, 10, 2, 0.6, 0x9a4a3a);
  return cv.toDataURL(); }
