// ============================================================================
// 11k-homes.js — a few homely touches inside the houses (table, chair, cupboard,
// grandfather clock, wall mirror, bed, pot-belly stove, bear-skin rug, a Navajo-style
// woven rug, Pueblo-style pottery). Built as small meshes when you come near, dropped
// when you ride away, like the parked wagons. About 70% of homes get 3–5 pieces;
// shops keep their own counters and shelves.
// ============================================================================
"use strict";

const _decorMat = new Map();
function dMat(color, emissive) { const k = color + "|" + (emissive || 0); if (!_decorMat.has(k)) _decorMat.set(k, new THREE.MeshLambertMaterial({ color, emissive: emissive || 0 })); return _decorMat.get(k); }
function dBox(g, w, h, d, color, x, y, z, em) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dMat(color, em)); m.position.set(x, y, z); g.add(m); return m; }
function dCyl(g, r, h, color, x, y, z, rTop, seg = 12) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop ?? r, r, h, seg), dMat(color)); m.position.set(x, y, z); g.add(m); return m; }
let _rugTex = null;
function navajoRugTex() { if (_rugTex) return _rugTex; const c = document.createElement("canvas"); c.width = 128; c.height = 80; const g = c.getContext("2d");
  g.fillStyle = "#a8322a"; g.fillRect(0, 0, 128, 80); g.fillStyle = "#1e1a18"; g.fillRect(0, 0, 128, 6); g.fillRect(0, 74, 128, 6);
  for (const [cx, col] of [[32, "#f0e6d0"], [96, "#f0e6d0"], [64, "#1e1a18"]]) { g.fillStyle = col; for (let s = 0; s < 5; s++) { const w = 28 - s * 6, h = 6; g.fillRect(cx - w / 2, 40 - h * (s + 1), w, h); g.fillRect(cx - w / 2, 40 + h * s, w, h); } }
  g.fillStyle = "#d9a441"; for (let x = 4; x < 128; x += 12) g.fillRect(x, 10, 6, 4), g.fillRect(x, 66, 6, 4);
  _rugTex = new THREE.CanvasTexture(c); _rugTex.magFilter = THREE.NearestFilter; _rugTex.colorSpace = THREE.SRGBColorSpace; return _rugTex; }

