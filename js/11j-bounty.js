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
  { name: "the Dragoon Mountains", x: LM.dragoon.cx, z: LM.dragoon.cz }, { name: "the geyser basin", x: LM.yellow.cx, z: LM.yellow.cz }];                                       // (not Hell Creek: its badlands are all gullies, no flat spot for a camp)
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
// three gang tiers: ⭐ a quick warm-up, ⭐⭐ a dynamite lobber and a boss who dodges, ⭐⭐⭐ a big gang with fast brawlers and a shielded boss
const TIERS = [null,
  { stars: "⭐", label: "Easy", mult: 1, loot: "" },
  { stars: "⭐⭐", label: "Medium", mult: 1.5, loot: " + a gem" },
  { stars: "⭐⭐⭐", label: "Hard", mult: 2.4, loot: " + a sapphire, TNT & smoke bombs" },
  { stars: "⭐⭐⭐⭐", label: "Infamous", mult: 0, loot: " + rare gems" }];                               // after the story: the Baron's toughest leftover crews
// ⭐⭐⭐⭐ infamous gangs are rolled fresh every time: a squad mix + 1–2 boss traits (shown on the poster)
const SQUADS = [["bruiser", "bruiser", "lobber", "lobber"], ["rider", "rider", "sharp", "sharp"], ["fast", "fast", "fast", "lobber"],
  ["rider", "bruiser", "bruiser", "lobber", "sharp"], ["bruiser", "fast", "fast", "sharp", "lobber"], ["rider", "fast", "lobber", "lobber", "sharp"]];
const ROLE_ICON = { bruiser: "🛡️", fast: "👊", lobber: "🧨", sharp: "✨", rider: "🐎" };
const TRAITS = { smoke: "💨 Smoke-Dodger", quick: "⚡ Quick-Step", mounted: "🐎 Mounted", bomber: "🧨 Mad Bomber" };
function rollInfamous(n) { const R = rng(9100 + n * 17), squad = SQUADS[Math.floor(R() * SQUADS.length)].slice(), keys = Object.keys(TRAITS);
  const t1 = keys[Math.floor(R() * keys.length)], traits = [t1]; if (R() < 0.5) { const t2 = keys.filter(k => k !== t1)[Math.floor(R() * 3)]; traits.push(t2); }
  return { squad, traits, site: Math.floor(R() * 99) }; }
function bountyOffers() { const sites = BOUNTY_SITES(), n = G.bounty.n, mult = bountyRank()[2];
  return (G.act4.marshal ? [0, 1, 2, 3] : [0, 1, 2]).map(k => { const i = (n * 2 + k * 3 + Math.floor(k / 3)) % MOST_WANTED.length,  /* the 4th slot never repeats the 1st */ s = (n + k * 2 + 1) % sites.length, w = MOST_WANTED[i], tier = k + 1;
    const reward = tier === 4 ? Math.round((85 + (w[2] - 18) * 1.25) * mult) : Math.round(w[2] * TIERS[tier].mult * mult);
    const roll = tier === 4 ? rollInfamous(n) : null, si = roll ? roll.site % sites.length : s;
    return { i, s: si, tier, name: w[0], reward, squad: roll && roll.squad, traits: roll && roll.traits, crew: roll ? roll.squad.length : [0, w[3], 3, 4][tier], crime: tier === 4 ? "for leading what's left of Baron Ironjaw's gang" : w[4], where: sites[si].name }; }); }

// ---------- the poster ----------
function openBountyBoard() {
  const B_ = G.bounty, r = bountyRank(), nx = RANKS.find(k => k[0] > B_.n);
  let h = `<h3>📜 MOST WANTED</h3><p>${r[3]} Rank: <b>${r[1]}</b> · ${B_.n} caught${B_.best ? ` · fastest ${mmss(B_.best)}` : ""}${nx ? ` · ${nx[0] - B_.n} more for <b>${nx[1]}</b> (rewards ×${nx[2]})` : " · the top rank!"}</p>`;
  if (B_.active) { const a = B_.active;
    h += `<div class="row">🤠 <b>${a.name}</b> is camped near <b>${a.where}</b>. Reward: <b>${a.reward} gold</b>. Look for 🎯 on your map (M). Time so far: ${mmss(a.time)}.</div>
      <p class="small">Pop their hats with the six-shooter or bonk them dizzy and rope them. The boss needs a hat-shot and then a second shot (or the lasso).</p>
      <button data-act="drop">Give up this bounty</button>`; }
  else { h += `<p class="small">Pick an outlaw. Their camp shows up on your map as 🎯. Ride there, or glide in!</p>`;
    const what = ["", "A quick warm-up: the boss needs 2 hat-shots.", "A dynamite lobber stays back (dodge the red ring!), and the boss dodges shots: use Dead Eye (X), smoke, or hit him right after he swings. 3 hits.", "A big gang: fast brawlers, a dynamite lobber, a sharpshooter (sidestep when he glints!) and a dodging boss who needs a moment between hits. 3 hits.",
      ""];
    for (const [k, o] of bountyOffers().entries()) h += `<div class="row">${TIERS[o.tier].stars} <b>${TIERS[o.tier].label}: ${o.name}</b> <span class="small">wanted ${o.crime}. Seen near ${o.where} with ${o.crew} cron${o.crew > 1 ? "ies" : "y"}. ${o.squad ? `Gang: ${o.squad.map(r => ROLE_ICON[r]).join("")} · Boss: ${o.traits.map(t => TRAITS[t]).join(" + ")} · 4 hits. (🛡️ iron hat: bonk + rope, 🧨 dodge the ring, ✨ sidestep the glint)` : what[o.tier]}</span> <button data-act="take" data-k="${k}">${o.reward} gold${TIERS[o.tier].loot}</button></div>`; }
  h += `<button class="close" data-act="close">Close (Esc)</button>`;
  openPanel(h, (act, k) => { if (act === "close") return closePanel();
    if (act === "take") takeBounty(+k); if (act === "drop") { G.bounty.active = null; dropCamp(); toast("📜 You tore down the poster. Maybe another day."); G.saveDirty = true; } openBountyBoard(); }); }
