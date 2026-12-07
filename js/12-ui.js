// ============================================================================
// 12-ui.js — input (keyboard + mouse, touch, controller), HUD, toasts, hotbar & inventory,
// the minimap and big map, plaques, the pause menu, and the title / character-select screen.
// ============================================================================
"use strict";
G.input = { fwd: 0, strafe: 0, jump: false, run: false, act: false, dismount: false };
G.uiOpen = false; G.autoJump = false; G.actHeld = 0;
const keys = {};
const TOOLS = { pick: { icon: "⛏️", name: "Pickaxe" }, lasso: { icon: "🪢", name: "Lasso" }, rifle: { icon: "🎯", name: "Repeater rifle" }, spyglass: { icon: "🔭", name: "Spyglass" }, camp: { icon: "⛺", name: "Camp kit" }, pan: { icon: "🥘", name: "Gold pan" },
  revolver: { icon: "🔫", name: "Pop-revolver (X: Dead Eye)" }, tnt: { icon: "🧨", name: "Cartoon TNT" }, smoke: { icon: "💨", name: "Smoke bomb" } };
// 16×16 pixel-art tool icons (drawn here so they match the blocks on every device; no OS emoji)
const TOOL_PAL = {"k": "#2a1e16", "w": "#8a5a2a", "W": "#b8803e", "s": "#c4c8cc", "S": "#7a7e86", "r": "#d8b070", "R": "#9a7038", "b": "#e0b048", "B": "#8a6420", "g": "#9fd8ff", "c": "#f0e4c4", "C": "#c0ac84", "t": "#d0382c", "T": "#82201a", "f": "#f0e8d0", "y": "#ffe060", "o": "#ff8a2a", "G": "#e4e4e4", "H": "#a8a8ac", "n": "#ffd34a", "p": "#787878", "P": "#4a4a4e", "d": "#5a3a1e"};
const TOOL_PIX = {
  pick: ["................", "...kkkkkkkkk....", "..kssssssssskk..", ".ksSkkkkkkkSssk.", ".kSk....kwk.kSk.", ".kk....kwWk..kk.", "......kwWk......", ".....kwWk.......", "....kwWk........", "...kwWk.........", "..kwWk..........", ".kwWk...........", "kwWk............", "kWk.............", ".k..............", "................"],
  lasso: ["................", ".....kkkkkk.....", "...kkrrrrrrkk...", "..krrRkkkkRrrk..", ".krRk......kRrk.", ".krk........krk.", "krRk........kRrk", "krk..........krk", "krk..........krk", "krRk........kRk.", ".krk........krk.", ".krRk......kRrk.", "..krrRkkkkkRrk..", "...kkrrrrrRkk...", ".....kkkkkkrrk..", "............krrk"],
  rifle: ["................", "..............kk", ".............ksk", "............ksk.", "...........ksk..", "..........ksSk..", ".........ksSk...", "........kSSkk...", ".......kwWk.....", "......kwWwk.....", ".....kwWwk......", "....kwWwkSk.....", "...kwWwk.k......", "..kwWwk.........", ".kWwwk..........", ".kkkk..........."],
  spyglass: ["................", ".............kk.", "............kbbk", "...........kbBbk", "..........kbBbk.", ".........kkBbk..", "........kbbkk...", ".......kbBbk....", "......kbBbk.....", ".....kkBbk......", "....kbbkk.......", "...kbBBbk.......", "..kbBBbk........", ".kgbBbk.........", ".kggbk..........", "..kkk..........."],
  camp: ["................", ".......k........", "......kCk.......", ".....kcCCk......", "....kccCCCk.....", "...kcccCCCCk....", "..kccckkCCCCk...", ".kccck..kCCCCk..", "kccck....kCCCCk.", "kkkkk....kkkkkk.", "................", ".....ky.yk......", "....kyoyoyk.....", "...kwkoyokwk....", "....kwwkwwk.....", "................"],
  pan: ["................", "................", "................", "....kkkkkkkk....", "..kkPPPPPPPPkk..", ".kPppppppppppPk.", "kPpppnpppppnppPk", "kPppnnppnpppppPk", "kPpppppnnpnppPk.", ".kPppppppppppPk.", "..kkPPPPPPPPkk..", "....kkkkkkkk....", "................", "................", "................", "................"],
  revolver: ["................", "................", "................", ".kkkkkkkkkkk....", "ksssssssssssk...", "kSSSSSSSkSkSkk..", ".kkkkkkkksssssk.", ".......kSsSsSsk.", ".......kkkkkksk.", "........kwk.kkdk", ".......kwWwk.kdk", "......kwWwk...k.", ".....kwWwk......", ".....kwwk.......", ".....kkkk.......", "................"],
  tnt: ["..........y.....", ".........yoy....", "..........kf....", ".........kf.....", "....kkkkkfkkk...", "...ktktktktktk..", "...ktTktTktTtk..", "...kkkkkkkkkkk..", "...kcccccccccck.", "...kckTkTkTkck..", "...kcccccccccck.", "...kkkkkkkkkkk..", "...ktTktTktTtk..", "...ktTktTktTtk..", "...ktTktTktTtk..", "...kkkkkkkkkkk.."],
  smoke: ["................", "................", ".......kkk......", ".....kkGGGk.....", "....kGGGGGGk....", "..kkGGGHGGGkkk..", ".kGGGGHHGGGGGGk.", "kGGGGGGGGGHGGGGk", "kGGHGGGGGGHHGGGk", "kGGHHGGGGGGGGGHk", ".kGGGGGGHHGGGHk.", "..kkGGGHHGGGkk..", "....kkkkkkkk....", "................", "................", "................"] };
const TOOL_ICON_CACHE = {};
function toolIcon(k) { if (TOOL_ICON_CACHE[k]) return TOOL_ICON_CACHE[k]; if (k === "revolver") return (TOOL_ICON_CACHE[k] = renderPixelSprite(REVOLVER_SPRITE.rows, REVOLVER_SPRITE.pal, 16)); const rows = TOOL_PIX[k]; if (!rows) return "";
  const c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d");
  rows.forEach((r, y) => { for (let x = 0; x < 16; x++) { const col = TOOL_PAL[r[x]]; if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } } });
  return (TOOL_ICON_CACHE[k] = c.toDataURL()); }