// each piece faces +z (its back is at -z, against the wall when it's a wall piece)
const DECOR = {
  table: { wall: false, make() { const g = new THREE.Group(), w = 0x7a5230; dBox(g, 1.0, 0.08, 0.8, w, 0, 0.76, 0); for (const [x, z] of [[-0.42, -0.32], [0.42, -0.32], [-0.42, 0.32], [0.42, 0.32]]) dBox(g, 0.08, 0.72, 0.08, 0x5a3a20, x, 0.36, z);
    dCyl(g, 0.08, 0.22, 0xd8d0c0, 0.2, 0.91, 0.05, 0.06); dBox(g, 0.3, 0.03, 0.22, 0xe8dcc0, -0.2, 0.81, -0.05); return g; } },                          // a jug and a plate
  chair: { wall: false, make() { const g = new THREE.Group(), w = 0x6a4428; dBox(g, 0.46, 0.06, 0.46, w, 0, 0.46, 0); for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) dBox(g, 0.06, 0.46, 0.06, 0x4a2e18, x, 0.23, z);
    dBox(g, 0.46, 0.5, 0.06, w, 0, 0.74, -0.2); return g; } },
  cupboard: { wall: true, make() { const g = new THREE.Group(), w = 0x5e3c22; dBox(g, 0.9, 1.8, 0.45, w, 0, 0.9, 0); dBox(g, 0.02, 1.5, 0.02, 0x2a1a10, 0, 0.95, 0.23);
    for (const x of [-0.08, 0.08]) dBox(g, 0.05, 0.05, 0.04, 0xc8a040, x, 1.0, 0.24); dBox(g, 0.96, 0.06, 0.5, 0x4a2e18, 0, 1.83, 0); return g; } },
  clock: { wall: true, make() { const g = new THREE.Group(), w = 0x6a3a1c; dBox(g, 0.5, 1.9, 0.32, w, 0, 0.95, 0); const f = dCyl(g, 0.17, 0.03, 0xf4ecd8, 0, 1.55, 0.17, undefined, 16); f.rotation.x = Math.PI / 2;
    dBox(g, 0.02, 0.13, 0.01, 0x111111, 0, 1.59, 0.19); dBox(g, 0.1, 0.02, 0.01, 0x111111, 0.04, 1.55, 0.19); dBox(g, 0.3, 0.6, 0.02, 0x3a2010, 0, 0.75, 0.165); dCyl(g, 0.06, 0.02, 0xd8b040, 0, 0.62, 0.18).rotation.x = Math.PI / 2; return g; } },
  mirror: { wall: true, shareFloor: true, make() { const g = new THREE.Group(); dBox(g, 0.62, 0.86, 0.05, 0x8a6a2a, 0, 1.55, -0.38); dBox(g, 0.5, 0.74, 0.02, 0xc6dce8, 0, 1.55, -0.35, 0x1a2228); return g; } },
  bed: { wall: true, make() { const g = new THREE.Group(), q = [0x7a2a2a, 0x2a4a7a, 0x4a6a3a, 0x8a6a2a][Math.floor(Math.random() * 4)]; dBox(g, 0.95, 0.36, 1.7, 0x6a4428, 0, 0.18, 0.2); dBox(g, 0.9, 0.12, 1.2, q, 0, 0.42, 0.45);
    dBox(g, 0.6, 0.12, 0.3, 0xf0ead8, 0, 0.42, -0.4); dBox(g, 0.95, 0.7, 0.08, 0x5a3a20, 0, 0.35, -0.66); return g; } },
  stove: { wall: true, make() { const g = new THREE.Group(); dCyl(g, 0.3, 0.7, 0x222222, 0, 0.5, 0.05); dCyl(g, 0.22, 0.15, 0x2a2a2a, 0, 0.08, 0.05); dCyl(g, 0.06, 1.6, 0x2a2a2a, 0, 1.6, 0.05);
    dBox(g, 0.18, 0.14, 0.02, 0xff8830, 0, 0.45, 0.35, 0xff6010); return g; } },                                                                      // a little glow at the grate
  bearskin: { wall: false, flat: true, make() { const g = new THREE.Group(), b = 0x4a3020; dBox(g, 1.3, 0.04, 0.8, b, 0, 0.02, 0); for (const [x, z] of [[-0.62, -0.42], [0.62, -0.42], [-0.62, 0.42], [0.62, 0.42]]) dBox(g, 0.26, 0.04, 0.2, b, x, 0.02, z);
    dBox(g, 0.34, 0.18, 0.32, 0x3e2818, 0, 0.09, 0.52); dBox(g, 0.16, 0.1, 0.14, 0x2a1a10, 0, 0.07, 0.72); for (const x of [-0.12, 0.12]) dBox(g, 0.08, 0.08, 0.06, 0x3e2818, x, 0.21, 0.46); return g; } },
  rug: { wall: false, flat: true, make() { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshLambertMaterial({ map: navajoRugTex() })); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; g.add(m); return g; } },
  pottery: { wall: false, make() { const g = new THREE.Group(); for (const [x, z, s] of [[-0.18, 0, 1], [0.2, 0.1, 0.7]]) { dCyl(g, 0.16 * s, 0.34 * s, 0xe2cfa8, x, 0.17 * s, z, 0.11 * s); dCyl(g, 0.165 * s, 0.05 * s, 0x7a2a1a, x, 0.22 * s, z, 0.15 * s); dCyl(g, 0.16 * s, 0.03 * s, 0x1e1a18, x, 0.12 * s, z, 0.165 * s); } return g; } },
};
const DECOR_SETS = [["table", "chair", "cupboard", "rug"], ["bed", "stove", "bearskin", "chair"], ["table", "chair", "clock", "mirror", "pottery"], ["bed", "cupboard", "rug", "pottery"],
  ["stove", "table", "chair", "bearskin", "clock"], ["mirror", "bed", "pottery", "chair"], ["cupboard", "stove", "rug", "table"]];

// free floor spots in a room, and which wall (if any) each one touches
function roomSpots(r) { const out = [];
  for (let x = r.x0 + 1; x < r.x1; x++) for (let z = r.z0 + 1; z < r.z1; z++) { if (Math.abs(x - r.door[0]) <= 2 && Math.abs(z - r.door[1]) <= 2) continue;
    if (!solidAt(x, r.L, z) || get(x, r.L + 1, z) || get(x, r.L + 2, z)) continue;
    let wall = null; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (solidAt(x + dx, r.L + 1, z + dz) && solidAt(x + dx, r.L + 2, z + dz)) { wall = [dx, dz]; break; }
    out.push({ x, z, wall }); }
  return out; }
