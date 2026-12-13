// ============================================================================
// interior-proposals/shop-encounters.js
// Non-destructive proposal: Friendly Shops + Outlaw Trap Encounters
// (Close-Quarters Quick-Draw AND Live Shop Ambush Fights).
//
// Designed to pair with interior-proposals/interiors-patch.js.
// Does NOT modify any existing game files — ready for Claude to review.
// ============================================================================
"use strict";

// Persist cleared trap shops in G (add `clearedShops: G.clearedShops` to 13-save.js)
// G.clearedShops = G.clearedShops || {};

// ----------------------------------------------------------------------------
// 1. TRAP DEFINITIONS (1 per town — EVERY trap uses Quick-Draw -> Live Brawl!)
//    Win the Quick-Draw for an instant stylish victory; miss, jump the gun,
//    or enter without the Pop-revolver and it escalates into a live shop fight!
// ----------------------------------------------------------------------------
const SHOP_TRAPS = {
  santafe_curios: {
    town: "santafe", label: "Adobe Curios & Trade", reward: 10,
    boss: "Coyote Kid", count: 1, drawWin: 1.25,
    taunt: "Hands off the turquoise, Canyon Mask! Let's see how fast you draw!",
    thanks: "You chased off Coyote Kid! Take this 10 gold — my shop is yours anytime!",
  },
  tombstone_assay: {
    town: "tombstone", label: "Assay Office", reward: 12,
    boss: "Brass-Knuckle Bart", count: 2, drawWin: 1.05,
    taunt: "Well, well… the Canyon Mask walks right into our Assay Office! Ready to draw?",
    thanks: "Lightning fast! Bart was skimming every miner's silver. Here's 12 gold!",
  },
  virginia_mercantile: {
    town: "virginia", label: "Mercantile", reward: 14,
    boss: "Sluice-Box Sid", count: 2, drawWin: 1.0,
    taunt: "Lock the door, boys! Baron Ironjaw pays double for the Canyon Mask's hat — DRAW!",
    thanks: "What a showdown! You saved the Mercantile — take 14 gold and a silver nugget!",
    bonusItem: "silver nugget",
  },
  cheyenne_land: {
    town: "cheyenne", label: "Land Office", reward: 15,
    boss: "Slick-Hand Sadie", count: 2, drawWin: 0.90,
    taunt: "Looking for stolen deeds, hero? Let's settle this across the counter — DRAW!",
    thanks: "You outdrew Sadie herself! Here's 15 gold for clearing out the Baron's crooks!",
  },
};

// Friendly shopkeeper clues hinting at each town's trap shop
const SHOP_RUMORS = {
  santafe: "Psst… a shady outlaw's been snooping around Adobe Curios across the plaza.",
  tombstone: "Careful at the Assay Office — the new clerk wears Baron Ironjaw's brass.",
  virginia: "Word is two of the Baron's claim-jumpers took over the Mercantile!",
  cheyenne: "Watch your step at the Land Office — Slick-Hand Sadie's waiting with a quick hand.",
};

// Active encounter state
let SHOP_ENC = null; // { key, trap, phase: "steady"|"draw"|"brawl", t, wait, foes: [], anchor }

// ----------------------------------------------------------------------------
// 2. ENTRY POINT: Call from openShopCounter(sh, h) in interiors-patch.js
//    If the shop has an uncleared trapKey, trigger the ambush instead of normal UI!
// ----------------------------------------------------------------------------
function maybeTriggerShopTrap(sh, h) {
  if (!sh.trapKey) return false;
  G.clearedShops = G.clearedShops || {};
  if (G.clearedShops[sh.trapKey] || SHOP_ENC) return false;
  const trap = SHOP_TRAPS[sh.trapKey];
  if (!trap) return false;

  const anchor = new THREE.Vector3(h.x + 0.5, h.y, h.z + 0.5);
  // Every trap starts with a Close-Quarters Quick-Draw if the player owns the Pop-revolver;
  // missing/jumping the gun (or entering early-game without the revolver) escalates into a live shop brawl!
  if (G.kit && G.kit.revolver) {
    startShopQuickDraw(sh.trapKey, trap, anchor);
  } else {
    startShopBrawl(sh.trapKey, trap, anchor, trap.taunt);
  }
  return true;
}

