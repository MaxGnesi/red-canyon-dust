// ============================================================================
// interior-proposals/interiors-patch.js
// Non-destructive proposal to furnish all empty shops & buildings in
// Santa Fe, Tombstone (Barber), and Cheyenne, plus make shop counters clickable.
//
// Does NOT modify any existing game files — ready for review & integration.
// Target files:
//   1. js/05-towns.js  (interiors + SHOP_SPOTS map)
//   2. js/06-physics.js (click handler for SHOP_SPOTS)
//   3. js/08-folk.js   (openShopCounter UI modal)
// ============================================================================
"use strict";

// ----------------------------------------------------------------------------
// PART 1: Add to js/05-towns.js right next to SALOON_SPOTS (line ~106)
// (Kept separate from SALOON_SPOTS so 14-main.js selftest counts stay intact!)
// ----------------------------------------------------------------------------
const SHOP_SPOTS = new Map();
const shopSpot = (x, y, z, kind, label) => SHOP_SPOTS.set(`${x},${y},${z}`, { kind, label });

// ----------------------------------------------------------------------------
// PART 2: Additions inside T.interior(...) in js/05-towns.js (lines ~92-94)
// ----------------------------------------------------------------------------
/*
  // Replace line 92 ("store") with clickable counter + shelves:
  if (kind === "store" || kind === "gunsmith") {
    T.box(x0 + 1, L + 2, zb, x1 - 1, L + 2, zb, B.PLANKS);
    T.set(x0 + 1, L + 1, zb, B.HAY);
    T.set(x1 - 1, L + 1, zb, B.LOG);
    T.box(x0 + 2, L + 1, zb + dir * 3, x1 - 2, L + 1, zb + dir * 3, B.WEATHERED);
    for (let x = x0 + 2; x <= x1 - 2; x++) shopSpot(x, L + 1, zb + dir * 3, kind);
  }

  // Add "barber" interior (fixes Tombstone's empty Barber: change [-20]: ["BARBER"] -> ["BARBER", "barber"]):
  if (kind === "barber") {
    T.box(x0 + 1, L + 2, zb, x1 - 1, L + 2, zb, B.GLASS);         // wall mirrors
    T.box(x0 + 1, L + 1, zb, x1 - 1, L + 1, zb, B.WHITEWASH);     // washbasin counter
    const cxm = Math.round((x0 + x1) / 2);
    T.set(cxm, L + 1, zb + dir * 2, B.RED_PAINT);                 // barber chair
    T.set(x0 + 1, L + 1, zb + dir * 3, B.RED_PAINT);              // red/white barber pole
    T.set(x0 + 1, L + 2, zb + dir * 3, B.WHITEWASH);
    shopSpot(cxm, L + 1, zb + dir * 2, "barber", "Frontier Barber");
    for (let x = x0 + 1; x <= x1 - 1; x++) shopSpot(x, L + 1, zb, "barber", "Frontier Barber");
  }

  // Add "bakery" interior:
  if (kind === "bakery") {
    T.box(x0 + 1, L + 1, zb, x1 - 1, L + 1, zb, B.BRICK);         // oven & warm hearth
    T.box(x0 + 1, L + 2, zb, x1 - 1, L + 2, zb, B.HAY);           // golden bread loaves on shelf
    T.box(x0 + 2, L + 1, zb + dir * 3, x1 - 2, L + 1, zb + dir * 3, B.WEATHERED);
    for (let x = x0 + 2; x <= x1 - 2; x++) shopSpot(x, L + 1, zb + dir * 3, "bakery", "Frontier Bakery");
  }
*/