function furnishRoom(r) { if (r.decor !== undefined) return; r.decor = null; r.used = new Set();
  if (roomKind(r) || r.boarded || hash2(r.x1 * 5, r.z1 * 3, 17) > 0.7) return;           // ~70% of homes get a few pieces
  if (INFO.some(i => i.x >= r.x0 - 1 && i.x <= r.x1 + 1 && i.z >= r.z0 - 1 && i.z <= r.z1 + 1)) return;   // landmarks (a history plaque inside) stay mostly bare
  const spots = roomSpots(r); if (spots.length < 4) return; r.decor = [];
  const set = DECOR_SETS[Math.floor(hash2(r.x0, r.z1, 23) * DECOR_SETS.length) % DECOR_SETS.length], R = rng((r.x0 * 73856093) ^ (r.z0 * 19349663));
  for (const key of set) { const D = DECOR[key], pool = spots.filter(s => (D.wall ? s.wall : !s.wall || D.flat) && (D.shareFloor || !r.used.has(s.x + "," + s.z)));
    if (!pool.length) continue; const s = pool[Math.floor(R() * pool.length)], g = D.make();
    const yaw = s.wall ? Math.atan2(-s.wall[0], -s.wall[1]) : Math.floor(R() * 4) * Math.PI / 2, off = s.wall && !D.shareFloor ? 0.22 : 0;
    g.position.set(s.x + 0.5 + (s.wall ? s.wall[0] * off : 0), r.L + 1, s.z + 0.5 + (s.wall ? s.wall[1] * off : 0)); g.rotation.y = yaw; G.scene.add(g); r.decor.push(g);
    if (!D.shareFloor && !D.flat) r.used.add(s.x + "," + s.z); } }
function clearRoomDecor(r) { if (r.decor) for (const g of r.decor) { G.scene.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); } r.decor = undefined; r.used = null; }

// a few people at home potter about their room
function indoorWander(e, dt) { const r = ROOMS.get(e.room); if (!r) return 0;
  if (!e.goal || Math.hypot(e.goal[0] - e.pos.x, e.goal[1] - e.pos.z) < 0.15) { e.waitT = (e.waitT ?? 2) - dt; if (e.waitT > 0) { e.goal = null; return 0; }
    const free = roomSpots(r).filter(s => !(r.used && r.used.has(s.x + "," + s.z))); if (!free.length) return 0; const s = free[Math.floor(Math.random() * free.length)];
    e.goal = [s.x + 0.5, s.z + 0.5]; e.waitT = 3 + Math.random() * 6; }
  const dx = e.goal[0] - e.pos.x, dz = e.goal[1] - e.pos.z, d = Math.hypot(dx, dz), sp = 0.8, k = Math.min(1, sp * dt / d);
  e.pos.x += dx * k; e.pos.z += dz * k; let dy = Math.atan2(-dx, -dz) - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += dy * Math.min(1, dt * 6); return sp; }

function homesSelfTest() { const t = TOWNS.find(t => t.key === "virginia"); P.pos.set(t.cx, t.L + 1, t.cz); streamChunks(P.pos.x, P.pos.z, 3000); indoorT = 0; updateIndoorFolk(2);
  const homes = [...ROOMS.values()].filter(r => !roomKind(r) && !r.boarded && Math.hypot((r.x0 + r.x1) / 2 - t.cx, (r.z0 + r.z1) / 2 - t.cz) < 50);
  const furnished = homes.filter(r => r.decor && r.decor.length), pieces = furnished.reduce((a, r) => a + r.decor.length, 0);
  const walker = G.entities.find(e => e.indoor && e.wander && !e.gone); let moved = null; if (walker) { const p0 = walker.pos.clone(); walker.waitT = 0; walker.goal = null; for (let i = 0; i < 40; i++) updateIndoorOne(walker, 0.1); moved = walker.pos.distanceTo(p0) > 0.05; }
  if (!furnished.length || pieces < furnished.length * 2) throw new Error([homes.length, furnished.length, pieces].join());
  return [homes.length, furnished.length, pieces, moved]; }
