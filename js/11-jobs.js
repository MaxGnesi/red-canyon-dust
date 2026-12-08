// ============================================================================
// 11-jobs.js — Act 1 story objectives, Frontier Jobs (roundups, rodeo, naturalist, fossils...),
// the Town Board (jobs · trading post · Santa Fe rebuild) and the bucking-bronco rodeo.
// Bank heists, Wanted heat and safe-cracking join this file in Phase 2.
// ============================================================================
"use strict";
G.jobs = { active: null, n: 0, done: {} };
G.story = { step: 0, v: 3 };
G.buckle = false;

// ---------- Act 1 — The Masked Rider ----------
const STORY = [ // the first steps are the short "First Trail": each one teaches one thing, with a ⭐ on the map (forge, spyglass, camping and digging come as tips later)
  { text: "First Trail 1/4 · Tame a wild mustang (⭐ on your map): walk up slowly, right-click it to climb on, and hold on while it bucks!", ev: "tame",
    learned: "Riding! Press R anytime to whistle your horse over." },
  { text: "First Trail 2/4 · Ride to the Santa Fe Town Board in the plaza (⭐ on your map), then press F or right-click it", ev: "board_santafe",
    learned: "Town Boards! Every town (Santa Fe, Tombstone, Virginia City, Cheyenne) has one in its main square, with its own jobs, a shop and a trading post." },
  { text: "First Trail 3/4 · Take the 🐎 Mustang Roundup on the board, then rope a wild mustang with your lasso (slot 2) and lead it into the ranch corral west of the plaza (⭐)", ev: "pen",
    learned: "Frontier Jobs! Finish the roundup (3 mustangs) for 20 gold. Jobs are the best way to earn gold." },
  { text: "First Trail 4/4 · Earn 15 gold (finish the Mustang Roundup, smash barrels in town, sell what you find) and rebuild Santa Fe's Water Tower on the Town Board", ev: "stage1",
    learned: "You rebuilt your first building! 🎓 The First Trail is done. Now for the real adventure…" },
  { text: "Find your Canyon Hideout behind the waterfall (it's on your map)", ev: "hideout" },
  { text: "Rebuild Santa Fe's Stable", ev: "stage2" },
  { text: "Act 2 — Under the Vault! A rockslide buried the railroad between Santa Fe and Tombstone (🪨 on your map). Clear the boulders and lay rails in the gap", ev: "gap1" },
  { text: "Ride to Tombstone and buy a heist kit from the Gunsmith on the Town Board", ev: "kit" },
  { text: "Clear Windmill Silver Ranch (north of Tombstone) of the Baron's gang", ev: "ranch_windmill" },
  { text: "Frontier Bank heist: get into the vault (old mine tunnel, the skylight, or TNT the cracked back wall), grab the deeds, then shake off the posse", ev: "heist" },
  { text: "Act 3 — The Gold Express! The Baron's cronies burned the trestle on the line to Montana (🔥 on your map). Clear the charred timber, patch the deck with planks and lay rails", ev: "gap2" },
  { text: "Make your fortune in Montana: pan for gold in a creek (forge a pan at a Town Board) or dig fossils at Hell Creek", ev: "montana" },
  { text: "Clear Big Sky Cattle Ranch (Montana) of Iron-Pan Hank's gang", ev: "ranch_bigsky" },
  { text: "Rob the Gold Express! Gallop beside it, press Jump to leap aboard, uncouple the steel vault car, crack it and lose the posse", ev: "train" },
  { text: "Act 4 — Frontier Days in Cheyenne! Win the townsfolk over: ride a round of the rodeo, or win a round of the Main Street Quick-Draw (🔫 on your map)", ev: "frontier" },
  { text: "Baron Ironjaw stole the Golden Spike and locked down his railyard outside Cheyenne (🚂 on your map). Wreck his armoured engine and beat the Baron!", ev: "baron" },
  { text: "Hammer the Golden Spike into the rails at the Cheyenne depot (✨ on your map)", ev: "spike" },
  { text: "🌟 The West is free, Golden Marshal! Ride the Frontier Express free from any Town Board, finish your ranches and jobs, and keep exploring!", ev: null },
];
function storyEvent(ev) { const s = STORY[G.story.step]; if (!s || s.ev !== ev) return; G.story.step++; storyCatchUp(); SFX.fanfare();
  const nx = STORY[G.story.step]; toast(s.learned ? `✅ Learned: ${s.learned}${nx ? ` ⭐ Next: ${trailText(nx.text)}` : ""}` : `⭐ Story: done! Next: ${nx ? nx.text : ""}`); G.saveDirty = true; refreshHud(); }
