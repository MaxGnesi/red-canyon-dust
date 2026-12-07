"use strict";
// 11d-quickdraw.js — Cheyenne's Main Street Quick-Draw (Frontier Days).
// Stand on the sandstone X, click to call the duel. During "Steady…" your aim is holstered (looking down),
// so you can't pre-aim. On the DRAW! bell, snap your aim up and fire before the rival does.
// One early shot is a foul; a second forfeits. Dead Eye is capped at 0.8 s per bout.

const QD_ROUNDS = [
  { name: "Tin-Can Toby", medal: "🥉", draw: 1.35, twitch: false, step: false, bouts: 1, bodyHits: 1,
    o: { kind: "cowboy", shirt: 0xc8a060, vest: 0x6a4a2a, pants: 0x4a3a2a, hat: 0x8a6a3a, band: 0x3a2414, hairLong: false },
    intro: "Round 1: Tin-Can Toby. He stands still. Snap your aim up when the bell rings!", taunt: "I been practisin' on tin cans all week!" },
  { name: "Dead-Eye Dolores", medal: "🥈", draw: 1.05, twitch: true, step: true, bouts: 1, bodyHits: 1,
    o: { kind: "cowgirl", shirt: 0x7a2a5a, vest: 0x2a1a2a, pants: 0x2a2a3a, hat: 0xe8e0d0, band: 0x7a2a5a, hair: 0x2a1a10, hairLong: true },
    intro: "Round 2: Dead-Eye Dolores. She twitches to fake you out, then sidesteps on the bell. Don't flinch!", taunt: "Keep your eyes on my hands, sugar..." },
  { name: "Silver-Spur Vance", medal: "🥇", draw: 0.95, twitch: true, step: true, bouts: 3, bodyHits: 2,
    o: { kind: "cowboy", shirt: 0xd8d8e0, vest: 0x18181c, pants: 0x18181c, hat: 0x0e0e10, band: 0xc0c0c8, boots: 0x0e0e10, hairLong: false },
    intro: "Championship: Silver-Spur Vance, the Baron's ace! Best of 3. A hat shot wins at once; body shots need two.", taunt: "The Baron pays me to be the fastest gun. And I AM." },
];
const QD_HOLSTER = -0.35, QD_DEADEYE_CAP = 0.8;
G.qdRound = 0; G.qdBest = 0; G.qdNext = 0; G.qdStar = false;
let QD = null, QD_ANN = null, QD_CROWD = null, QD_WEED = null;

function qdSpot() { const ch = TOWNS.find(t => t.key === "cheyenne"); return { px: ch.cx + 0.5, pz: ch.cz - 16.5, rx: ch.cx + 0.5, rz: ch.cz - 34.5, L: ch.L, cx: ch.cx, cz: ch.cz }; }
function qdNextRound() { return G.qdRound >= 3 ? G.qdNext % 3 : G.qdRound; }
function qdRating(t) { return t < 0.4 ? "Fastest Gun in the West!" : t < 0.6 ? "Lightning fast!" : t < 0.9 ? "Quick hands!" : "Steady shooting!"; }
function qdHud(html) { const el = $("rodeo"); el.style.display = "block"; el.style.top = "12%"; el.innerHTML = html + (G.rodeoFlashT > 0 ? `<div class="rflash">${G.rodeoFlash}</div>` : ""); }
function hatParts(g) { return g.userData.head.children.filter(m => m.position.y >= 7.3 / 16); }

// ---------- the rival, the crowd and a tumbleweed ----------
function qdRival(k) { const S = qdSpot(), RR = QD_ROUNDS[k];
  const g = personMesh(outfit(RR.o, 4100 + k)); const e = { pos: new THREE.Vector3(S.rx, S.L + 1, S.rz), mesh: { g }, bubbleY: 2.4 };
  g.position.copy(e.pos); g.rotation.y = Math.PI; G.scene.add(g); return e; }
