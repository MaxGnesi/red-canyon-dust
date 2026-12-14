// ============================================================================
// 04-world.js — terrain generation: noise, the four regions, landmarks, the mountain
// river and lake, the railroad loop (tunnels + trestles), flora, and genChunk().
// Everything here is a pure function of (x, z) and the seed, so any chunk can be
// generated on demand while you ride, and regenerated identically later.
// ============================================================================
"use strict";

// ---------- Noise ----------
function vn(x, z, s, seed) { // smooth value noise in [0,1]
  const gx = x / s, gz = z / s, x0 = Math.floor(gx), z0 = Math.floor(gz), fx = smooth(gx - x0), fz = smooth(gz - z0);
  const a = hash2(x0, z0, seed), b = hash2(x0 + 1, z0, seed), c = hash2(x0, z0 + 1, seed), d = hash2(x0 + 1, z0 + 1, seed);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fz); }
const fbm = (x, z, s, seed) => vn(x, z, s, seed) * 0.6 + vn(x, z, s / 2, seed + 1) * 0.28 + vn(x, z, s / 4, seed + 2) * 0.12;
const ridge = (x, z, s, seed) => 1 - Math.abs(vn(x, z, s, seed) * 2 - 1);

// Stepped terraces: snap a height into flat steps with steep cliff walls (mesas, buttes)
const smoothstep = (a, b, v) => smooth(clamp((v - a) / (b - a), 0, 1));
function terrace(h, step) { const f = (h % step) / step; return Math.floor(h / step) * step + smoothstep(0.75, 1, f) * step; }
// sub-biomes: which landmark a column belongs to (picks the rock strata and plants)
const SUB = { NONE: 0, GHOST: 1, TENT: 2, SANGRE: 3, DRAGOON: 4, BUTTE: 5, SONORAN: 6, YELLOW: 7, BADL: 8, LARAMIE: 9, CHIMNEY: 10 };
let _sub = 0;

// ---------- The four regions ----------
const RW = new Float32Array(4);
function regionWeights(x, z) {
  const wx = x + (vn(x, z, 90, 5) - 0.5) * 70, wz = z + (vn(x, z, 90, 6) - 0.5) * 70;
  let dmin = 1e9; const d = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) { d[i] = Math.hypot(wx - REGIONS[i].cx, wz - REGIONS[i].cz); if (d[i] < dmin) dmin = d[i]; }
  let s = 0; for (let i = 0; i < 4; i++) { RW[i] = Math.exp(-(d[i] - dmin) / 28); s += RW[i]; }
  for (let i = 0; i < 4; i++) RW[i] /= s;
  return RW; }

// Montana (north-west): Rocky Mountain ridges, the Yellowstone plateau and Hell Creek badlands
function hMT(x, z) {
  const r1 = ridge(x, z, 95, 31), r2 = ridge(x, z, 34, 32);
  let h = 24 + r1 * r1 * 27 + r2 * 5 + (fbm(x, z, 40, 33) - 0.5) * 4; _sub = SUB.NONE;
  const yd = Math.hypot(x - LM.yellow.cx, z - LM.yellow.cz);
  if (yd < 62) { const t = smooth(clamp((62 - yd) / 24, 0, 1)); h = lerp(h, 26 + (fbm(x, z, 30, 36) - 0.5) * 3, t); if (t > 0.5) _sub = SUB.YELLOW; }
  const bd = Math.hypot((x - LM.hell.cx) / 1.5, z - LM.hell.cz);
  if (bd < 46) { const t = smooth(clamp((46 - bd) / 18, 0, 1));
    const bad = 22 + Math.floor((ridge(x, z, 26, 34) ** 2 * 22 + vn(x, z, 9, 35) * 5) / 3) * 3; // stepped, stripy hoodoos and gullies
    h = lerp(h, bad, t); if (t > 0.4) _sub = SUB.BADL; }
  return h; }

// Wyoming (north-east): rolling Great Plains, with the granite Laramie Range to the west
function hWY(x, z) {
  let h = 21 + (vn(x, z, 120, 41) - 0.5) * 12 + (vn(x, z, 40, 42) - 0.5) * 6 + (vn(x, z, 12, 45) - 0.5) * 2; _sub = SUB.NONE;
  const t = smooth(clamp(1 - Math.abs(x - LM.laramie.x) / 40, 0, 1)) * smooth(clamp((280 - z) / 40, 0, 1));
  if (t > 0) { h += t * (6 + ridge(x, z, 40, 43) * 18 + vn(x, z, 8, 44) * 6); if (t > 0.35) _sub = SUB.LARAMIE; }
  return h; }