function takeBounty(k) {
  const o = bountyOffers()[k]; if (!o || G.bounty.active) return; const site = BOUNTY_SITES()[o.s], c = findCamp(site, 4400 + G.bounty.n * 31 + k);
  G.bounty.active = { i: o.i, tier: o.tier, squad: o.squad, traits: o.traits, name: o.name, reward: o.reward, crew: o.crew, where: o.where, x: c.x, z: c.z, time: 0 }; dropCamp();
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
  const a = G.bounty.active; if (!a || !G.worldReady) { if (CAMP && !a) dropCamp(); if (BSHOTS.length && (!SHOP || SHOP.key !== "bounty")) clearBShots(); return; }
  a.time += dt; updateBShots(worldDt(dt)); bossTraitsTick(worldDt(dt)); const d = Math.hypot(a.x - P.pos.x, a.z - P.pos.z);
  if (!CAMP && d < 120 && chunks.has(ck(Math.floor(a.x / CH), Math.floor(a.z / CH))) && settleCamp(a)) CAMP = buildCamp(a);
  else if (CAMP && d > 160) dropCamp();
  if (CAMP) { CAMP.flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(G.clock * (9 + i * 3) + i) * 0.25; f.rotation.y += dt * (1 + i); });
    if (Math.random() < dt * 3) burst(a.x, CAMP.g.position.y + 0.9, a.z, [90, 90, 96], 1, 0.3, 1.5); } }
// the real ground has rocks, buttes and badlands the base terrain doesn't know about: once it's loaded, make sure the camp sits on flat ground
function flatAt(x, z) { let lo = 999, hi = -999; // → null (not loaded yet), or how bumpy the ground is (99 = water)
  for (let dx = -8; dx <= 8; dx += 2) for (let dz = -8; dz <= 8; dz += 2) { const X = Math.floor(x + dx), Z = Math.floor(z + dz); if (!chunks.has(ck(Math.floor(X / CH), Math.floor(Z / CH)))) return null;
    const y = surfaceY(X, Z); if (liquidAt(X + 0.5, y - 0.5, Z + 0.5)) return 99; lo = Math.min(lo, y); hi = Math.max(hi, y); }
  return hi - lo; }
function settleCamp(a) { if (a.ok) return true; let best = null;
  ring: for (let r = 0; r <= 30; r += 3) for (let k = 0; k < Math.max(1, r * 2); k++) { const ang = k / Math.max(1, r * 2) * 6.283, x = a.x + Math.cos(ang) * r, z = a.z + Math.sin(ang) * r, f = flatAt(x, z);
    if (f === null) continue;                                                                           // not loaded yet: skip
    if (!best || f < best.f) best = { f, x, z }; if (f <= 2) break ring; }
  if (!best) return false; a.x = Math.floor(best.x) + 0.5; a.z = Math.floor(best.z) + 0.5; a.ok = true; return true; }
function bountySite() { const a = G.bounty.active; if (!a) return null; return { key: "bounty", cx: a.x, cz: a.z, L: surfaceY(Math.floor(a.x), Math.floor(a.z)) - 1 }; }

