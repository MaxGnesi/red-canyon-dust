"use strict";
// 11a-rodeo.js — Cheyenne's rodeo: a physics balance game in three rounds
// (bronco "Tornado" → stallion "Lightning" → championship bull "El Diablo").
// The animal shoves your weight left and right; lean against it (A/D or ← →, stick) to stay in the green.
// When it snorts and rears, tap JUMP as it leaps to grip the saddle horn. Survive 8 seconds.

const RODEO_ROUNDS = [
  { name: "Tornado", medal: "🥉", what: "bronco", coat: 1, green: 0.34, yellow: 0.68, force: 1.15, period: [1.6, 2.4], snap: 0, double: 0, juke: 0, buck: [2.4, 3.2], leap: 5.5, pay: 20,
    intro: "Round 1: Tornado the bronco. Steady tilts and single bucks. Feel the balance!" },
  { name: "Lightning", medal: "🥈", what: "stallion", coat: 4, green: 0.3, yellow: 0.64, force: 1.55, period: [1.0, 1.6], snap: 0.5, double: 0.45, juke: 0, buck: [1.8, 2.6], leap: 6.5, pay: 30,
    intro: "Round 2: Lightning the wild stallion. He whips right and snaps left, and he double-bucks!" },
  { name: "El Diablo", medal: "🥇", what: "bull", coat: 3, green: 0.24, yellow: 0.58, force: 2.1, period: [0.8, 1.3], snap: 0.55, double: 0.35, juke: 0.45, buck: [1.5, 2.2], leap: 7.5, pay: 60,
    intro: "Championship round: EL DIABLO! Violent spins, head-fakes and huge leaps. The green zone is tiny!" },
];
const RODEO_K = 3.2, RODEO_PUSH = 1.5, RODEO_TIP = 1.8, RODEO_DAMP = 2.2; // your lean strength, animal shove, top-heaviness, damping
G.rodeoBest = [0, 0, 0]; G.rodeoNext = 0;

function rodeoArena() { return CORRALS.find(c => c.rodeo); }
function rodeoRound() { const i = G.rodeoBest.findIndex(s => !s); return i >= 0 ? i : G.rodeoNext % 3; } // next unbeaten round, then take turns

// all three rodeo animals wait in the arena (2 horses + the bull); ride any of them. G.bronco = the next unbeaten round's animal.
function setupRodeo() { const ar = rodeoArena(); if (!ar) return; G.rodeoHerd = G.rodeoHerd || [];
  for (let k = 0; k < RODEO_ROUNDS.length; k++) { const old = G.rodeoHerd[k]; if (old && !old.gone) continue; const RR = RODEO_ROUNDS[k];
    const h = makeHorse(ar.x0 + 6 + k * 3, (ar.z0 + ar.z1) / 2 + (k - 1) * 9, RR.coat, false, "mustang");
    if (RR.what === "bull") { G.scene.remove(h.mesh.g); h.mesh = buildQuadruped({ len: 2.2, ht: 1.2, legH: 0.7, col: 0x1c1816, col2: 0x2e2622, legCol: 0x141210, horns: "longhorn", hump: true, tail: true, muzzle: 0x5a4a40, bull: true }); G.scene.add(h.mesh.g); h.hw = 0.6; }
    h.keep = true; h.penned = ar; h.bronco = true; h.round = k; h.name = RR.name; G.rodeoHerd[k] = h; }
  G.bronco = G.rodeoHerd[rodeoRound()]; }

// the "🤠 Ride the rodeo!" button near the arena: one click / tap / T puts you on the next unbeaten animal
let rodeoGoTxt = "";
function rodeoGoButton(on) { const el = $("rodeoGo"); if (!on) { if (el.style.display !== "none") el.style.display = "none"; return; }
  const RR = RODEO_ROUNDS[G.bronco.round], t = `🤠 Ride the rodeo!${G.touch ? "" : " [T]"}<br><small>next: ${RR.medal} ${RR.name} the ${RR.what}</small>`;
  if (t !== rodeoGoTxt) { rodeoGoTxt = t; el.innerHTML = t; } el.style.display = "block"; }