const trailText = t => t.replace(/^First Trail \d\/\d · /, "");
// a step you already did earlier (built it, found it) ticks itself off
function storyDone(ev) { return ev === "tame" ? !!G.myHorse : ev === "stage1" ? G.town.stage >= 1 : ev === "stage2" ? G.town.stage >= 2 : ev === "hideout" ? !!G.foundHideout : false; }
function storyCatchUp() { while (STORY[G.story.step] && storyDone(STORY[G.story.step].ev)) G.story.step++; }
// saves from before the First Trail: map the old step numbers onto the new list
function migrateStory() { const o = G.story.step || 0;                // v1: before the First Trail · v2: the 8-step trail · v3: the 4-step trail
  if (G.story.v === 3) return; if (G.story.v === 2) G.story.step = o <= 2 ? o : o <= 7 ? 3 : o - 4; else G.story.step = o <= 1 ? o : o === 2 ? 3 : o === 3 ? 4 : o; G.story.v = 3; }
function inTrail() { return G.story.step < STORY.findIndex(s => s.ev === "stage1"); }
function skipTrail() { const k = STORY.findIndex(s => s.ev === "stage1"); if (G.story.step >= k) return; G.story.step = k; storyCatchUp(); G.saveDirty = true; refreshHud();
  toast(`⏭️ First Trail skipped. ⭐ Next: ${trailText(STORY[G.story.step].text)}`); }


// ---------- Frontier Jobs ----------
// type: what counts. setup(): spawns what the job needs.
const JOBS = {
  mustangs: { town: "santafe", title: "🐎 Mustang Roundup", text: "Rope 3 wild mustangs (or ride them) into the Santa Fe ranch corral, west of the plaza.", goal: 3, ev: "pen", match: e => e.kind === "horse", pay: 20 },
  cows: { town: "santafe", title: "🐄 The Great Cow Roundup", text: "5 stubborn longhorns wandered off. One is munching grass right on the railroad tracks! Ride behind them to herd them (or lasso the stubborn ones) into the Santa Fe ranch corral.", goal: 5, ev: "pen", match: e => e.sp && e.sp.key === "longhorn" && e.job === "cows", pay: 25, setup: setupCows },
  rodeo: { town: "cheyenne", title: "🤠 Bucking Bronco Rodeo", text: "Climb on Tornado the bronco in the rodeo arena east of Cheyenne and hold on for 8 seconds! Lean against him (← →) to keep the needle in the green, and tap JUMP as he leaps. Beat all three rounds for the Golden Belt Buckle!", goal: 1, ev: "rodeo", pay: 0, setup: () => setupRodeo() },
  naturalist: { town: "virginia", title: "📔 Naturalists' Society", text: "Study 5 different kinds of animals with your spyglass (hold the button on an animal).", goal: 5, ev: "study", pay: 20 },
  fossils: { town: "virginia", title: "🦕 That's Not a Cow Bone!", text: "A rancher in the Hell Creek badlands (north-east of here) dug up a 'rock'. Dig out 4 fossil blocks there and find out what it really is!", goal: 4, ev: "fossil", pay: 20 },
  varmints: { town: "tombstone", title: "🐺 Varmint Trouble", text: "Coyotes keep sneaking into the corrals at night. Hunt 3 predators (coyotes, wolves or rattlesnakes) out in the wild.", goal: 3, ev: "hunt", match: e => e.sp.hunt === "predator", pay: 15, needsHunting: true },
  silver: { town: "tombstone", title: "⛏️ Silver for the Town", text: "Mine 5 silver ore. Try the old mine south of Allen Street!", goal: 5, ev: "silver", pay: 10 },
  bison: { town: "cheyenne", title: "🦬 Count the Herd", text: "The railroad wants to know where the bison are. Study a bison and a pronghorn with your spyglass out on the plains.", goal: 2, ev: "study", match: e => e.sp.key === "bison" || e.sp.key === "pronghorn", pay: 12 },
};
function jobEvent(ev, e) {
  if (ev === "tame") storyEvent("tame");
  if (ev === "thief") storyEvent("thief");
  if (ev === "pen") storyEvent("pen");
  const k = G.jobs.active, J = k && JOBS[k]; if (!J || J.ev !== ev) return;
  if (J.match && !J.match(e)) return;
  if (ev === "study" && J.seen) { if (J.seen.has(e.sp.key)) return; J.seen.add(e.sp.key); }
  G.jobs.n++; toast(`${J.title}: ${G.jobs.n}/${J.goal}`); refreshHud();
  if (G.jobs.n >= J.goal) finishJob(); }