// ---------- the showdown: one more "trap" for the shop-trap system ----------
TRAPS.bounty = { raid: true, type: "brawl", leash: 45,
  get shop() { return G.bounty.active ? G.bounty.active.name + "'s camp" : "camp"; },
  get reward() { return G.bounty.active ? G.bounty.active.reward : 0; },
  ready: () => !!(G.bounty.active && CAMP),
  box: t => [t.cx - 11, t.cz - 11, t.cx + 11, t.cz + 11], door: t => [t.cx, t.cz],
  get warn() { return G.bounty.active ? `🤠 Fresh hoofprints and campfire smoke... ${G.bounty.active.name}'s camp is just ahead!` : ""; },
  foes: t => { const a = G.bounty.active, w = MOST_WANTED[a.i], out = [[a.name, 4, t.cx + 1.5, t.cz + 1.5]];
    const crony = ["Snake-Eye Sam", "Lefty Lou", "Muddy Mike", "Patches Pete"];
    const tier = a.tier || 1, throwers = tier === 2 ? 1 : tier >= 3 ? 2 : 0;
    if (a.squad) { a.squad.forEach((r, k) => { const far = r === "lobber" || r === "sharp", ang = k * 1.3 + 0.4;
        out.push([crony[(a.i + k) % crony.length] + (r === "sharp" ? " the Sharpshooter" : r === "lobber" ? " (dynamite)" : ""), { bruiser: 5, lobber: 3, sharp: 6, rider: 1 }[r] ?? (k % 3), t.cx + Math.cos(ang) * (far ? 8 : 3), t.cz + Math.sin(ang) * (far ? 8 : 3)]); }); return out; }
    for (let k = 0; k < a.crew; k++) { const far = k >= a.crew - throwers, ang = k * 2.1;              // throwers start at the edge of camp
      const sharp = far && tier >= 3 && k === a.crew - 1;                                                   // hard gangs: the last one is a sharpshooter
      out.push([crony[(a.i + k) % crony.length] + (sharp ? " the Sharpshooter" : far ? " (dynamite)" : ""), sharp ? 6 : far ? 3 : tier >= 2 ? 5 : (w[1] + 1 + k) % 3, t.cx + (far ? Math.cos(ang) * 8 : -2 + k * 3), t.cz + (far ? Math.sin(ang) * 8 : -2)]); } return out; },
  get thanks() { const a = G.bounty.active; return a ? `🎉 You brought in ${a.name}! The sheriff pays the ${a.reward} gold bounty.` : "🎉 Bounty collected!"; } };
// ---------- tough gangs: hit counts, dodging bosses, shields between hits, dynamite lobbers and sharpshooters ----------
function bountySetup(S) { const a = G.bounty.active, tier = (a && a.tier) || 1, n = S.foes.length, throwers = tier === 2 ? 1 : tier >= 3 ? 2 : 0;
  if (a && a.squad) return infamousSetup(S, a);
  S.foes.forEach((e, k) => { if (k === 0) { e.boss = true; e.need = tier === 1 ? 2 : tier === 4 ? 4 : 3; e.dodgy = tier >= 2; e.shieldT = tier >= 3 ? 1.5 : 0.6; e.fast = tier >= 3; e.smoky = tier === 4; return; }
    if (k >= n - throwers) { e.role = "thrower"; e.sharp = tier >= 3 && k === n - 1; e.need = 1; e.t = 1.5 + k * 0.7; e.state = "approach"; return; }
    if (tier === 4 && k === 1) return mountRider(e, S.town);
    e.need = tier === 1 ? 1 : 2; e.fast = tier >= 3; e.shieldT = 0.6; if (tier >= 2) tinHat(e); });
  const bm = S.foes[0]; bm.mesh.g.scale.setScalar(1.15); bm.h = 2.1; const ub = bm.mesh.g.userData;                                  // the boss: taller, with a red-and-gold poncho
  if (ub.body) { ub.body.add(boxMesh(0.66, 0.36, 0.5, 0xc0282a, 0, 0.5, 0)); ub.body.add(boxMesh(0.68, 0.07, 0.52, 0xe0b040, 0, 0.42, 0)); }
  const boss = S.foes[0]; if (tier === 4) { say(boss, "The Baron's gone, but HIS gang ain't! Ride 'em down, boys!", 3); toast("⭐⭐⭐⭐ The Baron's last gang! Pop the rider's hat to knock him off his horse. The boss vanishes in smoke when hit: 4 hits to bring him in!"); return; }
  say(boss, tier === 3 ? "You'll never catch me, lawman! Get 'em, boys!" : tier === 2 ? "Think you can outdraw ME?" : "Uh-oh... it's the Canyon Mask!", 2.5);
  if (tier >= 2) toast(`${TIERS[tier].stars} ${boss.sp.name}'s gang! The boss dodges normal shots: catch him in Dead Eye (X), a smoke bomb, or right after he swings. Dodge the dynamite rings!`); }
function addPoncho(e) { const ub = e.mesh.g.userData; e.mesh.g.scale.setScalar(1.15); e.h = 2.1; if (ub.body) { ub.body.add(boxMesh(0.66, 0.36, 0.5, 0xc0282a, 0, 0.5, 0)); ub.body.add(boxMesh(0.68, 0.07, 0.52, 0xe0b040, 0, 0.42, 0)); } }
function infamousSetup(S, a) { const boss = S.foes[0], tr = a.traits;
  S.foes.slice(1).forEach((e, k) => { const r = a.squad[k]; e.look = { bruiser: 5, lobber: 3, sharp: 6, rider: 1 }[r] ?? (k % 3); e.shieldT = 0.6;
    if (r === "lobber" || r === "sharp") { e.role = "thrower"; e.sharp = r === "sharp"; e.need = 1; e.t = 1.5 + k * 0.8; e.state = "approach"; }
    else if (r === "rider") mountRider(e, S.town);
    else { e.need = 2; e.fast = true; if (r === "bruiser") tinHat(e); } });
  boss.boss = true; boss.need = 4; boss.shieldT = 1.5; boss.fast = true; boss.look = 4; boss.dodgy = tr.includes("quick"); boss.smoky = tr.includes("smoke"); boss.bomber = tr.includes("bomber"); boss.bombT = 3;
  if (tr.includes("mounted")) mountRider(boss, S.town); else addPoncho(boss);
  say(boss, "The Baron's gone, but HIS gang ain't! Ride 'em down, boys!", 3);
  toast(`⭐⭐⭐⭐ The Baron's last gang: ${a.squad.map(r => ROLE_ICON[r]).join("")}. The boss is a ${tr.map(t => TRAITS[t]).join(" + ")}: 4 hits to bring him in!`); }
