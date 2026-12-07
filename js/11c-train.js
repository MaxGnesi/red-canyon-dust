"use strict";
// 11c-train.js — Act 3 "The Gold Express": Railroad Gap #2 (the burned trestle on the line to Montana),
// the Baron's Gold Express steam train looping the whole railroad, and the train heist:
// gallop alongside, LEAP aboard, duck in tunnels, dodge (or pop, or rope) the roof guards,
// uncouple the vault car, crack it with TNT or its dial, and ride off with a posse on your tail.

G.act3 = { gap2: false, mats: false, panned: false, trainDone: false, combo: null };

// ---------- Railroad Gap #2: the burned trestle (between Tombstone and Virginia City) ----------
const GAP2 = { cells: [], rails: [] };
function buildTrestleGap() {
  const S = TRACK.samples, N = S.length; let best = null;
  for (let i = 0, run = 0; i < N; i++) { const s = S[i], ok = s.x < 215 && s.z > 175 && s.z < 430 && s.g < s.y - 3;
    run = ok ? run + 1 : 0; if (ok && (!best || run > best.n)) best = { end: i, n: run }; }
  if (!best || best.n < 10) { let bi = 0, bd = -1e9; for (let i = 0; i < N; i++) { const s = S[i]; if (s.x < 215 && s.z > 175 && s.z < 430 && s.y - s.g > bd) { bd = s.y - s.g; bi = i; } } best = { end: bi + 8, n: 16 }; }
  const mid = best.end - Math.floor(best.n / 2), seen = new Set(); GAP2.i = mid; GAP2.x = S[mid].x; GAP2.z = S[mid].z; GAP2.y = S[mid].y; GAP2.dxS = S[mid].dx; GAP2.dzS = S[mid].dz;
  for (let i = mid - 8; i <= mid + 8; i++) { const s = S[(i + N) % N];
    for (let o = -2; o <= 2; o += 0.5) { const x = Math.floor(s.x - s.dz * o), z = Math.floor(s.z + s.dx * o), k = x + z * WX; if (seen.has(k)) continue; seen.add(k);
      const c = TRACK.cells.get(k); if (!c || c.kind < 1) continue; GAP2.cells.push(c); if (c.kind === 2) GAP2.rails.push(c); } }
  const cx = Math.floor(GAP2.x), cz = Math.floor(GAP2.z);
  info(cx + 4, GAP2.y + 2, cz + 4, "Burned trestle", "The Baron's cronies burned the middle of this bridge! Clear the charred timber, patch the deck with planks and lay rails.");
  addFeature(cx - 12, cz - 12, cx + 12, cz + 12, ctx => {
    for (const c of GAP2.cells) { const r = hash2(c.x, c.z, 41);
      ctx.set(c.x, c.y, c.z, c.kind === 2 ? 0 : r < 0.35 ? B.CHARRED : 0);                                            // burned deck: holes and charred planks
      for (let y = c.y - 1; y >= c.y - 3; y--) if (ctx.get(c.x, y, c.z) === B.LOG) ctx.set(c.x, y, c.z, B.CHARRED); } }); }
function gap2Left() { let left = 0;
  for (const c of GAP2.cells) { const b = get(c.x, c.y, c.z);
    if (c.kind === 2 ? !isRail(b) : (!SOLID[b] || b === B.CHARRED)) left++; }
  return left; }
function checkGap2() {
  if (G.act3.gap2 || !GAP2.cells.length || Math.hypot(P.pos.x - GAP2.x, P.pos.z - GAP2.z) > 34) return;
  if (gap2Left() === 0) { G.act3.gap2 = true; G.saveDirty = true; celebrate(GAP2.x, GAP2.z, "The bridge is fixed!");
    toast("🌉 Railroad Gap #2 repaired! Listen... WHOOO-WHOOO! The Baron's Gold Express is rolling again!"); SFX.trainWhistle(); storyEvent("gap2"); startTrain(); } }

// ---------- The Gold Express ----------
const CAR_SPACING = 16;                                         // samples (0.5 block each): 8 blocks per car
const ROOF = 3.4, TRAIN_SPEED = 9, RAIL_TOP = 0.22;
const CARS = ["engine", "tender", "guard", "vault", "box", "caboose"];
const TR = { on: false, s: 0, sRear: 0, vRear: TRAIN_SPEED, split: false, cars: [], guards: [], lastWhistle: 0, chugT: 0, vaultOpen: false, looted: false, prevPose: null };