// Arizona (south-west): desert grassland around Tombstone, Dragoon granite, Monument Valley buttes, Sonoran saguaros
function hAZ(x, z) {
  let h = 21 + (fbm(x, z, 70, 21) - 0.5) * 12 + (vn(x, z, 22, 29) - 0.5) * 4;
  const am = vn(x, z, 55, 28); if (am > 0.58) h += terrace((am - 0.58) * 75, 4); // red stepped mesas
  _sub = x < LM.sonoran.x + (vn(x, z, 60, 25) - 0.5) * 40 ? SUB.SONORAN : SUB.NONE;
  if (Math.abs(vn(x, z, 60, 22) - 0.5) < 0.025) h -= 2; // dry washes
  const dd = Math.hypot((x - LM.dragoon.cx) / 1.8, (z - LM.dragoon.cz) / 0.8);
  if (dd < 40) { const t = smooth(1 - dd / 40), knob = ridge(x, z, 14, 23) * 0.6 + vn(x, z, 7, 24) * 0.4; h += t * (6 + knob * 28); if (t > 0.25) _sub = SUB.DRAGOON; }
  const md = Math.hypot(x - LM.monument.cx, z - LM.monument.cz);
  if (md < 76) { const cs = 34, gx = Math.floor(x / cs), gz = Math.floor(z / cs); let best = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const cx = gx + a, cz = gz + b;
      if (hash2(cx, cz, 26) > 0.6) continue;
      const px = (cx + 0.25 + hash2(cx, cz, 27) * 0.5) * cs, pz = (cz + 0.25 + hash2(cx, cz, 28) * 0.5) * cs;
      if (Math.hypot(px - LM.monument.cx, pz - LM.monument.cz) > 68) continue;
      const r = 5 + hash2(cx, cz, 29) * 8, bh = 20 + hash2(cx, cz, 30) * 16, d = Math.hypot((x - px) * (0.8 + hash2(cx, cz, 31) * 0.5), z - pz) + (vn(x, z, 6, 32) - 0.5) * 3;
      const v = d < r ? bh : d < r + 8 ? bh * 0.38 * (1 - (d - r) / 8) : 0; // sheer cliff above a talus slope
      if (v > best) best = v; }
    if (best > 0) { h = Math.max(h, 21 + best); _sub = SUB.BUTTE; } }
  return h; }

// New Mexico (south-east): high-desert piedmont, stepped mesas, Ghost Ranch cliffs, Tent Rocks, Sangre de Cristo foothills
function hNM(x, z) {
  let h = 22 + (fbm(x, z, 90, 11) - 0.5) * 10 + (vn(x, z, 24, 19) - 0.5) * 4; _sub = SUB.NONE;
  const m = vn(x, z, 60, 12); if (m > 0.5) h += terrace((m - 0.5) * 70, 5);   // flat-topped stepped mesas
  if (Math.abs(vn(x, z, 80, 13) - 0.5) < 0.03) h -= 2; // arroyos
  if (x > LM.sangre.x - 10) { const t = smooth(clamp((x - LM.sangre.x + 10) / 70, 0, 1)); h += t * (8 + ridge(x, z, 50, 14) ** 1.5 * 24); if (t > 0.3) _sub = SUB.SANGRE; }
  const gd = Math.hypot((x - LM.ghost.cx) / 1.3, z - LM.ghost.cz) + (vn(x, z, 18, 15) - 0.5) * 14;
  if (gd < 48) { const c = gd < 30 ? 50 : 22 + (48 - gd) * 1.0; if (c > h) { h = c; _sub = SUB.GHOST; } }
  const cd = Math.hypot(x - LM.chimney.cx, z - LM.chimney.cz);
  if (cd < 9) { const c = cd < 3.2 ? 56 : 22 + (9 - cd) * 2.2; if (c > h) { h = c; _sub = cd < 3.2 ? SUB.CHIMNEY : SUB.GHOST; } }
  const td = Math.hypot(x - LM.tent.cx, z - LM.tent.cz);
  if (td < 40) { const cs = 9, gx = Math.floor(x / cs), gz = Math.floor(z / cs); let best = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const cx = gx + a, cz = gz + b; if (hash2(cx, cz, 16) > 0.7) continue;
      const px = (cx + 0.3 + hash2(cx, cz, 17) * 0.4) * cs, pz = (cz + 0.3 + hash2(cx, cz, 18) * 0.4) * cs, ch = 6 + hash2(cx, cz, 19) * 8, r = 2.6 + hash2(cx, cz, 20) * 1.6;
      const v = ch * (1 - Math.hypot(x - px, z - pz) / r); if (v > best) best = v; }
    if (best > 0) { h = Math.floor(h) + best; _sub = SUB.TENT; } }
  return h; }

