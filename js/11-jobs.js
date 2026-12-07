// ============================================================================
// 11-jobs.js — Act 1 story objectives, Frontier Jobs (roundups, rodeo, naturalist, fossils...),
// the Town Board (jobs · trading post · Santa Fe rebuild) and the bucking-bronco rodeo.
// Bank heists, Wanted heat and safe-cracking join this file in Phase 2.
// ============================================================================
"use strict";
G.jobs = { active: null, n: 0, done: {} };
G.story = { step: 0 };
G.buckle = false;

// ---------- Act 1 — The Masked Rider ----------
const STORY = [
  { text: "Tame a wild mustang (click one to climb on, and hold on!)", ev: "tame" },
  { text: "Ride to the Santa Fe Town Board in the plaza", ev: "board_santafe" },
  { text: "Earn 15 gold (mine silver or gold, do Frontier Jobs) and rebuild Santa Fe's Water Tower", ev: "stage1" },
  { text: "Finish a Frontier Job from any Town Board", ev: "jobdone" },
  { text: "Find your Canyon Hideout behind the waterfall (it's on your map)", ev: "hideout" },
  { text: "Rebuild Santa Fe's Stable", ev: "stage2" },
  { text: "Act 1 complete! Act 2 — Under the Vault (Tombstone) arrives in the next update. Keep exploring!", ev: null },
];
function storyEvent(ev) { const s = STORY[G.story.step]; if (s && s.ev === ev) { G.story.step++; SFX.fanfare(); toast(`⭐ Story: done! Next: ${STORY[G.story.step].text}`); G.saveDirty = true; refreshHud(); } }

// ---------- Frontier Jobs ----------
// type: what counts. setup(): spawns what the job needs.
const JOBS = {
  mustangs: { town: "santafe", title: "🐎 Mustang Roundup", text: "Rope 3 wild mustangs (or ride them) into the Santa Fe ranch corral, west of the plaza.", goal: 3, ev: "pen", match: e => e.kind === "horse", pay: 20 },
  cows: { town: "santafe", title: "🐄 The Great Cow Roundup", text: "5 stubborn longhorns wandered off. One is munching grass right on the railroad tracks! Ride behind them to herd them (or lasso the stubborn ones) into the Santa Fe ranch corral.", goal: 5, ev: "pen", match: e => e.sp && e.sp.key === "longhorn" && e.job === "cows", pay: 25, setup: setupCows },
  rodeo: { town: "cheyenne", title: "🤠 Bucking Bronco Rodeo", text: "Climb on the bronco in the rodeo arena east of Cheyenne and hold on for 8 seconds! Press ← → or JUMP when the sign tells you. Win the Golden Belt Buckle!", goal: 1, ev: "rodeo", pay: 20, setup: setupRodeo },
  naturalist: { town: "virginia", title: "📔 Naturalists' Society", text: "Study 5 different kinds of animals with your spyglass (hold the button on an animal).", goal: 5, ev: "study", pay: 20 },
  fossils: { town: "virginia", title: "🦕 That's Not a Cow Bone!", text: "A rancher in the Hell Creek badlands (north-east of here) dug up a 'rock'. Dig out 4 fossil blocks there and find out what it really is!", goal: 4, ev: "fossil", pay: 20 },
  varmints: { town: "tombstone", title: "🐺 Varmint Trouble", text: "Coyotes keep sneaking into the corrals at night. Hunt 3 predators (coyotes, wolves or rattlesnakes) out in the wild.", goal: 3, ev: "hunt", match: e => e.sp.hunt === "predator", pay: 15, needsHunting: true },
  silver: { town: "tombstone", title: "⛏️ Silver for the Town", text: "Mine 5 silver ore. Try the old mine south of Allen Street!", goal: 5, ev: "silver", pay: 10 },
  bison: { town: "cheyenne", title: "🦬 Count the Herd", text: "The railroad wants to know where the bison are. Study a bison and a pronghorn with your spyglass out on the plains.", goal: 2, ev: "study", match: e => e.sp.key === "bison" || e.sp.key === "pronghorn", pay: 12 },
};
function jobEvent(ev, e) {
  if (ev === "tame") storyEvent("tame");
  if (ev === "thief") storyEvent("thief");
  const k = G.jobs.active, J = k && JOBS[k]; if (!J || J.ev !== ev) return;
  if (J.match && !J.match(e)) return;
  if (ev === "study" && J.seen) { if (J.seen.has(e.sp.key)) return; J.seen.add(e.sp.key); }
  G.jobs.n++; toast(`${J.title}: ${G.jobs.n}/${J.goal}`); refreshHud();
  if (G.jobs.n >= J.goal) finishJob(); }