// ⭐⭐⭐⭐ Mad Bomber bosses lob two sticks at once
function bossTraitsTick(dt) { if (!SHOP || SHOP.key !== "bounty" || SHOP.phase === "won") return; const b = SHOP.foes[0];
  if (!b || !b.bomber || outlawDone(b) || b.role === "rider" || b.state === "dizzy" || inSmoke(b.pos.x, b.pos.y + 1, b.pos.z)) return;
  if ((b.bombT -= dt) <= 0 && Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z) > 3.5) { b.bombT = 5 + Math.random() * 2; lobDynamite(b, 0, 0); lobDynamite(b, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6); say(b, "Two for the price of one!", 1.4); } }
// a tin-hat bruiser: a big shiny iron pot on his head. Shots CLANG off it unless you're in Dead Eye or he's in smoke
function tinHat(e) { e.tin = true; const head = e.mesh.g.userData.head; if (!head) return;
  e.pot = new THREE.Group(); e.pot.add(cylMesh(0.3, 0.34, 0xc8ccd4, 10, 0, 0.66, 0), cylMesh(0.36, 0.05, 0xa8acb4, 10, 0, 0.5, 0), boxMesh(0.06, 0.06, 0.5, 0x8a8e96, 0, 0.86, 0));
  e.pot.position.y = 0.05; head.add(e.pot); }
function bountyLabel(e, it) { if (!SHOP || SHOP.key !== "bounty" || outlawDone(e)) return "";
  if (e.role === "rider") return e.boss ? "👑🐎 Boss on horseback: pop his hat to knock him off!" : "🐎 Rider: pop his hat to knock him off!";
  if (e.role === "thrower") return e.sharp ? "✨ Sharpshooter: pop his hat! Sidestep when he glints" : "🧨 Dynamite lobber: pop his hat!";
  if (e.tin) return e.state === "dizzy" ? "🪢 Dizzy! Rope him now!" : "🛡️ Iron hat: bonk or smoke, then rope!";
  if (e.boss) { const l = (e.need || 1) - (e.hits || 0); return `👑 Boss: ${l} hit${l === 1 ? "" : "s"} left${e.dodgy ? " (Dead Eye or smoke!)" : ""}`; }
  return ""; }
function bountyPop(e) {
  if (G.clock < (e.immuneT || 0)) { say(e, "Ha! Not so fast!", 0.8); tone("triangle", 500, 700, 0.08, 0.03); return true; }
  const smoke = inSmoke(e.pos.x, e.pos.y + 1, e.pos.z) || inSmoke(P.pos.x, P.pos.y + 1, P.pos.z);
  if (e.dodgy && !G.deadEyeOn && !smoke && e.state !== "recover" && e.state !== "dizzy") { dodgeShot(e); return true; }
  if (e.tin && e.pot && e.pot.visible && !G.deadEyeOn && !smoke) { tone("square", 1900, 1750, 0.12, 0.06); tone("sine", 3100, 2900, 0.2, 0.04); burst(e.pos.x, e.pos.y + 2.4, e.pos.z, [255, 255, 255], 10, 2.5, 1.2); say(e, "Ha! Iron hat!", 1);
    if (!G.tinTold) { G.tinTold = true; tip("🛡️ CLANG! Shots bounce off an iron hat. Bonk him dizzy (or use smoke), then rope him. Dead Eye can crack the pot too!"); } return true; }
  if (e.tin && e.pot && e.pot.visible) { e.pot.visible = false; tossHat(e.pos.x, e.pos.y + 2.4, e.pos.z, 0xc8ccd4); }      // Dead Eye (or smoke): the pot goes flying
  bountyHit(e); return true; }
function bountyHit(e) { e.hits = (e.hits || 0) + 1;
  if (e.role === "rider") return dismountRider(e);
  if (!e.hatless) popHat(e); else { tone("sine", 2700, 2450, 0.2, 0.06); burst(e.pos.x, e.pos.y + 1.8, e.pos.z, [255, 226, 90], 10, 2, 1); }
  if (e.hits >= (e.need || 1)) { giveUp(e); return; }
  dizzy(e, e.boss ? 2.2 : 2.6); e.immuneT = G.clock + (e.shieldT || 0.6);
  const left = e.need - e.hits; say(e, e.boss ? (left > 1 ? "Ow! You'll pay for that hat!" : "One more and I'm done for...") : "Ow! My HAT!", 1.4);
  if (e.boss) rodeoFlash(`🎯 HIT! ${left} more`);
  if (e.smoky) smokeBlink(e); }
