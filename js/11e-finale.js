"use strict";
// 11e-finale.js — Act 4: Frontier Days → Baron Ironjaw's armoured engine (3 phases) → the Golden Spike, fireworks and free train travel.
// Phase 1: blow the 3 armour plates off with TNT (plant it while the engine vents after a steam blast); smoke hides you from steam and brass-hat guards.
// Phase 2: the engine overheats. Lasso the glowing pressure valve and win the rodeo-style tug to blow the hatch.
// Phase 3: the Baron jumps down swinging a golden cane. Dead Eye + pop-revolver: monocle, cane, then his top hat. He topples and bursts, Sakura-style.

G.act4 = { fight: 0, shields: [1, 1, 1], baron: false, spike: false, hammer: 0, marshal: false, cheered: {} };
const FIN = { on: false, eng: null, guards: [], baron: null, cyc: 0, state: "roll", stT: 0, tug: null, rope: null, flee: null, s: 0, spikeMesh: null, fest: 0 };
const SHIELDS = [{ x: -1.45, y: 2.4, z: -1.6, name: "left boiler plate" }, { x: 1.45, y: 2.4, z: -1.6, name: "right boiler plate" }, { x: 0, y: 2.3, z: 4.6, name: "coal bunker armour" }];
const VALVE = { x: 0, y: 4.0, z: -0.3 };

// ---------- where things are ----------
let FIN_SITE = null;
function finSite() { if (FIN_SITE) return FIN_SITE; const ch = TOWNS.find(t => t.key === "cheyenne"), S = TRACK.samples, N = S.length;
  let i0 = 0, bd = 1e9; for (let i = 0; i < N; i++) { const d = Math.hypot(S[i].x - ch.cx, S[i].z - (ch.cz + 24)); if (d < bd) { bd = d; i0 = i; } }
  const a = (i0 + 130) % N, b = (i0 - 130 + N) % N, far = k => Math.hypot(S[k].x - ch.cx, S[k].z - ch.cz), iA = far(a) > far(b) ? a : b;
  FIN_SITE = { i0, iA, ax: S[iA].x, az: S[iA].z, sx: S[i0].x, sz: S[i0].z, ch }; return FIN_SITE; }
function finProxy() { const u = FIN.eng.userData; return u.baronProxy || (u.baronProxy = { mesh: { g: u.baron }, bubbleY: 3.6 }); }
function finPose() { return sampleAt(FIN.s); }
function finWorld(l, c = finPose()) { const w = toWorld(l.z, l.x, c); return { x: w.x, y: c.y + l.y, z: w.z }; }