const HFN = [hMT, hWY, hAZ, hNM];
const _subs = [0, 0, 0, 0];
function baseHeight(x, z) { // blended terrain before rivers and towns
  const w = regionWeights(x, z); let h = 0, best = 0, reg = 0;
  for (let i = 0; i < 4; i++) { if (w[i] < 0.01) { _subs[i] = 0; continue; } h += w[i] * HFN[i](x, z); _subs[i] = _sub; if (w[i] > best) { best = w[i]; reg = i; } }
  h /= w.reduce((a, v, i) => a + (v < 0.01 ? 0 : v), 0);
  _sub = _subs[reg]; _reg = reg; return h; }
let _reg = 0;

// ---------- The mountain river and the lake it flows into ----------
const riverX = z => 226 + Math.sin(z / 45) * 18 + Math.sin(z / 17) * 5;
const RIVER_END = LM.lake.cz;
const LAKE = { cx: riverX(LM.lake.cz), cz: LM.lake.cz, r: LM.lake.r, y: 0 };
const riverY = new Float32Array(RIVER_END + 1);
function initRiver() { // the river only ever flows downhill: water level = running minimum of the valley floor
  let m = 40; for (let z = 0; z <= RIVER_END; z++) { m = Math.min(m, baseHeight(riverX(z), z) - 2); riverY[z] = Math.max(18, Math.floor(m)); }
  LAKE.y = riverY[RIVER_END]; }

// ---------- Towns flatten their ground ----------
function initTowns() { for (const t of TOWNS) t.L = clamp(Math.round(baseHeight(t.cx, t.cz)), 21, 32); for (const r of RANCHES) r.L = clamp(Math.round(baseHeight(r.cx, r.cz)), 21, 34); }

// ---------- terrain(x, z): height, water level, region and sub-biome of one column ----------
const TC = { h: 0, wl: 0, reg: 0, sub: 0, river: 0 };
function terrain(x, z) {
  let h = baseHeight(x, z), wl = 0, river = 0; const reg = _reg; let sub = _sub;
  if (z <= RIVER_END + 4) { const zz = clamp(Math.round(z), 0, RIVER_END), e = Math.abs(x - riverX(z)), ry = riverY[zz];
    if (e < 3.2) { h = ry - 2 - (e < 1.5 ? 1 : 0); wl = ry; river = 1; }
    else if (e < 12) { const bank = ry + (e - 3.2) * 1.7; if (bank < h) h = bank; } }
  const ld = Math.hypot(x - LAKE.cx, z - LAKE.cz);
  if (ld < LAKE.r) { h = Math.min(h, LAKE.y - 1 - (1 - ld / LAKE.r) * 4); wl = LAKE.y; river = 2; }
  else if (ld < LAKE.r + 12) { const bank = LAKE.y + (ld - LAKE.r) * 0.8; if (bank < h) h = bank; }
  for (const t of TOWNS) { const d = Math.hypot(x - t.cx, z - t.cz); if (d < t.r + 24) { const k = d <= t.r ? 0 : smooth((d - t.r) / 24); h = lerp(t.L, h, k); if (k < 0.5) { sub = SUB.NONE; wl = k < 0.2 ? 0 : wl; } } }
  for (const t of RANCHES) { const d = Math.hypot(x - t.cx, z - t.cz); if (d < t.r + 24) { const k = d <= t.r ? 0 : smooth((d - t.r) / 24); h = lerp(t.L, h, k); if (k < 0.5) { sub = SUB.NONE; wl = k < 0.2 ? 0 : wl; } } }
  TC.h = clamp(Math.round(h), 2, H - 4); TC.wl = wl > TC.h ? wl : 0; TC.reg = reg; TC.sub = sub; TC.river = river;
  return TC; }