// ---------- mesh helpers: cylinders, glowing parts, and baking many parts into one mesh (few draw calls) ----------
function cylMesh(r, h, col, seg = 10, x = 0, y = 0, z = 0, rTop) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop ?? r, r, h, seg), new THREE.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); return m; }
function glowBox(w, h, d, col, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, y, z); return m; }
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
// one axle: two spoked wheels with hubs; it spins as the train rolls
function axleMesh(r, z, rim, spoke, y = r) { const a = new THREE.Group(); a.position.set(0, y, z); a.userData.r = r;
  const bar = cylMesh(0.06, 2.1, 0x222222, 6); bar.rotation.z = Math.PI / 2; a.add(bar);
  for (const x of [-1, 1]) { const w = cylMesh(r, 0.14, rim, 14); w.rotation.z = Math.PI / 2; w.position.x = x; a.add(w);
    const hub = cylMesh(r * 0.28, 0.2, 0xb8a060, 6); hub.rotation.z = Math.PI / 2; hub.position.x = x * 1.02; a.add(hub);
    for (const ang of [0, Math.PI / 4, Math.PI / 2, Math.PI * 3 / 4]) { const s = boxMesh(0.05, r * 1.8, 0.07, spoke, x * 1.075, 0, 0); s.rotation.x = ang; a.add(s); } }
  bakeGroup(a); a.userData.keep = true; return a; }