// ---------- the Baron's armoured brass engine ----------
function baronEngineMesh() {
  const g = new THREE.Group(), b = (w, h, d, c, x, y, z) => { const m = boxMesh(w, h, d, c, x, y, z); g.add(m); return m; }, BR = 0xd8a428, GOLD = 0xffd040, IRON = 0x1a1a1e;
  b(2.4, 0.35, 10.4, IRON, 0, 1.2, 0.6);
  const boiler = cylMesh(1.1, 5.6, BR, 18, 0, 2.5, -1.4); boiler.rotation.x = Math.PI / 2; g.add(boiler);
  for (const z of [-3.8, -2.6, -1.4, -0.2, 1.0]) { const r = cylMesh(1.14, 0.16, GOLD, 18, 0, 2.5, z); r.rotation.x = Math.PI / 2; g.add(r); }
  const front = cylMesh(1.15, 0.4, 0x6a1a12, 18, 0, 2.5, -4.3); front.rotation.x = Math.PI / 2; g.add(front);
  g.add(cylMesh(0.34, 1.8, IRON, 12, 0, 4.2, -3.4, 0.75)); g.add(cylMesh(0.8, 0.22, GOLD, 12, 0, 5.15, -3.4));
  g.add(cylMesh(0.42, 0.7, GOLD, 12, 0, 3.75, -2.0)); b(0.7, 0.6, 0.5, IRON, 0, 3.7, -4.45); g.add(glowBox(0.55, 0.45, 0.1, 0xfff0a0, 0, 3.7, -4.72));
  b(2.8, 2.7, 2.6, 0x7a1a12, 0, 2.75, 2.5); b(3.1, 0.2, 3.0, IRON, 0, 4.2, 2.5); for (const x of [-1.41, 1.41]) { b(0.04, 0.8, 1.0, 0x1a1208, x, 3.3, 2.5); b(0.06, 0.12, 2.62, GOLD, x, 1.65, 2.5); }
  b(2.6, 1.6, 2.2, IRON, 0, 2.2, 4.8); for (let i = 0; i < 10; i++) b(0.5, 0.4, 0.5, 0xffd040, (hash2(i, 1, 9) - 0.5) * 1.8, 3.1, 4.0 + hash2(i, 2, 9) * 1.6);   // a tender full of GOLD, of course
  for (const z of [-3.9, -3.6, -3.3]) b(1.6 + (z + 3.9) * 1.6, 0.7, 0.14, GOLD, 0, 0.7, z - 1.0);
  for (const z of [-1.8, -0.2, 1.4]) g.add(axleMesh(0.75, z, 0x2a2a2e, 0xc0392b));
  g.add(axleMesh(0.38, -3.6, 0x2a2a2e, 0xc0392b)); g.add(axleMesh(0.38, 4.2, 0x2a2a2e, 0xc0392b));
  bakeGroup(g);
  const shields = SHIELDS.map((s, i) => { const m = new THREE.Group(); m.userData.keep = true;
    if (i < 2) { m.add(boxMesh(0.25, 2.0, 3.6, 0x2a2c32, 0, 0, 0)); for (let z = -1.6; z <= 1.6; z += 0.4) for (const y of [-0.85, 0.85]) m.add(boxMesh(0.3, 0.1, 0.1, 0x9a9ea6, 0, y, z)); }
    else { m.add(boxMesh(2.8, 1.8, 2.4, 0x2a2c32, 0, 0, 0)); for (let x = -1.2; x <= 1.2; x += 0.4) m.add(boxMesh(0.1, 0.1, 2.5, 0x9a9ea6, x, 0.85, 0)); }
    m.position.set(s.x, s.y, s.z); bakeGroup(m); m.userData.keep = true; g.add(m); return m; });
  const valve = new THREE.Group(); valve.add(cylMesh(0.12, 0.6, IRON, 8, 0, -0.35, 0)); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshBasicMaterial({ color: 0x8a6a2a }));
  valve.add(bulb); valve.position.set(VALVE.x, VALVE.y, VALVE.z); g.add(valve);
  const hatch = boxMesh(1.3, 1.3, 0.2, 0x3a1a12, 0, 2.5, -4.55); g.add(hatch);
  const baron = baronMesh(); baron.position.set(0, 1.4, 2.6); g.add(baron);
  g.userData = { shields, valve, bulb, hatch, baron }; return g; }

// ---------- brass-hat guards ----------
function makeFinGuard(i) { const c = finPose(), w = toWorld(-2 + i * 3, (i % 2 ? 1 : -1) * 6, c);
  const o = outfit({ kind: "cowboy", shirt: 0x2a3048, vest: 0x1a1a22, pants: 0x22222a, hat: 0xe8b830, band: 0x8a2a1a, boots: 0x141414, hairLong: false, angry: true }, 990 + i), g = personMesh(o);
  const e = { kind: "guard", fin: true, pos: new THREE.Vector3(w.x, surfaceY(Math.floor(w.x), Math.floor(w.z)), w.z), vel: new THREE.Vector3(), yaw: 0, hw: 0.35, h: 1.8, mesh: { g }, dizzyT: 0, tiedT: 0, hitT: 0, bubbleY: 2.3, home: { x: w.x, z: w.z } };
  G.scene.add(g); G.entities.push(e); return e; }
function updateFinGuards(dt) { const hidden = inSmoke(P.pos.x, P.pos.y, P.pos.z);
  for (const e of FIN.guards) { if (e.gone) continue; const u = e.mesh.g.userData; e.hitT -= dt; let walk = false;
    if (e.tiedT > 0) { e.tiedT -= dt; setMark(e, "🪢", "#fff"); }
    else if (e.dizzyT > 0) { e.dizzyT -= dt; e.yaw += dt * 4; setMark(e, "★", "#ffe060"); }
    else { const d = Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z), chase = d < 22 && !hidden && !P.dead;
      const tx = chase ? P.pos.x : e.home.x, tz = chase ? P.pos.z : e.home.z, dd = Math.hypot(tx - e.pos.x, tz - e.pos.z);
      if (dd > 1.1) { e.yaw = Math.atan2(-(tx - e.pos.x), -(tz - e.pos.z)); const sp = chase ? 3.3 : 1.5; e.pos.x += (tx - e.pos.x) / dd * sp * dt; e.pos.z += (tz - e.pos.z) / dd * sp * dt; walk = true; }
      if (chase && d < 1.3 && e.hitT <= 0) { e.hitT = 1.6; hurtPlayer(1, e, "A brass-hat guard bonked you! Pop his hat or rope him."); }
      setMark(e, chase ? "!" : hidden && d < 22 ? "?" : null, chase ? "#ff4030" : "#ffd040"); }
    e.pos.y = surfaceY(Math.floor(e.pos.x), Math.floor(e.pos.z)); e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = e.yaw; legSwing(u, walk ? Math.sin(G.clock * 9) * 0.6 : 0); tickBubble(e, dt); } }