// ---------- The railroad loop ----------
// A closed Catmull-Rom spline through TRACK_PTS, sampled every half block. The track height is the
// terrain smoothed over ~40 blocks with a gentle grade: hills become cuts or tunnels, valleys become trestles.
const TRACK = { samples: [], cells: new Map(), byChunk: new Map(), length: 0 };
function initTrack() {
  const P = TRACK_PTS, n = P.length, raw = [];
  for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < 400; k++) { const t = k / 400, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      raw.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); } }
  // bend the line around the towns: push spline points out of each town's building area so the train never runs
  // through a house. The push is spread over ~30 blocks so the curve stays smooth. The story gaps (rockslide,
  // burned trestle) are far from every town, so they don't move and saved repairs still line up.
  const CLEAR = { santafe: 64, tombstone: 58, virginia: 68 }, M = raw.length;
  for (const t of TOWNS) { const R = CLEAR[t.key]; if (!R) continue;
    const need = raw.map(p => Math.max(0, R - Math.hypot(p[0] - t.cx, p[1] - t.cz))); if (!need.some(v => v > 0)) continue;
    const W = 45, mx = new Float32Array(M), sm = new Float32Array(M);                        // ~15 blocks: moving max, then moving average
    for (let i = 0; i < M; i++) { let m = 0; for (let k = -W; k <= W; k++) m = Math.max(m, need[(i + k + M) % M]); mx[i] = m; }
    for (let i = 0; i < M; i++) { let s = 0; for (let k = -W; k <= W; k++) s += mx[(i + k + M) % M]; sm[i] = s / (2 * W + 1); }
    for (let i = 0; i < M; i++) { if (!sm[i]) continue; const p = raw[i], d = Math.hypot(p[0] - t.cx, p[1] - t.cz) || 1; p[0] += (p[0] - t.cx) / d * sm[i]; p[1] += (p[1] - t.cz) / d * sm[i]; } }
  // resample by arc length every 0.5 blocks
  const S = []; let acc = 0; S.push({ x: raw[0][0], z: raw[0][1] });
  for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += l;
    while (acc >= 0.5) { acc -= 0.5; const u = 1 - acc / (l || 1); S.push({ x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u }); } }
  const N = S.length;
  for (let i = 0; i < N; i++) { const a = S[(i - 1 + N) % N], b = S[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; S[i].dx = (b.x - a.x) / l; S[i].dz = (b.z - a.z) / l;
    S[i].g = terrain(Math.floor(S[i].x), Math.floor(S[i].z)).h; }
  // smooth (wrap-around moving average over ~100 blocks), keep above water, then limit the grade to 6%, like a real mountain railroad
  const win = 200, ys = new Float32Array(N); let sum = 0;
  for (let k = -win; k <= win; k++) sum += S[(k + N) % N].g;
  for (let i = 0; i < N; i++) { ys[i] = sum / (2 * win + 1); sum += S[(i + win + 1) % N].g - S[(i - win + N) % N].g; }
  for (let i = 0; i < N; i++) { ys[i] = clamp(ys[i], 23, 40);
    for (const t of TOWNS) { const d = Math.hypot(S[i].x - t.cx, S[i].z - t.cz), k = smoothstep(t.r + 10, t.r + 90, d); ys[i] = lerp(t.L, ys[i], k); } } // stations sit at town level
  // stations stay pinned at town level; everything else is pulled down over hills (cuts and tunnels) and lifted over dips
  // (fills and trestles) until no stretch climbs more than GRADE per half-block sample, in either direction
  const GRADE = 0.03, pin = new Uint8Array(N); // 6% at most (3°): enough to climb from Cheyenne up to Virginia City without a cliff
  for (let i = 0; i < N; i++) for (const t of TOWNS) if (Math.hypot(S[i].x - t.cx, S[i].z - t.cz) < t.r * 0.8) pin[i] = 1;
  for (let pass = 0; pass < 16; pass++) for (const dir of [1, -1]) for (const lower of [true, false]) {
    for (let n = 1; n < N * 2; n++) { const i = dir > 0 ? n : N * 2 - n, a = ((i - dir) % N + N) % N, b = i % N; if (pin[b]) continue;
      if (lower ? ys[b] > ys[a] + GRADE : ys[b] < ys[a] - GRADE) ys[b] = lower ? ys[a] + GRADE : ys[a] - GRADE; } }
  for (let i = 0; i < N; i++) { S[i].y = Math.round(ys[i]); S[i].yf = ys[i]; } // y: the block the bed sits on · yf: the true smooth height for rails and trains
  TRACK.samples = S; TRACK.length = N * 0.5;
  // rasterise: rail on the centre line, ballast 2 either side, a cleared corridor 4 either side
  for (let i = 0; i < N; i++) { const s = S[i], nx = -s.dz, nz = s.dx, axisX = Math.abs(s.dx) > Math.abs(s.dz);
    for (let o = -4; o <= 4; o += 0.5) { const x = Math.floor(s.x + nx * o), z = Math.floor(s.z + nz * o), k = x + z * WX, ao = Math.abs(o);
      const kind = ao <= 0.5 ? 2 : ao <= 2 ? 1 : 0; // 2 rail, 1 ballast/deck, 0 corridor
      const c = TRACK.cells.get(k);
      if (!c) TRACK.cells.set(k, { x, z, y: s.y, kind, axisX, pillar: ao === 2 && i % 12 === 0 });
      else { if (kind > c.kind) { c.kind = kind; c.y = s.y; c.axisX = axisX; } if (ao === 2 && i % 12 === 0) c.pillar = true; } } }
  buildStations();
  for (const c of TRACK.cells.values()) { const ck = (c.x >> 4) + (c.z >> 4) * NCX; if (!TRACK.byChunk.has(ck)) TRACK.byChunk.set(ck, []); TRACK.byChunk.get(ck).push(c); }
}

