// ============================================================================
// 09b-panning.js — forge your own mining gear at any Town Board, then pan the creeks.
// Panning is a little skill game: swirl the pan by tapping when the needle is in the
// green (4 swirls per wash). More good swirls = more and better finds. Every state's
// creeks hold their own treasure; Montana's Alder Gulch is the richest. Spots get
// "panned out" after a few washes and refill after a while, so keep moving along the creek.
// ============================================================================
"use strict";
const FORGE = [
  { tier: 1, name: "Tin gold pan", icon: "🥘", cost: { gold: 5, [B.PLANKS]: 8 }, text: "A simple pan with a wooden rim. Swirl gravel and water; heavy gold sinks to the bottom." },
  { tier: 2, name: "Riffled steel pan", icon: "🍳", cost: { gold: 20, [B.COAL_ORE]: 6 }, text: "Forged steel with ridges (riffles) that trap gold. Wider green zone, better finds." },
  { tier: 3, name: "Rocker box", icon: "🛒", cost: { gold: 35, [B.PLANKS]: 24, [B.COAL_ORE]: 10 }, text: "A miner's cradle: rock it to wash twice the gravel at once. Two finds per wash!" },
];
const PAN_ZONE = [0, 0.2, 0.28, 0.3];   // width of the green zone for each tier
const FIND = { // [label, weight, gold, item]
  mt: [["gold dust", 50, 2], ["gold flakes", 25, 1], ["a BIG gold nugget", 8, 6], ["a Montana sapphire", 5, 0, "Montana sapphire"], ["pyrite", 12, 0]],
  nm: [["gold flakes", 45, 1], ["gold dust", 20, 2], ["a turquoise stone", 15, 0, "turquoise stone"], ["pyrite", 15, 0], ["a gold nugget", 3, 6]],
  az: [["gold flakes", 40, 1], ["a silver nugget", 20, 0, "silver nugget"], ["a piece of red jasper", 15, 0, "red jasper"], ["pyrite", 20, 0], ["a gold nugget", 2, 6]],
  wy: [["gold flakes", 45, 1], ["a moss agate", 15, 0, "moss agate"], ["pyrite", 30, 0], ["gold dust", 8, 2], ["a gold nugget", 2, 6]],
};
Object.assign(PRICES, { "Montana sapphire": 10, "turquoise stone": 5, "silver nugget": 4, "red jasper": 3, "moss agate": 5 });
const FIND_FACT = {
  "pyrite": "Fool's gold (pyrite)! Real gold is soft: you can dent it with a pin. Pyrite is hard and brittle, and scratching it leaves a greenish-black streak.",
  "a Montana sapphire": "Montana is famous for sapphires, found in the same gravels as gold. Many are blue, but they come in lots of colours!",
  "a moss agate": "Moss agate is Wyoming's state gemstone. The 'moss' inside is really mineral crystals.",
  "a turquoise stone": "New Mexico had the first big gold rush in the American West, in 1828 near the Ortiz Mountains. Its turquoise is even older treasure.",
  "a silver nugget": "Arizona's Tombstone boom was about silver, not gold!",
  "a BIG gold nugget": "Big nuggets were rare. Most placer gold was fine dust and flakes.",
};
G.panSpots = {}; G.sluiceT = 0;


// ---------- Forge (opened from the Town Board) ----------
function forgeHtml() {
  const have = G.perks.pan || 0;
  let h = `<h3>🔨 Blacksmith's Forge</h3><p class="small">Forge mining gear. You have ${G.inv[B.PLANKS] || 0} planks and ${G.inv[B.COAL_ORE] || 0} coal (mine coal from the dark seams in the rock).</p>`;
  for (const f of FORGE) { const cost = Object.entries(f.cost).map(([k, v]) => k === "gold" ? `${v} gold` : `${v} ${BLOCK[k].name.toLowerCase()}`).join(" + ");
    const can = canForge(f); h += `<div class="row ${have >= f.tier ? "done" : ""}">${f.icon} <b>${f.name}</b> <span class="small">${f.text}</span> ${have >= f.tier ? "✅" : have === f.tier - 1 ? `<button data-act="forge" data-k="${f.tier}" ${can ? "" : "disabled"}>Forge: ${cost}</button>` : `🔒 ${cost}`}</div>`; }
  return h; }
