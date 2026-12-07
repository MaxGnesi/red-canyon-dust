"use strict";
// 11g-doors.js — saloon half-doors that swing open when you (or your horse) push through, then flap back and forth and settle.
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