// ----------------------------------------------------------------------------
// PART 3: East/West interior helper for Cheyenne's 13 brick shops
// Add as a method on T in tb(ctx) (js/05-towns.js) and call inside buildCheyenne()
// ----------------------------------------------------------------------------
const CHEY_KINDS = {
  "HOTEL": "hotel", "GRAND HOTEL": "hotel",
  "BANK": "bank", "LAND OFFICE": "bank",
  "BARBER": "barber",
  "BAKERY": "bakery",
  "TELEGRAPH": "office", "NEWSPAPER": "office",
  "OPERA HOUSE": "theatre",
  "DRY GOODS": "store", "BOOTS & SADDLES": "store",
  "MERCANTILE": "store", "DRUGSTORE": "store",
};

function furnishCheyenneShop(T, nm, x0, x1, z0, z1, L, hh, side) {
  const kind = CHEY_KINDS[nm];
  if (!kind) return;
  const back = side < 0 ? x0 : x1;
  const dir = side < 0 ? 1 : -1;
  const xb = back + dir; // 1 block inside the back wall

  if (kind === "store") {
    T.box(xb, L + 1, z0 + 1, xb, L + 1, z1 - 1, B.PLANKS);         // lower shelf
    T.box(xb, L + 2, z0 + 1, xb, L + 2, z1 - 1, B.PLANKS);         // upper shelf
    T.set(xb, L + 1, z0 + 2, B.HAY);
    T.set(xb, L + 1, z1 - 2, B.LOG);
    T.box(xb + dir * 3, L + 1, z0 + 2, xb + dir * 3, L + 1, z1 - 2, B.WEATHERED); // counter
    for (let z = z0 + 2; z <= z1 - 2; z++) shopSpot(xb + dir * 3, L + 1, z, "store", nm);
  } else if (kind === "barber") {
    T.box(xb, L + 2, z0 + 1, xb, L + 2, z1 - 1, B.GLASS);          // mirrors
    T.box(xb, L + 1, z0 + 1, xb, L + 1, z1 - 1, B.WHITEWASH);      // wash counter
    for (const cz of [z0 + 2, z1 - 2]) {
      T.set(xb + dir * 2, L + 1, cz, B.RED_PAINT);                 // barber chairs
      shopSpot(xb + dir * 2, L + 1, cz, "barber", "Cheyenne Barber");
    }
    T.set(xb + dir * 4, L + 1, z0 + 1, B.RED_PAINT);               // barber pole
    T.set(xb + dir * 4, L + 2, z0 + 1, B.WHITEWASH);
  } else if (kind === "bakery") {
    T.box(xb, L + 1, z0 + 1, xb, L + 2, z1 - 1, B.BRICK);          // brick ovens
    T.set(xb, L + 1, z0 + 3, B.LANTERN);                           // warm oven glow
    T.box(xb + dir * 3, L + 1, z0 + 2, xb + dir * 3, L + 1, z1 - 2, B.WEATHERED);
    T.set(xb + dir * 3, L + 2, z0 + 2, B.HAY);                     // fresh bread display
    for (let z = z0 + 2; z <= z1 - 2; z++) shopSpot(xb + dir * 3, L + 1, z, "bakery", "Cheyenne Bakery");
  } else if (kind === "bank") {
    T.box(xb + dir * 3, L + 1, z0 + 1, xb + dir * 3, L + 1, z1 - 1, B.WEATHERED);
    T.box(xb + dir * 3, L + 2, z0 + 1, xb + dir * 3, L + 3, z1 - 1, B.IRON_BARS); // teller cage
    T.set(xb, L + 1, z0 + 3, B.GOLD_BLOCK);                        // safe/strongbox
  } else if (kind === "hotel") {
    T.box(xb + dir * 3, L + 1, z0 + 2, xb + dir * 3, L + 1, z1 - 2, B.WEATHERED); // reception desk
    T.set(xb + dir * 3, L + 2, z0 + 2, B.LANTERN);
    // cozy lobby seating
    T.set(xb, L + 1, z0 + 2, B.RED_PAINT);
    T.set(xb, L + 1, z1 - 2, B.RED_PAINT);
  } else if (kind === "office") {
    T.box(xb + dir * 2, L + 1, z0 + 2, xb + dir * 2, L + 1, z1 - 2, B.PLANKS);    // desk
    T.set(xb + dir * 2, L + 2, z0 + 2, B.LANTERN);                                // desk lamp
    T.set(xb, L + 2, z0 + 3, B.WANTED);                                           // bulletins/press board
  } else if (kind === "theatre") {
    T.box(xb, L + 1, z0 + 1, xb + dir, L + 1, z1 - 1, B.PLANKS);                  // stage
    T.box(xb, L + 2, z0 + 1, xb, L + 4, z0 + 1, B.RED_PAINT);                     // left curtain
    T.box(xb, L + 2, z1 - 1, xb, L + 4, z1 - 1, B.RED_PAINT);                     // right curtain
    for (const rx of [xb + dir * 4, xb + dir * 6]) {
      T.box(rx, L + 1, z0 + 2, rx, L + 1, z1 - 2, B.WEATHERED);                   // audience benches
    }
  }
}