// ---- from Gemini's icon proposal: a six-shooter sprite and pixel icons for Saddlebag finds ----
const _iconCache = new Map();
function renderPixelSprite(rows, palette, size = 32) {
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  const g = c.getContext("2d");
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const col = palette[ch];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  }
  if (size === 16) return c.toDataURL();
  const out = document.createElement("canvas");
  out.width = out.height = size;
  const og = out.getContext("2d");
  og.imageSmoothingEnabled = false;
  og.drawImage(c, 0, 0, size, size);
  return out.toDataURL();
}
const REVOLVER_SPRITE = {
    pal: {
      O: "#1f140d",
      S: "#94a2b0", // steel mid
      L: "#dce6f0", // steel highlight
      D: "#525e6b", // steel shadow
      W: "#9c5628", // walnut grip
      w: "#c47842", // grip highlight
      G: "#e5b03a", // brass accent
      Y: "#ffe866", // playful pop-spark
    },
    rows: [
      ".............Y..",
      "..............Y.",
      "....OOOOOOOOO...",
      "...OLLLLLLLLLO.Y",
      "..OSSSSSSSSSSO..",
      "..ODGGLGSDDDDO..",
      ".OODGGLGSOOOO...",
      ".OWOSSSSO.......",
      ".OWwOOOGOO......",
      ".OWwWO..O.......",
      "OOWwWO..........",
      "OWwWDO..........",
      "OWWDO...........",
      "OOOO............",
      "................",
      "................",
    ],
  };
