"use strict";
// 11j-bounty.js — Most Wanted bounty hunting: click a WANTED poster (outside the Sheriff's offices), pick one of three
// rotating outlaws, ride (or glide) to their camp by a scenic landmark, then pop hats or rope the gang.
// The showdown reuses the trap-shop brawl (11f-shops.js) as the "bounty" trap, placed at the camp.
// Ranks climb with bounties caught: Tenderfoot → Deputy → Frontier Ranger → Legend of the West (bigger payouts).
G.bounty = { n: 0, best: 0, active: null };
const MOST_WANTED = [ // name, outfit look (OUTLAW_LOOK), base reward, cronies, what they did (all cartoon crimes)
  ["Rattlesnake Rick", 0, 20, 1, "for swiping the stagecoach's pies"], ["Canyon Clara", 2, 25, 2, "for painting moustaches on every WANTED poster"],
  ["Two-Bit Tex", 1, 18, 1, "for selling 'gold' that was really painted rocks"], ["Mesquite Molly", 2, 22, 1, "for stealing the church bell's clapper"],
  ["Buzzard Bill", 0, 24, 2, "for letting all the cattle out of the corral"], ["Tumbleweed Tom", 1, 20, 1, "for rustling the mayor's prize goat"],
  ["Cactus Jack", 0, 26, 2, "for robbing the Gold Express... of its whistle"], ["Dusty Delilah", 2, 28, 2, "for dynamiting the Baron's outhouse"],
  ["Gravel-Gulch Gus", 1, 30, 2, "for jumping a dozen miners' claims"],
];
const BOUNTY_SITES = () => [
  { name: "the Monument buttes", x: LM.monument.cx, z: LM.monument.cz }, { name: "Tent Rocks", x: LM.tent.cx, z: LM.tent.cz },
  { name: "the striped cliffs", x: LM.ghost.cx, z: LM.ghost.cz - 20 }, { name: "Chimney Rock", x: LM.chimney.cx, z: LM.chimney.cz },
  { name: "the Dragoon Mountains", x: LM.dragoon.cx, z: LM.dragoon.cz }, { name: "the geyser basin", x: LM.yellow.cx, z: LM.yellow.cz },
  { name: "Hell Creek badlands", x: LM.hell.cx, z: LM.hell.cz }];
const RANKS = [[0, "Tenderfoot", 1, "🌱"], [3, "Deputy", 1.25, "⭐"], [8, "Frontier Ranger", 1.5, "🎖️"], [15, "Legend of the West", 2, "🏆"]];
function bountyRank(n = G.bounty.n) { let r = RANKS[0]; for (const k of RANKS) if (n >= k[0]) r = k; return r; }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// ---------- finding a flat, dry camp spot near a landmark ----------
function findCamp(site, seed) {
  const R = rng(seed);
  for (let i = 0; i < 60; i++) { const a = R() * 6.283, r = 22 + R() * 22, x = Math.round(site.x + Math.cos(a) * r), z = Math.round(site.z + Math.sin(a) * r);
    if (x < 20 || z < 20 || x > WX - 20 || z > WZ - 20 || nearTown(x, z, 20) || Math.hypot(x - HIDEOUT.x, z - HIDEOUT.z) < 25) continue;
    let lo = 999, hi = -999, wet = false;
    for (let dx = -8; dx <= 8; dx += 4) for (let dz = -8; dz <= 8; dz += 4) { const t = terrain(x + dx, z + dz); lo = Math.min(lo, t.h); hi = Math.max(hi, t.h); if (t.wl) wet = true; }
    if (!wet && hi - lo <= 2) return { x: x + 0.5, z: z + 0.5 }; }
  return { x: site.x + 30.5, z: site.z + 0.5 }; }
function bountyOffers() { const sites = BOUNTY_SITES(), n = G.bounty.n, mult = bountyRank()[2];
  return [0, 1, 2].map(k => { const i = (n * 2 + k * 3) % MOST_WANTED.length, s = (n + k * 2 + 1) % sites.length, w = MOST_WANTED[i];
    return { i, s, name: w[0], reward: Math.round(w[2] * mult), crew: w[3], crime: w[4], where: sites[s].name }; }); }