// the infamous boss drops a smoke bomb and pops up somewhere else in camp
function smokeBlink(e) { const S = SHOP, t = S.town, x0 = e.pos.x, z0 = e.pos.z;
  const puffs = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ color: 0x9a96a0, transparent: true, opacity: 0.6, depthWrite: false }));
    m.userData.o = [(Math.random() - 0.5) * 3.4, Math.random() * 2.2, (Math.random() - 0.5) * 3.4]; G.scene.add(m); puffs.push(m); }
  SMOKES.push({ x: x0, y: e.pos.y - 1, z: z0, t: 4, puffs }); noiseBurst(0.5, 0.12, 500);
  for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, r = 5 + Math.random() * 3, x = t.cx + Math.cos(a) * r, z = t.cz + Math.sin(a) * r, y = surfaceY(Math.floor(x), Math.floor(z));
    if (Math.abs(y - e.pos.y) <= 2 && Math.hypot(x - x0, z - z0) > 4) { e.pos.set(x, y, z); e.mesh.g.position.copy(e.pos); break; } }
  e.state = "approach"; e.t = 0; say(e, "Catch me if you can!", 1.4); }
// ⭐⭐⭐⭐ the rider: circles the camp, now and then charges at you. A hat-shot knocks him off his horse.
function mountRider(e, t) { G.scene.remove(e.mesh.g); const m = riderMesh(outfit(OUTLAW_LOOK[e.look ?? 1], 4242), e.boss ? 0 : 3); e.mesh.g = m.g; e.rm = m; G.scene.add(m.g);
  e.role = "rider"; if (!e.boss) e.need = 2; e.hw = 0.55; e.h = 2.8; e.ang = Math.random() * 6.283; e.chargeT = 4; e.state = "circle"; e.bubbleY = 3.4; }
function riderTick(e, dt, dist) { const t = SHOP.town; let tx, tz, sp;
  if (e.state === "charge") { tx = P.pos.x; tz = P.pos.z; sp = 9; e.t -= dt; if (dist < 1.6 && !e.hitP) { e.hitP = true; hurtPlayer(1, e, "Whoa! The rider's horse bumped you over!"); } if (e.t <= 0) { e.state = "circle"; e.chargeT = 5 + Math.random() * 3; } }
  else { e.ang += dt * 0.6; tx = t.cx + Math.cos(e.ang) * 9; tz = t.cz + Math.sin(e.ang) * 9; sp = 6; if ((e.chargeT -= dt) <= 0 && dist < 16) { e.state = "charge"; e.t = 1.6; e.hitP = false; say(e, "Yee-haw! Outta my way!", 1.2); SFX.neigh(); } }
  const dx = tx - e.pos.x, dz = tz - e.pos.z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, sp * dt); e.pos.x += dx / d * step; e.pos.z += dz / d * step;
  e.pos.y = surfaceY(Math.floor(e.pos.x), Math.floor(e.pos.z)); if (d > 0.3) e.yaw = Math.atan2(-dx, -dz); e.mesh.g.position.copy(e.pos); // no flip-flop when he reaches you e.mesh.g.rotation.y = e.yaw;
  if (e.rm.horse && e.rm.horse.knees) { horseGait(e, e.rm.horse, sp, dt); e.rm.horse.g.position.y = e.gaitBob || 0; } }
function dismountRider(e) { const x = e.pos.x, y = e.pos.y, z = e.pos.z, look = OUTLAW_LOOK[e.look ?? 1]; tossHat(x, y + 3, z, look.hat); SFX.twang(); SFX.neigh();
  burst(x, y + 1, z, [200, 170, 120], 18, 3, 1); G.scene.remove(e.mesh.g); e.mesh.g.traverse(o => o.geometry && o.geometry.dispose());
  const g = personMesh(outfit(look, 4242)); g.position.set(x, y, z); G.scene.add(g); e.mesh.g = g; e.rm = null;
  e.role = undefined; e.hw = 0.32; e.h = 1.8; e.bubbleY = 2.4; if (!e.boss) e.need = 2; /* the hit was already counted in bountyHit */ e.fast = true; e.hatless = true; hatParts(g).forEach(m => m.visible = false); e.hatCol = look.hat;
  if (e.boss) { addPoncho(e); rodeoFlash(`🎯 UNHORSED! ${e.need - e.hits} more`); }
  dizzy(e, 2.5); e.immuneT = G.clock + 0.6; say(e, "Whoa! My horse! Come back, Daisy!", 1.8); }
function dodgeShot(e) { const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, s = Math.random() < 0.5 ? 1 : -1;
  const nx = e.pos.x + (-dz / d) * s * 1.4, nz = e.pos.z + (dx / d) * s * 1.4;
  if (!solidAt(Math.floor(nx), Math.floor(e.pos.y + 0.5), Math.floor(nz)) && !solidAt(Math.floor(nx), Math.floor(e.pos.y + 1.5), Math.floor(nz))) { e.pos.x = nx; e.pos.z = nz; e.mesh.g.position.copy(e.pos); }
  burst(e.pos.x, e.pos.y + 0.2, e.pos.z, [200, 170, 120], 8, 2, 0.6); noiseBurst(0.12, 0.1, 1200); say(e, ["Too slow!", "Missed me!", "Ha! Over here!"][Math.floor(Math.random() * 3)], 1);
  if (!G.dodgeTold) { G.dodgeTold = true; tip("🎯 He dodges! Press X for Dead Eye, throw a smoke bomb, or shoot right after he swings at you."); } }