function qdClearRival() { if (QD && QD.rival) { G.scene.remove(QD.rival.mesh.g); QD.rival = null; } }
function qdCrowd() { if (QD_CROWD) return; const S = qdSpot(); QD_CROWD = [];
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { const m = personMesh(outfit({}, 5200 + i * 7 + (side > 0 ? 3 : 0)));
    m.position.set(S.cx + 0.5 + side * 6, S.L + 1, S.cz - 31.5 + i * 4); m.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; m.userData.ph = i * 1.7 + side;
    G.scene.add(m); QD_CROWD.push(m); }
  const w = new THREE.Group(); for (const [x, y, z, c] of [[0, 0, 0, 0x9a7a4a], [0.25, 0.2, -0.15, 0x7a5a2a], [-0.2, -0.15, 0.2, 0xb89a5a], [0.1, -0.2, -0.25, 0x8a6a3a]]) w.add(boxMesh(0.55, 0.55, 0.55, c, x, y, z));
  w.visible = false; G.scene.add(w); QD_WEED = w; }
function qdClearCrowd() { if (QD_CROWD) QD_CROWD.forEach(m => G.scene.remove(m)); QD_CROWD = null; if (QD_WEED) G.scene.remove(QD_WEED); QD_WEED = null; }
function updateQdCrowd(dt) { if (!QD_CROWD) return; const hype = !QD ? 0 : QD.phase === "draw" || QD.phase === "result" ? 1 : QD.phase === "steady" ? 0.15 : 0.5;
  for (const m of QD_CROWD) { const u = m.userData, s = Math.sin(G.clock * 8 + u.ph); u.armR.rotation.x = hype > 0.6 ? -2.6 + s * 0.5 : -0.3 + s * 0.1 * hype; u.armL.rotation.x = hype > 0.9 ? -2.6 - s * 0.5 : -0.3; } }

// ---------- the announcer ----------
function updateAnnouncer(dt) { const S = qdSpot(), x = S.cx + 4.5, z = S.cz - 15.5, d = Math.hypot(P.pos.x - x, P.pos.z - z);
  if (d > 90) { if (QD_ANN) { G.scene.remove(QD_ANN.mesh.g); QD_ANN = null; } return; }
  if (!QD_ANN) { const g = personMesh(outfit({ kind: "cowboy", shirt: 0xd8d0c0, vest: 0x8a2a1a, hat: 0x2a2a2a, band: 0xd9b44a }, 4999)); QD_ANN = { pos: new THREE.Vector3(x, S.L + 1, z), mesh: { g }, bubbleY: 2.4, greet: false };
    g.position.copy(QD_ANN.pos); G.scene.add(g); }
  QD_ANN.mesh.g.rotation.y = Math.atan2(-(P.pos.x - x), -(P.pos.z - z)); tickBubble(QD_ANN, dt);
  if (d < 9 && !QD_ANN.greet && !QD) { QD_ANN.greet = true; say(QD_ANN, G.qdStar ? "The Fastest Gun in the West is back! Fancy another go?" : "Step right up! The Main Street Quick-Draw! Stand on the X and click!", 4); }
  if (d > 20) QD_ANN.greet = false; }

// ---------- starting, shooting, winning and losing ----------
function duelAction() {
  if (QD) { qdShoot(); return true; }
  const S = qdSpot(); if (P.riding || P.onTrain || Math.hypot(P.pos.x - S.px, P.pos.z - S.pz) > 1.6) return false;
  if (!G.kit.revolver) { if (QD_ANN) say(QD_ANN, "You'll need a pop-revolver, partner! The Tombstone gunsmith sells 'em.", 3); else tip("🔫 You need the pop-revolver for the Quick-Draw."); return true; }
  qdStart(qdNextRound()); return true; }