// ---------- the poster ----------
function openBountyBoard() {
  const B_ = G.bounty, r = bountyRank(), nx = RANKS.find(k => k[0] > B_.n);
  let h = `<h3>📜 MOST WANTED</h3><p>${r[3]} Rank: <b>${r[1]}</b> · ${B_.n} caught${B_.best ? ` · fastest ${mmss(B_.best)}` : ""}${nx ? ` · ${nx[0] - B_.n} more for <b>${nx[1]}</b> (rewards ×${nx[2]})` : " · the top rank!"}</p>`;
  if (B_.active) { const a = B_.active;
    h += `<div class="row">🤠 <b>${a.name}</b> is camped near <b>${a.where}</b>. Reward: <b>${a.reward} gold</b>. Look for 🎯 on your map (M). Time so far: ${mmss(a.time)}.</div>
      <p class="small">Pop their hats with the pop-revolver or bonk them dizzy and rope them. The boss needs a hat-shot and then a second shot (or the lasso).</p>
      <button data-act="drop">Give up this bounty</button>`; }
  else { h += `<p class="small">Pick an outlaw. Their camp shows up on your map as 🎯. Ride there, or glide in!</p>`;
    for (const [k, o] of bountyOffers().entries()) h += `<div class="row">🤠 <b>${o.name}</b> <span class="small">wanted ${o.crime}. Seen near ${o.where} with ${o.crew} cron${o.crew > 1 ? "ies" : "y"}.</span> <button data-act="take" data-k="${k}">${o.reward} gold</button></div>`; }
  h += `<button class="close" data-act="close">Close (Esc)</button>`;
  openPanel(h, (act, k) => { if (act === "close") return closePanel();
    if (act === "take") takeBounty(+k); if (act === "drop") { G.bounty.active = null; dropCamp(); toast("📜 You tore down the poster. Maybe another day."); G.saveDirty = true; } openBountyBoard(); }); }
function takeBounty(k) {
  const o = bountyOffers()[k]; if (!o || G.bounty.active) return; const site = BOUNTY_SITES()[o.s], c = findCamp(site, 4400 + G.bounty.n * 31 + k);
  G.bounty.active = { i: o.i, name: o.name, reward: o.reward, crew: o.crew, where: o.where, x: c.x, z: c.z, time: 0 }; dropCamp();
  delete SHOP_CD.bounty; delete SHOP_WARNED.bounty; SFX.coin(); G.saveDirty = true;
  const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z), dir = compassDir(c.x - P.pos.x, c.z - P.pos.z);
  toast(`🤠 You took the bounty on ${o.name}! Their camp is near ${o.where}, about ${Math.round(d)} steps ${dir}. Look for 🎯 on the map.`); }
function compassDir(dx, dz) { const a = Math.atan2(dx, -dz) * 180 / Math.PI, i = Math.round(((a + 360) % 360) / 45) % 8; return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][i]; }
function bountyMarks() { const a = G.bounty.active; return a ? [{ x: a.x, z: a.z, icon: "🎯", name: a.name }] : []; }

// ---------- the camp: a campfire, bedrolls and a little tent (meshes, built when you get close) ----------
let CAMP = null;
function dropCamp() { if (CAMP) { G.scene.remove(CAMP.g); CAMP.g.traverse(o => o.geometry && o.geometry.dispose()); CAMP = null; } }
function buildCamp(a) { const g = new THREE.Group(), y = surfaceY(Math.floor(a.x), Math.floor(a.z));
  for (const r of [0, 1.1, 2.2]) { const l = boxMesh(0.9, 0.16, 0.16, 0x5a3a20, 0, 0.1, 0); l.rotation.y = r; g.add(l); }
  const flames = []; for (const [c, s, yy] of [[0xff7a1a, 0.45, 0.35], [0xffc040, 0.3, 0.5], [0xfff0a0, 0.16, 0.62]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(s, s * 1.4, s), new THREE.MeshBasicMaterial({ color: c })); f.position.y = yy; g.add(f); flames.push(f); }
  for (const [x, z, r, c] of [[2.2, 0.6, 0.3, 0x7a2a2a], [-2.1, 1.0, -0.4, 0x2a4a6a], [0.4, -2.3, 1.4, 0x6a5a2a]]) { const b = boxMesh(1.7, 0.18, 0.8, c, x, 0.09, z); b.rotation.y = r; g.add(b); }
  const tent = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.2, 4), new THREE.MeshLambertMaterial({ color: 0xe0d4b4 })); tent.position.set(-3.4, 1.1, -2.4); tent.rotation.y = 0.785; g.add(tent);
  g.add(boxMesh(0.5, 0.5, 0.5, 0x8a5a2a, 3.2, 0.25, -1.6)); g.add(boxMesh(0.12, 0.7, 0.12, 0x6b4423, 2.6, 0.35, -2.6));  // a crate and a stake
  g.position.set(a.x, y, a.z); G.scene.add(g); return { g, flames, a }; }