// ----------------------------------------------------------------------------
// PART 4: Santa Fe interiors — call inside buildSantaFe() (js/05-towns.js:152-189)
// ----------------------------------------------------------------------------
function furnishSantaFe(T, cx, cz, L, st) {
  // 1. Palace of the Governors (cx-26..cx+26, cz-34..cz-24, door at cx, cz-24)
  // Red adobe runner rug, glass museum/relic display cases, and interior lanterns
  T.box(cx - 2, L, cz - 32, cx + 2, L, cz - 25, B.RED_PAINT);
  for (let x = cx - 20; x <= cx + 20; x += 10) {
    if (Math.abs(x - cx) < 4) continue;
    T.box(x - 1, L + 1, cz - 32, x + 1, L + 1, cz - 32, B.PLANKS);
    T.set(x, L + 2, cz - 32, x < cx ? B.TURQUOISE : B.FOSSIL);
    T.set(x - 1, L + 2, cz - 32, B.GLASS);
    T.set(x + 1, L + 2, cz - 32, B.GLASS);
    T.set(x, L + 4, cz - 29, B.LANTERN);
  }
  // Governor's desk facing the entrance
  T.box(cx - 2, L + 1, cz - 31, cx + 2, L + 1, cz - 31, B.WEATHERED);
  T.set(cx, L + 2, cz - 31, B.LANTERN);

  // 2. Six Plaza Adobe Homes/Shops (same coords as `homes` in buildSantaFe)
  const homes = [
    [-36, -14, -26, -4], [-36, 2, -26, 12], [26, 2, 36, 12],
    [-14, 24, -4, 33], [4, 24, 14, 33], [-36, 18, -26, 26],
  ];
  homes.forEach(([a, b, c, d], i) => {
    const x0 = cx + a, z0 = cz + b, x1 = cx + c, z1 = cz + d;
    const backZ = b > 0 ? z1 - 1 : z0 + 1;
    const midX = Math.round((x0 + x1) / 2);
    // Warm adobe rug + wooden table + lantern
    T.box(midX - 1, L, Math.round((z0 + z1) / 2) - 1, midX + 1, L, Math.round((z0 + z1) / 2) + 1, i % 2 ? B.BLUE_PAINT : B.RED_PAINT);
    if (i < 2) {
      // Two west-side plaza buildings work as adobe trading shops
      T.box(x0 + 2, L + 1, backZ, x1 - 2, L + 1, backZ, B.PLANKS);
      T.box(x0 + 2, L + 2, backZ, x1 - 2, L + 2, backZ, B.PLANKS);
      const cntZ = b > 0 ? backZ - 2 : backZ + 2;
      T.box(x0 + 2, L + 1, cntZ, x1 - 2, L + 1, cntZ, B.WEATHERED);
      for (let x = x0 + 2; x <= x1 - 2; x++) shopSpot(x, L + 1, cntZ, "store", i === 0 ? "Santa Fe General Store" : "Adobe Curios & Trade");
    } else {
      // Cozy home interior: woven bed, crate, table & lantern
      T.set(x0 + 2, L + 1, backZ, B.RED_PAINT);
      T.set(x0 + 3, L + 1, backZ, B.WHITEWASH);
      T.set(x1 - 2, L + 1, backZ, B.PLANKS);
      T.set(x1 - 2, L + 2, backZ, B.LANTERN);
      T.set(x1 - 3, L + 1, backZ, B.HAY);
    }
  });

  // 3. San Miguel Chapel (cx+22..cx+30, cz+22..cz+40, door at cx+26, cz+22)
  for (let z = cz + 26; z <= cz + 35; z += 3) {
    T.box(cx + 23, L + 1, z, cx + 25, L + 1, z, B.PLANKS);         // west pews
    T.box(cx + 27, L + 1, z, cx + 29, L + 1, z, B.PLANKS);         // east pews
  }
  T.box(cx + 24, L + 1, cz + 38, cx + 28, L + 1, cz + 39, B.SANDSTONE); // altar
  T.set(cx + 26, L + 2, cz + 39, B.GOLD_BLOCK);
  T.set(cx + 24, L + 2, cz + 38, B.LANTERN);
  T.set(cx + 28, L + 2, cz + 38, B.LANTERN);

  // 4. Loretto Chapel (cx-32..cx-24, cz+28..cz+44, door at cx-28, cz+28)
  for (let z = cz + 32; z <= cz + 38; z += 3) {
    T.box(cx - 31, L + 1, z, cx - 29, L + 1, z, B.PLANKS);
    T.box(cx - 27, L + 1, z, cx - 25, L + 1, z, B.PLANKS);
  }
  T.box(cx - 30, L + 1, cz + 42, cx - 26, L + 1, cz + 42, B.WHITEWASH); // altar
  // Famous spiral staircase in the south-east corner!
  const spiral = [
    [cx - 26, L + 1, cz + 41], [cx - 25, L + 2, cz + 41], [cx - 25, L + 3, cz + 42],
    [cx - 26, L + 4, cz + 43], [cx - 27, L + 5, cz + 42],
  ];
  for (const [sx, sy, sz] of spiral) T.set(sx, sy, sz, B.PLANKS);

  // 5. The "Oldest House" (cx+32..cx+37, cz+30..cz+39, door at cx+34, cz+30)
  T.box(cx + 33, L + 1, cz + 35, cx + 36, L + 3, cz + 35, B.ADOBE); // two-room divider wall
  T.box(cx + 34, L + 1, cz + 35, cx + 34, L + 2, cz + 35, 0);       // interior doorway
  T.set(cx + 36, L + 1, cz + 33, B.PLANKS);
  T.set(cx + 36, L + 2, cz + 33, B.LANTERN);
  T.set(cx + 35, L + 1, cz + 38, B.HAY);

  // 6. Cathedral of St. Francis (under construction: scaffolding + stone blocks)
  T.box(cx + 42, L + 1, cz - 6, cx + 44, L + 2, cz - 2, B.SANDSTONE); // unfinished altar
  T.set(cx + 35, L + 1, cz - 8, B.SANDSTONE);
  T.set(cx + 36, L + 1, cz - 8, B.PLANKS);
  T.set(cx + 35, L + 2, cz - 8, B.LANTERN);

  // 7. Rebuilt Blacksmith (stage >= 3: cx+26..cx+34, cz+14..cz+20)
  if (st >= 3) {
    T.set(cx + 30, L + 1, cz + 17, B.VAULT_STEEL);                 // iron anvil
    T.set(cx + 28, L + 1, cz + 16, B.WATER);                       // quench bucket
    shopSpot(cx + 30, L + 1, cz + 17, "blacksmith", "Santa Fe Blacksmith");
  }

  // 8. Rebuilt Bakery (stage >= 4: cx-26..cx-18, cz-18..cz-10)
  if (st >= 4) {
    T.box(cx - 25, L + 1, cz - 17, cx - 19, L + 1, cz - 17, B.PLANKS); // back shelf
    T.box(cx - 25, L + 2, cz - 17, cx - 19, L + 2, cz - 17, B.HAY);    // fresh loaves
    T.box(cx - 24, L + 1, cz - 14, cx - 20, L + 1, cz - 14, B.WEATHERED); // counter
    T.set(cx - 24, L + 2, cz - 14, B.LANTERN);
    for (let x = cx - 24; x <= cx - 20; x++) shopSpot(x, L + 1, cz - 14, "bakery", "Santa Fe Bakery");
  }
}

