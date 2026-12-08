"use strict";
// 11i-gallery.js — the Frontier Trick-Shot Gallery behind Tombstone's Gunsmith (bottles, tin cans, bottles tossed in the air,
// combo streaks, a personal best), the crisp PING + slow-mo flash on every clean hat-shot, and two forgeable gun upgrades:
// the Quick-Fan Cylinder (6 fast shots, then a reload) and the Brass Sight (Dead Eye refills faster on hat-shots).
G.gallery = { best: 0 };

// ---------- Hat-shot PING + a short slow-motion flash ----------
G.hatSlowT = 0; G.revShooting = false;
function hatShotFx(x, y, z) {
  tone("sine", 2700, 2450, 0.22, 0.07); tone("sine", 4100, 3900, 0.12, 0.035);                      // PING!
  burst(x, y + 0.3, z, [255, 226, 90], 12, 3, 1.5); G.hatSlowT = 0.45;
  if (G.perks.brasssight) G.deadEye = Math.min(1, G.deadEye + 0.25);
  let f = $("hatflash"); if (!f) { f = document.createElement("div"); f.id = "hatflash";
    f.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(ellipse at center, rgba(255,250,220,0) 35%, rgba(255,236,170,0.55) 100%);opacity:0;transition:opacity 0.45s ease-out"; document.body.appendChild(f); }
  f.style.transition = "none"; f.style.opacity = "1"; void f.offsetWidth; f.style.transition = "opacity 0.45s ease-out"; f.style.opacity = "0"; }
function hatSlowTick(dt) { if (G.hatSlowT > 0) G.hatSlowT -= dt; G.revShooting = false; }

// ---------- Quick-Fan Cylinder: six quick shots, then a reload ----------
G.cyl = 6; let lastRevT = -9;
function revDelay() {
  if (!G.perks.quickfan) return 0.4;
  if (G.clock - lastRevT > 1.6) G.cyl = 6; lastRevT = G.clock;                                       // a short pause tops the cylinder up
  if (--G.cyl > 0) return 0.13;
  G.cyl = 6; setTimeout(() => { tone("square", 520, 480, 0.04, 0.05); setTimeout(() => tone("square", 760, 700, 0.04, 0.05), 160); }, 500); // click-clack: reloaded
  return 1.2; }
function deadEyeRate() { return (G.perks.fastgun ? 0.1 : 0.05) * (G.perks.brasssight ? 1.5 : 1); }

// ---------- The gallery ----------
const GAL = { on: false, t: 0, score: 0, streak: 0, targets: [], air: [], tossT: 0, hits: 0, shots: 0 };
function galSpot() { const t = TOWNS.find(t => t.key === "tombstone"); return { t, cx: t.cx, cz: t.cz, L: t.L, x0: t.cx + 7, x1: t.cx + 21, shelfZ: t.cz - 42, lineZ: t.cz - 32 }; }
function buildGallery() {
  const S = galSpot(), { cx, cz, L } = S;
  info(cx + 14, L + 1, cz - 29, "Trick-Shot Gallery", "Sharpshooters like Annie Oakley toured the West in Wild West shows, shooting glass balls tossed into the air. Click the counter to start!");
  addFeature(cx + 2, cz - 48, cx + 26, cz - 27, ctx => { const T = tb(ctx);
    T.box(cx + 4, L, cz - 46, cx + 24, L, cz - 28, B.SAND); T.box(cx + 4, L + 1, cz - 46, cx + 24, L + 6, cz - 28, 0);
    T.box(cx + 6, L, cz - 31, cx + 22, L, cz - 29, B.PLANKS);                                           // the firing platform
    T.box(cx + 7, L + 1, cz - 32, cx + 21, L + 1, cz - 32, B.WEATHERED);                                // the counter: click it to start
    for (const x of [cx + 6, cx + 22]) T.box(x, L + 1, cz - 32, x, L + 3, cz - 32, B.FENCE); T.box(cx + 6, L + 4, cz - 32, cx + 22, L + 4, cz - 31, B.PLANKS); // a little awning
    for (let x = cx + 6; x <= cx + 22; x += 2) T.set(x, L + 1, S.shelfZ, B.FENCE); T.box(cx + 6, L + 2, S.shelfZ, cx + 22, L + 2, S.shelfZ, B.PLANKS); // the target shelf
    T.box(cx + 5, L + 1, cz - 45, cx + 23, L + 3, cz - 44, B.HAY);                                      // hay-bale backstop
    T.box(cx + 10, L + 4, cz - 44, cx + 18, L + 5, cz - 44, B.PLANKS);
    for (const x of [cx + 5, cx + 23]) T.box(x, L + 1, cz - 43, x, L + 1, cz - 33, B.FENCE);           // side rails
    T.set(cx + 22, L + 2, cz - 32, B.LANTERN); T.set(cx + 6, L + 2, cz - 32, B.LANTERN); });
  addSign(cx + 14.5, L + 4.5, cz - 43, "pz", "TRICK-SHOT GALLERY", 8.6, 1.0); }

function galMat(c) { return new THREE.MeshLambertMaterial({ color: c }); }
function targetMesh(kind) { const g = new THREE.Group();
  if (kind === "can") { g.add(cylMesh(0.15, 0.3, 0xb8bcc4, 10, 0, 0.15, 0)); g.add(cylMesh(0.152, 0.14, 0xc8302a, 10, 0, 0.15, 0)); }
  else { const c = [0x2f8a3a, 0x7a4a1e, 0x3a6ec8][Math.floor(Math.random() * 3)]; g.add(cylMesh(0.13, 0.32, c, 8, 0, 0.16, 0)); g.add(cylMesh(0.05, 0.18, c, 6, 0, 0.41, 0)); g.add(cylMesh(0.055, 0.05, 0xd8c8a0, 6, 0, 0.51, 0)); }
  g.scale.setScalar(1.6); G.scene.add(g); return g; }                                           // big enough to see from the counter
function galSlots() { const S = galSpot(), out = []; for (let x = S.x0; x <= S.x1; x += 2) out.push(x + 0.5); return out; }
function placeTarget(slot) { const S = galSpot(), kind = Math.random() < 0.4 ? "can" : "bottle", m = targetMesh(kind);
  m.position.set(slot, S.L + 3, S.shelfZ + 0.5); GAL.targets.push({ m, kind, slot, x: slot, y: S.L + 3.4, z: S.shelfZ + 0.5, dead: false, back: 0 }); }
function tossBottle() { const S = galSpot(), m = targetMesh("bottle"), x = S.x0 + 1 + Math.random() * (S.x1 - S.x0 - 2);
  const o = { m, kind: "air", pos: new THREE.Vector3(x, S.L + 3, S.shelfZ - 1), vel: new THREE.Vector3((Math.random() - 0.5) * 2.5, 10 + Math.random() * 2, 1.2), spin: 5 + Math.random() * 4 };
  m.position.copy(o.pos); GAL.air.push(o); tone("triangle", 300, 600, 0.15, 0.04); }
function clearGallery() { for (const t of [...GAL.targets, ...GAL.air]) { G.scene.remove(t.m); t.m.traverse(o => o.geometry && o.geometry.dispose()); } GAL.targets = []; GAL.air = []; }

function galleryUse(h) { const S = galSpot();
  if (h.z !== S.lineZ || h.y !== S.L + 1 || h.x < S.x0 || h.x > S.x1) return false;
  if (GAL.on) return true;
  if (!G.kit.revolver) { tip("🎯 You'll need the trick-shot six-shooter for the gallery. The Gunsmith right next door sells one!"); return true; }
  GAL.on = true; GAL.t = 30; GAL.score = 0; GAL.streak = 0; GAL.hits = 0; GAL.shots = 0; GAL.tossT = 4; clearGallery();
  const sl = galSlots().sort(() => Math.random() - 0.5); for (let i = 0; i < 5; i++) placeTarget(sl[i]);
  if (typeof selectTool === "function") selectTool("revolver"); else { const i = G.hotbar.indexOf("revolver"); if (i >= 0) selectSlot(i); }
  SFX.fanfare(); toast("🎯 30 seconds! Pop the bottles and cans. Hit the ones tossed into the air for 3 points. Keep a streak going for combo points!"); return true; }
function galScoreHit(t, x, y, z) {
  GAL.streak++; GAL.hits++; const mult = Math.min(3, 1 + Math.floor(GAL.streak / 3)), pts = (t.kind === "air" ? 3 : 1) * mult; GAL.score += pts;
  G.deadEye = Math.min(1, G.deadEye + (G.perks.brasssight ? 0.08 : 0.04));
  if (t.kind === "can") { tone("square", 1300, 900, 0.08, 0.05); burst(x, y, z, [200, 204, 212], 6, 2, 2); }
  else { noiseBurst(0.12, 0.2, 3500); tone("sine", 2400, 1800, 0.1, 0.03); burst(x, y, z, t.kind === "air" ? [255, 230, 120] : [120, 200, 130], 14, 3, 1.5); }
  if (t.kind === "air") { G.hatSlowT = 0.3; flashText(`+${pts} SKY SHOT!`); } else if (mult > 1 && GAL.streak % 3 === 0) flashText(`COMBO ×${mult}!`); }
function flashText(s) { G.rodeoFlash = s; G.rodeoFlashT = 0.9; }
// called from shootRevolver: during a round every shot goes to the gallery
function galleryShot() {
  if (!GAL.on) return false; GAL.shots++;
  const { o, d } = aimRay(); let best = null, bt = 99;
  const test = (t, x, y, z, r) => { const ox = x - o.x, oy = y - o.y, oz = z - o.z, k = ox * d.x + oy * d.y + oz * d.z; if (k < 0 || k > 40) return;
    const dd = Math.hypot(ox - d.x * k, oy - d.y * k, oz - d.z * k); if (dd < r && k < bt) { bt = k; best = { t, x, y, z }; } };
  for (const t of GAL.targets) if (!t.dead) test(t, t.x, t.y, t.z, 0.45);
  for (const t of GAL.air) test(t, t.pos.x, t.pos.y + 0.4, t.pos.z, 0.6);
  if (!best) { if (GAL.streak >= 3) flashText("Streak lost!"); GAL.streak = 0; return true; }
  const t = best.t; galScoreHit(t, best.x, best.y, best.z);
  if (t.kind === "air") { G.scene.remove(t.m); GAL.air = GAL.air.filter(a => a !== t); }
  else if (t.kind === "can") { t.dead = true; t.fly = { vx: (Math.random() - 0.5) * 3, vy: 4, vz: -3, s: 8 }; t.back = 1.6; }
  else { t.dead = true; t.m.visible = false; t.back = 1.0; }
  return true; }
function updateGallery(dt) {
  if (!GAL.on) return; const S = galSpot(), wdt = worldDt(dt);
  if (Math.hypot(P.pos.x - (S.cx + 14), P.pos.z - (S.lineZ + 2)) > 14) { endGallery(true); return; }
  GAL.t -= dt;
  for (const t of GAL.targets) if (t.dead) {
    if (t.fly) { t.fly.vy -= 14 * wdt; t.m.position.x += t.fly.vx * wdt; t.m.position.y += t.fly.vy * wdt; t.m.position.z += t.fly.vz * wdt; t.m.rotation.x += t.fly.s * wdt; if (t.m.position.y < S.L + 1) t.m.visible = false; }
    if ((t.back -= wdt) <= 0) { G.scene.remove(t.m); t.gone = true; const used = new Set(GAL.targets.filter(q => !q.gone).map(q => q.slot)), free = galSlots().filter(s => !used.has(s)); placeTarget(free[Math.floor(Math.random() * free.length)] ?? t.slot); } }
  GAL.targets = GAL.targets.filter(t => !t.gone);
  if ((GAL.tossT -= wdt) <= 0 && GAL.t > 2) { GAL.tossT = 3.5 + Math.random() * 2.5; tossBottle(); }
  for (const a of GAL.air) { a.vel.y -= 12 * wdt; a.pos.addScaledVector(a.vel, wdt); a.m.position.copy(a.pos); a.m.rotation.z += a.spin * wdt;
    if (a.pos.y < S.L + 1) { a.gone = true; G.scene.remove(a.m); burst(a.pos.x, S.L + 1.2, a.pos.z, [200, 190, 160], 5, 1.5, 0.6); } }
  GAL.air = GAL.air.filter(a => !a.gone);
  const mult = Math.min(3, 1 + Math.floor(GAL.streak / 3));
  qdHud(`<div style="font-size:30px">🎯 ${GAL.score} pts <span style="font-size:20px">${mult > 1 ? `· COMBO ×${mult}` : ""}</span></div><div style="font-size:16px">⏱ ${Math.max(0, GAL.t).toFixed(1)} s · best ${G.gallery.best}${G.perks.quickfan ? ` · 🔫 ${G.cyl}/6` : ""}${G.deadEyeOn ? " · 🎯 DEAD EYE" : " · X: Dead Eye"}</div>`);
  $("rodeo").style.top = "6%"; if (G.rodeoFlashT > 0) G.rodeoFlashT -= dt;
  if (GAL.t <= 0) endGallery(false); }
function endGallery(left) {
  GAL.on = false; clearGallery(); $("rodeo").style.display = "none";
  if (left) { toast("🎯 You walked away from the gallery. Round over!"); return; }
  const s = GAL.score, acc = GAL.shots ? Math.round(GAL.hits / GAL.shots * 100) : 0, gold = Math.min(8, Math.floor(s / 5)), best = s > G.gallery.best && s >= 10;
  if (best) G.gallery.best = s; if (gold + (best ? 5 : 0) > 0) addGold(gold + (best ? 5 : 0));
  if (best) { SFX.fanfare(); SFX.cheer(); } else SFX.coin();
  toast(`🎯 Time! ${s} points, ${acc}% of shots on target. ${best ? "⭐ NEW PERSONAL BEST! +5 bonus gold. " : `Your best: ${G.gallery.best}. `}${gold ? `+${gold} gold` : "Score 5+ to win gold!"}`); G.saveDirty = true; }

// ---------- Self-test ----------
function gallerySelfTest() {
  const S = galSpot(); G.kit.revolver = true; if (P.riding) dismount(); P.pos.set(S.cx + 14.5, S.L + 1, S.lineZ + 1.5); streamChunks(P.pos.x, P.pos.z, 3000);
  if (!galleryUse({ x: S.cx + 14, y: S.L + 1, z: S.lineZ, b: B.WEATHERED }) || !GAL.on || GAL.targets.length !== 5) throw new Error("start");
  const aim = (x, y, z) => { const e = eyePos(), dx = x - e.x, dy = y - e.y, dz = z - e.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); G.camera.position.copy(e); G.camera.rotation.set(P.pitch, P.yaw, 0, "YXZ"); G.camera.updateMatrixWorld(); };
  for (let i = 0; i < 3; i++) { const t = GAL.targets.find(t => !t.dead); aim(t.x, t.y, t.z); revT = 0; shootRevolver(); }
  aim(S.cx + 14, S.L + 12, S.lineZ - 30); revT = 0; shootRevolver(); const missReset = GAL.streak === 0;
  tossBottle(); const a = GAL.air[GAL.air.length - 1]; a.pos.y += 4; a.m.position.copy(a.pos); aim(a.pos.x, a.pos.y + 0.4, a.pos.z); revT = 0; shootRevolver();
  const sc = GAL.score; GAL.t = 0.01; updateGallery(0.05);
  if (sc !== 7 || !missReset || GAL.on) throw new Error([sc, missReset, GAL.on].join());
  G.perks.quickfan = true; G.cyl = 6; lastRevT = -9; const ds = []; for (let i = 0; i < 6; i++) ds.push(revDelay()); G.perks.quickfan = false;
  if (ds[0] !== 0.13 || ds[5] !== 1.2) throw new Error("fan " + ds);
  return { score: sc, best: G.gallery.best, fan: ds.join("/") }; }
