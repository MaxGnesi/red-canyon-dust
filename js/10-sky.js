// ============================================================================
// 10-sky.js — the look of the open frontier: a gradient sky dome with a warm
// golden-hour glow around the sun, crisp daylight (white-gold sun, cool blue-violet
// shadows), a distant horizon of real terrain silhouettes past the fog, drifting
// dust motes, and tumbleweeds rolling across the dry country.
// ============================================================================
"use strict";

// ---------- Sky colours ----------
const SKY = {
  zenith: { day: new THREE.Color(0x3f8fe2), dusk: new THREE.Color(0x3c5c9e), night: new THREE.Color(0x050a1e) },
  horizon: { day: new THREE.Color(0xa9d6f6), dusk: new THREE.Color(0xf6a65e), night: new THREE.Color(0x141e3c) },
  glow: new THREE.Color(0xffb35c),            // the golden-hour glow that hugs the sun
  sunHigh: new THREE.Color(0xfff6e4), sunLow: new THREE.Color(0xffa65a),
  hemiSky: new THREE.Color(0xdcecff), hemiGold: new THREE.Color(0xffd6a8), hemiGround: new THREE.Color(0x5a5a80),
};
const _zen = new THREE.Color(), _hor = new THREE.Color(), _c = new THREE.Color(), _sunDir = new THREE.Vector3();
const SKY_STATE = { day: 1, gold: 0, sy: 1 };

let skyDome = null;
function initSky() {
  const geo = new THREE.SphereGeometry(360, 32, 16); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
  skyDome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  skyDome.renderOrder = -10; skyDome.frustumCulled = false; G.scene.add(skyDome);
  G.sunMesh.material.depthWrite = false; G.sunMesh.renderOrder = -9; G.moonMesh.renderOrder = -9; G.stars.renderOrder = -9;
  initHorizon(); initMotes(); }

function paintDome() {
  const pos = skyDome.geometry.attributes.position, col = skyDome.geometry.attributes.color, n = pos.count, g = SKY_STATE.gold;
  for (let i = 0; i < n; i++) { const x = pos.getX(i) / 360, y = pos.getY(i) / 360, z = pos.getZ(i) / 360;
    const up = Math.pow(clamp(y, 0, 1), 0.55); _c.copy(_hor).lerp(_zen, up);
    if (y < 0) _c.copy(_hor).multiplyScalar(1 - Math.min(0.25, -y));                        // below the horizon: a touch darker
    const s = Math.max(0, x * _sunDir.x + y * _sunDir.y + z * _sunDir.z);                       // closeness to the sun
    const glow = (Math.pow(s, 6) * 0.75 + Math.pow(s, 40) * 0.6) * (0.25 + g * 0.9) * SKY_STATE.day;
    _c.lerp(SKY.glow, Math.min(1, glow));
    col.setXYZ(i, _c.r, _c.g, _c.b); }
  col.needsUpdate = true; }

function updateSky(dt) {
  G.time = (G.time + dt / DAY_LEN) % 1;
  const a = (G.time - 0.25) * Math.PI * 2, sy = Math.sin(a), sx = Math.cos(a), day = clamp(sy * 3 + 0.3, 0, 1), dusk = clamp(1 - Math.abs(sy) * 4, 0, 1);
  const gold = clamp(1 - (sy - 0.02) * 3.2, 0, 1) * day;                                        // golden hour: the low sun, before setting
  G.night = sy < -0.08; SKY_STATE.day = day; SKY_STATE.gold = gold; SKY_STATE.sy = sy;
  _zen.copy(SKY.zenith.night).lerp(SKY.zenith.day, day).lerp(SKY.zenith.dusk, dusk * 0.45);
  _hor.copy(SKY.horizon.night).lerp(SKY.horizon.day, day).lerp(SKY.horizon.dusk, Math.max(dusk * 0.7, gold * 0.55));
  _sunDir.set(sx, sy, 0.24).normalize();
  if (skyDome) { skyDome.position.copy(G.camera.position); if ((G.frame & 3) === 0 || dt === 0) paintDome(); }
  G.renderer.setClearColor(_hor); G.scene.fog.color.copy(_hor);
  // light: crisp white-gold sun high up, warm amber when low; cool blue-violet shadows from the hemisphere
  G.hemi.intensity = 0.28 + day * 0.92; G.hemi.color.copy(SKY.hemiSky).lerp(SKY.hemiGold, gold * 0.6); G.hemi.groundColor.copy(SKY.hemiGround);
  G.sun.intensity = day * (1.95 - gold * 0.4); G.sun.color.copy(SKY.sunHigh).lerp(SKY.sunLow, gold);
  const c = G.camera.position; G.sun.position.set(c.x + sx * 100, c.y + sy * 100, c.z + 24); G.sun.target.position.copy(c);
  G.sunMesh.position.set(c.x + _sunDir.x * 300, c.y + _sunDir.y * 300, c.z + _sunDir.z * 300); G.sunMesh.lookAt(c);
  G.sunMesh.material.color.setRGB(1, 0.97 - gold * 0.2, 0.86 - gold * 0.42); G.sunMesh.scale.setScalar(1 + gold * 0.5);
  G.moonMesh.position.set(c.x - sx * 250, c.y - sy * 250, c.z - 60); G.moonMesh.lookAt(c);
  G.stars.position.copy(c); G.stars.material.opacity = clamp(-sy * 4, 0, 1);
  if (G.worldReady) updateHorizon(); }

