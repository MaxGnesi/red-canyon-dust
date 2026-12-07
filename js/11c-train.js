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
    if (c.kind === 2 ? (b !== B.RAIL_X && b !== B.RAIL_Z) : (!SOLID[b] || b === B.CHARRED)) left++; }
  return left; }
function checkGap2() {
  if (G.act3.gap2 || !GAP2.cells.length || Math.hypot(P.pos.x - GAP2.x, P.pos.z - GAP2.z) > 34) return;
  if (gap2Left() === 0) { G.act3.gap2 = true; G.saveDirty = true; celebrate(GAP2.x, GAP2.z, "The bridge is fixed!");
    toast("🌉 Railroad Gap #2 repaired! Listen... WHOOO-WHOOO! The Baron's Gold Express is rolling again!"); SFX.trainWhistle(); storyEvent("gap2"); startTrain(); } }

// ---------- The Gold Express ----------
const CAR_SPACING = 16;                                         // samples (0.5 block each): 8 blocks per car
const ROOF = 3.4, TRAIN_SPEED = 9;
const CARS = ["engine", "tender", "guard", "vault", "box", "caboose"];
const TR = { on: false, s: 0, sRear: 0, vRear: TRAIN_SPEED, split: false, cars: [], guards: [], lastWhistle: 0, chugT: 0, vaultOpen: false, looted: false, prevPose: null };
function carMesh(kind) {
  const g = new THREE.Group(), b = (w, h, d, c, x, y, z) => g.add(boxMesh(w, h, d, c, x, y, z));
  for (const z of [-2.4, -1.4, 1.4, 2.4]) for (const x of [-1.05, 1.05]) b(0.25, 0.7, 0.7, 0x1a1a1a, x, 0.35, z);                    // wheels
  b(2.2, 0.3, 6.8, 0x2a2420, 0, 0.75, 0);                                                                                        // frame
  if (kind === "engine") {
    b(1.7, 1.7, 4.2, 0x1e1e22, 0, 1.95, -1.1); for (const z of [-2.6, -1.4, -0.2]) b(1.76, 0.18, 0.2, 0xe8b830, 0, 1.95, z);     // boiler with brass bands
    b(0.6, 1.4, 0.6, 0x1e1e22, 0, 3.4, -2.4); b(0.9, 0.3, 0.9, 0xe8b830, 0, 4.15, -2.4); b(0.6, 0.6, 0.6, 0xe8b830, 0, 3.0, -0.8);  // stack, dome
    b(2.3, 2.4, 2.2, 0x6a1a12, 0, 2.0, 2.2); b(2.5, 0.25, 2.5, 0x1e1e22, 0, 3.3, 2.2); b(0.5, 0.5, 0.2, 0xfff0a0, 0, 2.6, -3.3);  // cab, roof, headlamp
    b(2.0, 0.6, 0.5, 0xc0392b, 0, 0.6, -3.6); }                                                                                  // cowcatcher
  else if (kind === "tender") { b(2.3, 1.6, 6.4, 0x1e1e22, 0, 1.7, 0); b(2.0, 0.4, 5.6, 0x111111, 0, 2.6, 0); b(2.32, 0.15, 6.42, 0xe8b830, 0, 2.45, 0); }
  else { const col = { guard: 0x8a2418, vault: 0x6a6e78, box: 0x7a4a2a, caboose: 0xb8302a }[kind];
    b(2.4, 2.5, 6.6, col, 0, 2.15, 0); b(2.6, 0.2, 6.8, kind === "vault" ? 0x4a4e58 : 0x3a2a1a, 0, 3.4, 0);                         // body and roof
    if (kind === "vault") { for (const z of [-2.6, 0, 2.6]) b(2.44, 2.5, 0.2, 0xe8b830, 0, 2.15, z); for (const x of [-1.24, 1.24]) { b(0.1, 1.4, 1.4, 0x3a3e48, x, 2.1, 1.3); b(0.12, 0.5, 0.5, 0xe8b830, x, 2.1, 1.3); } }
    if (kind === "guard" || kind === "box") for (const x of [-1.22, 1.22]) b(0.08, 1.8, 1.6, 0x3a2414, x, 2.0, 0);                // sliding doors
    if (kind === "caboose") { b(1.4, 0.9, 1.8, col, 0, 3.9, 0); b(1.6, 0.15, 2.0, 0x3a2a1a, 0, 4.4, 0); b(2.4, 0.15, 0.8, 0x3a2a1a, 0, 1.0, 3.7); b(2.4, 0.7, 0.08, 0xe8b830, 0, 1.4, 4.1); } }
  g.userData.kind = kind; return g; }
const CAR_ROOF = { engine: [1.1, 3.3, 3.45], tender: [-3.2, 3.2, 2.7], guard: [-3.4, 3.4, ROOF + 0.1], vault: [-3.4, 3.4, ROOF + 0.1], box: [-3.4, 3.4, ROOF + 0.1], caboose: [-3.4, 3.4, ROOF + 0.1] }; // [from, to] along (back +), height
function sampleAt(s) { const S = TRACK.samples, N = S.length, i = ((Math.floor(s) % N) + N) % N, j = (i + 1) % N, f = s - Math.floor(s), a = S[i], b = S[j];
  let y = 0; for (let k = -6; k <= 6; k++) y += S[(i + k + N) % N].y; y = y / 13 + 1;
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y, dx: a.dx, dz: a.dz }; }
function carPose(k) { const s = (TR.split && k >= 3 ? TR.sRear : TR.s) - k * CAR_SPACING; return sampleAt(s); }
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
  checkGap2();
  if (!TR.on) { if (G.act3.gap2 && G.worldReady) startTrain(); return; }
  const I = G.input, jDown = I.jump && !TR.jPrev; TR.jPrev = I.jump;
  const before = TR.cars.map((m, k) => carPose(k));
  TR.s += TRAIN_SPEED * dt * 2; if (TR.split) { TR.vRear = Math.max(0, TR.vRear - dt * 1.8); TR.sRear += TR.vRear * dt * 2; } else TR.sRear = TR.s;
  const poses = TR.cars.map((m, k) => carPose(k));
  for (let k = 0; k < TR.cars.length; k++) { const m = TR.cars[k], c = poses[k], vis = Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 220; m.visible = vis;
    m.position.set(c.x, c.y, c.z); m.rotation.y = Math.atan2(-c.dx, -c.dz); }
  if (TR.cars[3] && TR.vaultOpen) TR.cars[3].children.filter(o => o.geometry && o.geometry.parameters.width === 0.1).forEach(o => o.visible = false);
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
  if (TR.hint === "vault") { if (heldItem() === "tnt") { if (G.kit.tnt <= 0) { tip("🧨 Out of TNT."); return true; } G.kit.tnt--; refreshHotbar(); const v = carPose(3);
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
