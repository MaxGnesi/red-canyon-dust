// ============================================================================
// 13-save.js — saves to localStorage (automatically) and to a backup file.
// The world itself is never saved: it is regenerated from the seed. Only the blocks
// you changed are stored, per chunk, as [index, block, index, block, ...].
// ============================================================================
"use strict";
const SAVE_KEY = "redcanyon_v1";
function saveData() {
  const edits = {}; for (const [k, m] of G.edits) { const a = []; for (const [i, b] of m) a.push(i, b); if (a.length) edits[k] = a; }
  const horses = G.entities.filter(e => e.kind === "horse" && e.tame && !e.gone).map(h => ({ x: +h.pos.x.toFixed(2), y: +h.pos.y.toFixed(2), z: +h.pos.z.toFixed(2), coat: h.coat, breed: h.breed, name: h.name, tied: h.tied, mine: h === G.myHorse, champ: !!h.champ }));
  const rid = P.riding && P.riding.tame;
  return { v: 1, seed: G.seed, savedAt: new Date().toISOString(), edits, horses, ridingMine: !!(rid && P.riding === G.myHorse),
    player: { x: +P.pos.x.toFixed(2), y: +P.pos.y.toFixed(2), z: +P.pos.z.toFixed(2), yaw: +P.yaw.toFixed(3), pitch: +P.pitch.toFixed(3), hp: P.hp },
    gold: G.gold, fossils: G.fossils, inv: G.inv, items: G.items, hotbar: G.hotbar, slot: G.slot, journal: G.journal, town: G.town, story: G.story,
    jobs: { done: G.jobs.done }, time: G.time, character: G.character, camp: G.camp, buckle: G.buckle, foundHideout: !!G.foundHideout, ranches: G.ranches, perks: G.perks, goldStars: G.goldStars, goldGuns: G.goldGuns, gunParts: G.gunParts, act2: G.act2, act3: G.act3, act4: G.act4, kit: G.kit, rodeoBest: G.rodeoBest, qdRound: G.qdRound, qdBest: G.qdBest, qdNext: G.qdNext, qdStar: G.qdStar, rodeoNext: G.rodeoNext, panSpots: G.panSpots, sluiceT: G.sluiceT, shops: G.shops, gallery: G.gallery, bounty: G.bounty,
    settings: { view: G.view, renderDist: G.renderDist, hunting: G.hunting, peaceful: G.peaceful, music: G.music, autoJump: G.autoJump, sens: G.sens } }; }
function saveGame() { if (G.resetting) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveData())); G.saveDirty = false; } catch (e) { console.warn("save failed", e); tip("⚠️ Couldn't save (browser storage full?). Make a 💾 backup from the pause menu."); } }
// Step 1 (before any chunk exists): read the save so edits and town stages shape the world.
function loadSaveEarly() {
  let d = null; try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { d = null; }
  if (!d || d.v !== 1) return null;
  for (const [k, a] of Object.entries(d.edits || {})) { const m = new Map(); for (let i = 0; i < a.length; i += 2) m.set(a[i], a[i + 1]); G.edits.set(+k, m); }
  Object.assign(G, { gold: d.gold || 0, fossils: d.fossils || 0, inv: d.inv || {}, items: d.items || {}, hotbar: d.hotbar || START_HOTBAR.slice(), slot: d.slot || 0, journal: d.journal || {},
    town: d.town || { stage: 0 }, story: d.story || { step: 0 }, time: d.time ?? 0.3, character: d.character || 0, camp: d.camp || null, buckle: !!d.buckle, foundHideout: !!d.foundHideout, ranches: d.ranches || {}, perks: d.perks || {}, goldStars: d.goldStars || [], goldGuns: !!d.goldGuns, gunParts: d.gunParts || [], act2: Object.assign({ gap1: false, rails: false, heistDone: false, vaultOpen: false, combo: null }, d.act2), kit: Object.assign({ tnt: 0, smoke: 0, revolver: false }, d.kit), act3: Object.assign({ gap2: false, mats: false, panned: false, trainDone: false, combo: null }, d.act3), act4: Object.assign({ fight: 0, shields: [1, 1, 1], baron: false, spike: false, hammer: 0, marshal: false, cheered: {} }, d.act4), rodeoBest: d.rodeoBest || [d.buckle ? 1 : 0, 0, 0], rodeoNext: d.rodeoNext || 0, qdRound: d.qdRound || 0, qdBest: d.qdBest || 0, qdNext: d.qdNext || 0, qdStar: !!d.qdStar, panSpots: d.panSpots || {}, sluiceT: d.sluiceT || 0, shops: d.shops || {}, gallery: d.gallery || { best: 0 }, bounty: d.bounty || { n: 0, best: 0, active: null } }); applyPerks(); if (G.perks.pan) syncPanTool(); G.deadEye = G.kit.revolver ? 1 : 0;
  G.jobs.done = (d.jobs && d.jobs.done) || {}; if (typeof migrateStory === "function") migrateStory();
  if (d.settings) for (const k of ["view", "renderDist", "hunting", "peaceful", "music", "autoJump", "sens"]) if (d.settings[k] !== undefined) G[k] = d.settings[k];
  for (const k of Object.keys(G.inv)) G.inv[k] = +G.inv[k];
  G.hotbar = G.hotbar.map(x => typeof x === "string" && !isNaN(+x) ? +x : x);
  return d; }
// Step 2 (after the scene exists): place the player and the tame horses.
function loadSaveLate(d) {
  const p = d.player; P.pos.set(p.x, p.y + 0.1, p.z); P.yaw = p.yaw; P.pitch = p.pitch; P.hp = p.hp || P.maxHp;
  for (const h of d.horses || []) { const e = makeHorse(h.x, h.z, h.coat, true, h.breed || "mustang"); e.pos.y = h.y + 0.1; e.name = h.name; if (h.champ) makeChampion(e); e.tied = h.tied; e.home = [h.x, h.z]; if (h.mine) G.myHorse = e; }
  if (d.ridingMine && G.myHorse) { P.riding = G.myHorse; G.myHorse.pos.copy(P.pos); } }
function exportSave() {
  saveGame(); const blob = new Blob([JSON.stringify(saveData())], { type: "application/json" }), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = `red-canyon-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast("💾 Backup saved to your downloads."); }
$("importFile").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (d.v !== 1 || !d.player) throw new Error("not a Red Canyon backup");
    if (!confirm("Load this backup? It replaces the adventure in this browser.")) return;
    localStorage.setItem(SAVE_KEY, JSON.stringify(d)); location.reload(); }
  catch (err) { alert("That file isn't a Red Canyon backup."); } });
addEventListener("pagehide", () => { if (G.started) saveGame(); });
addEventListener("visibilitychange", () => { if (document.hidden && G.started) saveGame(); });
