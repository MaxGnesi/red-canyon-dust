"use strict";
// 11g-doors.js — town details: saloon half-doors that swing open when you (or your horse) push through, then flap back and forth and settle.
// The SALOON_DOOR block itself isn't drawn by the chunk mesher; near the player each one gets a hinged leaf mesh instead.
const SWING = new Map(); let swingScanT = 0;
const SWING_DARK = new THREE.MeshLambertMaterial({ color: 0x4e3016 }), SWING_LIGHT = new THREE.MeshLambertMaterial({ color: 0x9a6a3a });
function makeSwingLeaf(x, y, z) {
  const D = B.SALOON_DOOR, nx = get(x + 1, y, z) === D ? 1 : get(x - 1, y, z) === D ? -1 : 0, nz = get(x, y, z + 1) === D ? 1 : get(x, y, z - 1) === D ? -1 : 0;
  const alongX = nx !== 0 || (nz === 0 && (SOLID[get(x + 1, y, z)] || SOLID[get(x - 1, y, z)]));
  const p = alongX ? (nx || (SOLID[get(x - 1, y, z)] ? 1 : -1)) : (nz || (SOLID[get(x, y, z - 1)] ? 1 : -1)); // the leaf reaches from its hinge toward its partner
  const g = new THREE.Group(), leaf = new THREE.Group(); g.add(leaf);
  const box = (w, h, d, m, lx, ly) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(lx, ly, 0); leaf.add(b); };
  box(0.94, 0.09, 0.08, SWING_DARK, p * 0.48, 0.6); box(0.94, 0.09, 0.08, SWING_DARK, p * 0.48, 0.05); box(0.08, 0.64, 0.08, SWING_DARK, p * 0.06, 0.32); box(0.08, 0.64, 0.08, SWING_DARK, p * 0.9, 0.32); // frame
  for (let k = 0; k < 4; k++) box(0.15, 0.48, 0.05, SWING_LIGHT, p * (0.2 + k * 0.2), 0.32);                                                    // slats
  const hx = alongX ? (p > 0 ? x : x + 1) : x + 0.5, hz = alongX ? z + 0.5 : (p > 0 ? z : z + 1);
  g.position.set(hx, y + 0.35, hz); g.rotation.y = alongX ? 0 : -Math.PI / 2; G.scene.add(g);
  return { g, leaf, alongX, p, a: 0, v: 0, cx: x + 0.5, cy: y, cz: z + 0.5, pushing: false }; }
function updateSwingDoors(dt) {
  if (!G.worldReady) return;
  if ((swingScanT -= dt) <= 0) { swingScanT = 0.7; const px = Math.floor(P.pos.x), py = Math.floor(P.pos.y), pz = Math.floor(P.pos.z), seen = new Set();
    for (let x = px - 20; x <= px + 20; x++) for (let z = pz - 20; z <= pz + 20; z++) for (let y = py - 4; y <= py + 6; y++) if (get(x, y, z) === B.SALOON_DOOR) {
      const k = x + "," + y + "," + z; seen.add(k); if (!SWING.has(k)) SWING.set(k, makeSwingLeaf(x, y, z)); }
    for (const [k, d] of SWING) if (!seen.has(k)) { G.scene.remove(d.g); d.g.traverse(o => o.geometry && o.geometry.dispose()); SWING.delete(k); } }
  const vel = P.riding ? P.riding.vel : P.vel, reach = P.riding ? 0.95 : 0.6;
  for (const d of SWING.values()) {
    const u = d.alongX ? P.pos.x - d.cx : P.pos.z - d.cz, w = d.alongX ? P.pos.z - d.cz : P.pos.x - d.cx, vn = d.alongX ? vel.z : vel.x;
    const push = Math.abs(u) < 0.8 && Math.abs(w) < reach && P.pos.y > d.cy - 1.6 && P.pos.y < d.cy + 1.2;
    if (push) { const s = Math.abs(vn) > 0.3 ? Math.sign(vn) : (d.a !== 0 ? Math.sign(d.alongX ? -d.a * d.p : d.a * d.p) : -Math.sign(w) || 1); // swing the way you're going
      const want = (d.alongX ? -s * d.p : s * d.p) * 1.35;
      if (!d.pushing && Math.abs(d.a) < 0.3) tone("triangle", 240 + Math.random() * 60, 170, 0.22, 0.03);                                       // creak
      d.a += (want - d.a) * Math.min(1, dt * 14); d.v = 0; }
    else { d.v += (-30 * d.a - 2.4 * d.v) * dt; d.a += d.v * dt; if (Math.abs(d.a) < 0.004 && Math.abs(d.v) < 0.02) d.a = d.v = 0; }        // spring back: flap, flap... settle
    d.pushing = push; d.leaf.rotation.y = d.a; } }