function rodeoGo() { if (P.riding || G.rodeo || G.uiOpen || $("rodeoGo").style.display !== "block") return; setupRodeo(); if (G.bronco) { mount(G.bronco); rodeoGoButton(false); } }
function rodeoStart(h) { const RR = RODEO_ROUNDS[h.round];
  G.rodeo = { RR, k: h.round, phase: "count", cd: 3.6, t: 0, b: 0, v: 0, push: 0, pushT: 0.8, fake: 0, buckT: RR.buck[0], warn: 0, leapAt: -1, gripWin: 0, grips: 0, jolts: 0, q: 0, n: 0, jPrev: false, last: "" };
  h.trust = 0; h.yaw = -Math.PI / 2; h.vel.set(0, 0, 0); P.yaw = h.yaw; P.pitch = -0.2; G.rodeoView = G.view; G.view = 3; tip(`${RR.medal} ${RR.intro}`); }


function updateRodeo(dt) {
  const h = P.riding;
  updateCrowd(dt); rodeoGoButton(false);
  if (!G.rodeo) { if (h && h.bronco) rodeoStart(h); else if (!h) { const ar = rodeoArena(), d = ar ? Math.hypot(P.pos.x - (ar.x0 + ar.x1) / 2, P.pos.z - (ar.z0 + ar.z1) / 2) : 1e9; if (d < 160) setupRodeo();
    rodeoGoButton(d < 28 && !!G.bronco && !G.uiOpen);
    if (d < 28 && !G.story.tipRodeo && G.bronco) { G.story.tipRodeo = true; tip(`🤠 The Cheyenne Rodeo is open to everyone! 🥉 Tornado the bronco, 🥈 Lightning the stallion and 🥇 El Diablo the bull are waiting. Click one to climb on and stay on for 8 seconds: lean ← → against the tilt, tap JUMP when it leaps.`); } } return; }
  const R = G.rodeo, RR = R.RR; if (!h || !h.bronco) { rodeoOver(false); return; }
  const I = G.input, jDown = I.jump && !R.jPrev; R.jPrev = I.jump;
  // ---- countdown in the chute
  if (R.phase === "count") { R.cd -= dt; h.vel.x = h.vel.z = 0; const n = Math.ceil(R.cd - 0.6), s = n > 0 ? String(n) : "OPEN THE CHUTE!";
    if (s !== R.last) { R.last = s; n > 0 ? tone("sine", 880, 880, 0.15, 0.06) : (bell(523, 0, 0.06), SFX.cheer()); }
    rodeoHud(`<div style="font-size:64px">${s}</div>${RR.medal} ${RR.name}<div style="font-size:18px;margin-top:6px">${G.touch ? "Lean: joystick ◀ ▶ against the tilt · Grip: JUMP button when it leaps" : "Lean: A / D or ← → against the tilt · Grip: SPACE when it leaps"}</div>`); if (R.cd <= 0) { R.phase = "ride"; SFX.neigh(); } return; }
  // ---- the ride
  R.t += dt;
  // the animal shoves your weight: alternating sides, sometimes a snap reversal or a head-fake
  R.pushT -= dt; if (R.fake > 0 && (R.fake -= dt) <= 0) R.push = -R.push * 1.5;
  if (R.pushT <= 0) { const dir = R.push ? -Math.sign(R.push) : (Math.random() < 0.5 ? -1 : 1); R.push = dir * RR.force * (0.6 + Math.random() * 0.4);
    R.pushT = RR.period[0] + Math.random() * (RR.period[1] - RR.period[0]);
    if (Math.random() < RR.snap) R.pushT *= 0.5;                                        // whips one way, snaps back the other
    if (Math.random() < RR.juke) { R.fake = 0.28; R.push *= -0.7; } }                    // head-fake: a little twitch the wrong way first
  if (TEST.rodeo && TEST.rodeo !== "play") I.strafe = clamp(-(R.b * 2.2 + R.v * 0.8 + R.push * 0.45), -1, 1);                     // ?rodeo=1 screenshot hook: an auto-rider
  const lean = clamp(I.strafe, -1, 1);
  const a = R.push * RODEO_PUSH + lean * RODEO_K + R.b * RODEO_TIP;
  R.v += a * dt; R.v *= Math.exp(-RODEO_DAMP * dt); R.b += R.v * dt;
  // bucks: snort (warning), then the leap. Tap JUMP right as it leaps to grip the horn.
  R.buckT -= dt;
  if (R.warn <= 0 && R.leapAt < 0 && R.buckT <= 0.55) { R.warn = 1; tone("sawtooth", 140, 70, 0.4, 0.07); SFX.neigh(); }
  if (R.warn && R.buckT <= 0 && R.leapAt < 0) { R.leapAt = R.t; h.vel.y = RR.leap; burst(h.pos.x, h.pos.y + 0.2, h.pos.z, [200, 170, 120], 18, 3, 1); }
  if (jDown) { const dtLeap = R.leapAt >= 0 ? R.t - R.leapAt : -R.buckT;
    if (R.warn && dtLeap > -0.3 && dtLeap < 0.3 && !R.gripped) { R.gripped = true; R.grips++; R.v *= 0.4; tone("triangle", 660, 990, 0.12, 0.07); rodeoFlash("✊ GRIP!"); }
    else if (!R.warn) R.v += (Math.random() < 0.5 ? -1 : 1) * 0.35; }                       // jumping at the wrong moment wobbles you
  if (R.leapAt >= 0 && R.t - R.leapAt > 0.3) {
    if (!R.gripped) { R.jolts++; R.v += (Math.sign(R.b) || (Math.random() < 0.5 ? -1 : 1)) * (1.2 + RR.force * 0.6); tone("square", 180, 110, 0.2, 0.06); rodeoFlash("💥 JOLT!"); }
    R.warn = 0; R.leapAt = -1; R.gripped = false;
    R.buckT = Math.random() < RR.double ? 0.75 : RR.buck[0] + Math.random() * (RR.buck[1] - RR.buck[0]); }
  // looks: the animal spins and tilts, you tilt with your balance
  h.bob = Math.abs(Math.sin(G.clock * 9)) * 0.3; h.yaw += (Math.sin(G.clock * 2.3) * 2 + R.push * 1.2) * dt;
  h.mesh.g.rotation.z = -R.push * 0.12; h.mesh.g.rotation.x = R.warn ? -0.45 : Math.sin(G.clock * 9) * 0.12;
  G.rodeoLean = -R.b * 0.6; G.camRoll = -R.b * 0.35;
  // style: how close to dead-centre you stay
  R.q += Math.pow(Math.max(0, 1 - Math.abs(R.b)), 1.4) * dt; R.n += dt;
  if (Math.abs(R.b) >= 1) { rodeoOver(false); return; }
  rodeoHud(rodeoMeter(R) + `<div class="rbar"><i style="width:${Math.min(100, R.t / 8 * 100)}%"></i></div><div style="font-size:16px">${RR.medal} ${RR.name} · ${R.t.toFixed(1)} s ${R.warn ? `· ❗ <b>BUCK! tap ${G.touch ? "JUMP" : "SPACE"} as it leaps</b>` : ""}</div>`);
  if (R.t >= 8) rodeoOver(true); }