function plaqueMesh(text, w, h) { const c = document.createElement("canvas"); c.width = 128; c.height = 64; const g = c.getContext("2d");
  g.fillStyle = "#2a1a0a"; g.fillRect(0, 0, 128, 64); g.strokeStyle = "#e8b830"; g.lineWidth = 6; g.strokeRect(4, 4, 120, 56);
  g.fillStyle = "#ffd040"; g.font = "bold 34px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 64, 34);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.userData.keep = true; return m; }

// ---------- the cars ----------
function carMesh(kind) {
  const g = new THREE.Group(), axles = [], b = (w, h, d, c, x, y, z) => { const m = boxMesh(w, h, d, c, x, y, z); g.add(m); return m; }, gl = (w, h, d, c, x, y, z) => g.add(glowBox(w, h, d, c, x, y, z));
  const IRON = 0x1e1e22, WOOD = 0x3a2a1a, BRASS = 0xe8b830;
  const bogie = (z, r = 0.34) => { for (const dz of [-0.55, 0.55]) { const a = axleMesh(r, z + dz, 0x2a2a2e, 0x55585e); g.add(a); axles.push(a); }
    for (const x of [-1.2, 1.2]) { b(0.1, 0.28, 1.8, IRON, x, 0.42, z); b(0.12, 0.12, 0.12, 0x9a9ea6, x * 1.02, 0.42, z); }
    b(2.3, 0.18, 0.4, IRON, 0, 0.72, z); };
  const couplers = () => { for (const s of [-1, 1]) { b(0.22, 0.22, 0.7, IRON, 0, 0.72, s * 3.7); b(0.36, 0.3, 0.22, 0x2e2e34, 0, 0.72, s * 4.0); } };
  const catwalk = (y, len = 6.2) => { b(0.62, 0.08, len, 0x5a4026, 0, y + 0.04, 0); for (let z = -len / 2 + 0.25; z < len / 2; z += 0.5) b(0.64, 0.02, 0.05, 0x3a2414, 0, y + 0.09, z); };
  const brakeWheel = (y, z) => { g.add(cylMesh(0.04, 0.5, IRON, 6, 0, y + 0.25, z)); g.add(cylMesh(0.26, 0.05, IRON, 10, 0, y + 0.5, z)); };
  const ladder = (x, z) => { for (const dz of [-0.16, 0.16]) b(0.05, 2.3, 0.05, IRON, x, 2.1, z + dz); for (let y = 1.2; y < 3.3; y += 0.38) b(0.05, 0.05, 0.36, IRON, x, y, z); };
  if (kind === "engine") {
    b(2.0, 0.3, 7.2, IRON, 0, 1.15, 0);
    const boiler = cylMesh(0.86, 4.4, IRON, 16, 0, 2.15, -1.0); boiler.rotation.x = Math.PI / 2; g.add(boiler);
    for (const z of [-2.7, -1.7, -0.5, 0.6]) { const r = cylMesh(0.89, 0.14, BRASS, 16, 0, 2.15, z); r.rotation.x = Math.PI / 2; g.add(r); }
    const front = cylMesh(0.9, 0.4, 0x111114, 16, 0, 2.15, -3.25); front.rotation.x = Math.PI / 2; g.add(front);
    g.add(cylMesh(0.24, 1.3, IRON, 10, 0, 3.4, -2.6, 0.5)); g.add(cylMesh(0.54, 0.18, BRASS, 10, 0, 4.1, -2.6));     // funnel smokestack and brass cap
    g.add(cylMesh(0.32, 0.55, BRASS, 10, 0, 3.15, -1.2)); g.add(cylMesh(0.26, 0.4, BRASS, 10, 0, 3.1, 0.0));         // steam dome, sand dome
    g.add(cylMesh(0.12, 0.25, BRASS, 8, 0, 3.15, -1.9)); b(0.55, 0.5, 0.4, IRON, 0, 3.15, -3.25); gl(0.4, 0.36, 0.08, 0xfff0a0, 0, 3.15, -3.47);
    for (const x of [-1.05, 1.05]) { b(0.42, 0.42, 1.0, 0x2a2a2e, x, 1.0, -2.3); b(0.08, 0.08, 1.5, 0x9a9ea6, x * 1.06, 1.0, -1.5); }
    b(2.3, 2.3, 2.3, 0x6a1a12, 0, 2.45, 2.3); b(2.6, 0.15, 2.7, IRON, 0, 3.65, 2.3);
    for (const x of [-1.16, 1.16]) { b(0.04, 0.7, 0.8, 0x221a10, x, 2.9, 2.3); b(0.05, 0.05, 2.32, BRASS, x, 1.4, 2.3); }
    for (const z of [-3.75, -3.55, -3.35]) b(1.4 + (z + 3.75) * 1.5, 0.55, 0.12, 0xc0392b, 0, 0.62, z - 0.2);              // cowcatcher slats
    for (const z of [-0.9, 0.35, 1.6]) { const a = axleMesh(0.58, z, 0x2a2a2e, 0xc0392b); g.add(a); axles.push(a); }
    { const a = axleMesh(0.32, -2.9, 0x2a2a2e, 0xc0392b); g.add(a); axles.push(a); }
    for (const s of [1]) { b(0.22, 0.22, 0.7, IRON, 0, 0.72, s * 3.7); b(0.36, 0.3, 0.22, 0x2e2e34, 0, 0.72, s * 4.0); }
    const rods = [-1, 1].map(x => { const r = boxMesh(0.08, 0.12, 2.7, 0x9a9ea6, x * 1.16, 0.58, 0.35); r.userData.keep = true; g.add(r); return r; }); g.userData.rods = rods; }
  else if (kind === "tender") { bogie(-2.0); bogie(2.0); couplers(); b(2.3, 0.25, 6.8, IRON, 0, 0.92, 0);
    b(2.3, 1.6, 6.4, IRON, 0, 1.85, 0); b(2.34, 0.14, 6.44, BRASS, 0, 2.6, 0); b(2.34, 0.1, 6.44, BRASS, 0, 1.15, 0);
    for (let i = 0; i < 14; i++) b(0.45, 0.35, 0.45, 0x111111, (hash2(i, 3, 7) - 0.5) * 1.5, 2.72 + hash2(i, 5, 7) * 0.15, -2.6 + i * 0.4);
    b(2.0, 0.35, 5.8, 0x161616, 0, 2.55, 0); }
  else { const col = { guard: 0x8a2418, vault: 0x6a6e78, box: 0x7a4a2a, caboose: 0xb8302a }[kind], dark = { guard: 0x5a1810, vault: 0x4a4e58, box: 0x5a3420, caboose: 0x7a1e1a }[kind];
    bogie(-2.2); bogie(2.2); couplers(); b(2.3, 0.25, 6.8, IRON, 0, 0.92, 0);
    const half = kind === "guard" ? 2.9 : 3.3;
    b(2.4, 2.5, half * 2, col, 0, 2.15, 0);
    for (const s of [-1, 1]) b(2.5, 2.5, 0.14, dark, 0, 2.15, s * (half - 0.05));                                                // corner posts
    if (kind === "box") {
      for (let z = -2.9; z <= 2.9; z += 0.58) b(2.46, 2.3, 0.07, dark, 0, 2.15, z);                                               // plank battens
      for (const x of [-1.24, 1.24]) { b(0.07, 1.9, 1.8, 0x6a3a20, x, 2.0, 0.3); b(0.08, 0.08, 1.9, 0x8a5a30, x * 1.01, 2.0, 0.3); b(0.08, 1.8, 0.08, 0x8a5a30, x * 1.01, 2.0, 0.3);
        b(0.1, 0.1, 3.8, IRON, x * 1.05, 3.05, 0.3); b(0.1, 0.32, 0.08, IRON, x * 1.06, 2.0, 1.15); ladder(x * 1.04, -2.95); } }
    if (kind === "vault") {
      for (const z of [-2.6, 0, 2.6]) b(2.44, 2.5, 0.2, BRASS, 0, 2.15, z);
      for (const y of [1.05, 3.25]) { b(2.46, 0.08, 6.62, dark, 0, y, 0); for (let z = -3.1; z <= 3.1; z += 0.42) b(2.5, 0.08, 0.08, 0xb0b4bc, 0, y, z); }
      for (const z of [-2.0, -0.6]) { b(2.44, 0.42, 0.62, 0x101012, 0, 2.85, z); for (const dz of [-0.17, 0, 0.17]) b(2.48, 0.42, 0.05, 0x9a9ea6, 0, 2.85, z + dz); }
      for (const x of [-1.215, 1.215]) { b(0.04, 1.45, 1.35, 0x0c0c0c, x, 2.0, 1.35); for (let i = 0; i < 3; i++) b(0.06, 0.16, 0.36, 0xffd040, x, 1.45 + i * 0.17, 1.2 + (i % 2) * 0.3); }
      for (const x of [-1, 1]) for (const z of [-2.95, 2.95]) { b(0.16, 0.06, 0.16, IRON, x * 1.32, 3.12, z); gl(0.14, 0.2, 0.14, 0xffd27a, x * 1.32, 2.98, z); b(0.16, 0.05, 0.16, IRON, x * 1.32, 2.86, z); b(0.12, 0.05, 0.05, IRON, x * 1.25, 3.12, z); }
      for (const x of [-1, 1]) { const p = plaqueMesh("GOLD", 0.95, 0.5); p.position.set(x * 1.235, 2.05, -1.3); p.rotation.y = x * Math.PI / 2; g.add(p); }
      const doors = new THREE.Group(); doors.userData.keep = true;
      for (const x of [-1, 1]) { doors.add(boxMesh(0.1, 1.6, 1.5, 0x3a3e48, x * 1.24, 2.0, 1.35));
        const w = cylMesh(0.3, 0.06, BRASS, 12, x * 1.31, 2.0, 1.35); w.rotation.z = Math.PI / 2; doors.add(w);
        for (const ang of [0, Math.PI / 2]) { const s = boxMesh(0.05, 0.6, 0.06, BRASS, x * 1.33, 2.0, 1.35); s.rotation.x = ang; doors.add(s); }
        for (const y of [1.45, 2.55]) doors.add(boxMesh(0.14, 0.22, 0.16, IRON, x * 1.3, y, 0.62)); }
      bakeGroup(doors); doors.userData.keep = true; g.add(doors); g.userData.doors = doors; }
    if (kind === "guard") {
      for (let z = -2.4; z <= 2.45; z += 0.96) { gl(2.44, 0.62, 0.56, 0xffd070, 0, 2.55, z); b(2.46, 0.62, 0.06, WOOD, 0, 2.55, z); b(2.46, 0.06, 0.6, WOOD, 0, 2.55, z); b(2.48, 0.06, 0.66, WOOD, 0, 2.22, z); }
      b(1.2, 0.36, 5.6, dark, 0, 3.73, 0); for (let z = -2.3; z <= 2.3; z += 0.92) gl(1.22, 0.16, 0.36, 0xffd070, 0, 3.73, z); b(1.45, 0.08, 5.9, WOOD, 0, 3.95, 0);
      for (const s of [-1, 1]) { b(2.4, 0.1, 0.55, WOOD, 0, 1.0, s * 3.15); b(2.4, 0.06, 0.06, IRON, 0, 1.8, s * 3.4); for (const x of [-1.15, -0.4, 0.4, 1.15]) b(0.06, 0.8, 0.06, IRON, x, 1.4, s * 3.4); } }
    if (kind === "caboose") { b(1.4, 0.9, 1.8, col, 0, 3.95, 0); b(1.6, 0.15, 2.0, WOOD, 0, 4.45, 0); for (const z of [-0.45, 0.45]) gl(1.42, 0.4, 0.5, 0xffd070, 0, 4.0, z);
      for (const z of [-2.2, -1.1, 1.1, 2.2]) { gl(2.44, 0.6, 0.6, 0xffd070, 0, 2.5, z); b(2.46, 0.06, 0.64, WOOD, 0, 2.18, z); }
      b(2.4, 0.15, 0.8, WOOD, 0, 1.0, 3.7); b(2.4, 0.06, 0.06, BRASS, 0, 1.6, 4.1); for (const x of [-1.15, 0, 1.15]) b(0.06, 0.6, 0.06, BRASS, x, 1.3, 4.1); gl(0.2, 0.25, 0.2, 0xff4020, 1.1, 2.2, 3.4); }
    // roof with a plank catwalk and a brake wheel
    const cw = kind === "guard" ? 3.99 : 3.55; b(2.6, 0.2, kind === "guard" ? 6.4 : 6.8, kind === "vault" ? dark : WOOD, 0, 3.45, 0);
    if (kind !== "caboose") { catwalk(cw, kind === "guard" ? 5.8 : 6.2); brakeWheel(cw, kind === "guard" ? -2.75 : -3.15); }
    else { catwalk(3.55, 1.8); b(0.62, 0.08, 1.8, 0x5a4026, 0, 3.59, 2.4); b(0.62, 0.08, 1.8, 0x5a4026, 0, 3.59, -2.4); } }
  bakeGroup(g); g.userData.kind = kind; g.userData.axles = axles; return g; }
const CAR_ROOF = { engine: [1.1, 3.5, 3.72], tender: [-3.2, 3.2, 2.75], guard: [-3.0, 3.0, 4.1], vault: [-3.4, 3.4, 3.66], box: [-3.4, 3.4, 3.66], caboose: [-3.4, 3.4, 3.66] }; // [from, to] along (back +), height
// smoothed track height (the top of the rail bed), shared by the rails, the train and anything riding it
let TRACK_Y = null;
function trackY() { if (TRACK_Y) return TRACK_Y; const S = TRACK.samples, N = S.length; TRACK_Y = new Float32Array(N);
  for (let i = 0; i < N; i++) { let y = 0; for (let k = -6; k <= 6; k++) y += S[(i + k + N) % N].y; TRACK_Y[i] = y / 13 + 1; } return TRACK_Y; }
function sampleAt(s) { const S = TRACK.samples, N = S.length, Y = trackY(), i = ((Math.floor(s) % N) + N) % N, j = (i + 1) % N, f = s - Math.floor(s), a = S[i], b = S[j];
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y: Y[i] + (Y[j] - Y[i]) * f + RAIL_TOP, dx: a.dx, dz: a.dz }; }
function carS(k) { return (TR.split && k >= 3 ? TR.sRear : TR.s) - k * CAR_SPACING; }
function carPose(k) { return sampleAt(carS(k)); }