// ---------- Train stations: where the line passes closest to each town, a plank platform and a little station
// house with a sign (Cheyenne has the big Union Pacific Depot already). The Gold Express stops at each one.
function buildStations() { const S = TRACK.samples, N = S.length; TRACK.stations = [];
  for (const t of TOWNS) { let bi = 0, bd = 1e9; for (let i = 0; i < N; i++) { const d = Math.hypot(S[i].x - t.cx, S[i].z - t.cz); if (d < bd) { bd = d; bi = i; } }
    TRACK.stations.push({ town: t.key, i: bi }); if (t.key === "cheyenne") continue;
    const s = S[bi], side = Math.sign(-s.dz * (t.cx - s.x) + s.dx * (t.cz - s.z)) || 1, nx = -s.dz * side, nz = s.dx * side, y = s.y;
    const at = (a, o) => [Math.floor(s.x + s.dx * a + nx * o), Math.floor(s.z + s.dz * a + nz * o)];
    const plat = new Map(), hut = new Map(), wall = new Set();
    for (let a = -10; a <= 10; a += 0.5) for (let o = 3; o <= 5.5; o += 0.5) { const [x, z] = at(a, o); plat.set(x + "," + z, [x, z]); }
    for (let a = -3.5; a <= 3.5; a += 0.5) for (let o = 6; o <= 10; o += 0.5) { const [x, z] = at(a, o); hut.set(x + "," + z, [x, z]); if (Math.abs(a) >= 3.25 || o <= 6.25 || o >= 9.75) wall.add(x + "," + z); }
    const door = new Set(); for (let a = -0.75; a <= 0.75; a += 0.25) for (const o of [6, 6.25]) { const [x, z] = at(a, o); door.add(x + "," + z); }
    const all = [...plat.values(), ...hut.values()], xs = all.map(p => p[0]), zs = all.map(p => p[1]);
    addFeature(Math.min(...xs) - 1, Math.min(...zs) - 1, Math.max(...xs) + 1, Math.max(...zs) + 1, ctx => {
      for (const [k, [x, z]] of plat) { if (hut.has(k)) continue; for (let yy = y - 3; yy <= y; yy++) ctx.set(x, yy, z, yy === y ? B.PLANKS : B.LOG); for (let yy = y + 1; yy <= y + 5; yy++) ctx.set(x, yy, z, 0); }
      for (const [k, [x, z]] of hut) { for (let yy = y - 3; yy <= y; yy++) ctx.set(x, yy, z, B.PLANKS);
        for (let yy = y + 1; yy <= y + 3; yy++) ctx.set(x, yy, z, wall.has(k) && !(door.has(k) && yy <= y + 2) ? (yy === y + 3 ? B.RED_PAINT : B.WHITEWASH) : 0);
        ctx.set(x, y + 4, z, B.SHINGLE); }
      for (const a of [-9, 9]) { const [x, z] = at(a, 5); ctx.set(x, y + 1, z, B.FENCE); ctx.set(x, y + 2, z, B.FENCE); ctx.set(x, y + 3, z, B.LANTERN); } });
    const [sx, sz] = at(0, 5.6), face = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? "nx" : "px") : (nz > 0 ? "nz" : "pz");
    addSign(sx + 0.5, y + 3.6, sz + 0.5, face, `${t.name.toUpperCase()} STATION`, 5.5, 0.8); } }

// ---------- Features: towns and landmarks register builders that are clipped to each chunk ----------
const FEATURES = []; // { x0, z0, x1, z1, build(ctx) }
function addFeature(x0, z0, x1, z1, build) { FEATURES.push({ x0, z0, x1, z1, build }); }
function nearTown(x, z, pad) { for (const t of TOWNS) if (Math.hypot(x - t.cx, z - t.cz) < t.r + pad) return true; for (const t of RANCHES) if (Math.hypot(x - t.cx, z - t.cz) < t.r + pad) return true; return false; }

