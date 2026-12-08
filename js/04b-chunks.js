// ============================================================================
// 04b-chunks.js — chunk store, block get/set, the mesher (from Sakura Ancient World,
// plus per-vertex ambient occlusion and a sky-shade pass), and streaming:
// chunks are generated + meshed around the player as you ride, and dropped behind you.
// ============================================================================
"use strict";
const chunks = new Map(); // key -> { cx, cz, data, top, mesh: {s,g,w,e} | null, dirty }
const ck = (cx, cz) => cx + cz * NCX;
const inWorld = (x, z) => x >= 0 && z >= 0 && x < WX && z < WZ;

function ensureChunk(cx, cz) {
  const k = ck(cx, cz); let c = chunks.get(k); if (c) return c;
  const data = genChunk(cx, cz);
  const ed = G.edits.get(k); if (ed) for (const [i, b] of ed) data[i] = b;
  c = { cx, cz, data, top: new Uint8Array(CH * CH), mesh: null, dirty: true };
  for (let z = 0; z < CH; z++) for (let x = 0; x < CH; x++) c.top[x + z * CH] = colTop(data, x, z);
  chunks.set(k, c); return c; }
function colTop(data, x, z) { for (let y = H - 1; y > 0; y--) if (OPAQUE[data[x + z * CH + y * CH * CH]]) return y; return 0; }

function get(x, y, z) {
  if (y < 0) return B.BEDROCK; if (y >= H || !inWorld(x, z)) return 0;
  const c = ensureChunk(x >> 4, z >> 4); return c.data[(x & 15) + (z & 15) * CH + y * CH * CH]; }
function topAt(x, z) { if (!inWorld(x, z)) return 0; const c = ensureChunk(x >> 4, z >> 4); return c.top[(x & 15) + (z & 15) * CH]; }
function surfaceY(x, z) { for (let y = H - 1; y > 0; y--) { const b = get(x, y, z); if (b && SOLID[b]) return y + 1; } return 1; }

// setBlock: the player's changes. They are remembered per chunk so the chunk can be dropped and regenerated.
function setBlock(x, y, z, b, record = true) {
  if (y < 1 || y >= H || !inWorld(x, z)) return;
  const cx = x >> 4, cz = z >> 4, c = ensureChunk(cx, cz), lx = x & 15, lz = z & 15, i = lx + lz * CH + y * CH * CH;
  c.data[i] = b; c.top[lx + lz * CH] = colTop(c.data, lx, lz); c.dirty = true;
  if (record) { const k = ck(cx, cz); if (!G.edits.has(k)) G.edits.set(k, new Map()); G.edits.get(k).set(i, b); G.saveDirty = true; }
  // neighbours share faces, AO and shade
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) { const n = chunks.get(ck((x + dx) >> 4, (z + dz) >> 4)); if (n && n !== c) n.dirty = true; }
}
// Regenerate chunks (e.g. a town got a new building): data is dropped and rebuilt from the generator + edits.
function regenArea(x0, z0, x1, z1) {
  for (let cz = z0 >> 4; cz <= z1 >> 4; cz++) for (let cx = x0 >> 4; cx <= x1 >> 4; cx++) { const k = ck(cx, cz), c = chunks.get(k); if (!c) continue;
    const mesh = c.mesh; chunks.delete(k); const n = ensureChunk(cx, cz); n.mesh = mesh; n.dirty = true; } }