const FIND_TEMPLATES = {
  pelt: [
    "....OO....OO....",
    "...OMMO..OMMO...",
    "..OMLLOOOOLLMO..",
    "...OMLLLLLLMO...",
    "....OMLLLLMO....",
    "...OMMLLLLMMO...",
    "..OMMLLLLLLMMO..",
    "..OMMLLDDLLMMO..",
    "...OMMDDDDMMO...",
    "....OMMMMMMO....",
    "...OMMOOOO MMO..",
    "..OMMO....OMMO..",
    "...OO......OO...",
    "................",
    "................",
    "................",
  ].map(r => r.replace(/ /g, ".")),

  gem: [
    "................",
    ".....OOOOOO.....",
    "....OLLLLLLO....",
    "...OLLMMMMLLO...",
    "..OLMMMMMMMMDO..",
    "..OMMMMMMMMMDO..",
    "..OMMMMMMMMMDO..",
    "...OMMMMMMMDO...",
    "....OMMMMMDO....",
    ".....OMMMDO.....",
    "......OMDO......",
    ".......OO.......",
    "................",
    "................",
    "................",
    "................",
  ],

  bottle: [
    "......OOOO......",
    "......OCCO......",
    "......OGGO......",
    "......OGGO......",
    ".....OGLLGO.....",
    "....OGMMMMGO....",
    "....OGLMMMGO....",
    "....OGPPPMGO....",
    "....OGPPPMGO....",
    "....OGMMMMGO....",
    "....OGDDDDGO....",
    "....OGDDDDGO....",
    ".....OOOOOO.....",
    "................",
    "................",
    "................",
  ],

  antler: [
    "..........OO....",
    "...OO....OLLO...",
    "..OLLO...OLMO...",
    "...OLMO..OLMO...",
    "...OLMO.OLMO....",
    "....OLMOOLMO....",
    "....OLLMMLO.....",
    ".....OMMMO......",
    "....OMMDO.......",
    "...OMMDO........",
    "...OMDO.........",
    "..OMDO..........",
    "..OOO...........",
    "................",
    "................",
    "................",
  ],

  feather: [
    "..........OOO...",
    ".........OLLLO..",
    "........OLLMMLO.",
    ".......OLLMMLO..",
    "......OLLMMLO...",
    ".....OLLMMLO....",
    "....OLLMMLO.....",
    "....OODMMO......",
    "...OODMMO.......",
    "...ODDO.........",
    "..ODO...........",
    ".ODO............",
    ".OO.............",
    "................",
    "................",
    "................",
  ],

  fossil: [
    "....OOOOOOOO....",
    "..OOMMMMMMMMOO..",
    ".OMMLLLLLLLLMMO.",
    ".OMLLDDDDDDLLMO.",
    ".OMLDLLLLLLDLMO.",
    ".OMLDLDDDDLDLMO.",
    ".OMLDLDLLDLDLMO.",
    ".OMLDLDLLDLMLMO.",
    ".OMLDLDDDDLMLMO.",
    ".OMLLDDDDLLMMO..",
    "..OOMMMMMMMOO...",
    "....OOOOOOOO....",
    "................",
    "................",
    "................",
    "................",
  ],

  agave: [
    "......OOOO......",
    "....OOMMMMOO....",
    "...OMLLLLLLMO...",
    "..OMLMMMMMMLMO..",
    "..OMLMMLLMMLMO..",
    "..OMMMMMMMMMMO..",
    "..OMDMMMMMMDMO..",
    "...OMDDDDDDMO...",
    "....OODDDDOO....",
    "......OOOO......",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],

  candy: [
    "................",
    "................",
    "................",
    "..OO........OO..",
    ".OLLO..OO..OLLO.",
    ".OLMOOLLLLOOLLO.",
    "..OOMLMMMMMLOO..",
    "..OOMLMMMMMLOO..",
    ".OLMOOMDDMMOLLO.",
    ".OLLO..OO..OLLO.",
    "..OO........OO..",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
};
function findIcon(name, size = 24) {
  const ck = `find:${name}@${size}`;
  if (_iconCache.has(ck)) return _iconCache.get(ck);
  const n = (name || "").toLowerCase();
  let rows = FIND_TEMPLATES.gem;
  let pal = { O: "#24150b", L: "#ffe082", M: "#d9a238", D: "#8f5f16" };

  if (n.includes("pelt") || n.includes("hide") || n.includes("tuft")) {
    rows = FIND_TEMPLATES.pelt;
    if (n.includes("wolf")) pal = { O: "#201a16", L: "#c4c8cc", M: "#848c94", D: "#50565c" };
    else if (n.includes("grizzly") || n.includes("bear")) pal = { O: "#1e120a", L: "#8f5c38", M: "#5e381e", D: "#381e0e" };
    else if (n.includes("bison")) pal = { O: "#1e120a", L: "#7a4e2c", M: "#4e2e16", D: "#2c180a" };
    else if (n.includes("cougar")) pal = { O: "#24160a", L: "#ecc284", M: "#c8904c", D: "#8f5e28" };
    else pal = { O: "#24160a", L: "#d8a86e", M: "#a87440", D: "#724a24" };
  } else if (n.includes("tequila") || n.includes("bottle")) {
    rows = FIND_TEMPLATES.bottle;
    pal = { O: "#22140a", C: "#b67c46", G: "#d8e6dc", L: "#fff2a6", M: "#e09a28", D: "#9e5c12", P: "#f5e6c8" };
  } else if (n.includes("antler") || n.includes("horn") || n.includes("rattle")) {
    rows = FIND_TEMPLATES.antler;
    pal = { O: "#24160c", L: "#f0e2c4", M: "#c4ae84", D: "#846e4c" };
  } else if (n.includes("feather")) {
    rows = FIND_TEMPLATES.feather;
    pal = { O: "#1e1612", L: "#f5f2eb", M: "#8a684c", D: "#3b281c" };
  } else if (n.includes("fossil")) {
    rows = FIND_TEMPLATES.fossil;
    pal = { O: "#261c14", L: "#f2e6cc", M: "#c4b08e", D: "#7a684e" };
  } else if (n.includes("turquoise")) {
    rows = FIND_TEMPLATES.gem;
    pal = { O: "#122424", L: "#8ef2e8", M: "#34b8b0", D: "#1c7474" };
  } else if (n.includes("sapphire")) {
    rows = FIND_TEMPLATES.gem;
    pal = { O: "#10182b", L: "#8cc4ff", M: "#2c6ee0", D: "#183e8f" };
  } else if (n.includes("silver")) {
    rows = FIND_TEMPLATES.gem;
    pal = { O: "#1e2226", L: "#f2f6fa", M: "#aeb8c4", D: "#66707c" };
  } else if (n.includes("jasper")) {
    rows = FIND_TEMPLATES.gem;
    pal = { O: "#26100e", L: "#f08068", M: "#b83624", D: "#6e1c12" };
  } else if (n.includes("agate")) {
    rows = FIND_TEMPLATES.gem;
    pal = { O: "#142214", L: "#a8e09e", M: "#4e9450", D: "#28582c" };
  } else if (n.includes("roasted agave")) {
    rows = FIND_TEMPLATES.agave;
    pal = { O: "#261208", L: "#e89c4a", M: "#b05e20", D: "#6e320e" };
  } else if (n.includes("agave")) {
    rows = FIND_TEMPLATES.agave;
    pal = { O: "#142420", L: "#9ce0d0", M: "#56a694", D: "#2c665a" };
  } else if (n.includes("candy")) {
    rows = FIND_TEMPLATES.candy;
    pal = { O: "#2b1020", L: "#ff9ed2", M: "#e8489c", D: "#9e1c62" };
  } else if (n.includes("prickly pear")) {
    rows = FIND_TEMPLATES.agave;
    pal = { O: "#2b0e1e", L: "#ff7ab8", M: "#c82864", D: "#7c143c" };
  }

  const url = renderPixelSprite(rows, pal, size);
  _iconCache.set(ck, url);
  return url;
}
function heldItem() { const it = G.hotbar[G.slot]; return it === undefined ? null : it; }

// ---------- Toasts & tips ----------
const toastQ = []; let toastT = 0, lastTip = "", tipT = 0;
function toast(msg) { toastQ.push(msg); if (toastQ.length > 4) toastQ.shift(); }
function tip(msg) { if (msg === lastTip && tipT > 0) return; lastTip = msg; tipT = 4; toast(msg); }
function updateToasts(dt) { tipT -= dt; toastT -= dt;
  if (toastT <= 0 && toastQ.length) { const el = $("toast"); el.textContent = toastQ.shift(); el.classList.add("show"); toastT = 3.2 + Math.min(3, el.textContent.length / 40); SFX.click(); }
  else if (toastT <= 0) $("toast").classList.remove("show"); }

// ---------- HUD ----------
let hudCache = "";
function refreshHud() { hudCache = ""; }
// gold-trimmed bar at the top during boss fights: ranch bosses (3 hits) and Baron Ironjaw's 3-phase finale
let bossCache = "";
function updateBossBar() {
  let name = "", left = 0, total = 0;
  if (typeof FIN !== "undefined" && FIN.on && G.act4 && G.act4.fight >= 1 && G.act4.fight <= 3) { const f = G.act4.fight;
    if (f === 1) { total = 3; left = G.act4.shields.filter(Boolean).length; name = "🎩 BARON IRONJAW — PHASE 1: ARMOUR"; }
    else if (f === 2) { total = 1; left = 1; name = "🎩 BARON IRONJAW — PHASE 2: OVERHEATING VALVE"; }
    else { const b = FIN.baron; total = 3; left = b ? Math.max(0, 3 - b.hits) : 3; name = "🎩 BARON IRONJAW — PHASE 3: THE BARON"; } }
  else { const b = G.entities.find(e => e.role === "boss" && e.state !== "wait" && e.state !== "beaten" && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 45);
    if (b && BOSSES[b.bossKey]) { name = "🤠 " + BOSSES[b.bossKey].name.toUpperCase(); total = 3; left = 3 - b.hits; } }
  const k = name + left; if (k === bossCache) return; bossCache = k; const el = $("bossbar");
  if (!name) { el.style.display = "none"; return; }
  el.style.display = "block"; el.querySelector(".bname").textContent = name;
  el.querySelector(".bpips").innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < left ? "" : "gone"}"></i>`).join(""); }
function updateHud() { updateBossBar();
  const J = G.jobs.active && JOBS[G.jobs.active], st = STORY[G.story.step];
  const s = `${G.gold}|${P.hp}|${G.jobs.n}|${G.jobs.active}|${G.story.step}|${G.regionKey}|${G.buckle}|${G.qdStar}|${G.act4.marshal}`;
  if (s !== hudCache) { hudCache = s;
    $("gold").textContent = `💰 ${G.gold}${G.buckle ? " 🏆" : ""}${G.qdStar ? " ⭐" : ""}${G.act4.marshal ? " 🌟" : ""}`;
    $("hp").textContent = "❤".repeat(Math.ceil(P.hp / 2)) + "♡".repeat(Math.max(0, Math.ceil((P.maxHp - P.hp) / 2)));
    $("obj").innerHTML = (st ? `⭐ ${st.text}` : "") + (J ? `<br>📋 ${J.title}: ${G.jobs.n}/${J.goal}` : "");
    const R = REGIONS.find(r => r.key === G.regionKey); $("region").textContent = R ? `${R.icon} ${R.name}` : ""; }
  // crosshair progress (mining / spyglass study)
  const prog = G.mine ? G.mine.t / G.mine.need : G.studyT > 0 ? G.studyT / 1.5 : 0;
  $("cross").style.background = prog > 0 ? `conic-gradient(#ffd34a ${prog * 360}deg, transparent 0)` : "none";
  const te = G.started && !G.uiOpen ? targetEntity({ rifle: 70, spyglass: 90, lasso: lassoReach() }[heldItem()] || 5) : null; // something clickable under the cross: gold cross + a label
  const lab = te ? aimLabel(te.e, heldItem()) : "";
  if (lab !== hudAim) { hudAim = lab; $("dot").classList.toggle("aim", !!lab); $("aimLabel").textContent = lab; $("aimLabel").style.display = lab ? "block" : "none"; }
  // compass
  const deg = ((-P.yaw * 180 / Math.PI) % 360 + 360) % 360, dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]; $("compass").textContent = dirs[Math.round(deg / 45) % 8];
  // plaque nearby
  const inf = nearInfo(); $("prompt").style.display = inf ? "block" : "none"; if (inf) $("prompt").textContent = `📜 ${G.touch ? "Tap here" : G.pad ? "D-pad ↓" : "F"}: ${inf.title}`;
  $("hurt").style.opacity = G.hurtT > 0 ? 0.5 : 0; $("fade").style.opacity = G.fadeT > 0 ? Math.min(1, G.fadeT) : 0;
}
let hudAim = "";
// what a click would do to the thing under the crosshair
function aimLabel(e, it) {
  const sp = e.sp, nm = sp ? sp.name : "";
  if (e.kind === "horse") return it === "lasso" ? `🪢 Rope the ${e.br ? e.br.name : "horse"}` : e.tame ? `🐎 Ride ${e.name || "your horse"}` : `🐎 Tame the wild ${e.br ? e.br.name : "horse"}`;
  if (e.kind === "folk") return e.role === "peddler" ? "🛒 Peddler's wagon" : e.event === "stuck" ? "🐎 Pull the wagon out" : `💬 Talk${e.def ? ": " + e.def.role : ""}`;
  if (e.kind === "bandit") return it === "lasso" ? "🪢 Rope the bandit" : "🤠 Bandit (lasso them!)";
  if (e.kind === "guard" || e.kind === "posse" || e.kind === "baron" || e.kind === "boss") return it === "lasso" ? "🪢 Rope them" : { guard: "💂 Guard", posse: "🤠 Posse", baron: "🎩 The Baron", boss: "🤠 Ranch boss" }[e.kind];
  if (!sp) return "";
  if (it === "spyglass") return `🔭 Study: ${nm}`; if (it === "rifle") return `🎯 ${nm}`; if (it === "lasso") return `🪢 Rope: ${nm}`;
  return sp.danger ? `⚠️ ${nm}: keep away!` : `🐾 ${nm}: click for a fact`; }