function startJob(k) { const J = JOBS[k]; G.jobs.active = k; G.jobs.n = 0; if (J.ev === "study") J.seen = new Set(); if (J.setup) J.setup(); toast(`📋 New job: ${J.title}`); closeBoard(); refreshHud(); }
function finishJob() { const k = G.jobs.active, J = JOBS[k]; G.jobs.done[k] = (G.jobs.done[k] || 0) + 1; G.jobs.active = null; addGold(J.pay); SFX.cheer(); SFX.fanfare();
  toast(`🏅 Job done: ${J.title}! +${J.pay} gold.${k === "rodeo" ? " You won the Golden Belt Buckle!" : ""}${k === "fossils" ? " It's a T. rex skull! The rancher can't believe it!" : ""}`);
  if (k === "rodeo") G.buckle = true; storyEvent("jobdone"); refreshHud(); }
function setupCows() {
  const sf = TOWNS.find(t => t.key === "santafe"); let placed = 0;
  // one of them stands right on the tracks
  const s = TRACK.samples.reduce((b, s) => { const d = Math.hypot(s.x - sf.cx, s.z - sf.cz); return d > 50 && d < (b.d || 1e9) ? { s, d } : b; }, {}).s;
  if (s) { const c = spawnAnimal(SPECIES.longhorn, s.x, s.z); c.job = "cows"; c.keep = true; placed++; }
  const a = Math.random() * 6.28; for (; placed < 5; placed++) { const x = sf.cx - 40 + Math.sin(a) * 70 + (Math.random() - 0.5) * 16, z = sf.cz + Math.cos(a) * 70 + (Math.random() - 0.5) * 16;
    const c = spawnAnimal(SPECIES.longhorn, clamp(x, 5, WX - 5), clamp(z, 5, WZ - 5)); c.job = "cows"; c.keep = true; } }
// ---------- Rodeo ----------
function setupRodeo() { const ar = CORRALS.find(c => c.rodeo); if (!ar) return; if (G.bronco && !G.bronco.gone) return;
  const h = makeHorse((ar.x0 + ar.x1) / 2, (ar.z0 + ar.z1) / 2, 3, false, "mustang"); h.keep = true; h.penned = ar; h.bronco = true; h.name = "Tornado"; G.bronco = h; }
const RODEO_MOVES = [["left", "⬅️ LEAN LEFT"], ["right", "➡️ LEAN RIGHT"], ["jump", "⬆️ HOLD ON (JUMP)"]];
function updateRodeo(dt) {
  const h = P.riding;
  if (!G.rodeo) { if (h && h.bronco && G.jobs.active === "rodeo") { G.rodeo = { t: 0, next: 1, prompt: null, miss: 0, ok: 0 }; h.trust = 0; SFX.cheer(); toast("🤠 The gate opens! Hold on for 8 seconds!"); } return; }
  const R = G.rodeo; R.t += dt; if (!h || !h.bronco) { endRodeo(false); return; }
  h.bob = Math.abs(Math.sin(G.clock * 9)) * 0.35; h.yaw += Math.sin(G.clock * 4) * dt * 3;
  const I = G.input, want = R.prompt && R.prompt[0], did = I.strafe < -0.5 ? "left" : I.strafe > 0.5 ? "right" : I.jump ? "jump" : null;
  if (R.prompt) { R.pt -= dt;
    if (did === want) { R.prompt = null; R.ok++; tone("triangle", 660, 880, 0.1, 0.06); }
    else if (did && did !== want && R.pt < 0.6) { R.prompt = null; R.miss++; tone("square", 200, 120, 0.15, 0.06); }
    else if (R.pt <= 0) { R.prompt = null; R.miss++; tone("square", 200, 120, 0.15, 0.06); }
    if (R.miss >= 2) { endRodeo(false); return; } }
  else if (R.t >= R.next && !did) { R.prompt = RODEO_MOVES[Math.floor(Math.random() * 3)]; R.pt = 0.9; R.next = R.t + 1.1; }
  $("rodeo").style.display = "block"; $("rodeo").innerHTML = `${R.prompt ? R.prompt[1] : "🤠 Hold on!"}<div class="rbar"><i style="width:${Math.min(100, R.t / 8 * 100)}%"></i></div>${"❌".repeat(R.miss)}`;
  if (R.t >= 8) endRodeo(true); }