function throwerTick(e, dt, dist, smoke, u) {
  faceTo(e, P.pos.x, P.pos.z); const ux = (P.pos.x - e.pos.x) / (dist || 1), uz = (P.pos.z - e.pos.z) / (dist || 1);
  let mv = dist < 7 ? -3.4 : dist > 13 ? 2.6 : 0; const side = Math.sin(G.clock * 0.9 + e.pos.x) * 1.6;          // keep their distance, shuffle sideways
  e.vel.x = ux * mv - uz * side; e.vel.z = uz * mv + ux * side;
  if (e.state === "aim") { e.vel.x = e.vel.z = 0; u.armR.rotation.x = e.sharp ? 1.5 : 2.9;
    if (e.sharp) { if (e.t < 0.3 && !e.lock) e.lock = eyePos().clone(); if (Math.random() < dt * 30) burst(e.pos.x - Math.sin(e.mesh.g.rotation.y) * 0.6, e.pos.y + 1.5, e.pos.z - Math.cos(e.mesh.g.rotation.y) * 0.6, [255, 255, 230], 1, 0.3, 0.2); } // the glint
    if (e.t <= 0) { if (!smoke) e.sharp ? fireTracer(e) : lobDynamite(e); e.lock = null; u.armR.rotation.x = 0.6; e.state = "approach"; e.t = (e.sharp ? 2.6 : 2.4) + Math.random() * 1.4; } }
  else if (e.t <= 0 && dist < 22 && !smoke) { e.state = "aim"; e.t = e.sharp ? 0.9 : 0.6;
    if (e.sharp) { tone("sine", 3200, 3400, 0.25, 0.04); if (!G.glintTold) { G.glintTold = true; tip("✨ A glint! The sharpshooter is aiming: sidestep now!"); } }
    else if (Math.random() < 0.4) say(e, ["Fire in the hole!", "Catch, lawman!", "Here comes a present!"][Math.floor(Math.random() * 3)], 1); }
  else u.armR.rotation.x = 0.3;
  e.vel.y -= GRAV * dt; moveEntity(e, dt, true); e.mesh.g.position.copy(e.pos); legSwing(u, Math.hypot(e.vel.x, e.vel.z) > 0.3 ? Math.sin(G.clock * 12) * 0.6 : 0); }

// ---------- cartoon dynamite and tracer shots (no damage to blocks; a hit costs 1 ❤, none in peaceful mode) ----------
const BSHOTS = [];
function lobDynamite(e, ox = 0, oz = 0) { const tx = P.pos.x + ox, tz = P.pos.z + oz, ty = surfaceY(Math.floor(tx), Math.floor(tz)), o = new THREE.Vector3(e.pos.x, e.pos.y + 1.8, e.pos.z), T = 1.25;
  const m = new THREE.Group(); m.add(boxMesh(0.13, 0.42, 0.13, 0xc8201a), boxMesh(0.14, 0.06, 0.14, 0xe8d8b0, 0, 0.12, 0)); const spark = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0xfff060 })); spark.position.y = 0.26; m.add(spark);
  m.position.copy(o); G.scene.add(m);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.1, 24), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(tx, ty + 0.06, tz); G.scene.add(ring);
  BSHOTS.push({ k: "dyn", m, ring, spark, v: new THREE.Vector3((tx - o.x) / T, (ty - o.y) / T + 7 * T, (tz - o.z) / T), t: 0, T, tx, ty, tz, from: e }); tone("triangle", 260, 520, 0.2, 0.05); }
function fireTracer(e) { const o = new THREE.Vector3(e.pos.x, e.pos.y + 1.5, e.pos.z), tgt = e.lock || eyePos(), d = tgt.clone().sub(o).normalize();
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.9), new THREE.MeshBasicMaterial({ color: 0xffe880 })); m.position.copy(o); m.lookAt(o.clone().add(d)); G.scene.add(m);
  BSHOTS.push({ k: "tracer", m, v: d.multiplyScalar(30), t: 0, from: e }); tone("square", 1400, 300, 0.12, 0.07); noiseBurst(0.08, 0.15, 2200); }