function qdStart(k) { const S = qdSpot(), RR = QD_ROUNDS[k];
  const view = QD ? QD.view : G.view; qdClearRival();
  QD = { k, RR, phase: "intro", t: 0, wait: 0, fouls: 0, wins: QD && QD.k === k && QD.bout ? QD.wins : 0, losses: QD && QD.k === k && QD.bout ? QD.losses : 0, bout: false, view, rival: qdRival(k), hits: 0, drawT: 0, rT: 0, deT: 0, shotCd: 0, msg: "" };
  G.view = 1; if (G.deadEyeOn) G.deadEyeOn = false; qdCrowd();
  let taunt = RR.taunt; if (k === 2 && typeof cleared === "function" && cleared("relay")) taunt = "Silver-Spur Vance never loses twice. Not on Main Street!";
  say(QD.rival, taunt, 2.5); }
function qdSteady() { QD.phase = "steady"; QD.t = 0; QD.wait = 2 + Math.random() * 2.5; QD.twitchAt = QD.RR.twitch ? QD.wait * (0.35 + Math.random() * 0.35) : -1; QD.twitched = false; QD.tick = 0;
  QD.hits = 0; QD.drawT = 0; QD.rT = 0; QD.deT = 0; QD.stepT = 0;
  const u = QD.rival.mesh.g.userData; u.armR.rotation.x = 0; hatParts(QD.rival.mesh.g).forEach(m => m.visible = true);
  if (QD_WEED) { const S = qdSpot(); QD_WEED.visible = true; QD_WEED.position.set(S.cx - 10, S.L + 1.3, S.cz - 25.5); } }
function qdShoot() {
  if (QD.phase === "steady") { QD.fouls++; tone("square", 900, 300, 0.06, 0.06);
    if (QD.fouls >= 2) { qdLose("Two false starts! You forfeit the round."); return; }
    rodeoFlash("🚫 FOUL! Wait for the bell!"); qdSteady(); return; }
  if (QD.phase === "wait") { const S = qdSpot(); if (Math.hypot(P.pos.x - S.px, P.pos.z - S.pz) < 1.6) qdStart(QD.nextK); return; }
  if (QD.phase !== "draw" || QD.shotCd > 0) return;
  QD.shotCd = 0.18; tone("square", 900, 300, 0.06, 0.06); noiseBurst(0.06, 0.15, 2000);
  const { o, d } = aimRay(), p = QD.rival.pos, hw = 0.42, bw = 0.32;
  const tHat = rayBox(o, d, [p.x - hw, p.y + 1.78, p.z - hw], [p.x + hw, p.y + 2.3, p.z + hw]), tBody = rayBox(o, d, [p.x - bw, p.y, p.z - bw], [p.x + bw, p.y + 1.78, p.z + bw]);
  if (tHat !== null && (tBody === null || tHat <= tBody)) { qdWin(true); return; }
  if (tBody !== null) { QD.hits++; if (QD.hits >= QD.RR.bodyHits) qdWin(false); else { rodeoFlash("💥 HIT! One more!"); burst(p.x, p.y + 1.2, p.z, [255, 230, 120], 10, 2); } return; }
  rodeoFlash("💨 Missed!"); }
function qdPopRivalHat() { const g = QD.rival.mesh.g, p = QD.rival.pos; hatParts(g).forEach(m => m.visible = false); tossHat(p.x, p.y + 2.1, p.z, QD.RR.o.hat);
  burst(p.x, p.y + 2.4, p.z, [255, 230, 80], 18, 3, 2); SFX.twang(); say(QD.rival, "My HAT!", 1.5); }