// ---------- Distant horizon: real terrain silhouettes past the fog ----------
// For every compass direction we march outward from the player and keep the highest
// elevation angle, in two bands (middle distance and far away). Each band is drawn on a
// camera-centred open cylinder, coloured like the ground it came from and hazed into the sky.
// Beyond the map edge, a backdrop of hazy ranges keeps the world from ending in a void.
const HZ = { N: 256, bands: [{ r: 330, d0: 0, d1: 260 }, { r: 370, d0: 240, d1: 640 }], ox: -1e9, oz: -1e9, oy: 0, job: null, data: null, mesh: [], need: true };
function backdropHeight(x, z) {
  const ox = Math.max(0, -x, x - WX), oz = Math.max(0, -z, z - WZ), out = Math.hypot(ox, oz);
  const cx = clamp(x, 0, WX - 1), cz = clamp(z, 0, WZ - 1), w = regionWeights(cx, cz); let reg = 0; for (let i = 1; i < 4; i++) if (w[i] > w[reg]) reg = i;
  let h = 24 + Math.min(out, 80) * 0.35 + ridge(x, z, 70, 91) ** 1.5 * 26 + vn(x, z, 23, 92) * 6;
  if (reg >= 2) h = 22 + terrace(h - 22, 7);                                                   // desert edge: stepped mesas
  const col = reg === 0 ? (h > 48 ? [236, 240, 246] : [112, 120, 136]) : reg === 1 ? [150, 138, 108] : reg === 2 ? [178, 92, 58] : [172, 104, 72];
  return { h, col }; }
function sampleColumn(i, ox, oz, oy, band) {
  const a = i / HZ.N * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
  let best = -1, bd = band.d0, bc = [140, 130, 110];
  for (let d = band.d0; d <= band.d1; d += d < 200 ? 6 : 12) { const x = ox + dx * d, z = oz + dz * d; let h, col;
    if (x >= 0 && z >= 0 && x < WX && z < WZ) { const t = terrain(Math.floor(x), Math.floor(z)); h = t.wl ? Math.max(t.h, t.wl) : t.h;
      if (t.wl) col = [70, 130, 200]; else { const surf = surfaceFor(t.reg, t.sub, t.h - 1, false) || rockFor(t.reg, t.sub, t.h - 1, t.h - 1, x, z); col = TOPCOL[surf]; } }
    else { const b = backdropHeight(x, z); h = b.h; col = b.col; }
    const ang = (h - oy) / d; if (ang > best) { best = ang; bd = d; bc = col; } }
  return { ang: best, d: bd, col: bc }; }
function initHorizon() {
  for (const band of HZ.bands) { const n = HZ.N + 1, geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 2 * 3), 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 2 * 3), 3));
    const idx = []; for (let i = 0; i < HZ.N; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, c, b, d, a, c, b, c, d, b); } geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = band.r > 350 ? -8 : -7; G.scene.add(m); HZ.mesh.push(m); } }