// ---------- the Baron on foot (phase 3) ----------
function spawnBaronFoot() { const c = finPose(), g = FIN.eng.userData.baron; FIN.eng.remove(g); g.scale.setScalar(1.15);
  const w = toWorld(2.6, 3.5, c), e = { kind: "baron", pos: new THREE.Vector3(w.x, surfaceY(Math.floor(w.x), Math.floor(w.z)), w.z), vel: new THREE.Vector3(), yaw: 0, hw: 0.55, h: 2.6, mesh: { g }, bubbleY: 3.9, state: "chase", stT: 0, hits: 0, stagger: 0, dmg: false };
  const cane = new THREE.Group(); cane.add(boxMesh(0.07, 1.1, 0.07, 0xffd040, 0, -0.9, -0.1), boxMesh(0.16, 0.16, 0.16, 0xffffff, 0, -0.32, -0.1)); g.userData.armR.add(cane); g.userData.cane = cane;
  G.scene.add(g); G.entities.push(e); FIN.baron = e; burst(e.pos.x, e.pos.y + 1, e.pos.z, [200, 170, 120], 20, 3);
  say(e, "ENOUGH! Nobody wrecks MY engine! Have a taste of my golden cane!", 3); G.deadEye = 1; refreshHud();
  tip("🎩 The Baron jumped down! He blocks normal shots with his cane. Press X for Dead Eye, then pop him with the revolver (3 hits)!"); }
function baronShot(e) {
  if (e.stagger > 0 || FIN.flee || e.down !== undefined) return;
  if (!G.deadEyeOn) { say(e, ["Ha! Too slow! I block bullets with my CANE!", "Missed me! Tremendous reflexes, believe me!"][e.hits % 2], 1.6); SFX.twang(); if (!FIN.toldDE) { FIN.toldDE = true; tip("🎯 Press X (🎯 on touch) for Dead Eye first: he's too quick for normal shots!"); } return; }
  e.hits++; e.stagger = 1.4; e.state = "chase"; G.deadEye = Math.min(1, G.deadEye + 0.25); const u = e.mesh.g.userData;
  if (e.hits === 1) { burst(e.pos.x, e.pos.y + 3, e.pos.z, [255, 214, 70], 14, 3); say(e, "My MONOCLE! That was solid gold!", 2); }
  if (e.hits === 2) { if (u.cane) { u.armR.remove(u.cane); u.cane = null; } burst(e.pos.x, e.pos.y + 1.8, e.pos.z, [255, 214, 70], 20, 4); say(e, "My CANE! Fine... I'll flatten you with my BELLY!", 2.2); }
  if (e.hits >= 3) { u.hat.visible = false; tossHat(e.pos.x, e.pos.y + 3.4, e.pos.z, 0x18181c); for (let i = 0; i < 3; i++) burst(e.pos.x, e.pos.y + 3.1, e.pos.z, [240, 122, 30], 30, 4, 2);
    u.head.scale.set(1.12, 1.2, 1.12); SFX.cheer(); say(e, "MY HAT! My beautiful HAIR! This is a DISASTER! Nooo...!", 3); e.down = 0; } }
function startFlee() { const N = TRACK.samples.length, c = sampleAt(FIN.s - 30), car = new THREE.Group();
  car.add(boxMesh(2.2, 0.2, 2.2, 0x5a4026, 0, 0.6, 0), boxMesh(0.2, 1.0, 0.2, 0x1e1e22, 0, 1.2, 0), boxMesh(1.6, 0.1, 0.12, 0x1e1e22, 0, 1.7, 0));
  for (const z of [-0.7, 0.7]) car.add(axleMesh(0.3, z, 0x2a2a2e, 0x55585e));
  car.position.set(c.x, c.y, c.z); G.scene.add(car); FIN.flee = { car, s: (FIN.s - 30 + N) % N, t: 0, onCar: false }; }