// ---------- Mesher ----------
const FACES = [
  { dir: [-1, 0, 0], c: [[0, 1, 0, 0, 1], [0, 0, 0, 0, 0], [0, 1, 1, 1, 1], [0, 0, 1, 1, 0]] },
  { dir: [1, 0, 0], c: [[1, 1, 1, 0, 1], [1, 0, 1, 0, 0], [1, 1, 0, 1, 1], [1, 0, 0, 1, 0]] },
  { dir: [0, -1, 0], c: [[1, 0, 1, 1, 0], [0, 0, 1, 0, 0], [1, 0, 0, 1, 1], [0, 0, 0, 0, 1]] },
  { dir: [0, 1, 0], c: [[0, 1, 1, 1, 1], [1, 1, 1, 0, 1], [0, 1, 0, 1, 0], [1, 1, 0, 0, 0]] },
  { dir: [0, 0, -1], c: [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [1, 1, 0, 0, 1], [0, 1, 0, 1, 1]] },
  { dir: [0, 0, 1], c: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [0, 1, 1, 0, 1], [1, 1, 1, 1, 1]] },
];
const SHADE = [0.8, 0.8, 0.55, 1.0, 0.7, 0.9];
const UVMAP = [[2, 0, 1, 0], [2, 1, 1, 0], [0, 0, 2, 1], [0, 1, 2, 0], [0, 1, 1, 0], [0, 0, 1, 0]];
const AO_LEVEL = [0.45, 0.65, 0.82, 1];
// for each face, the two axes that lie in the face plane
const FACE_AX = [[1, 2], [1, 2], [0, 2], [0, 2], [0, 1], [0, 1]];
let MAT = null;
function initMaterials() {
  const tex = new THREE.CanvasTexture(atlas); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  MAT = {
    s: new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.5 }),
    g: new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false }),
    w: new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    e: new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.5 }),
  }; G.atlasTex = tex; }