function nearInfo() { let best = null, bd = 5; for (const i of INFO) { const d = Math.hypot(i.x - P.pos.x, i.z - P.pos.z, (i.y - P.pos.y) * 0.5); if (d < bd) { bd = d; best = i; } } return best; }
function readInfo() { const i = nearInfo(); if (!i) return; openPanel(`<h2>📜 ${i.title}</h2><p>${i.text}</p><button class="close" data-act="close">Close</button>`, () => closePanel()); }

// ---------- Hotbar & inventory ----------
function refreshHotbar() {
  const el = $("hotbar"); el.innerHTML = "";
  G.hotbar.forEach((it, i) => { const d = document.createElement("div"); d.className = "slot" + (i === G.slot ? " sel" : "");
    if (typeof it === "number") { d.innerHTML = `<img src="${blockIcon(it, 32)}"><b>${G.inv[it] || 0}</b>`; d.title = BLOCK[it].name; }
    else if (it && TOOLS[it]) { d.innerHTML = `<img class="tool" src="${toolIcon(it)}">${typeof G.kit?.[it] === "number" ? `<b>${G.kit[it]}</b>` : ""}`; d.title = TOOLS[it].name; }
    d.onpointerdown = ev => { ev.stopPropagation(); selectSlot(i); }; el.appendChild(d); });
  const it = heldItem(); $("held").textContent = typeof it === "number" ? BLOCK[it].name : it ? TOOLS[it].name : ""; }
function selectSlot(i) { G.slot = (i + G.hotbar.length) % G.hotbar.length; refreshHotbar(); SFX.click();
  const it = heldItem(); if (it === "spyglass") tip("🔭 Hold the action button on an animal to study it."); if (it === "camp") tip("⛺ Look at the ground out in the wild and click: 1 campfire, 2 tent, 3 hitching post, 4 beans & sleep."); }
function openInventory() {
  const blocks = Object.entries(G.inv).filter(([, n]) => n > 0).map(([id]) => +id);
  let h = `<h2>🎒 Saddlebag</h2><p class="small">Click a block to put it in hotbar slot ${G.slot + 1}${G.slot < 5 ? " (pick one of slots 6–9 first)" : ""}.</p><div class="grid">`;
  h += blocks.map(id => `<button data-act="pick" data-k="${id}" ${G.slot < 5 ? "disabled" : ""}><img src="${blockIcon(id, 24)}"> ${BLOCK[id].name}<br><small>×${G.inv[id]}</small></button>`).join("") + "</div>";
  const items = Object.entries(G.items).filter(([, n]) => n > 0);
  if (items.length) h += `<h3>Finds</h3><div class="finds">${items.map(([n, c]) => `<span class="find"><img src="${findIcon(n, 16)}"> ${n} <b>×${c}</b></span>`).join("")}</div>`;
  const jn = Object.keys(G.journal); h += `<h3>📔 Field Journal (${jn.length}/${Object.keys(SPECIES).length})</h3><p class="small">${jn.map(k => SPECIES[k].name).join(" · ") || "Use the 🔭 spyglass on animals to fill it."}</p>`;
  if (G.myHorse && !G.myHorse.gone) h += `<p>🐎 Your horse: <b>${G.myHorse.name}</b> (${COATS[G.myHorse.coat].name})</p>`;
  h += `<button class="close" data-act="close">Close (E)</button>`;
  openPanel(h, (a, k) => { if (a === "close") return closePanel(); if (a === "pick") { G.hotbar[G.slot] = +k; refreshHotbar(); closePanel(); } }); }

// ---------- Panels ----------
let panelCb = null;
function openPanel(html, cb) { const p = $("panel"); p.innerHTML = html; p.style.display = "block"; panelCb = cb; G.uiOpen = true; if (document.pointerLockElement) document.exitPointerLock(); }
function closePanel() { if (typeof DIAL !== "undefined") DIAL.open = false; $("panel").style.display = "none"; G.uiOpen = G.paused || $("title").style.display === "flex"; panelCb = null; if (!G.touch && G.started && !G.uiOpen) lockPointer(); }
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act]"); if (!b || b.disabled) return; const box = b.closest("#panel"); if (box && panelCb) { ev.stopPropagation(); panelCb(b.dataset.act, b.dataset.k); } });

// ---------- Keyboard & mouse ----------
let lastW = 0;
function toggleView() { G.view = G.view === 3 ? 1 : 3; toast(G.view === 3 ? "🎥 Third person: you see your hero" : "👀 First person: through your hero's eyes"); }
function lockPointer() { const c = G.renderer.domElement; if (c.requestPointerLock && !G.touch) c.requestPointerLock(); }
addEventListener("keydown", e => {
  if (e.repeat && !["KeyW", "KeyA", "KeyS", "KeyD", "Space"].includes(e.code)) return; audioInit();
  if (G.uiOpen) { if (e.code === "Escape" || e.code === "KeyE" || e.code === "KeyM" || e.code === "KeyF") { if ($("bigmap").style.display === "block") toggleMap(); else closePanel(); } return; }
  if (!G.started) return;
  if (e.code === "Escape" || e.code === "KeyP" || e.code === "KeyH") { pauseGame(); return; }
  keys[e.code] = true;
  if (e.code === "KeyW" && !e.repeat) { const t = performance.now(); if (t - lastW < 280) G.runToggle = true; lastW = t; }
  if (e.code.startsWith("Digit") || e.code === "Minus" || e.code === "Equal") { const n = e.code === "Minus" ? 11 : e.code === "Equal" ? 12 : +e.code.slice(5) || 10; if (n >= 1 && n <= G.hotbar.length) selectSlot(n - 1); }
  if (e.code === "KeyX") toggleDeadEye();
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") { if (P.riding) G.input.dismount = true; }
  if (e.code === "KeyE") openInventory();
  if (e.code === "KeyM") toggleMap();
  if (e.code === "KeyR") whistle();
  if (e.code === "KeyV") toggleView();
  if (e.code === "KeyF") readInfo();
  if (e.code === "KeyB") { G.music = !G.music; toast(G.music ? "🎵 Music on" : "🔇 Music off"); }
  if (e.code === "KeyN") { G.sound = !G.sound; toast(G.sound ? "🔊 Sound on" : "🔇 All sound off"); }
  if (e.code === "KeyQ") { selectSlot(G.slot - 1); }
});
addEventListener("keyup", e => { keys[e.code] = false; if (e.code === "KeyW") G.runToggle = false; });
addEventListener("mousemove", e => { if (document.pointerLockElement && !G.uiOpen) { P.yaw -= e.movementX * 0.0025 * G.sens; P.pitch = clamp(P.pitch - e.movementY * 0.0025 * G.sens, -1.5, 1.5); } });
addEventListener("mousedown", e => {
  audioInit(); if (!G.started || G.uiOpen || G.touch) return;
  if (!document.pointerLockElement) { lockPointer(); return; }
  if (e.button === 0) { if (e.shiftKey) secondaryAction(); else { G.input.act = true; actionDown(); } }
  if (e.button === 2) secondaryAction(); });
