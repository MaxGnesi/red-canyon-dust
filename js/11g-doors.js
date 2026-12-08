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
  p.barrels = [];
  for (let i = 0; i < p.n; i++) { const b = barrelMesh(i === 3 || (p.n > 2 && i === p.n - 1 && R() < 0.4)); const a = i * 2.1 + R(), r = i ? 0.75 : 0;
    b.position.x += Math.cos(a) * r; b.position.z += Math.sin(a) * r; b.rotation.y = R() * 6; const key = p.town + p.dx + ":" + i;
    if ((BARREL_BACK.get(key) || 0) > G.clock) b.visible = false; g.add(b); p.barrels.push({ m: b, key }); }
  g.position.set(x, y, z); g.rotation.y = p.rot; return g; }
// ---------- Wagons and barrels are solid: push walkers and horses back out ----------
const _pw = new THREE.Vector3();
function propPush(e, r) { if (!e || !e.pos) return; const p = e.pos;
  for (const t of TOWN_PROPS) { const m = t.m; if (!m || Math.abs(p.x - m.position.x) > 6 || Math.abs(p.z - m.position.z) > 6) continue;
    if (t.kind === "wagon") { if (p.y > m.position.y + 2.5 || p.y + (e.h || 1.8) < m.position.y) continue;
      const c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y), dx = p.x - m.position.x, dz = p.z - m.position.z;
      let lx = dx * c - dz * s, lz = dx * s + dz * c; const hx = 0.95 + r, hz = 1.75 + r;   // the wagon's own frame (tongue left free)
      if (Math.abs(lx) >= hx || Math.abs(lz) >= hz) continue;
      if (hx - Math.abs(lx) < hz - Math.abs(lz)) lx = Math.sign(lx || 1) * hx; else lz = Math.sign(lz || 1) * hz;
      p.x = m.position.x + lx * c + lz * s; p.z = m.position.z - lx * s + lz * c; e.hitWall = true; continue; }
    if (t.barrels) for (const b of t.barrels) { if (!b.m.visible) continue; b.m.getWorldPosition(_pw);
      if (p.y > m.position.y + 0.9 || p.y + (e.h || 1.8) < m.position.y) continue;
      const rr = (b.m.position.y > 0.2 ? 0.5 : 0.4) + r, dx = p.x - _pw.x, dz = p.z - _pw.z, d = Math.hypot(dx, dz);
      if (d >= rr) continue; if (d < 1e-4) p.x = _pw.x + rr; else { p.x = _pw.x + dx * rr / d; p.z = _pw.z + dz * rr / d; } e.hitWall = true; } } }
// ---------- Smash a barrel: sometimes there's a little treasure inside ----------
const BARREL_BACK = new Map(); let barrelTold = false;
function barrelAt(reach) { const { o, d } = aimRay(); let best = null;
  for (const p of TOWN_PROPS) if (p.m && p.barrels) for (const b of p.barrels) { if (!b.m.visible) continue; const w = new THREE.Vector3(); b.m.getWorldPosition(w); if (b.m.position.y > 0.2) w.y -= 0.4;
    if (Math.hypot(w.x - P.pos.x, w.z - P.pos.z) > reach) continue; const t = rayBox(o, d, [w.x - 0.5, w.y, w.z - 0.5], [w.x + 0.5, w.y + 1, w.z + 0.5]);
    if (t !== null && (!best || t < best.t)) best = { b, w, t }; } return best; }
function barrelAction() { const hit = barrelAt(3.6); if (!hit) return false; const { b, w } = hit;
  b.m.visible = false; BARREL_BACK.set(b.key, G.clock + 600); noiseBurst(0.12, 0.25, 500); tone("square", 140, 70, 0.15, 0.08);
  burst(w.x, w.y + 0.6, w.z, [134, 92, 52], 18, 3.5, 1.5); burst(w.x, w.y + 0.6, w.z, [58, 58, 62], 6, 2.5, 1);       // planks and hoops fly
  const q = Math.random();
  if (q < 0.5) { const n = 1 + Math.floor(Math.random() * 3); addGold(n, w.x, w.y + 1, w.z); toast(`🛢️ Smash! ${n} gold coin${n > 1 ? "s were" : " was"} hidden inside.`); }
  else if (q < 0.6) toast(["🛢️ Smash! Just dust... and a very surprised spider. 🕷️", "🛢️ Smash! Empty. Somebody got here first!", "🛢️ Smash! Only old horseshoe nails inside."][Math.floor(Math.random() * 3)]);
  else if (q < 0.7) { const f = Math.random() < 0.1 ? "apple pie" : Math.random() < 0.5 ? "beef jerky" : "can of beans"; addItemInv(f, 1); toast(`🛢️ Smash! ${FOODS[f].icon} A ${f}${f === "apple pie" ? ", still warm?! Lucky you!" : " for the trail!"}`); }
  else if (q < 0.82) { addInv(B.HAY, 2); toast("🛢️ Smash! 2 hay bales for your horse were stuffed inside."); }
  else if (q < 0.92) { addInv(B.LANTERN, 1); toast("🛢️ Smash! A spare lantern!"); }
  else if (q < 0.97) { addItemInv("silver nugget", 1); SFX.fanfare(); toast("🛢️ Smash! A shiny SILVER NUGGET was hidden in the barrel!"); }
  else { addGold(10, w.x, w.y + 1, w.z); SFX.fanfare(); toast("🛢️ Smash! Somebody's secret stash: 10 gold!"); }
  G.saveDirty = true; return true; }
function barrelHint() { if (barrelTold || !G.started) return; for (const p of TOWN_PROPS) if (p.m && p.barrels) for (const b of p.barrels) if (b.m.visible) {
  const w = new THREE.Vector3(); b.m.getWorldPosition(w); if (Math.hypot(w.x - P.pos.x, w.z - P.pos.z) < 3) { barrelTold = true; tip("🛢️ Barrels sometimes hide a little treasure. Click one up close to smash it!"); return; } } }
function updateTownProps(dt) {
  if (!G.worldReady || (propScanT -= dt) > 0) return; propScanT = 1; barrelHint();
  for (const p of TOWN_PROPS) if (p.m && p.barrels) for (const b of p.barrels) if (!b.m.visible && (BARREL_BACK.get(b.key) || 0) <= G.clock) b.m.visible = true; // they come back
  for (const p of TOWN_PROPS) { const t = TOWNS.find(t => t.key === p.town), x = t.cx + p.dx, z = t.cz + p.dz, d = Math.hypot(P.pos.x - x, P.pos.z - z);
    if (!p.m && !p.skip && d < 110 && chunks.has(ck(Math.floor(x / CH), Math.floor(z / CH)))) { const y = surfaceY(Math.floor(x), Math.floor(z));
      if (nearRail(Math.floor(x), y, Math.floor(z), 3)) { p.skip = true; continue; }                                // never park on the railroad
      p.m = buildProp(p, x, y, z); G.scene.add(p.m); }
    else if (p.m && d > 150) { G.scene.remove(p.m); p.m.traverse(o => o.geometry && o.geometry.dispose()); p.m = null; } } }