function qdWin(hat) { const t = QD.drawT, RR = QD.RR, k = QD.k; qdPopRivalHat(); SFX.cheer();
  if (!G.qdBest || t < G.qdBest) G.qdBest = +t.toFixed(2);
  const line = `${hat ? "🎩 HAT SHOT!" : "💥 GOT 'EM!"} ${t.toFixed(2)} s: ${qdRating(t)}`;
  if (RR.bouts > 1) { QD.wins++; if (QD.wins < 2) { QD.bout = true; qdResult(`${line} (${QD.wins} – ${QD.losses})`); return; } }
  bell(784, 0, 0.08); bell(988, 0.25, 0.08); SFX.fanfare();
  const first = G.qdRound <= k; let msg = `🔫 You beat ${RR.name}! ${line} Best: ${G.qdBest.toFixed(2)} s.`;
  if (first) { G.qdRound = k + 1; if (k < 2) msg += ` Next challenger: ${QD_ROUNDS[k + 1].medal} ${QD_ROUNDS[k + 1].name}!`;
    else { G.qdStar = true; G.perks.fastgun = true; addGold(35); celebrate(P.pos.x, P.pos.z, "Fastest Gun in the West!");
      msg += " ⭐ +35 gold and the FASTEST GUN STAR! Your Dead Eye now recharges much faster."; } }
  else G.qdNext = k + 1;
  toast(msg); G.saveDirty = true; refreshHud(); QD.bout = false; qdWaitPhase(G.qdRound >= 3 && first && k === 2 ? 0 : qdNextRound(), "Click for the next challenger"); }
function qdLose(why) { const RR = QD.RR;
  tossHat(P.pos.x, P.pos.y + 2, P.pos.z, CHARACTERS[G.character].hat); burst(P.pos.x, P.pos.y + 2.3, P.pos.z, [255, 230, 80], 18, 3, 2);
  tone("sawtooth", 520, 240, 0.9, 0.05); noiseBurst(0.9, 0.05, 700, 0.05, 1);
  if (QD.rival) { QD.rival.mesh.g.userData.armR.rotation.x = -1.57; say(QD.rival, why ? "Ha! Nerves of jelly!" : "Too slow, partner!", 1.8); }
  if (RR.bouts > 1 && QD.phase === "draw") { QD.losses++; if (QD.losses < 2) { QD.bout = true; qdResult(`💫 Your hat went flying! The crowd goes "Ooooh!" (${QD.wins} – ${QD.losses})`); return; } }
  QD.bout = false; toast(`💫 ${why || RR.name + " drew first and popped your hat off!"} The crowd goes "Ooooh!" Click for a rematch!`); qdWaitPhase(QD.k, "Click for a rematch"); }
function qdResult(msg) { QD.phase = "result"; QD.t = 0; QD.msg = msg; G.deadEyeOn = false; }
function qdWaitPhase(nextK, msg) { QD.phase = "wait"; QD.t = 0; QD.nextK = nextK; QD.msg = msg; G.deadEyeOn = false; if (QD_WEED) QD_WEED.visible = false; }
function qdEnd() { if (!QD) return; G.view = QD.view; qdClearRival(); QD = null; qdClearCrowd(); G.deadEyeOn = false; const el = $("rodeo"); el.style.display = "none"; el.style.top = ""; }