function startJob(k) { const J = JOBS[k]; G.jobs.active = k; G.jobs.n = 0; if (J.ev === "study") J.seen = new Set(); if (J.setup) J.setup(); toast(`📋 New job: ${J.title}`); closeBoard(); refreshHud(); }
function finishJob() { const k = G.jobs.active, J = JOBS[k]; G.jobs.done[k] = (G.jobs.done[k] || 0) + 1; G.jobs.active = null; addGold(J.pay); SFX.cheer(); SFX.fanfare();
  toast(`🏅 Job done: ${J.title}! +${J.pay} gold.${k === "fossils" ? " It's a T. rex skull! The rancher can't believe it!" : ""}`);
  storyEvent("jobdone"); refreshHud(); }
function setupCows() {
  const sf = TOWNS.find(t => t.key === "santafe"); let placed = 0;
  // one of them stands right on the tracks
  const s = TRACK.samples.reduce((b, s) => { const d = Math.hypot(s.x - sf.cx, s.z - sf.cz); return d > 50 && d < (b.d || 1e9) ? { s, d } : b; }, {}).s;
  if (s) { const c = spawnAnimal(SPECIES.longhorn, s.x, s.z); c.job = "cows"; c.keep = true; placed++; }
  const a = Math.random() * 6.28; for (; placed < 5; placed++) { const x = sf.cx - 40 + Math.sin(a) * 70 + (Math.random() - 0.5) * 16, z = sf.cz + Math.cos(a) * 70 + (Math.random() - 0.5) * 16;
    const c = spawnAnimal(SPECIES.longhorn, clamp(x, 5, WX - 5), clamp(z, 5, WZ - 5)); c.job = "cows"; c.keep = true; } }
// (the rodeo lives in 11a-rodeo.js)