function clearBShots() { for (const s of BSHOTS) { G.scene.remove(s.m); if (s.ring) G.scene.remove(s.ring); } BSHOTS.length = 0; }
function updateBShots(dt) {
  if (!SHOP || SHOP.key !== "bounty") { if (BSHOTS.length) clearBShots(); return; }
  for (let i = BSHOTS.length - 1; i >= 0; i--) { const s = BSHOTS[i]; s.t += dt; let done = false;
    if (s.k === "dyn") { s.v.y -= 14 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.z += dt * 8; s.ring.material.opacity = 0.45 + Math.sin(s.t * 18) * 0.3;
      if (Math.random() < dt * 40) burst(s.m.position.x, s.m.position.y + 0.3, s.m.position.z, [255, 220, 90], 1, 0.6, 0.4);
      if (s.t >= s.T) { const p = new THREE.Vector3(s.tx, s.ty, s.tz); burst(p.x, p.y + 0.5, p.z, [255, 150, 40], 26, 5, 2); burst(p.x, p.y + 0.8, p.z, [70, 66, 62], 18, 3, 2); SFX.poof(); noiseBurst(0.5, 0.35, 260);
        if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 2.1 && Math.abs(P.pos.y - p.y) < 2.5) hurtPlayer(1, s.from, "KA-BOOM! You're covered in soot!"); done = true; } }
    else { s.m.position.addScaledVector(s.v, dt); const p = s.m.position, eye = eyePos();
      if (Math.hypot(p.x - eye.x, (p.y - eye.y + 0.5) * 0.7, p.z - eye.z) < 0.6) { burst(p.x, p.y, p.z, [255, 230, 120], 12, 2.5, 1); hurtPlayer(1, s.from, "PING! A shot spun your hat around!"); done = true; }
      else if (solidAt(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) || s.t > 1.2) { burst(p.x, p.y, p.z, [255, 230, 120], 5, 1.5, 0.5); done = true; } }
    if (done) { G.scene.remove(s.m); if (s.ring) { G.scene.remove(s.ring); s.ring.geometry.dispose(); } BSHOTS.splice(i, 1); } } }

function bountyWon() { const a = G.bounty.active; if (!a) return; const before = bountyRank(), tier = a.tier || 1;
  if (tier === 2) { const gem = ["turquoise stone", "moss agate", "red jasper"][Math.floor(Math.random() * 3)]; addItemInv(gem, 1); setTimeout(() => toast(`💎 The gang's loot bag held a ${gem}!`), 1300); }
  if (tier === 4) { addItemInv("Montana sapphire", 2); addItemInv("turquoise stone", 1); G.kit.tnt += 3; G.kit.smoke += 3; addTool("tnt"); addTool("smoke"); setTimeout(() => toast("💎 The Baron's gang's treasure: 2 Montana sapphires, a turquoise stone, 3 TNT and 3 smoke bombs!"), 1300); }
  if (tier === 3) { addItemInv("Montana sapphire", 1); G.kit.tnt += 2; G.kit.smoke += 2; addTool("tnt"); addTool("smoke"); setTimeout(() => toast("💎 The gang's loot: a Montana sapphire, 2 TNT and 2 smoke bombs!"), 1300); }
  G.bounty.n++; const fast = !G.bounty.best || a.time < G.bounty.best; if (fast) G.bounty.best = a.time; G.bounty.active = null; SHOP_CD.bounty = 0; G.saveDirty = true;
  const r = bountyRank(); setTimeout(() => { toast(`⏱ Caught in ${mmss(a.time)}${fast ? " ⭐ your fastest yet!" : ""} · ${G.bounty.n} bounties caught.`);
    if (r !== before) { SFX.fanfare(); setTimeout(() => toast(`${r[3]} NEW RANK: ${r[1].toUpperCase()}! Bounty rewards are now ×${r[2]}.`), 2500); } }, 2600);
  setTimeout(dropCamp, 4500); }