function updateBaronFoot(dt) { const e = FIN.baron; if (!e || e.gone) return; const u = e.mesh.g.userData; tickBubble(e, dt); e.stagger -= dt;
  if (e.down !== undefined) { e.down += dt; legSwing(u, 0); e.mesh.g.rotation.z = Math.min(1.5, Math.max(0, e.down - 1) * 2.5); // he wobbles, topples, then bursts like a Sakura boss
    if (e.down > 2) { defeatBurst(e.pos.x, e.pos.y, e.pos.z, true); addGold(25, e.pos.x, e.pos.y + 1, e.pos.z); removeEntity(e); FIN.baron = null; finaleWon(); } return; }
  if (FIN.flee) { const F = FIN.flee, c = sampleAt(F.s);
    if (!F.onCar) { const dx = c.x - e.pos.x, dz = c.z - e.pos.z, d = Math.hypot(dx, dz); e.yaw = Math.atan2(-dx, -dz); legSwing(u, Math.sin(G.clock * 14) * 0.8);
      if (d > 0.6) { e.pos.x += dx / d * 6 * dt; e.pos.z += dz / d * 6 * dt; e.pos.y = Math.max(surfaceY(Math.floor(e.pos.x), Math.floor(e.pos.z)), d < 3 ? c.y + 0.7 : 0); }
      else { F.onCar = true; say(e, "I'LL BE BACK! You haven't seen the last of Baron Ironjaw!", 5); SFX.trainWhistle(); } }
    else { F.t += dt; F.s -= dt * 22; const p = sampleAt(F.s); F.car.position.set(p.x, p.y, p.z); F.car.rotation.y = Math.atan2(-p.dx, -p.dz); F.car.children[2].rotation.x = Math.sin(G.clock * 10) * 0.5;
      for (const a of F.car.children.filter(o => o.userData.r)) a.rotation.x += dt * 30; e.pos.set(p.x, p.y + 0.7, p.z); u.armR.rotation.x = u.armL.rotation.x = -2 + Math.sin(G.clock * 10) * 0.6; legSwing(u, 0);
      if (F.t > 7) { G.scene.remove(F.car); removeEntity(e); FIN.baron = null; FIN.flee = null; finaleWon(); return; } }
    e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = e.yaw; return; }
  const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz), caneless = e.hits >= 2; e.stT -= dt;
  if (e.state === "chase") { e.yaw = Math.atan2(-dx, -dz); const sp = e.stagger > 0 ? 0 : caneless ? 4.4 : 3.4; if (d > 1.6) { e.pos.x += dx / d * sp * dt; e.pos.z += dz / d * sp * dt; }
    legSwing(u, sp ? Math.sin(G.clock * 10) * 0.6 : 0); u.armR.rotation.x = e.stagger > 0 ? -0.3 + Math.sin(G.clock * 20) * 0.3 : -0.5;
    if (d < 3 && e.stagger <= 0) { e.state = "tell"; e.stT = 0.75; say(e, caneless ? "BELLY... BUMP!" : "Take THAT!", 1); tone("sawtooth", 300, 500, 0.6, 0.04); } }
  else if (e.state === "tell") { u.armR.rotation.x = caneless ? -0.4 : -2.9; u.body.rotation.x = caneless ? -0.3 : 0; legSwing(u, 0); if (e.stT <= 0) { e.state = "swing"; e.stT = 0.25; e.dmg = false; } }
  else if (e.state === "swing") { u.armR.rotation.x = caneless ? -0.4 : -0.2; u.body.rotation.x = caneless ? 0.35 : 0;
    if (caneless) { e.pos.x += dx / Math.max(d, 0.1) * 9 * dt; e.pos.z += dz / Math.max(d, 0.1) * 9 * dt; }
    if (!e.dmg && d < (caneless ? 2.2 : 3.1)) { e.dmg = true; hurtPlayer(caneless ? 1 : 2, e, caneless ? "BOING! The Baron's belly bump!" : "WHACK! The Baron's golden cane!"); }
    if (e.stT <= 0) { e.state = "recover"; e.stT = 1.3; u.body.rotation.x = 0; say(e, "Huff... puff...", 1); } }
  else if (e.state === "recover") { u.armR.rotation.x = -0.2; legSwing(u, 0); if (e.stT <= 0) e.state = "chase"; }
  e.pos.y = surfaceY(Math.floor(e.pos.x), Math.floor(e.pos.z)); e.mesh.g.position.copy(e.pos); e.mesh.g.rotation.y = e.yaw; }

// ---------- the fight ----------
function finStart() { const S = finSite(); FIN.on = true; P.onTrain = null; FIN.s = S.iA; FIN.cyc = 0; FIN.state = "roll"; FIN.stT = 4; FIN.tug = null;
  FIN.eng = baronEngineMesh(); G.scene.add(FIN.eng);
  FIN.eng.userData.shields.forEach((m, i) => m.visible = !!G.act4.shields[i]);
  if (G.act4.fight === 0) { G.act4.fight = 1; G.saveDirty = true; }
  if (G.act4.fight === 1) FIN.guards = [0, 1, 2].map(makeFinGuard);
  if (G.act4.fight >= 2) { FIN.eng.userData.bulb.material.color.setHex(0xff5020); }
  if (G.act4.fight === 3) { FIN.eng.userData.hatch.visible = false; FIN.eng.userData.valve.visible = false; spawnBaronFoot(); }
  if (G.kit.tnt < 3) G.kit.tnt = 3; if (G.kit.smoke < 2) G.kit.smoke = 2; if (!G.kit.revolver) buyKitFree("revolver"); for (const k of ["tnt", "smoke", "revolver"]) if (!G.hotbar.includes(k)) addTool(k); refreshHotbar();
  toast(G.act4.fight === 1 ? "🚂 BARON IRONJAW'S ARMOURED ENGINE! The sheriff tossed you TNT and smoke bombs. When it vents after a steam blast, plant TNT next to an armour plate!" : "🚂 Back at the Baron's railyard. Finish the job!");
  SFX.trainWhistle(); }
