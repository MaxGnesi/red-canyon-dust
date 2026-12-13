# Shop & Building Interiors Proposal (Non-Destructive)

This folder contains a ready-to-review patch for furnishing all empty shops and landmarks in **Red Canyon Dust** and making shop counters interactive—without modifying any existing game files.

## What’s Fixed
1. **Santa Fe** (`furnishSantaFe` in `interiors-patch.js`):
   - **Palace of the Governors**: Red adobe runner rug, glass museum cases displaying turquoise & fossils, governor's desk, and hanging lanterns.
   - **6 Plaza Adobe Buildings**: Two west-side adobe trading shops (shelves + clickable counter) and four furnished adobe homes (woven beds, rugs, tables, lanterns).
   - **San Miguel Chapel**: Wooden pews, center aisle, sandstone altar with gold cross & lanterns.
   - **Loretto Chapel**: Pews, altar, and the famous **wooden spiral staircase** in the back corner.
   - **The "Oldest House"**: Historic two-room adobe divider wall, doorway, table, lantern, and straw pallet.
   - **Cathedral of St. Francis**: Under-construction stone blocks, scaffolding, and unfinished altar.
   - **Rebuilt Blacksmith (stage 3)**: Iron anvil (`VAULT_STEEL`), quench water trough, clickable anvil → opens Town Board forge.
   - **Rebuilt Bakery (stage 4)**: Bread shelves, warm horno loaves, clickable counter → opens Bakery menu (warm horno bread / prickly pear tart).
2. **Tombstone**:
   - **Barber** (`js/05-towns.js:212`): Adds `"barber"` interior (wall mirrors, washbasin counter, red barber chair, red/white barber pole) + clickable Barber menu (shave & trim heals +2 ❤, or swap hero look).
   - **All existing `"store"` shops** (General Store, Gunsmith, Dry Goods, Drugstore, Post Office, Mercantile, Tombstone Epitaph): Counters are now clickable and open the town's Trading Post / Gunsmith.
3. **Cheyenne**:
   - **All 13 previously empty brick storefronts** (`furnishCheyenneShop`): East/West-oriented interiors for `HOTEL`, `GRAND HOTEL`, `BANK`, `LAND OFFICE`, `BARBER`, `BAKERY`, `TELEGRAPH`, `NEWSPAPER`, `OPERA HOUSE`, `DRY GOODS`, `BOOTS & SADDLES`, `MERCANTILE`, and `DRUGSTORE`, with clickable counters on shops, barber, and bakery.

## Files
- `interiors-patch.js` — Furnishes all empty shops & landmarks and adds clickable shop counters (`SHOP_SPOTS`).
- `shop-encounters.js` — Friendly shopkeeper rumours + **Outlaw Trap Encounters** (4 trap shops, 1 per town). Every trap uses the combined **Quick-Draw → Live Shop Brawl** flow: nail the Quick-Draw for an instant bounty, or miss / jump the gun / enter without the Pop-revolver and it escalates into a live fight using Lasso, Pop-revolver / Dead Eye, or Smoke Bombs.

## Safety Note for Integration
- Clickable shop counters use a separate `SHOP_SPOTS` map (not `SALOON_SPOTS`), so the existing saloon selftest in `js/14-main.js` stays 100% green.
- Trap progress is stored in `G.clearedShops` (add `clearedShops: G.clearedShops` to `js/13-save.js` when integrating). Once cleared, each trap shop becomes permanently friendly.
- All integration points are clearly marked in `interiors-patch.js` (Parts 1–6) and `shop-encounters.js` (Parts 1–5).