// curved green/yellow/red meter with a needle
function rodeoMeter(R) { const g = R.RR.green, y = R.RR.yellow, W = 300, H = 70, cx = W / 2, r = 112, A = 1.0;
  const arc = (a0, a1, col) => { const p = a => [cx + Math.sin(a * A) * r, H + 50 - Math.cos(a * A) * r]; const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${col}" stroke-width="16" fill="none"/>`; };
  const nb = clamp(R.b, -1, 1), nx = cx + Math.sin(nb * A) * (r + 6), ny = H + 50 - Math.cos(nb * A) * (r + 6);
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${arc(-1, -y, "#d0392b")}${arc(-y, -g, "#e8b830")}${arc(-g, g, "#3aa845")}${arc(g, y, "#e8b830")}${arc(y, 1, "#d0392b")}
    <line x1="${cx}" y1="${H + 50}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`; }
function rodeoHud(html) { const el = $("rodeo"); el.style.display = "block"; el.innerHTML = html + (G.rodeoFlashT > 0 ? `<div class="rflash">${G.rodeoFlash}</div>` : ""); }
function rodeoFlash(s) { G.rodeoFlash = s; G.rodeoFlashT = 0.6; }

function rodeoOver(win) { const R = G.rodeo, h = P.riding; G.rodeo = null; G.rodeoLean = 0; G.camRoll = 0; if (G.rodeoView) G.view = G.rodeoView; $("rodeo").style.display = "none";
  if (h) { h.mesh.g.rotation.z = 0; }
  if (!win) { const side = Math.sign(R.b) || 1;
    if (h) { dismount(0); P.vel.set(Math.cos(h.yaw) * side * 7, 7, -Math.sin(h.yaw) * side * 7); burst(P.pos.x, P.pos.y, P.pos.z, [200, 170, 120], 30, 4, 1); }
    SFX.neigh(); SFX.poof(); toast(`💨 Launched into the arena sand! The crowd goes "ooooh". ${R.t.toFixed(1)} s on ${R.RR.name}. Climb back on to try again!`); return; }
  const k = R.k, score = clamp(Math.round(R.q / Math.max(R.n, 0.01) * 92 + R.grips * 3 - R.jolts * 4), 1, 100), first = !G.rodeoBest[k], best = score > G.rodeoBest[k];
  if (best) G.rodeoBest[k] = score; if (!first) G.rodeoNext = k + 1;
  bell(784, 0, 0.08); bell(988, 0.25, 0.08); SFX.cheer(); SFX.fanfare();
  for (let i = 0; i < 8; i++) burst(P.pos.x + (Math.random() - 0.5) * 6, P.pos.y + 3 + Math.random() * 2, P.pos.z + (Math.random() - 0.5) * 6, [[230, 60, 60], [250, 210, 60], [70, 140, 230], [80, 200, 90]][i % 4], 12, 4, 2);
  if (h) dismount(2);
  let msg = `🔔 8 SECONDS! Style score ${score}/100${best && !first ? " (new high score!)" : ""} on ${R.RR.name}.`;
  if (first) { addGold(R.RR.pay); msg += ` +${R.RR.pay} gold.`;
    if (k === 0 && G.jobs.active === "rodeo") jobEvent("rodeo");
    if (k < 2) msg += ` Next up: ${RODEO_ROUNDS[k + 1].medal} ${RODEO_ROUNDS[k + 1].name}!`;
    else { G.buckle = true; G.perks.irongrip = true; msg += " 🏆 You won the Golden Belt Buckle and the Iron Grip perk: you stay in the saddle much better now!"; } }
  toast(msg); G.saveDirty = true; refreshHud(); }

// ---------- the grandstand crowd ----------
let CROWD = null;
function updateCrowd(dt) { if (G.rodeoFlashT > 0) G.rodeoFlashT -= dt;
  const ar = rodeoArena(); if (!ar) return; const d = Math.hypot(P.pos.x - (ar.x0 + ar.x1) / 2, P.pos.z - (ar.z0 + ar.z1) / 2);
  if (d > 110) { if (CROWD) { CROWD.forEach(m => G.scene.remove(m)); CROWD = null; } return; }
  if (!CROWD) { CROWD = []; const ch = TOWNS.find(t => t.key === "cheyenne"), L = ch.L;
    for (let i = 0; i < 4; i++) for (let x = ar.x0 + 5; x <= ar.x1 - 5; x += 3) { if (hash2(x, i, 77) < 0.25) continue;
      const m = personMesh(outfit({}, x * 7 + i * 131)); chairPose(m.userData); m.position.set(x + 0.5 + (hash2(x, i, 5) - 0.5), L + 2 + i, ar.z0 - 4 - i + 0.5); m.rotation.y = Math.PI; m.userData.ph = hash2(x, i, 9) * 6.28;
      G.scene.add(m); CROWD.push(m); } }
  const hype = G.rodeo ? (G.rodeo.phase === "ride" ? 1 : 0.5) : 0.1;
  for (const m of CROWD) { const u = m.userData, s = Math.sin(G.clock * 8 + u.ph);
    u.armR.rotation.x = hype > 0.5 ? 2.7 + s * 0.4 : 0.55 + s * 0.1 * hype; u.armL.rotation.x = hype > 0.9 ? 2.7 - s * 0.4 : 0.55; m.position.y += (Math.max(0, s) * 0.12 * hype - (u.dy || 0)); u.dy = Math.max(0, s) * 0.12 * hype; } }