// ---------- Parked covered wagons and big barrels: movie set dressing tucked into town corners ----------
// [town, kind, dx, dz, rotation, count]. Built as meshes when you get near, dropped when you ride away.
const TOWN_PROPS = [
  ["tombstone", "wagon", 52, -2, Math.PI / 2 + 0.15], ["tombstone", "wagon", 34, 28, 0.4],
  ["tombstone", "barrels", 45.5, -5.5, 0, 3], ["tombstone", "barrels", -45.5, -11.5, 1, 4], ["tombstone", "barrels", 29.5, 5.5, 2, 2],
  ["cheyenne", "wagon", 25, 26, 0.25], ["cheyenne", "wagon", -27, -45, Math.PI / 2],
  ["cheyenne", "barrels", -20.5, 19.5, 0, 3], ["cheyenne", "barrels", 19.5, 25.5, 1, 2],
  ["virginia", "wagon", 20, -31, 0.3], ["virginia", "barrels", -40.5, -6.5, 0, 3], ["virginia", "barrels", 14.5, -27.5, 2, 2],
  ["santafe", "wagon", 18, 17, Math.PI / 2 + 0.1], ["santafe", "wagon", 16.5, 26, -0.25], ["santafe", "barrels", 21.5, 21.5, 1, 3],
].map(([town, kind, dx, dz, rot, n]) => ({ town, kind, dx, dz, rot, n, m: null }));
let propScanT = 0;
function nearRail(x, y, z, r) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let yy = y - 2; yy <= y + 1; yy++) { const k = get(x + a, yy, z + b); if (k === B.RAIL_X || k === B.RAIL_Z || k === B.TRACKBED) return true; } return false; }
function barrelMesh(lying) { const g = new THREE.Group();
  g.add(cylMesh(0.36, 0.95, 0x7a4a26, 12, 0, 0.475, 0, 0.36), cylMesh(0.4, 0.5, 0x86542c, 12, 0, 0.475, 0, 0.4));  // staves bulge in the middle
  for (const y of [0.15, 0.8]) g.add(cylMesh(0.39, 0.06, 0x3a3a3e, 12, 0, y, 0, 0.39));                         // iron hoops
  g.add(cylMesh(0.33, 0.02, 0x5a3418, 12, 0, 0.955, 0));                                                          // lid
  if (lying) { g.rotation.z = Math.PI / 2; g.position.y = 0.4; } return g; }
function buildProp(p, x, y, z) {
  if (p.kind === "wagon") { const w = wagonMesh("settler"); for (const o of w.oxen) w.g.remove(o.g); w.g.remove(w.lantern);
    const tongue = w.g.children.find(c => Math.abs(c.position.z + 2.7) < 0.01); if (tongue) { tongue.rotation.x = 0.28; tongue.position.y = 0.45; } // resting on the ground
    w.g.position.set(x, y, z); w.g.rotation.y = p.rot; return w.g; }
  const g = new THREE.Group(), R = rng(Math.round(x * 31 + z));                                                    // a little cluster of barrels, one maybe lying down
  for (let i = 0; i < p.n; i++) { const b = barrelMesh(i === 3 || (p.n > 2 && i === p.n - 1 && R() < 0.4)); const a = i * 2.1 + R(), r = i ? 0.75 : 0;
    b.position.x += Math.cos(a) * r; b.position.z += Math.sin(a) * r; b.rotation.y = R() * 6; g.add(b); }
  g.position.set(x, y, z); g.rotation.y = p.rot; return g; }
function updateTownProps(dt) {
  if (!G.worldReady || (propScanT -= dt) > 0) return; propScanT = 1;
  for (const p of TOWN_PROPS) { const t = TOWNS.find(t => t.key === p.town), x = t.cx + p.dx, z = t.cz + p.dz, d = Math.hypot(P.pos.x - x, P.pos.z - z);
    if (!p.m && !p.skip && d < 110 && chunks.has(ck(Math.floor(x / CH), Math.floor(z / CH)))) { const y = surfaceY(Math.floor(x), Math.floor(z));
      if (nearRail(Math.floor(x), y, Math.floor(z), 3)) { p.skip = true; continue; }                                // never park on the railroad
      p.m = buildProp(p, x, y, z); G.scene.add(p.m); }
    else if (p.m && d > 150) { G.scene.remove(p.m); p.m.traverse(o => o.geometry && o.geometry.dispose()); p.m = null; } } }