// ---------- smooth steel rails and wooden ties along the curve (drawn over the track bed near the player) ----------
const RAILS = { secs: new Map(), t: 0, mat: null }, RAIL_SEC = 64;
function railPresent(i) { const s = TRACK.samples[i], c = TRACK.cells.get(Math.floor(s.x) + Math.floor(s.z) * WX); return !c || isRail(get(c.x, c.y, c.z)); }
function buildRailSec(j, flags) {
  const S = TRACK.samples, N = S.length, Y = trackY(), out = { p: [], n: [], c: [] }, m = new THREE.Matrix4(), r = new THREE.Matrix4(), v = new THREE.Vector3();
  const unit = RAILS.unit || (RAILS.unit = new THREE.BoxGeometry(1, 1, 1).toNonIndexed());
  const pos = unit.attributes.position, nor = unit.attributes.normal, col = new THREE.Color();
  const box = (x, y, z, yaw, w, h, len, hex) => { r.makeRotationY(yaw); m.makeScale(w, h, len).premultiply(r); m.elements[12] = x; m.elements[13] = y; m.elements[14] = z; col.setHex(hex);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m); out.p.push(v.x, v.y, v.z); v.fromBufferAttribute(nor, i).transformDirection(r); out.n.push(v.x, v.y, v.z); out.c.push(col.r, col.g, col.b); } };
  for (let q = 0; q < RAIL_SEC; q++) { const i = (j * RAIL_SEC + q) % N, i2 = (i + 1) % N; if (flags[q] !== "1") continue; const s = S[i], yaw = Math.atan2(-s.dx, -s.dz);
    box(s.x, Y[i] + 0.04, s.z, yaw, 2.7, 0.08, 0.26, [0x4a3020, 0x5a3a24, 0x3e2818][i % 3]);
    if (flags[q + 1] === "1" || (q === RAIL_SEC - 1 && railPresent(i2))) { const t = S[i2], mx = (s.x + t.x) / 2, mz = (s.z + t.z) / 2, my = (Y[i] + Y[i2]) / 2, ya = Math.atan2(-(t.x - s.x), -(t.z - s.z)), len = Math.hypot(t.x - s.x, t.z - s.z) + 0.04;
      for (const o of [-1, 1]) { const x = mx - Math.cos(ya) * o * 1.0, z = mz + Math.sin(ya) * o * 1.0;
        box(x, my + 0.15, z, ya, 0.13, 0.14, len, 0x6a6e76); box(x, my + 0.225, z, ya, 0.1, 0.03, len, 0xc4c8d0); } } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(out.p, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(out.n, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(out.c, 3));
  RAILS.mat = RAILS.mat || new THREE.MeshLambertMaterial({ vertexColors: true }); return new THREE.Mesh(geo, RAILS.mat); }
function updateRails(dt) { if (!G.worldReady || (RAILS.t -= dt) > 0) return; RAILS.t = 0.5;
  const S = TRACK.samples, N = S.length, nSec = Math.ceil(N / RAIL_SEC);
  for (let j = 0; j < nSec; j++) { const c = S[Math.min(N - 1, j * RAIL_SEC + RAIL_SEC / 2)], d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z), sec = RAILS.secs.get(j);
    if (d > 190) { if (sec) { G.scene.remove(sec.mesh); sec.mesh.geometry.dispose(); RAILS.secs.delete(j); } continue; }
    if (d > 150 && !sec) continue;
    let flags = ""; for (let q = 0; q < RAIL_SEC; q++) flags += railPresent((j * RAIL_SEC + q) % N) ? "1" : "0";
    if (sec && sec.flags === flags) continue;
    if (sec) { G.scene.remove(sec.mesh); sec.mesh.geometry.dispose(); }
    const mesh = buildRailSec(j, flags); G.scene.add(mesh); RAILS.secs.set(j, { mesh, flags }); } }