// ----------------------------------------------------------------------------
// PART 5: Click handler for js/06-physics.js (right after line 173 SALOON_SPOTS)
// ----------------------------------------------------------------------------
/*
  const sh = SHOP_SPOTS.get(`${h.x},${h.y},${h.z}`);
  if (sh) { openShopCounter(sh, h); return true; }
*/

// ----------------------------------------------------------------------------
// PART 6: Shop Counter Modal for js/08-folk.js (right after readRumors())
// ----------------------------------------------------------------------------
function openShopCounter(sh, h) {
  if (sh.kind === "store" || sh.kind === "gunsmith" || sh.kind === "blacksmith") {
    // Open the town's Trading Post / Gunsmith / Forge directly!
    openBoard(nearestBoard(h.x, h.z));
    return;
  }
  if (sh.kind === "barber") {
    const html = `<h2>💈 ${sh.label || "Frontier Barber"}</h2>
      <p>"Step right up, partner! Dust off that trail grit and walk out feeling brand new."</p>
      <div class="row"><button data-act="trim" ${G.gold < 1 ? "disabled" : ""}>✂️ Shave &amp; Trim (1 gold → +2 ❤)</button></div>
      <div class="row"><button data-act="hat">🤠 Swap Hero Outfit</button></div>
      <button class="close" data-act="close">Close (Esc)</button>`;
    openPanel(html, act => {
      if (act === "close") return closePanel();
      if (act === "trim" && G.gold >= 1) {
        G.gold -= 1; P.hp = Math.min(P.maxHp, P.hp + 2); SFX.coin(); refreshHud();
        toast(`💈 Looking sharp! ${P.hp}/${P.maxHp} ❤`);
        openShopCounter(sh, h);
      }
      if (act === "hat") {
        G.character = (G.character + 1) % CHARACTERS.length;
        if (typeof rebuildHero === "function") rebuildHero();
        SFX.click();
        toast(`🤠 Switched look to ${CHARACTERS[G.character].name}!`);
      }
    });
    return;
  }
  if (sh.kind === "bakery") {
    const html = `<h2>🥖 ${sh.label || "Frontier Bakery"}</h2>
      <p>"Fresh out of the adobe horno oven! Smells like warm sourdough and desert honey."</p>
      <div class="row"><button data-act="bread" ${G.gold < 2 ? "disabled" : ""}>🥖 Warm Horno Bread (2 gold → full ❤)</button></div>
      <div class="row"><button data-act="tart" ${G.gold < 1 ? "disabled" : ""}>🥧 Prickly Pear Tart (1 gold → +2 ❤)</button></div>
      <button class="close" data-act="close">Close (Esc)</button>`;
    openPanel(html, act => {
      if (act === "close") return closePanel();
      if (act === "bread" && G.gold >= 2) {
        G.gold -= 2; P.hp = P.maxHp; SFX.coin(); refreshHud();
        toast(`🥖 Warm horno bread! Full health (${P.hp}/${P.maxHp} ❤)`);
        openShopCounter(sh, h);
      }
      if (act === "tart" && G.gold >= 1) {
        G.gold -= 1; P.hp = Math.min(P.maxHp, P.hp + 2); SFX.coin(); refreshHud();
        toast(`🥧 Sweet prickly pear tart! ${P.hp}/${P.maxHp} ❤`);
        openShopCounter(sh, h);
      }
    });
  }
}