function buyKitFree(k) { G.kit.revolver = true; G.deadEye = 1; }
function finStop() { if (!FIN.on) return; FIN.on = false; if (FIN.eng) G.scene.remove(FIN.eng); FIN.eng = null; FIN.guards.forEach(e => !e.gone && removeEntity(e)); FIN.guards = [];
  if (FIN.baron && !FIN.baron.gone) removeEntity(FIN.baron); FIN.baron = null; if (FIN.flee) { G.scene.remove(FIN.flee.car); FIN.flee = null; } finTugEnd(); }
function finaleBlast(x, y, z) { if (!FIN.on || G.act4.fight !== 1) return; const c = finPose();
  for (const e of FIN.guards) if (!e.gone && Math.hypot(e.pos.x - x, e.pos.z - z) < 3.5) e.dizzyT = 5;
  SHIELDS.forEach((s, i) => { if (!G.act4.shields[i]) return; const w = finWorld(s, c); if (Math.hypot(w.x - x, w.z - z) > 3.6 || Math.abs(w.y - y) > 4) return;
    G.act4.shields[i] = 0; G.saveDirty = true; FIN.eng.userData.shields[i].visible = false; burst(w.x, w.y, w.z, [90, 92, 100], 40, 6, 2); tone("square", 200, 60, 0.5, 0.1);
    const left = G.act4.shields.filter(Boolean).length; say(finProxy(), left ? "My ARMOUR! That was imported armour!" : "NO! The engine's overheating!", 2.5);
    toast(left ? `💥 You blew off the ${s.name}! ${left} armour plate${left > 1 ? "s" : ""} left.` : "💥 All the armour is off! The boiler's OVERHEATING: lasso the glowing pressure valve on top!"); });
  if (!G.act4.shields.some(Boolean)) { G.act4.fight = 2; FIN.state = "hot"; FIN.eng.userData.bulb.material.color.setHex(0xff5020); FIN.guards.forEach(e => { if (!e.gone) e.dizzyT = 4; }); } }
function steamBlast(c) { for (const side of [-1, 1]) for (let a = -4; a <= 4; a += 1.2) for (let r = 1.6; r < 7; r += 1.4) { const w = toWorld(a, side * r, c); burst(w.x, c.y + 1.2, w.z, [240, 240, 240], 2, 1.5, 1); }
  noiseBurst(0.9, 0.2, 3000, 0, 0.5); const l = toLocal(P.pos, c);
  if (Math.abs(l.a) < 5.5 && Math.abs(l.s) < 7 && Math.abs(l.s) > 0.5 && !inSmoke(P.pos.x, P.pos.y, P.pos.z) && P.pos.y < c.y + 4) hurtPlayer(1, { pos: new THREE.Vector3(c.x, c.y, c.z) }, "Scalded by a steam blast! Hide in smoke or keep back when it hisses.");
  else if (Math.abs(l.a) < 5.5 && Math.abs(l.s) < 7) tip("💨 The smoke protected you from the steam!"); }
function finaleAction() {
  if (!FIN.on) return spikeAction();
  if (FIN.tug) return true;
  if (G.act4.fight === 2 && heldItem() === "lasso") { const { o, d } = aimRay(), v = finWorld(VALVE), r = 0.9;
    const t = rayBox(o, d, [v.x - r, v.y - r, v.z - r], [v.x + r, v.y + r, v.z + r]); if (t === null || t > 26) { if (targetEntity(lassoReach())) return false; tip("🪢 Aim the lasso at the glowing pressure valve on top of the boiler!"); return true; }
    FIN.tug = { b: 0, v: 0, push: 0, pushT: 0.4, t: 0, RR: { green: 0.3, yellow: 0.65 } }; SFX.rope();
    FIN.rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xc8a060 })); G.scene.add(FIN.rope);
    tip("🪢 You roped the valve! The engine bucks like a bronco: lean against it (A/D or ← →) and hold on for 6 seconds!"); return true; }
  return false; }