addEventListener("mouseup", e => { if (e.button === 0 && G.input.act) { G.input.act = false; actionUp(); } });
addEventListener("contextmenu", e => e.preventDefault());
// mouse wheel / two-finger trackpad swipe / pinch = zoom (third person: camera distance; first person: a closer view)
addEventListener("wheel", e => { if (!G.started || G.uiOpen) return; e.preventDefault();
  const d = clamp(e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 4 : 1), -120, 120) * 0.004;
  G.camZoom = clamp((G.camZoom || 1) * (1 + d), 0.45, 1.9); }, { passive: false });
document.addEventListener("pointerlockchange", () => { if (typeof TEST !== "undefined" && TEST.autostart) return; if (!document.pointerLockElement && G.started && !G.uiOpen && !G.paused && !G.touch) pauseGame(); });

// ---------- Touch ----------
const touch = { move: null, look: null, mx: 0, my: 0 };
function setupTouch() {
  G.touch = true; document.body.classList.add("touch"); G.autoJump = true;
  const tc = $("touchzone");
  tc.addEventListener("touchstart", e => { audioInit(); for (const t of e.changedTouches) {
    if (t.clientX < innerWidth * 0.42 && !touch.move) { touch.move = { id: t.identifier, x: t.clientX, y: t.clientY }; const s = $("stick"); s.style.display = "block"; s.style.left = t.clientX - 60 + "px"; s.style.top = t.clientY - 60 + "px"; }
    else if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY, t: performance.now(), sx: t.clientX, sy: t.clientY }; } e.preventDefault(); }, { passive: false });
  tc.addEventListener("touchmove", e => { for (const t of e.changedTouches) {
    if (touch.move && t.identifier === touch.move.id) { touch.mx = clamp((t.clientX - touch.move.x) / 50, -1.6, 1.6); touch.my = clamp((t.clientY - touch.move.y) / 50, -1.6, 1.6); $("knob").style.transform = `translate(${clamp(touch.mx, -1, 1) * 40}px,${clamp(touch.my, -1, 1) * 40}px)`; }
    if (touch.look && t.identifier === touch.look.id) { P.yaw -= (t.clientX - touch.look.x) * 0.006 * G.sens; P.pitch = clamp(P.pitch - (t.clientY - touch.look.y) * 0.006 * G.sens, -1.5, 1.5); touch.look.x = t.clientX; touch.look.y = t.clientY; } } e.preventDefault(); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) {
    if (touch.move && t.identifier === touch.move.id) { touch.move = null; touch.mx = touch.my = 0; $("stick").style.display = "none"; $("knob").style.transform = ""; }
    if (touch.look && t.identifier === touch.look.id) { // a quick tap on the world = smart action on what's under the finger
      if (performance.now() - touch.look.t < 250 && Math.hypot(t.clientX - touch.look.sx, t.clientY - touch.look.sy) < 12) tapAt(t.clientX, t.clientY);
      touch.look = null; } } };
  tc.addEventListener("touchend", end); tc.addEventListener("touchcancel", end);
  const btn = (id, down, up) => { const b = $(id); b.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); audioInit(); b.classList.add("on"); down(); }, { passive: false });
    b.addEventListener("touchend", e => { e.preventDefault(); b.classList.remove("on"); up && up(); }, { passive: false }); };
  btn("bAct", () => { G.input.act = true; actionDown(); }, () => { G.input.act = false; actionUp(); });
  btn("bJump", () => G.input.tjump = true, () => G.input.tjump = false);
  btn("bUse", () => secondaryAction());
  btn("bDown", () => { if (P.riding) G.input.dismount = true; G.input.tduck = true; }, () => { G.input.tduck = false; });
  btn("bWhistle", () => whistle()); btn("bDeadEye", () => toggleDeadEye());
  btn("bView", toggleView);
  btn("bMap", () => toggleMap()); $("helpBtn").addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); openHelp(); }, { passive: false }); btn("bInv", () => openInventory()); btn("bPause", () => pauseGame());
  $("prompt").addEventListener("touchstart", e => { e.preventDefault(); readInfo(); }, { passive: false });
}
function tapAt(cx, cy) { // aim the camera ray at the tapped point for one smart action
  const ndc = new THREE.Vector2(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1), rc = new THREE.Raycaster(); rc.setFromCamera(ndc, G.camera);
  const save = { yaw: P.yaw, pitch: P.pitch }, d = rc.ray.direction; G.tapDir = d.clone(); actionDown(); actionUp(); G.tapDir = null; Object.assign(P, save); }