// ---------- The Town Board: jobs · trading post · (Santa Fe) rebuild ----------
function nearestBoard(x, z) { let best = BOARDS[0], bd = 1e9; for (const b of BOARDS) { const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; best = b; } } return best; }
const BUY = [
  { label: "16 adobe bricks", id: B.ADOBE, n: 16, cost: 2 }, { label: "16 planks", id: B.PLANKS, n: 16, cost: 2 }, { label: "16 weathered planks", id: B.WEATHERED, n: 16, cost: 2 },
  { label: "16 red bricks", id: B.BRICK, n: 16, cost: 3 }, { label: "8 glass", id: B.GLASS, n: 8, cost: 3 }, { label: "8 fence posts", id: B.FENCE, n: 8, cost: 2 }, { label: "4 rails", id: B.RAIL_X, n: 4, cost: 2 },
  { label: "4 lanterns", id: B.LANTERN, n: 4, cost: 3 }, { label: "2 hitching posts", id: B.HITCH_POST, n: 2, cost: 2 }, { label: "8 hay bales", id: B.HAY, n: 8, cost: 2 },
  { label: "8 turquoise blocks", id: B.TURQUOISE, n: 8, cost: 5 }, { label: "Forge (place your own)", id: B.FORGE, n: 1, cost: 12 }, { label: "8 tin roof", id: B.TIN_ROOF, n: 8, cost: 3 }, { label: "4 saloon doors", id: B.SALOON_DOOR, n: 4, cost: 3 },
];
const PROVISIONS = [["can of beans", 1], ["beef jerky", 2], ["cornbread", 2]];
let boardTown = null;
function openBoard(b) {
  boardTown = b.town; if (b.town === "santafe") storyEvent("board_santafe");
  const town = TOWNS.find(t => t.key === b.town), act = G.jobs.active && JOBS[G.jobs.active];
  let h = `<h2>📋 ${town.name} Town Board</h2><p class="small">👋 Here you can ${b.town === "santafe" ? "rebuild the town, " : ""}take paid Frontier Jobs, sell what you find and buy supplies. Scroll down for everything!</p>`;
  if (b.town === "santafe") { const st = G.town.stage, nx = STAGES[st];
    h += `<h3>🏗️ Rebuild Santa Fe <small>(${st}/${STAGES.length})</small></h3><p class="small">Baron Ironjaw's railroad taxes left the town dry and boarded up. Every bit of gold you bring helps!</p>`;
    h += STAGES.map((s, i) => `<div class="row ${i < st ? "done" : ""}">${s.icon} <b>${s.name}</b> <span class="small">${s.text}</span> ${i < st ? "✅" : i === st ? (G.gold < s.cost ? `<button disabled>Build: ${s.cost} gold</button> <span class="small">💰 You have ${G.gold}. Need ${s.cost - G.gold} more: mine silver or gold, or take a Frontier Job below!</span>` : `<button data-act="donate">Build: ${s.cost} gold</button>`) : `🔒 ${s.cost}`}</div>`).join("");
    if (!nx) h += `<p>🎉 Santa Fe is fully rebuilt!</p>`; }
  h += `<h3>🤠 Frontier Jobs</h3>`;
  if (act) h += `<div class="row">Working on: <b>${act.title}</b> (${G.jobs.n}/${act.goal}) <button data-act="quit">Give up</button></div>`;
  for (const [k, J] of Object.entries(JOBS)) { if (J.town !== b.town) continue; if (J.needsHunting && G.hunting === "peaceful") continue;
    h += `<div class="row"><b>${J.title}</b> <span class="small">${J.text}</span> <i>+${J.pay} gold</i> ${G.jobs.done[k] ? `✅×${G.jobs.done[k]}` : ""} ${!act ? `<button data-act="job" data-k="${k}">Take job</button>` : ""}</div>`; }
  const sellable = Object.entries(G.items).filter(([n, c]) => c > 0 && PRICES[n]);
  h += `<h3>🥫 Provisions</h3><p class="small">Food heals ❤ when you eat it (G, or from your bag).</p><div class="grid">${PROVISIONS.map(([n, c]) => `<button data-act="food" data-k="${n}" ${G.gold < c ? "disabled" : ""}>${FOODS[n].icon} ${n}<br><small>${c} gold · ${heartsTxt(FOODS[n])}</small></button>`).join("")}</div>`;
  h += `<h3>🏪 Trading Post</h3><p class="small">You have <b>${G.gold}</b> gold.</p>`;
  h += sellable.length ? sellable.map(([n, c]) => `<div class="row">${n} ×${c} <button data-act="sell" data-k="${n}">Sell for ${PRICES[n] * c}</button></div>`).join("") : `<p class="small">Bring pelts, hides, antlers, fossils, turquoise, candy or tequila to sell.</p>`;
  if (b.town === "santafe") h += G.town.stage >= 2 ? `<div class="row">🐎 <b>Quarter horse</b> <span class="small">The fastest sprinter on the frontier, already tame and saddled.</span> <button data-act="qh" ${G.gold < 25 ? "disabled" : ""}>Buy: 25 gold</button></div>`
    : `<div class="row small">🐎 Quarter horses will be for sale once Santa Fe's Stable is rebuilt.</div>`;
  if (shopDiscount(boardTown) < 1) h += `<p>🏷️ You saved this town's trap shop: <b>25% off</b> everything here!</p>`;
  h += `<div class="grid">${BUY.map((o, i) => `<button data-act="buy" data-k="${i}" ${G.gold < shopCost(o) ? "disabled" : ""}><img src="${blockIcon(o.id, 24)}"> ${o.label}<br><small>${shopCost(o)} gold${shopCost(o) < o.cost ? " 🏷️" : ""}</small></button>`).join("")}</div>`;
  h += distilHtml();
  h += forgeHtml(); h += forgeExtrasHtml();
  h += kitHtml(b.town); h += travelHtml(b.town);
  h += `<button class="close" data-act="close">Close (Esc)</button>`;
  openPanel(h, (act2, k) => {
    if (act2 === "close") return closeBoard();
    if (act2 === "donate") { const s = STAGES[G.town.stage]; if (G.gold < s.cost) return; G.gold -= s.cost; G.town.stage++; const t = TOWNS.find(t => t.key === "santafe");
      regenArea(t.cx - 64, t.cz - 44, t.cx + 50, t.cz + 50); SFX.fanfare(); SFX.cheer(); toast(`🏗️ Santa Fe built its ${s.name}! ${s.text}`); storyEvent("stage" + G.town.stage); G.saveDirty = true; }
    if (act2 === "job") return startJob(k);
    if (act2 === "forge") forge(+k);
    forgeAct(act2, k);
    if (act2 === "distil") distil();
    if (act2 === "kit") buyKit(k);
    if (act2 === "ride") return rideTo(k);
    if (act2 === "quit") { G.jobs.active = null; }
    if (act2 === "food") { const pr = PROVISIONS.find(p => p[0] === k); if (pr && G.gold >= pr[1]) { G.gold -= pr[1]; addItemInv(k, 1); SFX.coin(); } }
    if (act2 === "sell") { const c = G.items[k]; G.items[k] = 0; addGold(PRICES[k] * c); }
    if (act2 === "qh") { if (G.gold < 25) return; G.gold -= 25; const co = CORRALS[0], q = makeHorse((co.x0 + co.x1) / 2, (co.z0 + co.z1) / 2, -1, true, "quarter"); q.home = [q.pos.x, q.pos.z]; G.myHorse = q; SFX.neigh(); toast(`🐎 You bought ${q.name} the quarter horse! It's waiting in the ranch corral. ${BREEDS.quarter.fact}`); }
    if (act2 === "buy") { const o = BUY[+k]; if (G.gold < shopCost(o)) return; G.gold -= shopCost(o); G.saveDirty = true; addInv(o.id, o.n); SFX.coin(); }
    refreshHud(); openBoard(b); }); }