function finTugEnd() { if (FIN.rope) { G.scene.remove(FIN.rope); FIN.rope.geometry.dispose(); FIN.rope = null; } FIN.tug = null; const el = $("rodeo"); if (el && !G.rodeo && !QD) el.style.display = "none"; }
function updateTug(dt, c) { const T = FIN.tug, I = G.input; T.t += dt; P.vel.x = P.vel.z = 0;
  if ((T.pushT -= dt) <= 0) { T.push = (T.push ? -Math.sign(T.push) : (Math.random() < 0.5 ? -1 : 1)) * 1.3 * (0.6 + Math.random() * 0.4); T.pushT = 0.9 + Math.random() * 0.8; }
  const lean = TEST.fin ? clamp(-(T.b * 2.2 + T.v * 0.8 + T.push * 0.45), -1, 1) : clamp(I.strafe, -1, 1); T.v += (T.push * 1.5 + lean * 3.2 + T.b * 1.8) * dt; T.v *= Math.exp(-2.2 * dt); T.b += T.v * dt;
  const v = finWorld(VALVE, c), p = FIN.rope.geometry.attributes.position; p.setXYZ(0, P.pos.x, P.pos.y + 1.2, P.pos.z); p.setXYZ(1, v.x, v.y, v.z); p.needsUpdate = true;
  FIN.eng.rotation.z = T.push * 0.04; if (Math.random() < dt * 10) burst(v.x, v.y + 0.3, v.z, [255, 120, 40], 3, 2, 1);
  rodeoHud(rodeoMeter(T) + `<div class="rbar"><i style="width:${Math.min(100, T.t / 6 * 100)}%"></i></div><div style="font-size:16px">🪢 Tug the valve! ${T.t.toFixed(1)} s</div>`);
  if (Math.abs(T.b) >= 1) { finTugEnd(); FIN.eng.rotation.z = 0; hurtPlayer(1, { pos: new THREE.Vector3(v.x, P.pos.y, v.z) }, "The rope yanked you off your feet! Throw the lasso again."); return; }
  if (T.t >= 6) { finTugEnd(); FIN.eng.rotation.z = 0; G.act4.fight = 3; G.saveDirty = true; const u = FIN.eng.userData; u.valve.visible = false; u.hatch.visible = false;
    const h = finWorld({ x: 0, y: 2.5, z: -4.6 }, c); for (let i = 0; i < 4; i++) burst(h.x, h.y, h.z, [255, 170, 60], 40, 8, 2); burst(v.x, v.y, v.z, [240, 240, 240], 60, 6, 3); noiseBurst(1.2, 0.4, 200); tone("sine", 90, 30, 0.8, 0.2);
    toast("💥 KA-BLOOEY! The valve popped and the boiler hatch blew clean off! The engine is finished!"); FIN.state = "dead"; setTimeout(() => { if (FIN.on && G.act4.fight === 3 && !FIN.baron) spawnBaronFoot(); }, 1500); } }
function finaleWon() { G.act4.fight = 4; G.act4.baron = true; G.saveDirty = true; FIN.guards.forEach(e => !e.gone && removeEntity(e)); FIN.guards = [];
  celebrate(P.pos.x, P.pos.z, "The Baron is beaten!"); storyEvent("baron");
  toast("🏆 BARON IRONJAW IS BEATEN! He dropped the stolen GOLDEN SPIKE. Carry it to the Cheyenne depot (✨ on your map) and hammer it in!"); }