// ---------- Controller ----------
const padPrev = {};
// On menus and the title screen the left stick moves a round pointer, A (either bottom or right face button) clicks what it's on,
// the right stick scrolls, B / + close the menu. With nothing under the pointer, A also closes (or starts the game on the title).
const padCur = { x: innerWidth / 2, y: innerHeight / 2, el: null, hover: null, used: false };
function padMenu(gp, dt, b, pressed, dz) {
  const c = padCur.el || (padCur.el = $("padCursor")), ax = [0, 1, 2, 3].map(i => dz(gp.axes[i] || 0));
  if (ax[0] || ax[1]) padCur.used = true;
  c.style.display = padCur.used ? "block" : "none";
  padCur.x = clamp(padCur.x + ax[0] * Math.abs(ax[0]) * 1100 * dt, 0, innerWidth - 1); padCur.y = clamp(padCur.y + ax[1] * Math.abs(ax[1]) * 1100 * dt, 0, innerHeight - 1);
  c.style.left = padCur.x + "px"; c.style.top = padCur.y + "px";
  const panelUp = $("panel").style.display === "block", scr = panelUp ? $("panel") : !G.started ? $("title") : G.paused ? $("pausebox") : $("bigmap").style.display === "block" ? null : $("panel"); if (scr) scr.scrollTop += ax[3] * 800 * dt;
  const el = padCur.used ? document.elementFromPoint(padCur.x, padCur.y) : null, t = el && el.closest("button, select, .char, [data-act]");
  if (t !== padCur.hover) { if (padCur.hover) padCur.hover.classList.remove("padHover"); padCur.hover = t; if (t) t.classList.add("padHover"); }
  const close = () => { if (panelUp) closePanel(); else if (G.paused) resumeGame(); else if ($("bigmap").style.display === "block") toggleMap(); else closePanel(); };
  if (pressed(0) || pressed(1)) { if (t && !t.disabled) { if (t.tagName === "SELECT") { t.selectedIndex = (t.selectedIndex + 1) % t.options.length; t.dispatchEvent(new Event("change", { bubbles: true })); } else t.click(); }
    else if (!G.started) $("playBtn").click(); else if (pressed(1)) close(); }
  if (pressed(9)) { if (panelUp) closePanel(); else if (!G.started) $("playBtn").click(); else close(); }
}
function pollPad(dt) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const gp = [...pads].find(p => p && p.connected); G.pad = !!gp;
  document.body.classList.toggle("haspad", G.pad);
  if (!gp) return null;
  const b = i => gp.buttons[i] && gp.buttons[i].pressed, pressed = i => b(i) && !padPrev[i], dz = v => Math.abs(v) < 0.18 ? 0 : v;
  if (!G.started || G.uiOpen || G.paused) { padMenu(gp, dt, b, pressed, dz); for (let i = 0; i < 17; i++) padPrev[i] = b(i); return null; }
  padCur.el && (padCur.el.style.display = "none");
  P.yaw -= dz(gp.axes[2] || 0) * dt * 2.6 * G.sens; P.pitch = clamp(P.pitch - dz(gp.axes[3] || 0) * dt * 2.2 * G.sens, -1.5, 1.5);
  if (pressed(7)) { G.input.act = true; actionDown(); } if (!b(7) && padPrev[7]) { G.input.act = false; actionUp(); }
  if (pressed(6)) secondaryAction(); if (pressed(1) && P.riding) G.input.dismount = true; if (pressed(3)) whistle(); if (pressed(2)) openInventory();
  if (pressed(4)) selectSlot(G.slot - 1); if (pressed(5)) selectSlot(G.slot + 1); if (pressed(9)) pauseGame(); if (pressed(12)) toggleMap(); if (pressed(13)) readInfo();
  if (pressed(11)) toggleView(); if (pressed(10)) G.padRun = !G.padRun; if (pressed(14)) toggleDeadEye(); if (pressed(8)) openHelp("pad");
  const out = { fwd: -dz(gp.axes[1] || 0), strafe: dz(gp.axes[0] || 0), jump: b(0), duck: b(1) };
  if (Math.hypot(out.fwd, out.strafe) < 0.2) G.padRun = false;
  for (let i = 0; i < 17; i++) padPrev[i] = b(i); return out; }

function readInput(dt) {
  const I = G.input, k = c => keys[c] ? 1 : 0;
  I.fwd = k("KeyW") + k("ArrowUp") - k("KeyS") - k("ArrowDown"); I.strafe = k("KeyD") - k("KeyA");
  if (k("ArrowLeft")) P.yaw += dt * 2.2; if (k("ArrowRight")) P.yaw -= dt * 2.2;
  I.jump = !!keys.Space || !!I.tjump; I.duck = !!(keys.ShiftLeft || keys.ShiftRight || I.tduck); I.run = !!(keys.ControlLeft || G.runToggle);
  if (G.touch && touch.move) { I.fwd = -touch.my; I.strafe = touch.mx; I.run = Math.hypot(touch.mx, touch.my) > 1.15; }
  const pad = pollPad(dt); if (pad) { if (pad.fwd || pad.strafe) { I.fwd = pad.fwd; I.strafe = pad.strafe; } I.jump = I.jump || pad.jump; I.duck = I.duck || pad.duck; I.run = I.run || G.padRun; }
  if (I.act) G.actHeld += dt; }

// ---------- Maps ----------
let mapCanvas = null; const MS = WX / 256, BMS = WX / 512; // blocks per map pixel (minimap image, big map)
function buildMapImage(cb) { // the whole frontier at 1 pixel = MS blocks, painted from the terrain generator
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), im = g.createImageData(S, S); let row = 0;
  const step = () => { const t0 = performance.now();
    while (row < S && performance.now() - t0 < 30) { for (let i = 0; i < S; i++) { const x = i * MS + MS / 2, z = row * MS + MS / 2, t = terrain(x, z), o = (row * S + i) * 4;
        let col; if (t.wl) col = [60, 120, 196]; else { const surf = surfaceFor(t.reg, t.sub, t.h - 1, false) || rockFor(t.reg, t.sub, t.h - 1, t.h - 1, x, z); col = TOPCOL[surf]; }
        const sh = 0.7 + (t.h - 20) * 0.012; im.data[o] = clamp(col[0] * sh, 0, 255); im.data[o + 1] = clamp(col[1] * sh, 0, 255); im.data[o + 2] = clamp(col[2] * sh, 0, 255); im.data[o + 3] = 255; } row++; }
    if (row < S) { $("loadtxt").textContent = `Drawing the map of the frontier… ${Math.round(row / S * 100)}%`; requestAnimationFrame(step); return; }
    g.putImageData(im, 0, 0); g.strokeStyle = "#3a2a1a"; g.lineWidth = 1.2; g.beginPath(); TRACK.samples.forEach((s, i) => { if (i % 8) return; i ? g.lineTo(s.x / MS, s.z / MS) : g.moveTo(s.x / MS, s.z / MS); }); g.closePath(); g.stroke();
    mapCanvas = c; cb(); };
  step(); }