function startTrain() { if (TR.on) return; TR.on = true; const N = TRACK.samples.length;
  let best = 0, bd = -1; for (let i = 0; i < N; i += 20) { const d = Math.hypot(TRACK.samples[i].x - P.pos.x, TRACK.samples[i].z - P.pos.z); if (d > bd) { bd = d; best = i; } }
  TR.s = best; TR.sRear = best; TR.split = false; TR.vRear = TRAIN_SPEED; TR.vaultOpen = false; TR.looted = false;
  TR.cars = CARS.map(k => { const m = carMesh(k); G.scene.add(m); return m; });
  TR.guards = [0, 1].map(i => { const o = outfit({ shirt: 0x2a3048, vest: 0x1a1a22, pants: 0x22222a, hat: 0x18181c, band: 0xd9b44a, boots: 0x141414 }, 970 + i), g = personMesh(o);
    const e = { kind: "guard", train: true, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, hw: 0.35, h: 1.8, mesh: { g }, u: 2 * 8 + (i ? 2 : -2), dir: i ? 1 : -1, dizzyT: 0, tiedT: 0, alert: false, bubbleY: 2.3 };
    G.scene.add(g); G.entities.push(e); return e; }); }
function toLocal(p, c) { const rx = p.x - c.x, rz = p.z - c.z; return { a: -(rx * c.dx + rz * c.dz), s: rx * -c.dz + rz * c.dx }; }   // a: along (toward the back = +), s: side
function toWorld(a, sd, c) { return { x: c.x - c.dx * a - c.dz * sd, z: c.z - c.dz * a + c.dx * sd }; }
function playerU() { if (!P.onTrain) return null; const k = P.onTrain.k, c = carPose(k), l = toLocal(P.pos, c); return k * 8 + l.a; }
function section(k) { return TR.split ? (k >= 3 ? 1 : 0) : 0; }
function knockOff(msg) { const c = carPose(P.onTrain ? P.onTrain.k : 0); P.onTrain = null; const side = Math.random() < 0.5 ? -1 : 1;
  P.vel.set(-c.dz * side * 6, 5, c.dx * side * 6); hurtPlayer(1, { pos: new THREE.Vector3(c.x, P.pos.y, c.z) }, msg); }