function canForge(f) { return Object.entries(f.cost).every(([k, v]) => k === "gold" ? G.gold >= v : (G.inv[k] || 0) >= v); }
function forge(tier) {
  const f = FORGE[tier - 1]; if (!f || !canForge(f) || (G.perks.pan || 0) !== tier - 1) return;
  for (const [k, v] of Object.entries(f.cost)) { if (k === "gold") G.gold -= v; else G.inv[k] -= v; }
  G.perks.pan = tier; TOOLS.pan.icon = f.icon; TOOLS.pan.name = f.name;
  if (!G.hotbar.includes("pan")) { G.hotbar.splice(5, 0, "pan"); G.hotbar = G.hotbar.slice(0, 9); }
  SFX.fanfare(); refreshHotbar(); refreshHud(); G.saveDirty = true;
  toast(`🔨 Clang, clang! You forged a ${f.name.toLowerCase()}! Stand by a creek and click with it to pan for treasure.`); }
function syncPanTool() { const f = FORGE[(G.perks.pan || 1) - 1]; TOOLS.pan.icon = f.icon; TOOLS.pan.name = f.name; }

// ---------- Panning ----------
let PAN = null;
function waterNear() { const x0 = Math.floor(P.pos.x), y0 = Math.floor(P.pos.y), z0 = Math.floor(P.pos.z); let hot = false;
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 0; c++) { const k = get(x0 + a, y0 + c, z0 + b); if (k === B.WATER) return "water"; if (k === B.HOTSPRING) hot = true; }
  return hot ? "hot" : null; }
const spotKey = () => `${Math.floor(P.pos.x) >> 3},${Math.floor(P.pos.z) >> 3}`;
function spotLeft() { const s = G.panSpots[spotKey()]; if (!s) return 4; if (Date.now() - s.t > 8 * 60 * 1000) { delete G.panSpots[spotKey()]; return 4; } return 4 - s.n; }
function panClick() {
  if (PAN) return panTap();
  if (P.riding) { tip("🐎 Climb off your horse to pan."); return; }
  const w = waterNear(); if (w === "hot") { tip("♨️ Ouch! Hot springs are far too hot to pan in."); return; } if (!w) { tip("🥘 Stand in or right next to a creek, river or lake to pan."); return; }
  if (spotLeft() <= 0) { tip("🪨 This spot is panned out. Try further along the creek (spots refill after a while)."); return; }
  PAN = { swirl: 0, hits: 0, t: 0, speed: 1.6, zone: newZone(), x: P.pos.x, z: P.pos.z, reg: REGIONS[terrain(Math.floor(P.pos.x), Math.floor(P.pos.z)).reg].key };
  SFX.splash(); $("pan").style.display = "block"; drawPan(); }
function newZone() { const w = PAN_ZONE[G.perks.pan || 1]; const a = 0.08 + Math.random() * (0.84 - w); return [a, a + w]; }
function panNeedle() { return 0.5 + Math.sin(PAN.t * PAN.speed * Math.PI) * 0.5; }
function panTap() {
  const n = panNeedle(), hit = n >= PAN.zone[0] && n <= PAN.zone[1]; PAN.swirl++; if (hit) { PAN.hits++; SFX.click(); } else noiseBurst(0.15, 0.12, 900);
  burst(P.pos.x - Math.sin(P.yaw) * 0.8, P.pos.y + 0.6, P.pos.z - Math.cos(P.yaw) * 0.8, hit ? [140, 180, 220] : [120, 95, 70], hit ? 6 : 10, 1.5);
  if (PAN.swirl >= 4) return finishPan();
  PAN.zone = newZone(); PAN.speed += 0.35; drawPan(hit ? "✨ Nice swirl!" : "💦 Splash! Some gravel slopped out."); }