function updateFinale(dt) { const S = finSite(), d = Math.hypot(P.pos.x - S.ax, P.pos.z - S.az), ev = STORY[G.story.step] && STORY[G.story.step].ev;
  const want = ev === "baron" && G.act4.fight < 4;
  if (FIN.on && !FIN.flee && (!want || d > 110)) finStop();
  if (!FIN.on && want && d < 45 && !P.dead) finStart();
  if (!FIN.on) return;
  const c = finPose(), u = FIN.eng.userData; FIN.stT -= dt;
  if (G.act4.fight === 1 && G.kit.tnt === 0 && !TNTS.length) { G.kit.tnt = 2; refreshHotbar(); toast("🧨 The sheriff tossed you 2 more TNT! Wait for the engine to vent, then plant it right beside an armour plate."); }
  if (G.act4.fight === 1) { if (FIN.state === "roll") { FIN.cyc += dt; FIN.s = S.iA + Math.sin(FIN.cyc * 0.35) * 26; if (FIN.stT <= 0) { FIN.state = "hiss"; FIN.stT = 1.3; tone("sawtooth", 1800, 900, 1.2, 0.03); } }
    else if (FIN.state === "hiss") { if (Math.random() < dt * 20) { const w = toWorld((Math.random() - 0.5) * 8, (Math.random() < 0.5 ? -1 : 1) * 1.4, c); burst(w.x, c.y + 1.2, w.z, [240, 240, 240], 2, 1); } if (FIN.stT <= 0) { steamBlast(c); FIN.state = "vent"; FIN.stT = 4.5; tip("🧨 The engine is venting and standing still: plant TNT right next to an armour plate, then RUN!"); } }
    else if (FIN.state === "vent") { if (FIN.stT <= 0) { FIN.state = "roll"; FIN.stT = 5 + Math.random() * 2; } } }
  if (G.act4.fight === 2) { const v = finWorld(VALVE, c); u.bulb.material.color.setHSL(0.03, 1, 0.45 + Math.sin(G.clock * 8) * 0.15); if (Math.random() < dt * 6) burst(v.x, v.y + 0.4, v.z, [255, 140, 60], 2, 1, 1);
    if (FIN.tug) updateTug(dt, c);
    else { if (FIN.state !== "hiss2" && FIN.stT <= 0) { FIN.state = "hiss2"; FIN.stT = 1.3; tone("sawtooth", 1800, 900, 1.2, 0.03); } else if (FIN.state === "hiss2" && FIN.stT <= 0) { steamBlast(c); FIN.state = "hot"; FIN.stT = 7; } } }
  if (G.act4.fight >= 3 && Math.random() < dt * 6) { const w = finWorld({ x: 0, y: 2.6, z: -4.6 }, c); burst(w.x, w.y, w.z, [70, 66, 64], 3, 1.5, 1.5); }
  // the engine rides the rails, puffs smoke and the Baron leans out of the cab
  FIN.eng.position.set(c.x, c.y, c.z); FIN.eng.rotation.y = Math.atan2(-c.dx, -c.dz);
  if (G.act4.fight === 1 && FIN.state === "roll") { const sp = Math.cos(FIN.cyc * 0.35) * 0.35 * 26 * 0.5 * dt; FIN.eng.children.filter(o => o.userData.r).forEach(a => a.rotation.x -= sp / a.userData.r); }
  if (G.act4.fight < 3 && Math.random() < dt * 8) { const w = finWorld({ x: 0, y: 5.4, z: -3.4 }, c); burst(w.x, w.y, w.z, [90, 86, 84], 2, 1.2, 2); }
  if (u.baron.parent === FIN.eng) { u.baron.rotation.y = Math.atan2(-(P.pos.x - c.x), -(P.pos.z - c.z)) - FIN.eng.rotation.y; u.baron.userData.armR.rotation.x = -2.6 + Math.sin(G.clock * 6) * 0.3;
    if (!FIN.boastT || (FIN.boastT -= dt) <= 0) { FIN.boastT = 6; say(finProxy(), ["You'll NEVER get my Golden Spike! It's MINE!", "Steam them, my beauty! STEAM THEM!", "Guards! GUARDS! Brass hats, get that cowpoke!", "This engine is pure brass. The best brass. Everybody says so!"][Math.floor(Math.random() * 4)], 3); }
    if (FIN.eng.userData.baronProxy) tickBubble(FIN.eng.userData.baronProxy, dt); }
  updateFinGuards(dt); updateBaronFoot(dt); }

// ---------- the Golden Spike & the fireworks festival ----------
function spikeAction() { const ev = STORY[G.story.step] && STORY[G.story.step].ev; if (ev !== "spike" || G.act4.spike) return false;
  const S = finSite(), c = sampleAt(S.i0); if (Math.hypot(P.pos.x - c.x, P.pos.z - c.z) > 3.2) return false;
  G.act4.hammer++; tone("square", 1300, 1250, 0.12, 0.1); noiseBurst(0.1, 0.2, 3000); burst(c.x, c.y + 0.3, c.z, [255, 230, 120], 16, 3, 1);
  if (G.act4.hammer < 3) { toast(G.act4.hammer === 1 ? "🔨 CLANG!" : "🔨 CLANG! CLANG!"); return true; }
  bell(1047, 0, 0.12); bell(1319, 0.3, 0.12); toast("🔔 DING! The GOLDEN SPIKE is in! The railroad is whole again, from Santa Fe to Cheyenne!"); G.act4.spike = true; G.saveDirty = true; startFestival(); return true; }
function startFestival() { const ch = finSite().ch; FIN.fest = 45; G.time = 0.9; celebrate(ch.cx, ch.cz, "HOORAY for the hero of the West!"); SFX.trainWhistle();
  G.act4.marshal = true; G.act4.cheered.cheyenne = true; storyEvent("spike"); refreshHud();
  setTimeout(() => toast("🌟 You won the GOLDEN MARSHAL'S STAR! The Gold Express is now the Frontier Express: ride it FREE between all four towns from any Town Board. The West is yours to explore!"), 3500); }
