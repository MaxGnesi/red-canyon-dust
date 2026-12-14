// ============================================================================
// 11l-stars.js — 20 hidden GOLDEN STARS spinning on the highest spots of the map: church towers and rooftops in
// the four towns, ranch windmills, the tops of buttes, spires and badlands. Each one sits on the tallest thing near
// its anchor (found once the area is close), so you climb, glide or build up to reach it.
// Every 5 stars: a gold prize. All 20: both guns turn GOLD (09c-guns.js).
// ============================================================================
"use strict";
G.goldStars = []; G.goldGuns = false;
const STARS = []; let starMat = null;
function starAnchors() { const a = [];
  for (const t of TOWNS) { a.push([t.cx, t.cz, 7]); a.push([t.cx, t.cz, 40]); }                       // the town centre, and its tallest roof
  for (const r of RANCHES) a.push([r.cx, r.cz, 14]);                                                    // ranch windmills and barns
  for (const k of ["ghost", "chimney", "tent", "monument", "dragoon", "hell", "yellow"]) a.push([LM[k].cx, LM[k].cz, 12]);
  a.push([60, 350, 12]);                                                                                // up by the old trestle
  return a; }
function initStars() { starAnchors().forEach(([x, z, r], i) => STARS.push({ id: i, ax: x, az: z, r, pos: null, mesh: null })); }
function starMesh() {
  if (!starMat) starMat = new THREE.MeshLambertMaterial({ color: 0xffd23a, emissive: 0x8a6200 });
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.22 : 0.55; s[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }), starMat); m.geometry.center(); return m; }
// the highest column near the anchor (skipping the anchor's own ring of other stars)
function placeStar(s) { let best = null;
  for (let x = s.ax - s.r; x <= s.ax + s.r; x++) for (let z = s.az - s.r; z <= s.az + s.r; z++) { if (!inWorld(x, z) || (x - s.ax) ** 2 + (z - s.az) ** 2 > s.r * s.r) continue;
    let y = topAt(x, z) + 1; while (y > 1 && !SOLID[get(x, y - 1, z)]) y--; if (!best || y > best[1] || (y === best[1] && hash2(x, z, s.id) > best[3])) best = [x, y, z, hash2(x, z, s.id)]; }
  // two anchors in the same town must not pick the same spot
  for (const o of STARS) if (o !== s && o.pos && Math.hypot(o.pos.x - best[0] - 0.5, o.pos.z - best[2] - 0.5) < 4) { s.r = Math.max(4, s.r - 3); s.ax += 3; return placeStar(s); }
  s.pos = new THREE.Vector3(best[0] + 0.5, best[1] + 1.1, best[2] + 0.5); }
function updateStars(dt) {
  if (!G.worldReady || !STARS.length) return;
  for (const s of STARS) { if (G.goldStars.includes(s.id)) { if (s.mesh) { G.scene.remove(s.mesh); s.mesh = null; } continue; }
    const d = Math.hypot(P.pos.x - s.ax, P.pos.z - s.az); if (d > 80 + s.r) { if (s.mesh) s.mesh.visible = false; continue; }
    if (!s.pos) placeStar(s);
    if (!s.mesh) { s.mesh = starMesh(); s.mesh.position.copy(s.pos); G.scene.add(s.mesh); }
    s.mesh.visible = true; s.mesh.rotation.y += dt * 2.2; s.mesh.position.y = s.pos.y + Math.sin(G.clock * 2 + s.id) * 0.12;
    if (Math.random() < dt * 3) burst(s.pos.x + (Math.random() - 0.5) * 0.8, s.pos.y, s.pos.z + (Math.random() - 0.5) * 0.8, [255, 236, 120], 1, 0.4, 0.3);
    if (Math.hypot(P.pos.x - s.pos.x, P.pos.y + 1 - s.pos.y, P.pos.z - s.pos.z) < 1.8) collectStar(s); } }
function collectStar(s) {
  G.goldStars.push(s.id); G.saveDirty = true; G.scene.remove(s.mesh); s.mesh = null;
  burst(s.pos.x, s.pos.y, s.pos.z, [255, 220, 80], 30, 4, 1.5); SFX.fanfare();
  const n = G.goldStars.length, N = STARS.length;
  if (n >= N) { G.goldGuns = true; buildGunModels(); addGold(50, s.pos.x, s.pos.y, s.pos.z); toast(`🌟 ALL ${N} GOLDEN STARS! Your rifle and six-shooter are now solid GOLD, and here's 50 gold. Legend!`); return; }
  if (n % 5 === 0) { addGold(20, s.pos.x, s.pos.y, s.pos.z); toast(`⭐ Golden star ${n}/${N}! Prize: 20 gold. Find all ${N} for golden guns!`); return; }
  toast(`⭐ Golden star ${n}/${N}! They hide on the highest spots: towers, roofs, windmills and rock tops.`); }
initStars();