// ---------- Plants (a root column can be in a neighbouring chunk: writes are clipped) ----------
function plantAt(ctx, x, z, info) {
  const r = hash2(x, z, 101), y = info.h, R = rng((x * 73856093) ^ (z * 19349663));
  if (info.wl || TRACK.cells.has(x + z * WX) || nearTown(x, z, 3)) return;
  const reg = REGIONS[info.reg].key, sub = info.sub, steep = info.steep;
  const put = (xx, yy, zz, b) => ctx.plant(xx, yy, zz, b);
  const blob = (cx, cy, cz, rad, b) => { for (let a = -rad; a <= rad; a++) for (let c = -rad; c <= rad; c++) for (let d = -rad; d <= rad; d++) if (a * a + c * c + d * d <= rad * rad + 0.5 && R() < 0.92) put(cx + a, cy + c, cz + d, b); };
  const pine = (tall) => { for (let k = 0; k < tall - 1; k++) put(x, y + k, z, B.LOG);   // lodgepole: narrow, tiered
    for (let k = 3; k <= tall; k++) { const rad = k >= tall - 1 ? 0 : k > tall - 4 ? 1 : (k % 3 === 0 ? 2 : 1);
      for (let a = -rad; a <= rad; a++) for (let c = -rad; c <= rad; c++) if (Math.abs(a) + Math.abs(c) <= rad && !(a === 0 && c === 0 && k < tall - 1)) put(x + a, y + k, z + c, B.PINE_LEAVES); }
    put(x, y + tall, z, B.PINE_LEAVES); put(x, y + tall + 1, z, B.PINE_LEAVES); };
  const juniper = () => { put(x, y, z, B.LOG); blob(x, y + 2, z, 1 + (R() < 0.25 ? 1 : 0), B.JUNIPER); };
  const cottonwood = () => { const t = 4 + Math.floor(R() * 3); for (let k = 0; k < t; k++) put(x, y + k, z, B.LOG); blob(x, y + t + 1, z, 3, B.LEAVES); };
  const mesquite = () => { put(x, y, z, B.LOG); put(x + 1, y + 1, z, B.LOG); for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (Math.abs(a) + Math.abs(c) < 4 && R() < 0.8) put(x + 1 + a, y + 2, z + c, B.LEAVES); };
  const saguaro = () => { const t = 5 + Math.floor(R() * 4); for (let k = 0; k < t; k++) put(x, y + k, z, B.CACTUS);
    const arms = R() < 0.25 ? 0 : 1 + (R() < 0.5 ? 1 : 0), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let a = 0; a < arms; a++) { const [dx, dz] = dirs[(a * 2 + Math.floor(R() * 2)) % 4], ah = 2 + Math.floor(R() * 2);
      put(x + dx, y + ah, z + dz, B.CACTUS); for (let k = 1; k <= 2 + Math.floor(R() * 2); k++) put(x + dx, y + ah + k, z + dz, B.CACTUS); } };
  const yucca = () => { put(x, y, z, B.LOG); put(x, y + 1, z, B.LOG); blob(x, y + 2, z, 1, B.JUNIPER); };
  const boulder = (b) => { const s = R() < 0.4 ? 2 : 1; blob(x, y + s - 1, z, s, b); if (R() < 0.5) put(x + 1, y, z, b); };
  const hoodoo = () => { const t = 2 + Math.floor(R() * 3); for (let k = 0; k < t; k++) put(x, y + k, z, k === t - 1 ? B.SANDSTONE : B.REDROCK); put(x, y + t, z, B.SANDSTONE); };
  const desert = reg === "nm" || reg === "az";
  if (steep) { if (desert && r < 0.008) juniper(); else if (desert && r < 0.014) boulder(B.REDROCK); return; }
  if (reg === "mt") {
    if (sub === SUB.BADL) { if (r < 0.003) juniper(); else if (r < 0.01) put(x, y, z, B.SAGE); return; }
    if (y >= 49) return;
    if (r < (sub === SUB.YELLOW ? 0.03 : 0.025)) pine(8 + Math.floor(R() * 5)); else if (r < 0.03) juniper(); else if (r < 0.06) put(x, y, z, B.SAGE); else if (r < 0.085) put(x, y, z, B.FLOWER); else if (r < 0.088) boulder(B.GRANITE);
  } else if (reg === "wy") {
    if (sub === SUB.LARAMIE) { if (r < 0.025) pine(6 + Math.floor(R() * 3)); else if (r < 0.045) juniper(); else if (r < 0.055) boulder(B.GRANITE); return; }
    const nearWater = info.nearWater;
    if (nearWater && r < 0.06) cottonwood(); else if (r < 0.0025) cottonwood(); else if (r < 0.04) put(x, y, z, B.FLOWER); else if (r < 0.06) put(x, y, z, B.SAGE);
  } else if (reg === "az") {
    if (sub === SUB.SONORAN) { if (r < 0.016) saguaro(); else if (r < 0.024) put(x, y, z, B.CACTUS); else if (r < 0.03) boulder(B.REDROCK); else if (r < 0.038) put(x, y, z, B.PRICKLY_PEAR); else if (r < 0.042) put(x, y, z, B.AGAVE); else if (r < 0.07) put(x, y, z, B.SAGE); return; }
    if (sub === SUB.BUTTE) { if (r < 0.005) juniper(); else if (r < 0.016) hoodoo(); else if (r < 0.03) boulder(B.REDROCK); return; }
    if (sub === SUB.DRAGOON) { if (r < 0.008) juniper(); else if (r < 0.03) boulder(B.GRANITE); return; }
    if (r < 0.005) mesquite(); else if (r < 0.009) yucca(); else if (r < 0.012) saguaro(); else if (r < 0.018) boulder(B.REDROCK); else if (r < 0.021) hoodoo(); else if (r < 0.026) put(x, y, z, B.AGAVE); else if (r < 0.031) put(x, y, z, B.PRICKLY_PEAR); else if (r < 0.07) put(x, y, z, B.SAGE); else if (r < 0.078) put(x, y, z, B.FLOWER);
  } else { // nm
    if (sub === SUB.TENT || sub === SUB.CHIMNEY) return;
    if (sub === SUB.SANGRE) { if (r < 0.04) pine(6 + Math.floor(R() * 4)); else if (r < 0.06) juniper(); else if (r < 0.065) boulder(B.GRANITE); return; }
    if (r < 0.011) juniper(); else if (r < 0.015) { put(x, y, z, B.LOG); blob(x, y + 2, z, 1, B.PINE_LEAVES); put(x, y + 4, z, B.PINE_LEAVES); } // piñon
    else if (r < 0.021) boulder(B.REDROCK); else if (r < 0.025) hoodoo(); else if (r < 0.031) put(x, y, z, B.AGAVE); else if (r < 0.035) put(x, y, z, B.PRICKLY_PEAR); else if (r < 0.08) put(x, y, z, B.SAGE); else if (r < 0.088) put(x, y, z, B.FLOWER);
  }
}