// ----------------------------------------------------------------------------
// 3. CLOSE-QUARTERS QUICK-DRAW (Win = instant bounty; Miss = escalates to Brawl!)
// ----------------------------------------------------------------------------
function startShopQuickDraw(key, trap, anchor) {
  const foe = spawnShopOutlaw(anchor, 0, trap.boss, true);
  SHOP_ENC = {
    key, trap, anchor, phase: "steady",
    t: 0, wait: 1.6 + Math.random() * 1.6,
    foes: [foe], drawT: 0,
  };
  if (typeof SFX !== "undefined" && SFX.click) SFX.click();
  say(foe, trap.taunt, 2.6);
  toast(`🤠 AMBUSH! ${trap.boss} challenges you to a Quick-Draw!`);
}

// Call from primary click / action handler (js/06-physics.js) when SHOP_ENC is active
function shopEncounterAction() {
  if (!SHOP_ENC || SHOP_ENC.phase === "brawl") return false;
  const E = SHOP_ENC;
  if (E.phase === "steady") {
    // Jumped the gun -> escalates straight into a live brawl!
    toast("😬 Too early! The outlaws vault the counter — fight!");
    escalateToBrawl();
    return true;
  }
  if (E.phase === "draw") {
    // Player fired in time! Pop the outlaw's hat for an instant stylish win!
    if (typeof SFX !== "undefined" && SFX.shot) SFX.shot();
    winShopEncounter(true);
    return true;
  }
  return false;
}

function escalateToBrawl() {
  if (!SHOP_ENC) return;
  const E = SHOP_ENC;
  E.phase = "brawl";
  E.t = 0;
  $("rodeo").style.display = "none";
  // Spawn backup crony if trap.count > 1
  for (let i = E.foes.length; i < E.trap.count; i++) {
    E.foes.push(spawnShopOutlaw(E.anchor, i, "Baron's Crony", false));
  }
  toast("💥 SHOP BRAWL! Lasso them, pop their hats, or drop a Smoke Bomb!");
}

// ----------------------------------------------------------------------------
// 4. LIVE SHOP AMBUSH FIGHT (Lasso / Pop-revolver / Dead Eye / Smoke Bomb)
// ----------------------------------------------------------------------------
function startShopBrawl(key, trap, anchor, introMsg) {
  const foes = [];
  for (let i = 0; i < trap.count; i++) {
    foes.push(spawnShopOutlaw(anchor, i, i === 0 ? trap.boss : "Baron's Crony", i === 0));
  }
  SHOP_ENC = { key, trap, anchor, phase: "brawl", t: 0, foes };
  if (introMsg) say(foes[0], introMsg, 3.0);
  toast(`💥 AMBUSH at ${trap.label}! Lasso or pop hats to clear the outlaws!`);
}

function spawnShopOutlaw(anchor, idx, name, isBoss) {
  const o = outfit({
    shirt: isBoss ? 0x6a1a1a : 0x3a322c,
    vest: 0x1e1a18, pants: 0x24201e,
    hat: 0x181412, band: 0xd9a238, bandana: 0x8a1a1a, angry: true,
  }, 7100 + idx * 17);
  const g = personMesh(o);
  // Spawn just outside/beside the counter so they never get stuck in blocks
  const ox = (idx === 0 ? 0 : 1.4) - 0.5;
  const oz = idx === 0 ? 1.2 : -1.2;
  const pos = new THREE.Vector3(anchor.x + ox, anchor.y, anchor.z + oz);
  const e = {
    kind: "bandit", role: "shop_foe",
    sp: { name, key: "shop_foe" },
    pos, vel: new THREE.Vector3(), yaw: 0, hw: 0.35, h: 1.8,
    mesh: { g }, dizzyT: 0, tiedT: 0, hitCd: 1.2, bubbleY: 2.3,
  };
  g.position.copy(pos);
  G.scene.add(g);
  G.entities.push(e);
  return e;
}