function updateHorizon(budgetMs = 2.5) {
  const c = G.camera.position, fogFar = G.scene.fog.far;
  for (const m of HZ.mesh) m.position.set(c.x, 0, c.z);
  if (!HZ.job && (HZ.need || Math.hypot(c.x - HZ.ox, c.z - HZ.oz) > 48)) {                        // start a rebuild
    HZ.need = false; HZ.job = { ox: c.x, oz: c.z, oy: Math.max(22, c.y), i: 0, cols: HZ.bands.map(() => []) }; }
  const j = HZ.job;
  if (j) { const t0 = performance.now(); HZ.bands[0].d0 = fogFar * 0.92;
    while (j.i < HZ.N && performance.now() - t0 < budgetMs) { HZ.bands.forEach((b, k) => { j.cols[k][j.i] = sampleColumn(j.i, j.ox, j.oz, j.oy, b); }); j.i++; }
    if (j.i >= HZ.N) { HZ.data = j; HZ.ox = j.ox; HZ.oz = j.oz; HZ.oy = j.oy; HZ.job = null; buildHorizonGeometry(); } }
  if (HZ.data && (G.frame & 7) === 0) colourHorizon(); }
function buildHorizonGeometry() {
  HZ.bands.forEach((band, k) => { const m = HZ.mesh[k], pos = m.geometry.attributes.position, cols = HZ.data.cols[k];
    for (let i = 0; i <= HZ.N; i++) { const s = cols[i % HZ.N], a = i / HZ.N * Math.PI * 2, x = Math.sin(a) * band.r, z = Math.cos(a) * band.r;
      // keep the silhouette a little lower than the true angle so it sits just behind the fogged terrain, never above it
      const top = HZ.oy + Math.max(-0.05, s.ang) * band.r - (k ? 0 : 2);
      pos.setXYZ(i * 2, x, top, z); pos.setXYZ(i * 2 + 1, x, HZ.oy - band.r * 0.35, z); }
    pos.needsUpdate = true; m.visible = true; });
  colourHorizon(); }
function colourHorizon() {
  const fog = G.scene.fog.color, light = 0.3 + SKY_STATE.day * 0.7, gold = SKY_STATE.gold;
  HZ.bands.forEach((band, k) => { const col = HZ.mesh[k].geometry.attributes.color, cols = HZ.data.cols[k];
    for (let i = 0; i <= HZ.N; i++) { const s = cols[i % HZ.N], haze = clamp(0.42 + k * 0.2 + (s.d - 120) / 1400, 0.4, 0.85);
      // a warm rim on the far ranges at golden hour
      const r = s.col[0] / 255 * light * (1 + gold * 0.25), g = s.col[1] / 255 * light * (1 + gold * 0.05), b = s.col[2] / 255 * light * (1 - gold * 0.15);
      col.setXYZ(i * 2, lerp(r, fog.r, haze), lerp(g, fog.g, haze), lerp(b, fog.b, haze));
      col.setXYZ(i * 2 + 1, lerp(r, fog.r, Math.min(1, haze + 0.3)), lerp(g, fog.g, Math.min(1, haze + 0.3)), lerp(b, fog.b, Math.min(1, haze + 0.3))); }
    col.needsUpdate = true; }); }

// ---------- Wind, dust motes and tumbleweeds ----------
const WIND = { a: 0.6, s: 1 };
const dryCountry = () => G.regionKey === "az" || G.regionKey === "nm" || G.regionKey === "wy";
let motes = null; const MOTES = 160, MB = 36;
function initMotes() {
  const p = new Float32Array(MOTES * 3); for (let i = 0; i < MOTES; i++) { p[i * 3] = (Math.random() - 0.5) * MB; p[i * 3 + 1] = Math.random() * 14; p[i * 3 + 2] = (Math.random() - 0.5) * MB; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  motes = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf6e2b8, size: 0.09, transparent: true, opacity: 0, depthWrite: false }));
  motes.frustumCulled = false; G.scene.add(motes); }