function closeBoard() { closePanel(); }

// ---------- story checks every half second ----------
let storyT = 0;
// ---------- One-line tips at the right moment (they replaced longer tutorial steps) ----------
function trailDig() { if (G.story.tipDig) return; G.story.tipDig = true; setTimeout(() => tip("⛏️ Coal feeds the forge, turquoise sells at any Town Board. Deeper rock hides silver (Arizona) and gold (Montana)!"), 1500); }
let herdT = 0;
function ensureMustangs(dt) { const ev = STORY[G.story.step] && STORY[G.story.step].ev; if (ev !== "tame" && ev !== "pen") return; if ((herdT -= dt) > 0) return; herdT = 12;
  if (G.entities.some(e => e.kind === "horse" && !e.tame && !e.gone && !e.penned && e.breed === "mustang" && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 110)) return;
  const sf = TOWNS.find(t => t.key === "santafe"), home = Math.hypot(P.pos.x - sf.cx, P.pos.z - sf.cz) < sf.r + 80;   // near Santa Fe: a ring just outside town
  for (let tries = 0; tries < 16; tries++) { const a = Math.random() * 6.283, r = home ? sf.r + 15 + Math.random() * 20 : 40 + Math.random() * 25, cx = home ? sf.cx : P.pos.x, cz = home ? sf.cz : P.pos.z, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    if (x < 8 || z < 8 || x > WX - 8 || z > WZ - 8 || nearTown(x, z, 6)) continue; const { t } = regionKeyAt(x, z); if (t.wl) continue;
    for (let i = 0; i < 3; i++) spawnAnimal(SPECIES.mustang, x + (Math.random() - 0.5) * 6, z + (Math.random() - 0.5) * 6);
    toast("🐎 You hear hooves... a herd of wild mustangs is grazing nearby! (⭐ on your map)"); return; } }
function storyTips() { const S = G.story; if (!G.started || G.uiOpen || G.story.step < 2) return;
  if (!S.tipCamp && G.night && !nearTown(P.pos.x, P.pos.z, 4)) { S.tipCamp = true; return tip("⛺ Night falls! Pick the tent (slot 5) and click the ground: campfire, then tent. You wake up there if you faint, and beans & sleep skip the night."); }
  if (!S.tipForge && (G.town.stage >= 1 || G.gold >= 20)) { S.tipForge = true; return tip("🔨 Got gold? The Blacksmith's forge in Santa Fe's smithy makes a Canyon Glider, upgrades, TNT and smoke bombs. Right-click it!"); }
  if (!S.tipSpy) for (const e of G.entities) if (e.sp && e.kind !== "horse" && !e.gone && !(G.journal && G.journal[e.sp.key]) && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 16) {
    S.tipSpy = true; return tip(`🔭 A ${e.sp.name.toLowerCase()}! Pick the spyglass (slot 4) and hold right-click on it: a Field Journal page, and gold from the Naturalists' Society.`); } }
function updateStory(dt) {
  storyT -= dt; if (storyT > 0) return; storyT = 0.5;
  storyCatchUp(); storyTips(); ensureMustangs(0.5);
  if (Math.hypot(P.pos.x - HIDEOUT.x, P.pos.z - (HIDEOUT.z - 8)) < 8) { if (!G.foundHideout) { G.foundHideout = true; toast("🏜️ The Canyon Hideout! Your secret base behind the waterfall."); } storyEvent("hideout"); }
}