// ----------------------------------------------------------------------------
// 5. PER-FRAME UPDATE: Call updateShopEncounter(dt) from main loop (14-main.js)
// ----------------------------------------------------------------------------
function updateShopEncounter(dt) {
  if (!SHOP_ENC) return;
  const E = SHOP_ENC;
  E.t += dt;

  // Phase A: Quick-Draw countdown
  if (E.phase === "steady") {
    const el = $("rodeo");
    el.style.display = "block"; el.style.top = "18%";
    el.innerHTML = `🤠 ${E.trap.boss}<div class="rflash">STEADY…</div>`;
    if (E.t >= E.wait) {
      E.phase = "draw"; E.drawT = 0;
      if (typeof SFX !== "undefined" && SFX.coin) SFX.coin();
    }
    return;
  }

  // Phase B: Quick-Draw reaction window
  if (E.phase === "draw") {
    E.drawT += dt;
    const el = $("rodeo");
    el.style.display = "block"; el.style.top = "18%";
    el.innerHTML = `🤠 ${E.trap.boss}<div class="rflash">⚡ DRAW! (Click!)</div>`;
    if (E.drawT >= E.trap.drawWin) {
      // Too slow -> playful bonk + escalates to live shop brawl!
      if (!G.peaceful) hurtPlayer(1);
      toast(`🎩 ${E.trap.boss} beat you to the draw! Fight back!`);
      escalateToBrawl();
    }
    return;
  }

  // Phase C: Live Shop Brawl
  if (E.phase === "brawl") {
    let active = 0;
    for (const f of E.foes) {
      if (f.gone) continue;
      // Defeated if roped (tiedT > 0), hat-popped (dizzyT > 0), or caught in smoke
      const stunned = f.tiedT > 0 || f.dizzyT > 0 || (typeof inSmoke === "function" && inSmoke(f.pos.x, f.pos.y + 1, f.pos.z));
      if (stunned) {
        f.gone = true;
        G.scene.remove(f.mesh.g);
        continue;
      }
      active++;
      // Move toward player with playful telegraphed lunge
      const dx = P.pos.x - f.pos.x, dz = P.pos.z - f.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      f.yaw = Math.atan2(dx, dz);
      f.mesh.g.rotation.y = f.yaw;
      if (dist > 1.4) {
        const spd = 2.6 * dt;
        f.pos.x += (dx / dist) * spd;
        f.pos.z += (dz / dist) * spd;
        f.mesh.g.position.copy(f.pos);
      } else {
        f.hitCd -= dt;
        if (f.hitCd <= 0) {
          f.hitCd = 1.6;
          if (!G.peaceful && typeof hurtPlayer === "function") hurtPlayer(1);
          toast(`💥 ${f.sp.name} bonked your hat! Lasso or pop-shoot them!`);
        }
      }
      // If player flees far away (> 24 blocks), reset trap so they can retry later
      if (dist > 24) {
        abortShopEncounter();
        return;
      }
    }
    if (active === 0) winShopEncounter(false);
  }
}

function winShopEncounter(byQuickDraw) {
  if (!SHOP_ENC) return;
  const E = SHOP_ENC;
  $("rodeo").style.display = "none";
  for (const f of E.foes) { f.gone = true; G.scene.remove(f.mesh.g); }
  G.clearedShops = G.clearedShops || {};
  G.clearedShops[E.key] = true;
  if (typeof addGold === "function") addGold(E.trap.reward);
  if (E.trap.bonusItem && typeof addItemInv === "function") addItemInv(E.trap.bonusItem, 1);
  if (typeof SFX !== "undefined" && SFX.coin) SFX.coin();
  toast(`${byQuickDraw ? "⚡ Lightning Draw!" : "🤠 Ambush Cleared!"} ${E.trap.thanks}`);
  SHOP_ENC = null;
}

function abortShopEncounter() {
  if (!SHOP_ENC) return;
  $("rodeo").style.display = "none";
  for (const f of SHOP_ENC.foes) { f.gone = true; G.scene.remove(f.mesh.g); }
  SHOP_ENC = null;
  toast("🏃 You slipped out of the ambush! Come back when you're ready.");
}