function rollFind(reg, hits) {
  const tier = G.perks.pan || 1, table = FIND[reg] || FIND.wy;
  if (Math.random() > 0.3 + hits * 0.16 + (tier - 1) * 0.04) return null;                                   // nothing in this scoop
  const w = table.map(f => f[1] * (f[2] >= 6 || f[3] ? (hits >= 3 ? 1.6 : 1) * (tier >= 2 ? 1.3 : 1) : 1) * (f[0] === "pyrite" && hits >= 3 ? 0.6 : 1));
  let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < table.length; i++) { r -= w[i]; if (r <= 0) return table[i]; } return table[0]; }
function giveFinds(reg, hits, rolls, where) {
  if (G.act3) G.act3.panned = true;
  const got = []; let gold = 0, fact = null;
  for (let i = 0; i < rolls; i++) { const f = rollFind(reg, hits); if (!f) continue; got.push(f[0]); gold += f[2]; if (f[3]) addItemInv(f[3], 1); if (FIND_FACT[f[0]] && !fact) fact = FIND_FACT[f[0]]; }
  if (gold) addGold(gold, P.pos.x, P.pos.y + 0.5, P.pos.z);
  if (!got.length) return toast(`🥘 ${where}: just sand and pebbles this time. ${hits < 3 ? "Tap when the needle is in the green for better luck!" : "Keep at it, partner!"}`);
  if (got.some(g => g !== "pyrite")) SFX.coin();
  toast(`🥘 ${where}: you found ${got.join(" and ")}${gold ? ` (+${gold} gold)` : ""}! ${fact || ""}`); }
function finishPan() {
  const p = PAN; PAN = null; $("pan").style.display = "none";
  const s = G.panSpots[spotKey()] || { n: 0, t: Date.now() }; s.n++; s.t = Date.now(); G.panSpots[spotKey()] = s;
  if (p.hits === 0) { toast("🥘 Whoops! You sloshed everything out of the pan. Tap when the needle is in the green zone!"); return; }
  giveFinds(p.reg, p.hits, (G.perks.pan || 1) >= 3 ? 2 : 1, `${p.hits}/4 swirls`); jobEvent("pan", p); G.saveDirty = true; }
function drawPan(msg) {
  if (!PAN) return; const n = panNeedle();
  $("pan").innerHTML = `<div>🥘 Swirl ${PAN.swirl + 1}/4 · tap in the <b style="color:#7ddc6a">green</b>!</div>
    <div class="panbar"><div class="panzone" style="left:${PAN.zone[0] * 100}%;width:${(PAN.zone[1] - PAN.zone[0]) * 100}%"></div><div class="panneedle" style="left:${n * 100}%"></div></div>
    <div class="small">${msg || "Good swirls = more gold"} ${"⭐".repeat(PAN.hits)}</div>`; }
function updatePan(dt) {
  if (!PAN) return;
  if (heldItem() !== "pan" || G.uiOpen || P.riding || Math.hypot(P.pos.x - PAN.x, P.pos.z - PAN.z) > 2.5) { PAN = null; $("pan").style.display = "none"; tip("🥘 You stopped panning."); return; }
  PAN.t += dt; const n = panNeedle(), nd = document.querySelector("#pan .panneedle"); if (nd) nd.style.left = `${n * 100}%`; }

// ---------- Alder Gulch sluice boxes (Virginia City): wash a whole bucket at once ----------
function useSluice(h) {
  const t = TOWNS.find(t => t.key === "virginia"); if (!(h.b === B.PLANKS && h.x >= t.cx + 10 && h.x <= t.cx + 30 && h.z >= t.cz + 18 && h.z <= t.cz + 23 && h.y <= t.L + 2)) return false;
  const wait = Math.ceil((G.sluiceT - Date.now()) / 1000);
  if (wait > 0) { toast(`🪵 The sluice box is still filling with fresh gravel. Come back in about ${Math.ceil(wait / 60)} min.`); return true; }
  G.sluiceT = Date.now() + 5 * 60 * 1000; SFX.splash(); burst(h.x + 0.5, h.y + 1, h.z + 0.5, [140, 180, 220], 20, 2);
  toast("🪵 You shovel a whole bucket of gravel through the sluice! Water washes the light sand away; heavy gold catches on the riffles…");
  setTimeout(() => giveFinds("mt", 3, 3, "Sluice box"), 1500); return true; }