function updateMotes(dt) {
  if (!motes) return; const want = dryCountry() ? 0.55 * SKY_STATE.day : 0.12 * SKY_STATE.day; motes.material.opacity += (want - motes.material.opacity) * Math.min(1, dt);
  motes.material.color.setRGB(0.97, 0.88 - SKY_STATE.gold * 0.1, 0.72 - SKY_STATE.gold * 0.25);
  const p = motes.geometry.attributes.position.array, c = G.camera.position, wx = Math.sin(WIND.a) * WIND.s, wz = Math.cos(WIND.a) * WIND.s;
  motes.position.set(c.x, c.y - 5, c.z);
  for (let i = 0; i < MOTES; i++) { const k = i * 3, ph = G.clock * 0.7 + i;
    p[k] += (wx + Math.sin(ph) * 0.3) * dt; p[k + 1] += Math.sin(ph * 1.3) * 0.25 * dt; p[k + 2] += (wz + Math.cos(ph * 0.8) * 0.3) * dt;
    // keep each mote inside a box around the camera (moving the box with the camera, so they wrap as you ride)
    const rx = p[k] + motes.position.x, rz = p[k + 2] + motes.position.z;
    p[k] = ((rx - c.x + MB * 1.5) % MB) - MB / 2; p[k + 2] = ((rz - c.z + MB * 1.5) % MB) - MB / 2; p[k + 1] = ((p[k + 1] % 14) + 14) % 14; }
  motes.geometry.attributes.position.needsUpdate = true; }

const tumbleweeds = [];
function makeTumbleweed() {
  const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: 0xa8875a, flatShading: true });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mat); g.add(core);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.55, 1)), new THREE.LineBasicMaterial({ color: 0x6e5434 })); g.add(edges);
  const e2 = edges.clone(); e2.rotation.set(0.7, 0.4, 1.1); e2.scale.setScalar(0.9); g.add(e2);
  G.scene.add(g); return g; }
// now and then a tumbleweed rolls right down Allen Street (Tombstone) or Main Street (Cheyenne), down the middle where nothing snags it
const WEED_STREETS = [["tombstone", "x", 46, 3], ["cheyenne", "z", 40, 2]];
function streetTumbleweed(dt) {
  if (!G.started || G.uiOpen || SKY_STATE.day < 0.4 || tumbleweeds.some(w => w.dir) || Math.random() > dt * 0.06) return;
  for (const [k, axis, len, lane] of WEED_STREETS) { const t = TOWNS.find(t => t.key === k); if (Math.hypot(P.pos.x - t.cx, P.pos.z - t.cz) > 55) continue;
    const s = Math.random() < 0.5 ? 1 : -1, off = (Math.random() * 2 - 1) * lane, x = axis === "x" ? t.cx - s * len : t.cx + off, z = axis === "x" ? t.cz + off : t.cz - s * (len - (s < 0 ? 14 : 0));
    if (!chunks.has(ck(Math.floor(x / CH), Math.floor(z / CH)))) return;
    tumbleweeds.push({ m: makeTumbleweed(), x, z, y: t.L + 1, vy: 0, t: 0, sp: 2.5 + Math.random() * 2, dir: axis === "x" ? [s, 0] : [0, s] }); return; } }
function updateTumbleweeds(dt) {
  WIND.a += (Math.sin(G.clock * 0.05) * 0.002); WIND.s = 1.6 + Math.sin(G.clock * 0.13) * 0.8;
  const can = G.started && dryCountry() && SKY_STATE.day > 0.4 && !G.uiOpen;
  if (can && tumbleweeds.length < 3 && Math.random() < dt * 0.15) {                             // roll in from upwind, off to one side
    const side = (Math.random() - 0.5) * 50, wx = Math.sin(WIND.a), wz = Math.cos(WIND.a), x = P.pos.x - wx * 40 + wz * side, z = P.pos.z - wz * 40 - wx * side;
    if (inWorld(x, z) && chunks.has(ck(Math.floor(x / CH), Math.floor(z / CH)))) { const y = surfaceY(x, z);
      if (!LIQUID[get(Math.floor(x), Math.floor(y), Math.floor(z))]) tumbleweeds.push({ m: makeTumbleweed(), x, z, y, vy: 0, t: 0, sp: 3 + Math.random() * 3 }); } }
  streetTumbleweed(dt);
  for (let i = tumbleweeds.length - 1; i >= 0; i--) { const w = tumbleweeds[i]; w.t += dt;
    const vx = w.dir ? w.dir[0] * w.sp : Math.sin(WIND.a) * w.sp, vz = w.dir ? w.dir[1] * w.sp : Math.cos(WIND.a) * w.sp, nx = w.x + vx * dt, nz = w.z + vz * dt;
    const gy = inWorld(nx, nz) && chunks.has(ck(Math.floor(nx / CH), Math.floor(nz / CH))) ? surfaceY(nx, nz) : -1;
    let gone = gy < 0 || w.t > 40 || Math.hypot(w.x - P.pos.x, w.z - P.pos.z) > 75;
    if (!gone && gy > w.y + 1.6) { gone = true; burst(w.x, w.y + 0.5, w.z, [168, 135, 90], 10, 2); }  // snagged on a wall: crumbles
    if (!gone) { w.x = nx; w.z = nz; w.vy -= 18 * dt; w.y += w.vy * dt;
      if (w.y <= gy) { w.y = gy; w.vy = 2.5 + Math.random() * 3.5 * (w.sp / 6); if (Math.random() < 0.3) burst(w.x, w.y, w.z, [200, 170, 120], 3, 1); }
      w.m.position.set(w.x, w.y + 0.5, w.z); w.m.rotation.x += vz * dt * 1.8; w.m.rotation.z -= vx * dt * 1.8; }
    else { G.scene.remove(w.m); w.m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); tumbleweeds.splice(i, 1); } } }