// ---------- every frame ----------
function updateQuickdraw(dt) {
  if (!G.worldReady) return; updateAnnouncer(dt); updateQdCrowd(dt);
  const S = qdSpot();
  if (!QD) { if (QD_ANN && !P.riding && Math.hypot(P.pos.x - S.px, P.pos.z - S.pz) < 1.6 && !G.qdHinted) { G.qdHinted = true; tip("🔫 Main Street Quick-Draw! Click to call the duel."); }
    if (Math.hypot(P.pos.x - S.px, P.pos.z - S.pz) > 3) G.qdHinted = false; return; }
  const R = QD, RR = R.RR, u = R.rival.mesh.g.userData;
  if (R.phase !== "wait") { if (P.riding) dismount(); P.pos.x = S.px; P.pos.z = S.pz; P.vel.x = P.vel.z = 0; }
  else if (Math.hypot(P.pos.x - S.px, P.pos.z - S.pz) > 4) { qdEnd(); return; }
  tickBubble(R.rival, dt); R.t += dt; R.shotCd -= dt;
  const score = RR.bouts > 1 ? ` · 🤠 ${R.wins} – ${R.losses} 🎩` : "", fouls = R.fouls ? ` · ⚠️ ${R.fouls} foul` : "";
  if (R.phase === "intro") { P.yaw = 0; P.pitch = QD_HOLSTER; qdHud(`<div style="font-size:40px">${RR.medal} ${RR.name}</div><div style="font-size:16px;max-width:520px;margin:auto">${RR.intro}</div><div style="font-size:15px">Get ready… hands off your holster!</div>`); if (R.t > 2.6) qdSteady(); return; }
  if (R.phase === "steady") { P.yaw = 0; P.pitch = QD_HOLSTER;
    if (R.t > R.tick) { R.tick += 0.5; tone("square", 2000, 1900, 0.02, 0.03); }
    if (R.twitchAt > 0 && !R.twitched && R.t > R.twitchAt) { R.twitched = true; R.twitchT = 0.18; tone("triangle", 400, 300, 0.05, 0.04); }
    u.armR.rotation.x = R.twitchT > 0 ? -0.55 : 0; R.twitchT -= dt;
    if (QD_WEED && QD_WEED.visible) { QD_WEED.position.x += dt * 3.2; QD_WEED.position.y = S.L + 1.3 + Math.abs(Math.sin(R.t * 4)) * 0.4; QD_WEED.rotation.z -= dt * 6; if (QD_WEED.position.x > S.cx + 11) QD_WEED.visible = false; }
    qdHud(`<div style="font-size:44px">Steady…</div><div style="font-size:16px">${RR.medal} ${RR.name}${score}${fouls} · wait for the bell!</div>`);
    if (R.t >= R.wait) { R.phase = "draw"; R.t = 0; tone("sine", 1320, 1320, 0.7, 0.12); bell(1047, 0, 0.1);
      if (RR.step) { R.stepDir = Math.random() < 0.5 ? -1 : 1; R.stepT = 0.5; } }
    return; }
  if (R.phase === "draw") {
    if (G.deadEyeOn) { R.deT += dt; if (R.deT >= QD_DEADEYE_CAP) { G.deadEyeOn = false; tone("sine", 600, 900, 0.3, 0.08); } }
    const sd = dt * (G.deadEyeOn ? 0.35 : 1); R.drawT += dt; R.rT += sd;
    if (R.stepT > 0) { R.stepT -= sd; R.rival.pos.x += R.stepDir * 3.4 * sd; R.rival.mesh.g.position.copy(R.rival.pos); legSwing(u, Math.sin(G.clock * 20) * 0.5); } else legSwing(u, 0);
    u.armR.rotation.x = -1.57 * Math.min(1, R.rT / RR.draw);
    qdHud(`<div style="font-size:64px;color:#ff5040">DRAW!</div><div style="font-size:18px">${R.drawT.toFixed(2)} s${score}${G.deadEyeOn ? " · 🎯 DEAD EYE" : ""}</div>`);
    if (R.rT >= RR.draw) { burst(R.rival.pos.x, R.rival.pos.y + 1.4, R.rival.pos.z, [255, 240, 200], 8, 2); noiseBurst(0.08, 0.15, 1500); qdLose(); }
    return; }
  if (R.phase === "result") { qdHud(`<div style="font-size:22px">${R.msg}</div><div style="font-size:16px">Next bout coming up…</div>`);
    if (R.t > 2.2) { R.rival.pos.set(S.rx, S.L + 1, S.rz); R.rival.mesh.g.position.copy(R.rival.pos); R.fouls = 0; qdSteady(); }
    return; }
  if (R.phase === "wait") qdHud(`<div style="font-size:22px">${R.msg}</div><div style="font-size:15px">🔫 Click on the X · walk away to stop</div>`); }