function updateTrain(dt) {
  updateRails(dt); checkGap2();
  if (!TR.on) { if (G.act3.gap2 && G.worldReady) startTrain(); return; }
  if (typeof FIN !== "undefined" && FIN.on) { for (const m of TR.cars) m.visible = false; for (const e of TR.guards) { e.pos.y = -50; e.mesh.g.visible = false; } return; }
  const I = G.input, jDown = I.jump && !TR.jPrev; TR.jPrev = I.jump;
  const before = TR.cars.map((m, k) => carPose(k));
  const sPrev = TR.s, rPrev = TR.sRear; TR.s += TRAIN_SPEED * dt * 2; if (TR.split) { TR.vRear = Math.max(0, TR.vRear - dt * 1.8); TR.sRear += TR.vRear * dt * 2; } else TR.sRear = TR.s;
  const poses = TR.cars.map((m, k) => carPose(k));
  const roll = [(TR.s - sPrev) * 0.5, (TR.sRear - rPrev) * 0.5];
  for (let k = 0; k < TR.cars.length; k++) { const m = TR.cars[k], c = poses[k], vis = Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 220; m.visible = vis;
    const s = carS(k), pitch = Math.atan2(sampleAt(s + 7).y - sampleAt(s - 7).y, 7);
    m.position.set(c.x, c.y, c.z); m.rotation.set(pitch, Math.atan2(-c.dx, -c.dz), 0, "YXZ"); if (!vis) continue;
    const d = roll[TR.split && k >= 3 ? 1 : 0]; for (const a of m.userData.axles) a.rotation.x -= d / a.userData.r;
    if (m.userData.rods) { const th = m.userData.axles[0].rotation.x; for (const r of m.userData.rods) { r.position.y = 0.58 + Math.cos(th) * 0.22; r.position.z = 0.35 + Math.sin(th) * 0.22; } } }
  if (TR.cars[3] && TR.cars[3].userData.doors) TR.cars[3].userData.doors.visible = !TR.vaultOpen;
  // carry the player along with the car they stand on, then land them on roofs
  if (P.onTrain) { const k = P.onTrain.k, l = toLocal(P.pos, before[k]), w = toWorld(l.a, l.s, poses[k]); P.pos.x = w.x; P.pos.z = w.z; P.pos.y += poses[k].y - before[k].y; }
  let on = null;
  if (!P.riding) for (let k = 0; k < TR.cars.length; k++) { const c = poses[k], l = toLocal(P.pos, c), R = CAR_ROOF[CARS[k]], top = c.y + R[2];
    if (l.a > R[0] - 0.2 && l.a < R[1] + 0.2 && Math.abs(l.s) < 1.3 && P.pos.y > top - 0.9 && P.pos.y < top + 0.4 && P.vel.y <= 0.5) { on = { k }; P.pos.y = top; if (P.vel.y < 0) P.vel.y = 0; P.onGround = true; break; } }
  if (P.onTrain && !on && P.pos.y < poses[P.onTrain.k].y + 1) toast("💨 Whoa! You tumbled off the train. Whistle (R) for your horse and catch up!");
  P.onTrain = on || (P.onTrain && P.pos.y > poses[P.onTrain.k].y + 1 ? P.onTrain : null);
  // tunnels: duck (hold Shift / B / 🐎) or get bonked off
  if (P.onTrain) { const c = poses[P.onTrain.k], ahead = sampleAt((section(P.onTrain.k) ? TR.sRear : TR.s) - P.onTrain.k * CAR_SPACING + 24);
    const roofAt = (x, z, y) => OPAQUE[get(Math.floor(x), Math.floor(y + 6.6), Math.floor(z))];
    if (roofAt(ahead.x, ahead.z, ahead.y - 1) && !TR.warned) { TR.warned = true; tip("⚠️ TUNNEL AHEAD! Hold Shift (B on a controller, 🐎 on touch) to duck!"); }
    if (!roofAt(ahead.x, ahead.z, ahead.y - 1)) TR.warned = false;
    if (roofAt(P.pos.x, P.pos.z, c.y - 1) && !I.duck) { knockOff("BONK! The tunnel knocked you off the roof. Duck next time!"); } }
  // leap aboard from a galloping horse
  if (P.riding && jDown && P.riding.speed > 6) for (let k = TR.cars.length - 1; k >= 1; k--) { const c = poses[k], l = toLocal(P.pos, c), R = CAR_ROOF[CARS[k]];
    if (Math.abs(l.a) < 4 && Math.abs(l.s) < 4.5) { dismount(); const w = toWorld(clamp(l.a, R[0] + 0.3, R[1] - 0.3), 0, c); P.pos.set(w.x, c.y + R[2] + 0.2, w.z); P.vel.set(0, 0, 0); P.onTrain = { k };
      SFX.lasso(); burst(P.pos.x, P.pos.y, P.pos.z, [200, 170, 120], 16, 3); toast("🦘 You LEAPT onto the Gold Express! Run along the roofs to the steel vault car. Watch out for guards and tunnels!"); break; } }
  // climb onto a stopped car from the ground
  if (!P.riding && !P.onTrain && jDown) for (let k = 0; k < TR.cars.length; k++) { const c = poses[k], l = toLocal(P.pos, c), R = CAR_ROOF[CARS[k]];
    const moving = section(k) ? TR.vRear : TRAIN_SPEED; if (moving < 0.5 && Math.abs(l.a) < 3.6 && Math.abs(l.s) < 2.4 && P.pos.y < c.y + 1.5) { P.pos.y = c.y + R[2] + 0.1; P.onTrain = { k }; break; } }
  // a train you're standing in front of knocks you aside
  if (!P.onTrain) for (const k of [0, 3]) { const c = poses[k], l = toLocal(P.pos, c), moving = section(k) ? TR.vRear : TRAIN_SPEED;
    if (moving > 2 && Math.abs(l.a) < 3.6 && Math.abs(l.s) < 1.4 && P.pos.y < c.y + 3) { const side = l.s >= 0 ? 1 : -1, w = toWorld(l.a, side * 3, c); P.pos.x = w.x; P.pos.z = w.z;
      if (P.riding) { P.riding.pos.x = w.x; P.riding.pos.z = w.z; } hurtPlayer(1, { pos: new THREE.Vector3(c.x, c.y, c.z) }, "Look out for the train!"); } }
  updateTrainGuards(dt, poses);
  // the coupling and the vault
  TR.hint = null; const v = poses[3], lv = toLocal(P.pos, v);
  if (!TR.split && P.onTrain && (P.onTrain.k === 3 || P.onTrain.k === 2) && Math.abs((P.onTrain.k === 3 ? lv.a : toLocal(P.pos, poses[2]).a - 8) + 3.8) < 2.2) TR.hint = "couple";
  if (TR.split && TR.vRear < 0.5 && !TR.looted && Math.abs(lv.a - 1.3) < 3 && Math.abs(lv.s) < 3.2) TR.hint = TR.vaultOpen ? "loot" : "vault";
  if (TR.hint && TR.hint !== TR.lastHint) tip({ couple: "🔗 You're over the coupling! Click to pull the pin and uncouple the vault car.", vault: "🔒 The vault car! Use TNT on it (loud), or click it to try the dial.", loot: "💰 The vault car is open! Click to grab the Baron's gold." }[TR.hint]);
  TR.lastHint = TR.hint;
  // re-couple out of sight once you're far away
  if (TR.split && Math.hypot(P.pos.x - v.x, P.pos.z - v.z) > 140 && Math.hypot(P.pos.x - poses[0].x, P.pos.z - poses[0].z) > 140) { TR.split = false; TR.vRear = TRAIN_SPEED; TR.sRear = TR.s; TR.vaultOpen = false; if (!G.act3.trainDone) TR.looted = false; }
  // smoke, chugging and the whistle
  const e0 = poses[0], dE = Math.hypot(e0.x - P.pos.x, e0.z - P.pos.z);
  if (dE < 200 && Math.random() < dt * 8) { const w = toWorld(-2.4, 0, e0); burst(w.x, e0.y + 4.4, w.z, [90, 86, 84], 2, 1.2, 2); }
  if (dE < 70 && (TR.chugT -= dt) <= 0) { TR.chugT = 0.28; noiseBurst(0.07, 0.12 * (1 - dE / 70), 260); }
  if (dE < 90 && G.clock - TR.lastWhistle > 25) { TR.lastWhistle = G.clock; SFX.trainWhistle(); } }