const MAP_MARKS = () => [...TOWNS.map(t => ({ x: t.cx, z: t.cz, icon: REGIONS.find(r => r.key === t.region).icon, name: t.name })),
  { x: HIDEOUT.x, z: HIDEOUT.z, icon: "🏕️", name: "Canyon Hideout" }, { x: LM.yellow.cx, z: LM.yellow.cz, icon: "♨️", name: "Geyser basin" }, { x: LM.hell.cx, z: LM.hell.cz, icon: "🦖", name: "Hell Creek" },
  ...RANCHES.map(r => ({ x: r.cx, z: r.cz, icon: cleared(r.key) ? "🏡" : "🏚️", name: r.name })), ...(GAP1.rails.length && !G.act2.gap1 ? [{ x: GAP1.x, z: GAP1.z, icon: "🪨", name: "Rockslide" }] : []), ...(GAP2.cells.length && !G.act3.gap2 ? [{ x: GAP2.x, z: GAP2.z, icon: "🔥", name: "Burned trestle" }] : []),
  ...(() => { const ev = STORY[G.story.step] && STORY[G.story.step].ev, S = finSite(); return ev === "baron" ? [{ x: S.ax, z: S.az, icon: "🚂", name: "Baron's Railyard" }] : ev === "spike" ? [{ x: S.sx, z: S.sz, icon: "✨", name: "Golden Spike" }] : []; })(),
  { ...(() => { const S = qdSpot(); return { x: S.px, z: S.pz, icon: "🔫", name: "Quick-Draw" }; })() }, ...(TR.on ? [(() => { const c = carPose(0); return { x: c.x, z: c.z, icon: "🚂", name: "Gold Express" }; })()] : []),
  { x: bankT().cx - 29, z: bankT().cz + 16, icon: G.act2.heistDone ? "🏦" : "💰", name: "Frontier Bank" }, { x: LM.monument.cx, z: LM.monument.cz, icon: "🗿", name: "Monument buttes" }, { x: LM.tent.cx, z: LM.tent.cz, icon: "⛰️", name: "Tent Rocks" }, { x: LM.ghost.cx, z: LM.ghost.cz - 20, icon: "🏜️", name: "Striped cliffs" }];
function drawMinimap() {
  if (!mapCanvas) return; const c = $("minimap"), g = c.getContext("2d"), S = c.width, px = P.pos.x / MS, pz = P.pos.z / MS, half = 80 / MS;
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 6.29); g.clip();
  g.drawImage(mapCanvas, px - half, pz - half, half * 2, half * 2, 0, 0, S, S);
  const k = S / (half * 2); g.font = "13px sans-serif"; g.textAlign = "center";
  for (const m of [...MAP_MARKS(), ...FOLK_MARKS()]) { const x = (m.x / MS - px) * k + S / 2, y = (m.z / MS - pz) * k + S / 2; if (x > -10 && y > -10 && x < S + 10 && y < S + 10) g.fillText(m.icon, x, y + 5); }
  if (G.thief) { const x = (G.thief.x / MS - px) * k + S / 2, y = (G.thief.z / MS - pz) * k + S / 2; g.fillText("🤠", clamp(x, 8, S - 8), clamp(y, 8, S - 8)); }
  if (G.myHorse && !G.myHorse.gone && P.riding !== G.myHorse) { const x = (G.myHorse.pos.x / MS - px) * k + S / 2, y = (G.myHorse.pos.z / MS - pz) * k + S / 2; g.fillText("🐎", clamp(x, 8, S - 8), clamp(y, 8, S - 8)); }
  g.restore(); g.save(); g.translate(S / 2, S / 2); g.rotate(-P.yaw); g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(0, 3); g.lineTo(-5, 6); g.closePath(); g.fill(); g.stroke(); g.restore(); }
function toggleMap() {
  const m = $("bigmap"); if (m.style.display === "block") { m.style.display = "none"; G.uiOpen = false; if (!G.touch) lockPointer(); return; }
  if (!mapCanvas) return; m.style.display = "block"; G.uiOpen = true; if (document.pointerLockElement) document.exitPointerLock();
  const c = $("bigmapc"), g = c.getContext("2d"); c.width = c.height = 512; g.imageSmoothingEnabled = false; g.drawImage(mapCanvas, 0, 0, 512, 512);
  g.font = "bold 14px sans-serif"; g.textAlign = "center";
  for (const m2 of MAP_MARKS()) { const x = m2.x / BMS, y = m2.z / BMS; g.font = "20px sans-serif"; g.fillText(m2.icon, x, y + 6); g.font = "bold 12px sans-serif"; g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 3; g.strokeText(m2.name, x, y + 22); g.fillText(m2.name, x, y + 22); g.fillStyle = "#000"; }
  for (const r of REGIONS) { g.font = "bold 18px serif"; g.fillStyle = "rgba(60,30,10,0.55)"; g.fillText(r.name.toUpperCase(), r.cx / BMS, r.cz / BMS - 40); }
  g.fillStyle = "#e33"; g.beginPath(); g.arc(P.pos.x / BMS, P.pos.z / BMS, 6, 0, 6.29); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke();
  $("mapinfo").textContent = "🔴 You · 🐎 the railroad loops past every town · tap or press M to close"; }
$("bigmap").addEventListener("click", () => toggleMap());