// ---------- Rock under a column ----------
function rockFor(reg, sub, y0, top, x = 0, z = 0) {
  const y = y0 + Math.floor(vn(x, z, 11, 61) * 2.5); // stripes wobble a little, like real rock layers
  switch (sub) {
    case SUB.GHOST: case SUB.CHIMNEY: return y >= 49 ? B.GRAVEL : y >= 37 ? (y % 4 < 2 ? B.REDROCK : B.SANDSTONE) : (y % 3 ? B.REDROCK : B.REDBAND);
    case SUB.TENT: return y >= top - 1 ? B.GRAVEL : B.SANDSTONE;
    case SUB.BUTTE: return y >= top - 1 ? B.SANDSTONE : y < 30 ? B.REDBAND : B.REDROCK;
    case SUB.DRAGOON: case SUB.LARAMIE: return B.GRANITE;
    case SUB.BADL: return y % 9 === 0 ? B.COAL_ORE : B.BADLANDS;
    case SUB.SANGRE: return B.GRANITE;
  }
  if (reg === 3) return y % 7 < 2 ? B.REDBAND : y % 7 < 4 ? B.CLAY : B.REDROCK;   // New Mexico: banded clay
  if (reg === 2) return y < 14 ? B.STONE : y % 5 === 0 ? B.CLAY : B.SANDSTONE;  // Arizona: caliche and pale rock
  if (reg === 0) return y < 30 ? B.STONE : B.GRANITE;
  return B.STONE;
}
function surfaceFor(reg, sub, top, steep) {
  if (sub === SUB.YELLOW) return B.GRASS;
  if (sub && sub !== SUB.SONORAN && sub !== SUB.SANGRE && sub !== SUB.LARAMIE) return 0; // bare rock
  if (steep) return 0;
  if (reg === 0) return top >= 49 ? B.SNOW : B.GRASS;
  if (reg === 1) return top >= 34 ? B.GRASS : B.PRAIRIE;
  if (reg === 2) return sub === SUB.SONORAN ? B.SAND : B.PRAIRIE;
  return sub === SUB.SANGRE ? B.GRASS : B.SAND;
}