function updateTrainGuards(dt, poses) {
  const pu = playerU(), pk = P.onTrain ? P.onTrain.k : -1;
  for (const e of TR.guards) { if (e.gone) continue; const u = e.mesh.g.userData;
    let k = clamp(Math.round(e.u / 8), 1, 5); const sec = section(k);
    if (e.tiedT > 0) { e.tiedT -= dt; setMark(e, "🪢", "#fff"); }
    else if (e.dizzyT > 0) { e.dizzyT -= dt; e.yaw += dt * 4; setMark(e, "★", "#ffe060"); }
    else { const sees = pu !== null && section(pk) === sec && Math.abs(pu - e.u) < 11;
      if (sees && !e.alert) { e.alert = true; say(e, "HEY! Get off the Baron's train!", 1.5); }
      if (!sees) e.alert = false;
      const lo = sec ? 3 * 8 - 3.4 : 1 * 8 - 3.2, hi = sec ? 5 * 8 + 3.4 : TR.split ? 2 * 8 + 3.4 : 5 * 8 + 3.4;
      if (e.alert) { e.u += Math.sign(pu - e.u) * 2.8 * dt; if (Math.abs(pu - e.u) < 0.9 && P.onTrain) knockOff("A train guard shoved you off the roof!"); }
      else { e.u += e.dir * 1.2 * dt; if (e.u < 2 * 8 - 3 || e.u > 2 * 8 + 3) e.dir = -e.dir; }
      e.u = clamp(e.u, lo, hi); setMark(e, e.alert ? "!" : null, "#ff4030"); }
    k = clamp(Math.round(e.u / 8), 1, 5); const c = poses[k], a = e.u - k * 8, w = toWorld(a, 0, c);
    e.pos.set(w.x, c.y + CAR_ROOF[CARS[k]][2], w.z); if (!(e.dizzyT > 0)) e.yaw = Math.atan2(-c.dx, -c.dz) + (pu !== null && pu > e.u ? Math.PI : 0);
    e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = e.yaw; e.mesh.g.visible = TR.cars[k].visible; legSwing(u, e.alert ? Math.sin(G.clock * 9) * 0.6 : 0); tickBubble(e, dt); } }
