# Inventory Icon Proposal (Non-Destructive)

This folder contains a self-contained proposal to upgrade the hotbar and Saddlebag inventory icons in **Red Canyon Dust** without modifying any existing game files.

## Files
- `inventory-icons.js` — Drop-in procedural pixel-art & isometric icon module:
  - `toolIcon(key, size = 32)`: Custom 16×16 Western pixel-art sprites for all 9 tools (`pick`, `lasso`, `rifle`, `spyglass`, `camp`, `pan`, `revolver`, `tnt`, `smoke`), replacing OS-dependent emojis (`🔫`, `🥘`, `🎯`, etc.).
  - `blockIcon3D(id, size = 32)`: Cached 2:1 isometric 3D cube renderer using the existing `atlas` and `TILE[id]` (bright top face, shaded left/right faces, subtle dark outline). Automatically keeps plants, fences, ladders, and rails as crisp 2D sprites — and uses the **top** face for `RAIL_X` / `RAIL_Z` so rails no longer appear as plain gravel.
  - `findIcon(name, size = 24)`: 16×16 pixel-art icons for Saddlebag "Finds" (`G.items`: pelts, hides, antlers, feathers, fossils, gems, agave, tequila, prickly pear candy).
- `preview.html` — Open directly in any browser (works over `file://` or a local server) for a side-by-side Before vs. After comparison using the live `../js/01-config.js` and `../js/02-textures.js`.

## Integration Guide (if approved)
1. **Include or merge `inventory-icons.js`** right after `js/02-textures.js` (or merge its functions into `js/02-textures.js`, replacing `blockIcon` with `blockIcon3D`).
2. **In `js/12-ui.js` (`refreshHotbar`)**:
   - Replace `<span>${TOOLS[it].icon}</span>` with `<img src="${toolIcon(it, 32)}">`.
   - Use `blockIcon3D(it, 48)` (or `blockIcon(it, 48)` if replaced) for block slots.
3. **In `js/12-ui.js` (`openInventory`)**:
   - Render `Finds` with `<img src="${findIcon(n, 24)}">` next to each item name & count.
4. **In `js/11-jobs.js` (Trading Post)**:
   - Optionally reuse `findIcon(n, 24)` next to sellable items.