function updateSpike(dt) { const ev = STORY[G.story.step] && STORY[G.story.step].ev, S = finSite(), c = sampleAt(S.i0), show = ev === "spike" || G.act4.spike;
  if (show && !FIN.spikeMesh && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 120) { const g = new THREE.Group(); g.add(boxMesh(0.12, 0.9, 0.12, 0xffd040, 0, 0.45, 0), boxMesh(0.3, 0.12, 0.3, 0xffd040, 0, 0.95, 0)); g.position.set(c.x - c.dz * 1.0, c.y, c.z + c.dx * 1.0); G.scene.add(g); FIN.spikeMesh = g; }
  if (FIN.spikeMesh) { const g = FIN.spikeMesh; if (!G.act4.spike) { g.position.y = c.y + 0.5 - G.act4.hammer * 0.18 + Math.sin(G.clock * 3) * 0.1; g.rotation.y += dt * 1.5; if (Math.random() < dt * 4) burst(g.position.x, g.position.y + 0.8, g.position.z, [255, 230, 120], 1, 1); }
    else { g.position.y = c.y - 0.55; g.rotation.y = 0; } }
  if (FIN.spikeMesh && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) > 160) { G.scene.remove(FIN.spikeMesh); FIN.spikeMesh = null; }
  if (ev === "spike" && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 3.2 && !FIN.spikeTold) { FIN.spikeTold = true; tip("🔨 The Golden Spike! Click three times to hammer it in."); }
  if (FIN.fest > 0) { FIN.fest -= dt; const ch = S.ch; if (Math.random() < dt * 5) { const col = [[255, 90, 90], [255, 220, 90], [120, 200, 255], [200, 120, 255], [120, 255, 150]][Math.floor(Math.random() * 5)];
      burst(ch.cx + (Math.random() - 0.5) * 50, ch.L + 24 + Math.random() * 12, ch.cz + (Math.random() - 0.5) * 50, col, 50, 10); noiseBurst(0.4, 0.1, 300); }
    if (Math.random() < dt * 0.3) celebrate(ch.cx, ch.cz, ["Three cheers for the Marshal!", "Yee-HAW! The West is free!", "Fireworks! Fiddles! FREEDOM!"][Math.floor(Math.random() * 3)]); }
  // after the finale every town gives the hero a cheer the first time they ride in
  if (G.act4.marshal) for (const t of TOWNS) if (!G.act4.cheered[t.key] && Math.hypot(P.pos.x - t.cx, P.pos.z - t.cz) < 40) { G.act4.cheered[t.key] = true; G.saveDirty = true; celebrate(t.cx, t.cz, "Hooray for the Golden Marshal!"); toast(`🎉 ${t.name} turns out to cheer the Golden Marshal!`); } }

// ---------- free rides on the Frontier Express (from any Town Board) ----------
function travelHtml(town) { if (!G.act4.marshal) return "";
  return `<h3>🚂 Frontier Express <small>(free for the Golden Marshal)</small></h3><div class="grid">${TOWNS.filter(t => t.key !== town).map(t => `<button data-act="ride" data-k="${t.key}">🎟️ ${t.name}</button>`).join("")}</div>`; }
function rideTo(key) { const t = TOWNS.find(t => t.key === key); if (!t) return; if (P.riding) dismount(); closePanel();
  P.pos.set(t.cx + 0.5, surfaceY(t.cx, t.cz + 6), t.cz + 6.5); P.vel.set(0, 0, 0); G.fadeT = 1.5; streamChunks(P.pos.x, P.pos.z, 3000);
  if (G.myHorse && !G.myHorse.gone && !G.myHorse.stolen) { G.myHorse.pos.set(t.cx + 2.5, surfaceY(t.cx + 2, t.cz + 6), t.cz + 6.5); G.myHorse.tied = null; }
  SFX.trainWhistle(); toast(`🚂 All aboard! Chugga-chugga... WHOOO! You and your horse arrive in ${t.name}.`); }

// ---------- Act 4 story glue ----------
let act4T = 0;
function updateAct4(dt) {
  updateFinale(dt); updateSpike(dt);
  if ((act4T -= dt) > 0) return; act4T = 0.5;
  const ev = STORY[G.story.step] && STORY[G.story.step].ev;
  if (ev === "frontier" && (G.rodeoBest[0] > 0 || G.qdRound >= 1)) storyEvent("frontier");
  if (ev === "baron" && G.act4.baron) storyEvent("baron");
  if (ev === "spike" && G.act4.spike) storyEvent("spike"); }