// ---------- Pause menu ----------
function pauseGame() { if (!G.started) return; G.paused = true; G.uiOpen = true; if (document.pointerLockElement) document.exitPointerLock(); renderPause(); $("pause").style.display = "flex"; }
function resumeGame() { G.paused = false; G.uiOpen = false; $("pause").style.display = "none"; if (!G.touch) lockPointer(); }
function renderPause() {
  const opt = (k, label, vals) => `<label>${label} <select data-set="${k}">${vals.map(([v, t]) => `<option value="${v}" ${String(G[k]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
  $("pausebox").innerHTML = `<h2>⏸ Paused</h2>
    <button id="resume">▶ Keep riding</button>
    <div class="opts">
      ${opt("view", "Camera", [[3, "Third person"], [1, "First person"]])}
      ${opt("renderDist", "View distance", [[4, "Short (phones)"], [6, "Medium"], [8, "Far"], [10, "Very far"]])}
      ${opt("hunting", "Hunting", [["trapper", "Trapper (game & predators)"], ["predators", "Predators only"], ["peaceful", "Peaceful: study only"]])}
      ${opt("peaceful", "Wild animals", [[false, "Can attack (with warnings)"], [true, "Never attack"]])}
      ${opt("music", "Music", [[true, "On"], [false, "Off"]])}
      ${opt("autoJump", "Auto-jump", [[false, "Off"], [true, "On"]])}
      ${opt("sens", "Look speed", [[0.6, "Slow"], [1, "Normal"], [1.5, "Fast"]])}
    </div>
    <div class="row2"><button id="bHelp">❓ How to play</button><button id="bExport">💾 Back up my game</button><button id="bImport">📂 Load a backup</button><button id="bChar">🤠 Change hero</button><button id="bReset">🗑 Start over</button></div>
    <div class="small controls">All the controls for keyboard, controller and touch: <b>❓ How to play</b> (F1, or Select on a controller).</div>`;
  $("resume").onclick = resumeGame; $("bHelp").onclick = () => { resumeGame(); openHelp(); };
  for (const s of $("pausebox").querySelectorAll("select")) s.onchange = () => { const k = s.dataset.set, v = s.value; G[k] = v === "true" ? true : v === "false" ? false : isNaN(+v) ? v : +v; G.saveDirty = true; if (k === "renderDist") applyRenderDist(); };
  $("bExport").onclick = exportSave; $("bImport").onclick = () => $("importFile").click();
  $("bChar").onclick = () => { $("pause").style.display = "none"; showTitle(true); };
  $("bReset").onclick = () => { if (confirm("Start the whole adventure again? Your world, gold and horse will be gone.") && confirm("Really? Make a backup first if you might want it back.")) { localStorage.removeItem(SAVE_KEY); location.reload(); } }; }

// ---------- Title & character select ----------
function showTitle(changing) {
  G.uiOpen = true; $("title").style.display = "flex";
  $("chars").innerHTML = CHARACTERS.map((c, i) => `<button class="char ${i === G.character ? "sel" : ""}" data-i="${i}"><img src="${portrait(c)}"><b>${c.name}</b><small>${c.kind === "cowgirl" ? "Cowgirl" : "Cowboy"} · ${c.blurb}</small></button>`).join("");
  for (const b of $("chars").querySelectorAll(".char")) b.onclick = () => { G.character = +b.dataset.i; for (const x of $("chars").querySelectorAll(".char")) x.classList.toggle("sel", x === b); SFX.click(); };
  $("playBtn").textContent = changing ? "✔ Ride on" : G.hasSave ? "▶ Continue the adventure" : "▶ Start the adventure";
  $("playBtn").onclick = () => { audioInit(); $("title").style.display = "none"; setCharacter(G.character); G.saveDirty = true;
    if (changing) { G.paused = false; G.uiOpen = false; if (!G.touch) lockPointer(); return; } startGame(); }; }

// ---------- ❓ How to play: keyboard & mouse · controller · touch ----------
const HELP = {
  pc: { tab: "🖱️ Keyboard & mouse", groups: [
    ["🚶 Moving", [["W A S D", "walk"], ["Mouse", "look around"], ["Space", "jump (or climb a ladder)"], ["Ctrl, or double-tap W", "run"], ["V", "first / third person camera"]]],
    ["🐎 Riding", [["Left click a horse", "climb on (wild ones buck, hold on to tame them!)"], ["W + Ctrl", "gallop"], ["Shift", "get off"], ["R", "whistle for your horse"]]],
    ["✋ Doing things", [["Left click", "the smart action: use the tool in your hand, talk, open things"], ["Hold left click", "mine a block (with the pickaxe or a block in hand)"], ["Right click", "place a block / use something"], ["F", "read a sign or plaque"]]],
    ["🎒 Menus", [["1 – 9, 0, −, =", "pick a hotbar slot (or Q)"], ["Wheel / two fingers", "zoom in and out"], ["E", "saddlebag (inventory)"], ["M", "big map"], ["Esc / P", "pause & settings"], ["F1 or ?", "this help"], ["B / N", "music / all sound on or off"]]],
    ["🤠 Rodeo & heists", [["A / D", "lean against the bucking animal"], ["Space", "grip the horn as it leaps"], ["X", "Dead Eye slow motion (needs the pop-revolver)"], ["A / D + Space", "turn the vault dial, then try the number"]]],
    ["🔫 Quick-Draw", [["Wait for DRAW!", "then snap your aim up and click"], ["X after the bell", "a short Dead Eye"]]],
    ["🚂 Train heist", [["Space while galloping beside it", "LEAP onto the train"], ["Hold Shift", "duck in tunnels"], ["Left click on the coupling", "uncouple the vault car"]]],
  ] },
  pad: { tab: "🎮 Controller", groups: [
    ["🚶 Moving", [["Left stick", "walk (click it to run / gallop)"], ["Right stick", "look around"], ["A", "jump (or climb a ladder)"], ["R3 (click right stick)", "first / third person camera"]]],
    ["🐎 Riding", [["ZR / RT at a horse", "climb on"], ["B", "get off"], ["Y", "whistle for your horse"]]],
    ["✋ Doing things", [["ZR / RT", "smart action (hold to mine)"], ["ZL / LT", "place a block / use something"], ["D-pad ↓", "read a sign or plaque"], ["D-pad ←", "Dead Eye slow motion"]]],
    ["🎒 Menus", [["L / R (LB / RB)", "previous / next hotbar slot"], ["X", "saddlebag"], ["D-pad ↑", "big map"], ["Start / +", "pause & settings"], ["Select / −", "this help"], ["B", "close a menu"]]],
    ["🤠 Rodeo & heists", [["Left stick ← →", "lean against the bucking animal"], ["A", "grip the horn as it leaps"]]],
    ["🔫 Quick-Draw", [["Wait for DRAW!", "then snap the right stick up and pull ZR"]]],
    ["🚂 Train heist", [["A while galloping beside it", "LEAP onto the train"], ["Hold B", "duck in tunnels"], ["ZR on the coupling", "uncouple the vault car"]]],
  ] },
  touch: { tab: "📱 Touch", groups: [
    ["🚶 Moving", [["Left thumb", "walk (push far to run / gallop)"], ["Right thumb", "look around"], ["⬆️", "jump"], ["👁", "camera"]]],
    ["🐎 Riding", [["Tap a horse", "climb on"], ["🐎", "get off"], ["📣", "whistle for your horse"]]],
    ["✋ Doing things", [["⛏", "smart action (hold to mine)"], ["✋", "place a block / use something"], ["Tap a sign", "read it"], ["🎯", "Dead Eye slow motion"]]],
    ["🎒 Menus", [["Tap a hotbar slot", "pick it"], ["🎒 🗺️ ⏸", "saddlebag, map, pause"], ["❓", "this help"]]],
    ["🔫 Quick-Draw", [["Wait for DRAW!", "then tap the rival's hat"]]],
    ["🚂 Train heist", [["⬆️ while galloping beside it", "LEAP onto the train"], ["Hold 🐎", "duck in tunnels"], ["⛏ on the coupling", "uncouple the vault car"]]],
  ] },
};
const HELP_TIPS = ["⭐ The yellow line at the top left always tells you what to do next.", "🧠 One smart button does the right thing: talk, open, tame, lasso, shoot, mine...", "🗺️ The map shows towns, ranches (🏚️ = Baron's gang), the rockslide 🪨 and the bank 💰.", "💾 The game saves by itself. Back it up from the pause menu."];
function openHelp(which) {
  const k = which || (G.pad ? "pad" : G.touch ? "touch" : "pc"), d = HELP[k];
  let h = `<h2>❓ How to play</h2><div class="row2">${Object.entries(HELP).map(([key, v]) => `<button data-act="tab" data-k="${key}" ${key === k ? 'style="outline:3px solid #ffd36a"' : ""}>${v.tab}</button>`).join("")}</div>`;
  h += `<div class="helpgrid">${d.groups.map(([title, rows]) => `<div><h3>${title}</h3>${rows.map(([key, what]) => `<div class="hrow"><kbd>${key}</kbd> ${what}</div>`).join("")}</div>`).join("")}</div>`;
  h += `<h3>💡 Good to know</h3>${HELP_TIPS.map(t => `<div class="small">${t}</div>`).join("")}<button class="close" data-act="close">Got it! (Esc)</button>`;
  openPanel(h, (act, key) => { if (act === "tab") openHelp(key); else closePanel(); }); }
addEventListener("keydown", e => { if ((e.code === "F1" || e.code === "Slash") && G.started) { e.preventDefault(); if (G.uiOpen && $("panel").innerHTML.includes("How to play")) closePanel(); else if (!G.uiOpen) openHelp(); } });