function buildChunkMesh(c) {
  const mk = () => ({ p: [], n: [], u: [], c: [], i: [] }), A = { s: mk(), g: mk(), w: mk(), e: mk() };
  const x0 = c.cx * CH, z0 = c.cz * CH, data = c.data, SL = CH * CH;
  // neighbour chunks must exist for faces, AO and shade at the border
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const nx = c.cx + a, nz = c.cz + b; if (nx >= 0 && nz >= 0 && nx < NCX && nz < NCZ) ensureChunk(nx, nz); }
  const at = (x, y, z) => { if (y < 0) return B.BEDROCK; if (y >= H) return 0; const lx = x - x0, lz = z - z0;
    if (lx >= 0 && lx < CH && lz >= 0 && lz < CH) return data[lx + lz * CH + y * SL]; return get(x, y, z); };
  const shadeAt = (x, y, z) => { const lx = x - x0, lz = z - z0; const t = (lx >= 0 && lx < CH && lz >= 0 && lz < CH) ? c.top[lx + lz * CH] : topAt(x, z); return y <= t ? 0.58 : 1; };
  const pushUV = (o, t, u, v) => { const tu = (t % AT) / AT, tv = Math.floor(t / AT) / AT, e = 0.45 / (TS * AT); o.u.push(tu + e + u * (1 / AT - 2 * e), 1 - (tv + e + (1 - v) * (1 / AT - 2 * e))); };
  let maxY = 0; for (let i = 0; i < CH * CH; i++) maxY = Math.max(maxY, c.top[i]);
  maxY = Math.min(H - 1, maxY + 12); // plants and features above the top opaque block
  const P = [0, 0, 0];
  for (let y = 0; y <= maxY; y++) for (let lz = 0; lz < CH; lz++) for (let lx = 0; lx < CH; lx++) {
    const b = data[lx + lz * CH + y * SL]; if (!b) continue;
    const x = x0 + lx, z = z0 + lz;
    const o = b === B.WATER || b === B.HOTSPRING ? A.w : b === B.GLASS ? A.g : GLOW[b] ? A.e : A.s;
    const tl = TILE[b];
    if (b === B.SALOON_DOOR) continue; // drawn as swinging leaves by 11g-doors.js
    if (CROSS[b]) { // sagebrush & wildflowers: two diagonal, double-sided quads (an "X"), lit from above like grass
      const ht = BLOCK[b].cross, t = tl[2], sh = shadeAt(x, y + 1, z) * 0.95, j = (hash2(x, z, 7) - 0.5) * 0.3, cx = x + 0.5 + j, cz = z + 0.5 - j, rr = 0.48;
      for (const [ax, az] of [[1, 1], [1, -1]]) for (const flip of [0, 1]) { const base = o.p.length / 3;
        for (const [s, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { o.p.push(cx + s * ax * rr, y + v * ht, cz + s * az * rr); o.n.push(0, 1, 0); pushUV(o, t, flip ? 1 - (s + 1) / 2 : (s + 1) / 2, v); const k = sh * (v ? 1 : 0.7); o.c.push(k, k, k); }
        if (flip) o.i.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); else o.i.push(base, base + 1, base + 2, base + 2, base + 1, base + 3); }
      continue; }
    if (SHAPED[b]) { const q = BLOCK[b].shape;
      for (let f = 0; f < 6; f++) { const d = FACES[f].dir, t = tl[f], sh = SHADE[f] * shadeAt(x, y + 1, z), [ua, fu, va, fv] = UVMAP[f], base = o.p.length / 3;
        for (const [px, py, pz] of FACES[f].c) { const lp = [px ? q[3] : q[0], py ? q[4] : q[1], pz ? q[5] : q[2]];
          o.p.push(x + lp[0], y + lp[1], z + lp[2]); o.n.push(d[0], d[1], d[2]); pushUV(o, t, fu ? 1 - lp[ua] : lp[ua], fv ? 1 - lp[va] : lp[va]); o.c.push(sh, sh, sh); }
        o.i.push(base, base + 1, base + 2, base + 2, base + 1, base + 3); }
      continue; }
    const liquid = LIQUID[b], top = liquid && !LIQUID[at(x, y + 1, z)] ? 0.875 : 1;
    for (let f = 0; f < 6; f++) {
      const d = FACES[f].dir, nb = at(x + d[0], y + d[1], z + d[2]);
      if (liquid ? (LIQUID[nb] || (OPAQUE[nb] && f !== 3)) : (OPAQUE[nb] || (nb === b && !SHAPED[nb]))) continue;
      const t = tl[f], sky = shadeAt(x + d[0], y + d[1], z + d[2]), sh = SHADE[f] * (GLOW[b] ? 1 : sky), base = o.p.length / 3;
      const [ua, va] = FACE_AX[f], ao = [3, 3, 3, 3];
      if (!liquid && !GLOW[b]) { let vi = 0;
        for (const cr of FACES[f].c) { P[0] = x + d[0]; P[1] = y + d[1]; P[2] = z + d[2];
          const su = cr[ua] ? 1 : -1, sv = cr[va] ? 1 : -1, s1 = [...P], s2 = [...P], s3 = [...P]; s1[ua] += su; s2[va] += sv; s3[ua] += su; s3[va] += sv;
          const o1 = OPAQUE[at(s1[0], s1[1], s1[2])], o2 = OPAQUE[at(s2[0], s2[1], s2[2])], o3 = OPAQUE[at(s3[0], s3[1], s3[2])];
          ao[vi++] = o1 && o2 ? 0 : 3 - o1 - o2 - o3; } }
      let vi = 0;
      for (const [px, py, pz, u, v] of FACES[f].c) { const k = sh * AO_LEVEL[ao[vi++]];
        o.p.push(x + px, y + (py ? top : 0), z + pz); o.n.push(d[0], d[1], d[2]); pushUV(o, t, u, v); o.c.push(k, k, k); }
      if (ao[0] + ao[3] > ao[1] + ao[2]) o.i.push(base, base + 1, base + 3, base, base + 3, base + 2); // flip the diagonal so AO looks smooth
      else o.i.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  if (!c.mesh) { c.mesh = {}; for (const key of ["s", "g", "w", "e"]) { const m = new THREE.Mesh(new THREE.BufferGeometry(), MAT[key]); m.matrixAutoUpdate = false; G.scene.add(m); c.mesh[key] = m; }
    c.mesh.g.renderOrder = 1; c.mesh.w.renderOrder = 2; }
  for (const key of ["s", "g", "w", "e"]) { const a = A[key], geo = new THREE.BufferGeometry();
    if (a.p.length) { const nn = new Int8Array(a.n.length), cc = new Uint8Array(a.c.length), uu = new Uint16Array(a.u.length);
      for (let i = 0; i < uu.length; i++) uu[i] = Math.round(a.u[i] * 65535);
      for (let i = 0; i < nn.length; i++) nn[i] = Math.round(a.n[i] * 127);
      for (let i = 0; i < cc.length; i++) cc[i] = Math.round(Math.min(1, Math.max(0, a.c[i])) * 255);
      geo.setAttribute("position", new THREE.Float32BufferAttribute(a.p, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nn, 3, true));
      geo.setAttribute("uv", new THREE.BufferAttribute(uu, 2, true)); geo.setAttribute("color", new THREE.BufferAttribute(cc, 3, true)); geo.setIndex(a.i); geo.computeBoundingSphere();
      for (const k in geo.attributes) geo.attributes[k].onUpload(freeArray);
      geo.index.onUpload(freeArray); }
    c.mesh[key].geometry.dispose(); c.mesh[key].geometry = geo; c.mesh[key].visible = a.p.length > 0; }
  c.dirty = false;
}
// memory: terrain colours, normals and texture coordinates are stored as bytes / 16-bit (they look identical on screen), and the JS copy of every
// terrain buffer is freed once the GPU has it. If the GPU context is lost (e.g. iPad backgrounding), the meshes are rebuilt from block data.
function freeArray() { this.array = null; }
function rebuildAllChunkMeshes() { for (const c of chunks.values()) dropMesh(c); }
function dropMesh(c) { if (!c.mesh) return; for (const key of ["s", "g", "w", "e"]) { G.scene.remove(c.mesh[key]); c.mesh[key].geometry.dispose(); } c.mesh = null; c.dirty = true; }

// ---------- Streaming around the player ----------
// Each frame: rebuild dirty chunks near you first, then mesh the closest missing chunk(s),
// then drop meshes (and block data) that are far behind.
let streamOrder = null;
function streamChunks(px, pz, budgetMs = 6) {
  const R = G.renderDist, pcx = Math.floor(px / CH), pcz = Math.floor(pz / CH), t0 = performance.now();
  if (!streamOrder || streamOrder.R !== R) { streamOrder = []; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (a * a + b * b <= R * R + 1) streamOrder.push([a, b, a * a + b * b]); streamOrder.sort((p, q) => p[2] - q[2]); streamOrder.R = R; }
  let built = 0;
  for (const [a, b] of streamOrder) { const cx = pcx + a, cz = pcz + b; if (cx < 0 || cz < 0 || cx >= NCX || cz >= NCZ) continue;
    const c = chunks.get(ck(cx, cz));
    if (!c || !c.mesh || c.dirty) { buildChunkMesh(ensureChunk(cx, cz)); built++; if (performance.now() - t0 > budgetMs) break; } }
  // unload: meshes beyond R+2, data beyond R+4 (edits are kept in G.edits)
  if ((G.frame & 31) === 0) for (const [k, c] of chunks) { const d = Math.max(Math.abs(c.cx - pcx), Math.abs(c.cz - pcz));
    if (d > R + 2 && c.mesh) dropMesh(c); if (d > R + 4) chunks.delete(k); }
  return built; }
function pendingChunks(px, pz) { // how many chunks still need a mesh (for the loading bar)
  const R = G.renderDist, pcx = Math.floor(px / CH), pcz = Math.floor(pz / CH); let n = 0, all = 0;
  for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { if (a * a + b * b > R * R + 1) continue; const cx = pcx + a, cz = pcz + b; if (cx < 0 || cz < 0 || cx >= NCX || cz >= NCZ) continue; all++;
    const c = chunks.get(ck(cx, cz)); if (!c || !c.mesh) n++; }
  return [n, all]; }