// ---------- Red-tailed hawks circling high over the open country ----------
const HAWKS = [];
function makeHawk() { const g = new THREE.Group(), brown = 0x6a4a30, pale = 0xe8dcc4;
  g.add(boxMesh(0.22, 0.18, 0.7, brown, 0, 0, 0), boxMesh(0.2, 0.06, 0.5, pale, 0, -0.09, -0.02), boxMesh(0.16, 0.15, 0.2, brown, 0, 0.03, -0.42), boxMesh(0.05, 0.05, 0.08, 0xe8c040, 0, 0.0, -0.55));
  const tail = boxMesh(0.34, 0.04, 0.3, 0xb0502a, 0, 0, 0.48); g.add(tail);
  const wings = []; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.1, 0.04, -0.05); w.add(boxMesh(0.75, 0.04, 0.42, brown, s * 0.38, 0, 0), boxMesh(0.5, 0.04, 0.3, 0x4a3220, s * 0.98, 0, 0.04)); g.add(w); wings.push(w); }
  G.scene.add(g); return { g, wings }; }
function updateHawks(dt) {
  const want = G.started && SKY_STATE.day > 0.45 && !G.uiOpen ? 3 : 0;
  while (HAWKS.length < want) { const h = makeHawk(); h.a = Math.random() * 6.3; h.r = 14 + Math.random() * 16; h.sp = 0.22 + Math.random() * 0.12; h.cx = P.pos.x + (Math.random() - 0.5) * 90; h.cz = P.pos.z + (Math.random() - 0.5) * 90; h.h = 22 + Math.random() * 12; h.dir = Math.random() < 0.5 ? 1 : -1; HAWKS.push(h); }
  for (let i = HAWKS.length - 1; i >= 0; i--) { const h = HAWKS[i];
    if (i >= want || Math.hypot(h.cx - P.pos.x, h.cz - P.pos.z) > 140) { G.scene.remove(h.g); HAWKS.splice(i, 1); continue; }
    h.a += dt * h.sp * h.dir; const x = h.cx + Math.cos(h.a) * h.r, z = h.cz + Math.sin(h.a) * h.r, y = Math.max(surfaceY(Math.floor(h.cx), Math.floor(h.cz)) + h.h, 40) + Math.sin(h.a * 2) * 1.5;
    h.g.position.set(x, y, z); const vx = -Math.sin(h.a) * h.dir, vz = Math.cos(h.a) * h.dir; h.g.rotation.set(0, Math.atan2(-vx, -vz), 0.35 * h.dir, "YXZ"); // nose along the circle, banked into the turn
    const flap = Math.sin(G.clock * 7 + i) > 0.85 ? Math.sin(G.clock * 18) * 0.5 : 0.12;                                        // mostly gliding, now and then a few wingbeats
    h.wings[0].rotation.z = flap; h.wings[1].rotation.z = -flap; } }
function updateAtmosphere(dt) { updateMotes(dt); updateTumbleweeds(dt); updateHawks(dt); }