function endRodeo(win) { $("rodeo").style.display = "none"; const h = P.riding; G.rodeo = null;
  if (win) { SFX.cheer(); jobEvent("rodeo"); if (h) { dismount(2); } }
  else { if (h) dismount(6); SFX.neigh(); toast("💨 Thrown off! The crowd goes 'ooooh'. Climb back on Tornado to try again!"); } }

// ---------- The Town Board: jobs · trading post · (Santa Fe) rebuild ----------
function nearestBoard(x, z) { let best = BOARDS[0], bd = 1e9; for (const b of BOARDS) { const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; best = b; } } return best; }
const BUY = [
  { label: "16 adobe bricks", id: B.ADOBE, n: 16, cost: 2 }, { label: "16 planks", id: B.PLANKS, n: 16, cost: 2 }, { label: "16 weathered planks", id: B.WEATHERED, n: 16, cost: 2 },
  { label: "16 red bricks", id: B.BRICK, n: 16, cost: 3 }, { label: "8 glass", id: B.GLASS, n: 8, cost: 3 }, { label: "8 fence posts", id: B.FENCE, n: 8, cost: 2 },
  { label: "4 lanterns", id: B.LANTERN, n: 4, cost: 3 }, { label: "2 hitching posts", id: B.HITCH_POST, n: 2, cost: 2 }, { label: "8 hay bales", id: B.HAY, n: 8, cost: 2 },
  { label: "8 turquoise blocks", id: B.TURQUOISE, n: 8, cost: 5 }, { label: "8 tin roof", id: B.TIN_ROOF, n: 8, cost: 3 }, { label: "4 saloon doors", id: B.SALOON_DOOR, n: 4, cost: 3 },
];
let boardTown = null;
function openBoard(b) {
  boardTown = b.town; if (b.town === "santafe") storyEvent("board_santafe");
  const town = TOWNS.find(t => t.key === b.town), act = G.jobs.active && JOBS[G.jobs.active];
  let h = `<h2>📋 ${town.name} Town Board</h2>`;
  if (b.town === "santafe") { const st = G.town.stage, nx = STAGES[st];
    h += `<h3>🏗️ Rebuild Santa Fe <small>(${st}/${STAGES.length})</small></h3><p class="small">Baron Ironjaw's railroad taxes left the town dry and boarded up. Every bit of gold you bring helps!</p>`;
    h += STAGES.map((s, i) => `<div class="row ${i < st ? "done" : ""}">${s.icon} <b>${s.name}</b> <span class="small">${s.text}</span> ${i < st ? "✅" : i === st ? `<button data-act="donate" ${G.gold < s.cost ? "disabled" : ""}>Build: ${s.cost} gold</button>` : `🔒 ${s.cost}`}</div>`).join("");
    if (!nx) h += `<p>🎉 Santa Fe is fully rebuilt!</p>`; }
  h += `<h3>🤠 Frontier Jobs</h3>`;
  if (act) h += `<div class="row">Working on: <b>${act.title}</b> (${G.jobs.n}/${act.goal}) <button data-act="quit">Give up</button></div>`;
  for (const [k, J] of Object.entries(JOBS)) { if (J.town !== b.town) continue; if (J.needsHunting && G.hunting === "peaceful") continue;
    h += `<div class="row"><b>${J.title}</b> <span class="small">${J.text}</span> <i>+${J.pay} gold</i> ${G.jobs.done[k] ? `✅×${G.jobs.done[k]}` : ""} ${!act ? `<button data-act="job" data-k="${k}">Take job</button>` : ""}</div>`; }
  const sellable = Object.entries(G.items).filter(([n, c]) => c > 0 && PRICES[n]);
  h += `<h3>🏪 Trading Post</h3><p class="small">You have <b>${G.gold}</b> gold.</p>`;
  h += sellable.length ? sellable.map(([n, c]) => `<div class="row">${n} ×${c} <button data-act="sell" data-k="${n}">Sell for ${PRICES[n] * c}</button></div>`).join("") : `<p class="small">Bring pelts, hides, antlers, fossils or turquoise to sell.</p>`;
  if (b.town === "santafe") h += G.town.stage >= 2 ? `<div class="row">🐎 <b>Quarter horse</b> <span class="small">The fastest sprinter on the frontier, already tame and saddled.</span> <button data-act="qh" ${G.gold < 25 ? "disabled" : ""}>Buy: 25 gold</button></div>`
    : `<div class="row small">🐎 Quarter horses will be for sale once Santa Fe's Stable is rebuilt.</div>`;
  h += `<div class="grid">${BUY.map((o, i) => `<button data-act="buy" data-k="${i}" ${G.gold < o.cost ? "disabled" : ""}><img src="${blockIcon(o.id, 24)}"> ${o.label}<br><small>${o.cost} gold</small></button>`).join("")}</div>`;
  h += forgeHtml();
  h += `<p class="small">Coming in Phase 2 at the gunsmith: trick-shot pop-revolver, smoke bombs, cartoon TNT, Dead Eye, spurs and saddlebags.</p>`;
  h += `<button class="close" data-act="close">Close (Esc)</button>`;
  openPanel(h, (act2, k) => {
    if (act2 === "close") return closeBoard();
    if (act2 === "donate") { const s = STAGES[G.town.stage]; if (G.gold < s.cost) return; G.gold -= s.cost; G.town.stage++; const t = TOWNS.find(t => t.key === "santafe");
      regenArea(t.cx - 64, t.cz - 44, t.cx + 50, t.cz + 50); SFX.fanfare(); SFX.cheer(); toast(`🏗️ Santa Fe built its ${s.name}! ${s.text}`); storyEvent("stage" + G.town.stage); G.saveDirty = true; }
    if (act2 === "job") return startJob(k);
    if (act2 === "forge") forge(+k);
    if (act2 === "quit") { G.jobs.active = null; }
    if (act2 === "sell") { const c = G.items[k]; G.items[k] = 0; addGold(PRICES[k] * c); }
    if (act2 === "qh") { if (G.gold < 25) return; G.gold -= 25; const co = CORRALS[0], q = makeHorse((co.x0 + co.x1) / 2, (co.z0 + co.z1) / 2, -1, true, "quarter"); q.home = [q.pos.x, q.pos.z]; G.myHorse = q; SFX.neigh(); toast(`🐎 You bought ${q.name} the quarter horse! It's waiting in the ranch corral. ${BREEDS.quarter.fact}`); }
    if (act2 === "buy") { const o = BUY[+k]; if (G.gold < o.cost) return; G.gold -= o.cost; addInv(o.id, o.n); SFX.coin(); }
    refreshHud(); openBoard(b); }); }
function closeBoard() { closePanel(); }

// ---------- story checks every half second ----------
let storyT = 0;
function updateStory(dt) {
  storyT -= dt; if (storyT > 0) return; storyT = 0.5;
  if (Math.hypot(P.pos.x - HIDEOUT.x, P.pos.z - (HIDEOUT.z - 8)) < 8) { if (!G.foundHideout) { G.foundHideout = true; toast("🏜️ The Canyon Hideout! Your secret base behind the waterfall."); } storyEvent("hideout"); }
}