function trainAction() {
  if (!TR.on || !TR.hint) return false;
  if (TR.hint === "couple") { TR.split = true; TR.vRear = TRAIN_SPEED; SFX.twang(); tone("square", 300, 120, 0.2, 0.08); toast("🔗 CLANK! You pulled the coupling pin! The vault car and the cars behind it roll to a stop, and the engine steams away with its guards!"); return true; }
  if (TR.hint === "vault") { if (TR.charge > 0) { tip("🧨 The fuse is already sizzling! Get back!"); return true; }
    if (heldItem() === "tnt") { if (G.kit.tnt <= 0) { tip("🧨 Out of TNT."); return true; } G.kit.tnt--; refreshHotbar(); const v = carPose(3);
      TR.charge = 2.6; SFX.fire(); tip("🧨 Charge set on the vault car! Get back!"); TR.chargeAt = { x: v.x, y: v.y + 1.5, z: v.z }; return true; }
    openDial("train"); return true; }
  if (TR.hint === "loot") { trainLoot(); return true; }
  return false; }
function trainVaultOpen(loud) { TR.vaultOpen = true; toast(loud ? "💥 KA-BOOM! The vault car door blows open!" : "🔓 *CLICK-CLUNK* The vault car swings open!"); if (loud) setHeat(Math.max(G.heat, 2)); }
function trainLoot() { if (TR.looted) return; TR.looted = true; const v = carPose(3); HST.loot = true; HST.job = "train"; HST.site = { x: v.x, z: v.z };
  SFX.coin(); SFX.fanfare(); toast("💰 You grabbed the Baron's gold bars from the Gold Express! The engine crew spotted you: shake off the posse!"); setHeat(Math.max(G.heat, 2)); }
function trainHeistComplete() { HST.loot = false; HST.job = null; G.act3.trainDone = true; G.saveDirty = true; addGold(100); celebrate(P.pos.x, P.pos.z, "The masked rider robbed the Gold Express!");
  toast("🎉 TRAIN HEIST COMPLETE! +100 gold. The frontier towns will get their gold back!"); storyEvent("train"); }
function updateTrainCharge(dt) { if (!(TR.charge > 0)) return; TR.charge -= dt; if (Math.random() < dt * 12) burst(TR.chargeAt.x, TR.chargeAt.y, TR.chargeAt.z, [255, 220, 80], 1, 1);
  if (TR.charge <= 0) { const c = TR.chargeAt; burst(c.x, c.y, c.z, [255, 160, 60], 50, 7, 2); noiseBurst(0.8, 0.4, 160); tone("sine", 90, 30, 0.6, 0.2);
    if (Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 3) hurtPlayer(2, { pos: new THREE.Vector3(c.x, c.y, c.z) }, "Too close to the TNT!"); trainVaultOpen(true); } }

// ---------- Act 3 story glue ----------
let act3T = 0;
function updateAct3(dt) {
  updateTrainCharge(dt);
  if ((act3T -= dt) > 0) return; act3T = 0.5;
  const ev = STORY[G.story.step] && STORY[G.story.step].ev;
  if (ev === "gap2" && !G.act3.mats) { G.act3.mats = true; addInv(B.RAIL_X, 12); addInv(B.PLANKS, 24); toast("🛤️ The railroad crew sent 12 rails and 24 planks. The burned trestle is on your map (🔥)!"); }
  if (ev === "gap2" && G.act3.gap2) storyEvent("gap2");
  if (ev === "montana" && (G.act3.panned || G.fossils > 0)) storyEvent("montana");
  if (ev === "ranch_bigsky" && cleared("bigsky")) storyEvent("ranch_bigsky");
  if (ev === "train" && G.act3.trainDone) storyEvent("train"); }