function updateBounty(dt) {
  const a = G.bounty.active; if (!a || !G.worldReady) { if (CAMP && !a) dropCamp(); return; }
  a.time += dt; const d = Math.hypot(a.x - P.pos.x, a.z - P.pos.z);
  if (!CAMP && d < 120 && chunks.has(ck(Math.floor(a.x / CH), Math.floor(a.z / CH)))) CAMP = buildCamp(a);
  else if (CAMP && d > 160) dropCamp();
  if (CAMP) { CAMP.flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(G.clock * (9 + i * 3) + i) * 0.25; f.rotation.y += dt * (1 + i); });
    if (Math.random() < dt * 3) burst(a.x, CAMP.g.position.y + 0.9, a.z, [90, 90, 96], 1, 0.3, 1.5); } }
function bountySite() { const a = G.bounty.active; if (!a) return null; return { key: "bounty", cx: a.x, cz: a.z, L: surfaceY(Math.floor(a.x), Math.floor(a.z)) - 1 }; }

// ---------- the showdown: one more "trap" for the shop-trap system ----------
TRAPS.bounty = { raid: true, type: "brawl", leash: 45,
  get shop() { return G.bounty.active ? G.bounty.active.name + "'s camp" : "camp"; },
  get reward() { return G.bounty.active ? G.bounty.active.reward : 0; },
  ready: () => !!(G.bounty.active && CAMP),
  box: t => [t.cx - 11, t.cz - 11, t.cx + 11, t.cz + 11], door: t => [t.cx, t.cz],
  get warn() { return G.bounty.active ? `🤠 Fresh hoofprints and campfire smoke... ${G.bounty.active.name}'s camp is just ahead!` : ""; },
  foes: t => { const a = G.bounty.active, w = MOST_WANTED[a.i], out = [[a.name, w[1], t.cx + 1.5, t.cz + 1.5]];
    const crony = ["Snake-Eye Sam", "Lefty Lou", "Muddy Mike", "Patches Pete"];
    for (let k = 0; k < a.crew; k++) out.push([crony[(a.i + k) % crony.length], (w[1] + 1 + k) % 3, t.cx - 2 + k * 4, t.cz - 2]); return out; },
  get thanks() { const a = G.bounty.active; return a ? `🎉 You brought in ${a.name}! The sheriff pays the ${a.reward} gold bounty.` : "🎉 Bounty collected!"; } };
function bountyWon() { const a = G.bounty.active; if (!a) return; const before = bountyRank();
  G.bounty.n++; const fast = !G.bounty.best || a.time < G.bounty.best; if (fast) G.bounty.best = a.time; G.bounty.active = null; SHOP_CD.bounty = 0; G.saveDirty = true;
  const r = bountyRank(); setTimeout(() => { toast(`⏱ Caught in ${mmss(a.time)}${fast ? " ⭐ your fastest yet!" : ""} · ${G.bounty.n} bounties caught.`);
    if (r !== before) { SFX.fanfare(); setTimeout(() => toast(`${r[3]} NEW RANK: ${r[1].toUpperCase()}! Bounty rewards are now ×${r[2]}.`), 2500); } }, 2600);
  setTimeout(dropCamp, 4500); }

// ---------- Self-test ----------
function bountySelfTest() {
  G.bounty = { n: 0, best: 0, active: null }; const offers = bountyOffers(); if (offers.length !== 3) throw new Error("offers");
  takeBounty(0); const a = G.bounty.active; if (!a) throw new Error("take");
  if (P.riding) dismount(); P.pos.set(a.x + 20, terrain(Math.floor(a.x + 20), Math.floor(a.z)).h + 1, a.z); streamChunks(P.pos.x, P.pos.z, 3000); updateBounty(0.1); if (!CAMP) throw new Error("camp");
  P.pos.set(a.x + 5, surfaceY(Math.floor(a.x + 5), Math.floor(a.z)), a.z); updateShops(0.1); if (!SHOP || SHOP.key !== "bounty" || SHOP.foes.length !== 1 + a.crew) throw new Error("showdown " + (SHOP && SHOP.key));
  const boss = SHOP.foes[0]; shopPop(boss); const dz = boss.state === "dizzy"; shopPop(boss); const gave = boss.state === "gaveup";
  for (const e of SHOP.foes.slice(1)) shopPop(e); const gold0 = G.gold; for (let i = 0; i < 40; i++) updateShops(0.1);
  if (!dz || !gave || G.bounty.n !== 1 || G.bounty.active || G.gold <= gold0) throw new Error([dz, gave, G.bounty.n, !!G.bounty.active, G.gold - gold0].join());
  for (let i = 0; i < 50; i++) updateShops(0.1); return { site: a.where, crew: a.crew, rank: bountyRank()[1], gold: G.gold - gold0 }; }