// ---------- Self-test ----------
function bountySelfTest() {
  G.bounty = { n: 0, best: 0, active: null }; const offers = bountyOffers(); if (offers.length !== (G.act4.marshal ? 4 : 3)) throw new Error("offers");
  takeBounty(0); const a = G.bounty.active; if (!a) throw new Error("take");
  if (P.riding) dismount(); P.pos.set(a.x + 20, terrain(Math.floor(a.x + 20), Math.floor(a.z)).h + 1, a.z); streamChunks(P.pos.x, P.pos.z, 3000); updateBounty(0.1); if (!CAMP) throw new Error("camp");
  P.pos.set(a.x + 5, surfaceY(Math.floor(a.x + 5), Math.floor(a.z)), a.z); updateShops(0.1); if (!SHOP || SHOP.key !== "bounty" || SHOP.foes.length !== 1 + a.crew) throw new Error("showdown " + (SHOP && SHOP.key));
  const boss = SHOP.foes[0]; shopPop(boss); const dz = boss.state === "dizzy"; boss.immuneT = 0; shopPop(boss); const gave = boss.state === "gaveup";
  for (const e of SHOP.foes.slice(1)) shopPop(e); const gold0 = G.gold; for (let i = 0; i < 40; i++) updateShops(0.1);
  if (!dz || !gave || G.bounty.n !== 1 || G.bounty.active || G.gold <= gold0) throw new Error([dz, gave, G.bounty.n, !!G.bounty.active, G.gold - gold0].join());
  for (let i = 0; i < 50; i++) updateShops(0.1); const easy = { crew: a.crew, gold: G.gold - gold0 };
  // ⭐⭐⭐ hard gang: 5 outlaws, 2 throwers; the boss dodges plain shots, takes Dead Eye hits, and has a shield between hits
  takeBounty(2); const h = G.bounty.active; if (h.tier !== 3) throw new Error("tier"); P.pos.set(h.x + 20, terrain(Math.floor(h.x + 20), Math.floor(h.z)).h + 1, h.z); streamChunks(P.pos.x, P.pos.z, 3000); updateBounty(0.1);
  P.pos.set(h.x + 5, surfaceY(Math.floor(h.x + 5), Math.floor(h.z)), h.z); updateShops(0.1); if (!SHOP || SHOP.foes.length !== 5) throw new Error("hard gang " + (SHOP && SHOP.foes.length));
  const B2 = SHOP.foes[0], thr = SHOP.foes.filter(e => e.role === "thrower").length; G.deadEyeOn = false; B2.state = "approach"; shopPop(B2); const dodged = !B2.hits;
  G.deadEyeOn = true; shopPop(B2); const hit1 = B2.hits === 1; shopPop(B2); const shielded = B2.hits === 1; B2.immuneT = 0; shopPop(B2); B2.immuneT = 0; shopPop(B2); G.deadEyeOn = false;
  const lob = SHOP.foes.find(e => e.role === "thrower" && !e.sharp), sh = SHOP.foes.find(e => e.sharp); lobDynamite(lob); fireTracer(sh); const nShots = BSHOTS.length, hp0 = P.hp;
  for (let i = 0; i < 20; i++) updateBShots(0.1); const shotsDone = BSHOTS.length === 0; P.hp = hp0; if (nShots !== 2 || !shotsDone) throw new Error(["shots", nShots, shotsDone].join());
  const tinB = SHOP.foes.find(e => e.tin); shopPop(tinB); const clanged = !tinB.hits && tinB.pot.visible; shopBonk(tinB); P.pos.set(tinB.pos.x + 1, tinB.pos.y, tinB.pos.z); G.bonkCd = 0; shopBonk(tinB); shopRope(tinB, 1); const roped = tinB.state === "tied";
  G.deadEyeOn = true; for (const e of SHOP.foes.slice(1)) for (let i = 0; i < 2; i++) { e.immuneT = 0; shopPop(e); } G.deadEyeOn = false; const loot0 = G.kit.tnt; for (let i = 0; i < 40; i++) updateShops(0.1);
  if (!clanged || !roped) throw new Error(["tin", clanged, roped].join());
  if (!dodged || !hit1 || !shielded || thr !== 2 || G.bounty.n !== 2 || G.kit.tnt !== loot0 + 2) throw new Error(["hard", dodged, hit1, shielded, thr, G.bounty.n, G.kit.tnt - loot0].join());
  for (let i = 0; i < 50; i++) updateShops(0.1);
  // ⭐⭐⭐⭐ infamous (after the story): 6 outlaws, a rider who gets knocked off his horse, a 4-hit boss who blinks away in smoke
  const m0 = G.act4.marshal; G.act4.marshal = true; if (bountyOffers().length !== 4) throw new Error("no infamous offer"); const rolls = new Set([0, 1, 2, 3, 4, 5, 6, 7].map(n => JSON.stringify(rollInfamous(n).squad) + rollInfamous(n).traits.join())); if (rolls.size < 4) throw new Error("rolls " + rolls.size);
  takeBounty(3); const f = G.bounty.active; f.squad = ["rider", "bruiser", "bruiser", "lobber", "sharp"]; f.traits = ["smoke", "bomber"];
  P.pos.set(f.x + 20, terrain(Math.floor(f.x + 20), Math.floor(f.z)).h + 1, f.z); streamChunks(P.pos.x, P.pos.z, 3000); updateBounty(0.1);
  P.pos.set(f.x + 5, surfaceY(Math.floor(f.x + 5), Math.floor(f.z)), f.z); updateShops(0.1); if (!SHOP || SHOP.foes.length !== 6) throw new Error("infamous gang " + (SHOP && SHOP.foes.length));
  const rider = SHOP.foes.find(e => e.role === "rider"); for (let i = 0; i < 10; i++) updateShops(0.1); shopPop(rider); const unhorsed = !rider.role && rider.state === "dizzy";
  const B4 = SHOP.foes[0], p0 = B4.pos.clone(); G.deadEyeOn = true; shopPop(B4); const blinked = B4.pos.distanceTo(p0) > 3 && SMOKES.length > 0; for (let i = 0; i < 3; i++) { B4.immuneT = 0; shopPop(B4); } G.deadEyeOn = false;
  G.deadEyeOn = true; for (const e of SHOP.foes.slice(1)) for (let i = 0; i < 2; i++) { e.immuneT = 0; shopPop(e); } G.deadEyeOn = false; const won = !G.bounty.active || (() => { for (let i = 0; i < 40; i++) updateShops(0.1); return !G.bounty.active; })();
  G.act4.marshal = m0; for (let i = 0; i < 50; i++) updateShops(0.1);
  if (!unhorsed || !blinked || !won || f.reward < 85) throw new Error(["infamous", unhorsed, blinked, won, f.reward].join());
  return { easy, hard: { dodged, hit1, shielded, throwers: thr, clanged, roped }, infamous: { reward: f.reward, unhorsed, blinked, rolls: rolls.size }, rank: bountyRank()[1] }; }