// ---------- genChunk: fill one 16 x 64 x 16 column of blocks ----------
const MARGIN = 3, GW = CH + MARGIN * 2;
function genChunk(cx, cz) {
  const data = new Uint8Array(CH * CH * H), x0 = cx * CH, z0 = cz * CH;
  const hm = new Int16Array(GW * GW), wlm = new Int16Array(GW * GW), regm = new Uint8Array(GW * GW), subm = new Uint8Array(GW * GW);
  for (let j = 0; j < GW; j++) for (let i = 0; i < GW; i++) { const t = terrain(x0 + i - MARGIN, z0 + j - MARGIN), k = i + j * GW; hm[k] = t.h; wlm[k] = t.wl; regm[k] = t.reg; subm[k] = t.sub; }
  const L = (x, y, z) => x + z * CH + y * CH * CH;
  const steepAt = (i, j) => { const h = hm[i + j * GW]; let m = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= GW || jj >= GW) continue; m = Math.max(m, h - hm[ii + jj * GW]); } return m > 2; };
  for (let lz = 0; lz < CH; lz++) for (let lx = 0; lx < CH; lx++) {
    const i = lx + MARGIN, j = lz + MARGIN, k = i + j * GW, h = hm[k], wl = wlm[k], reg = regm[k], sub = subm[k], x = x0 + lx, z = z0 + lz;
    const steep = steepAt(i, j), surf = surfaceFor(reg, sub, h - 1, steep), wet = wl > 0;
    data[L(lx, 0, lz)] = B.BEDROCK;
    for (let y = 1; y < h; y++) { const depth = h - 1 - y; let b;
      if (depth === 0 && surf) b = wet ? (reg === 0 ? (hash2(x, z, 12) < 0.15 ? B.GOLD_GRAVEL : B.GRAVEL) : B.SAND) : surf;
      else if (depth < 3 && surf && surf !== B.SAND) b = B.DIRT;
      else if (depth < 3 && surf === B.SAND) b = reg === 3 ? B.CLAY : B.SAND;
      else { b = rockFor(reg, sub, y, h - 1, x, z);
        if (depth > 2) { const o = hash3(x, y, z, 7); // ores, deeper is richer
          if (reg === 0 && o < 0.010) b = B.GOLD_ORE; else if (reg === 2 && o < 0.012) b = B.SILVER_ORE; else if (o < 0.006 && reg !== 2) b = B.COAL_ORE;
          else if (reg === 3 && o > 0.996) b = B.TURQUOISE; else if (sub === SUB.BADL && o > 0.985) b = B.FOSSIL; } }
      data[L(lx, y, lz)] = b; }
    if (sub === SUB.BADL && hash2(x, z, 9) < 0.02 && h > 4) data[L(lx, h - 2, lz)] = B.FOSSIL; // fossils peeking out of the badlands
    if (sub === SUB.YELLOW && !wet && hash2(x, z, 10) < 0.05) data[L(lx, h - 1, lz)] = B.TRAVERTINE;
    for (let y = h; y < wl && y < H; y++) data[L(lx, y, lz)] = B.WATER;
  }
  const ctx = {
    x0, z0, cx, cz,
    inside: (x, y, z) => x >= x0 && x < x0 + CH && z >= z0 && z < z0 + CH && y >= 0 && y < H,
    set(x, y, z, b) { if (this.inside(x, y, z)) data[L(x - x0, y, z - z0)] = b; },
    get(x, y, z) { return this.inside(x, y, z) ? data[L(x - x0, y, z - z0)] : 0; },
    plant(x, y, z, b) { if (!this.inside(x, y, z)) return; const o = L(x - x0, y, z - z0), c = data[o]; if (c === 0 || ((c === B.LEAVES || c === B.PINE_LEAVES || c === B.JUNIPER) && b === B.LOG)) data[o] = b; },
    h: (x, z) => terrain(x, z).h,
  };
  // plants (roots in the margin can reach into this chunk)
  for (let j = 0; j < GW; j++) for (let i = 0; i < GW; i++) { const x = x0 + i - MARGIN, z = z0 + j - MARGIN;
    if (hash2(x, z, 101) > 0.095) continue; const k = i + j * GW;
    let nearWater = false; if (regm[k] === 1) for (let a = -2; a <= 2 && !nearWater; a++) for (let b = -2; b <= 2; b++) { const ii = i + a * 2, jj = j + b * 2; if (ii >= 0 && jj >= 0 && ii < GW && jj < GW && wlm[ii + jj * GW]) { nearWater = true; break; } }
    plantAt(ctx, x, z, { h: hm[k], wl: wlm[k], reg: regm[k], sub: subm[k], steep: steepAt(i, j), nearWater }); }
  // the railroad
  const tc = TRACK.byChunk.get(cx + cz * NCX);
  if (tc) for (const c of tc) { const lx = c.x - x0, lz = c.z - z0, y = c.y, g = hm[lx + MARGIN + (lz + MARGIN) * GW];
    for (let yy = y + 1; yy <= Math.min(H - 1, y + 6); yy++) data[L(lx, yy, lz)] = 0;           // cutting / tunnel
    if (c.kind === 0) { if (g > y + 1) continue; if (g <= y) for (let yy = g; yy <= y; yy++) data[L(lx, yy, lz)] = 0; continue; }
    const bridge = g < y - 3;
    data[L(lx, y, lz)] = c.kind === 2 ? B.TRACKBED : bridge ? B.PLANKS : B.GRAVEL;
    if (!bridge) for (let yy = Math.max(1, g); yy < y; yy++) data[L(lx, yy, lz)] = B.GRAVEL;      // embankment
    else if (c.pillar || c.kind === 2 && c.pillar) for (let yy = Math.max(1, g - 1); yy < y; yy++) data[L(lx, yy, lz)] = B.LOG; // trestle legs
    else if (c.kind === 1 && (y - 1) % 4 === 0) {} }
  // towns and landmarks
  for (const f of FEATURES) if (f.x1 >= x0 && f.x0 < x0 + CH && f.z1 >= z0 && f.z0 < z0 + CH) f.build(ctx);
  return data;
}
