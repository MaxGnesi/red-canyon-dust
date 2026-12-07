// ============================================================================
// 02-textures.js — procedural 16x16 Western tiles painted in code into one atlas
// (same painter idea as Sakura Ancient World: paint(tile, fn, seed))
// ============================================================================
"use strict";
const TS = 16, AT = 16; // tile size in pixels, atlas is AT x AT tiles
const atlas = document.createElement("canvas"); atlas.width = atlas.height = TS * AT;
const actx = atlas.getContext("2d");
function paint(tile, fn, seed) {
  const R = rng(seed + 1000), c = document.createElement("canvas"); c.width = c.height = TS;
  const x = c.getContext("2d"), im = x.createImageData(TS, TS);
  for (let py = 0; py < TS; py++) for (let px = 0; px < TS; px++) {
    const [r, g, b, a = 255] = fn(px, py, R); const o = (py * TS + px) * 4;
    im.data[o] = r; im.data[o + 1] = g; im.data[o + 2] = b; im.data[o + 3] = a;
  }
  x.putImageData(im, 0, 0);
  actx.drawImage(c, (tile % AT) * TS, Math.floor(tile / AT) * TS);
}
const jit = (R, c, v) => c.map(k => Math.max(0, Math.min(255, k + (R() - 0.5) * v)));
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

let _t = 0; const T = {};
for (const k of ["GRASS_TOP", "GRASS_SIDE", "DIRT", "STONE", "SAND", "REDROCK", "REDBAND", "CLAY", "ADOBE", "PRAIRIE_TOP", "PRAIRIE_SIDE",
  "SNOW_TOP", "SNOW_SIDE", "GRANITE", "BADLANDS", "TRAVERTINE", "WATER", "HOTSPRING", "LOG_SIDE", "LOG_TOP", "PINE_LEAVES", "CACTUS_SIDE",
  "CACTUS_TOP", "SAGE", "PLANKS", "BRICK", "GLASS", "RAIL_X", "RAIL_Z", "GRAVEL", "BEDROCK", "GOLD_ORE", "SILVER_ORE", "COAL_ORE", "TURQUOISE",
  "LEAVES", "FLOWER", "HAY_SIDE", "HAY_TOP", "FENCE", "BOARD", "LANTERN", "FOSSIL", "GOLD_BLOCK", "CRACKED_BRICK", "SANDSTONE", "SANDSTONE_TOP",
  "SHINGLE", "WHITEWASH", "CLOCK", "RED_PAINT", "BLUE_PAINT", "VENT", "JUNIPER", "MAT_YELLOW", "MAT_ORANGE", "WHITE", "CAMPFIRE", "CANVAS", "GOLD_GRAVEL", "WEATHERED", "TIN_ROOF", "VAULT_STEEL", "VAULT_DOOR", "TNT_SIDE", "TNT_TOP", "SALOON_DOOR", "HITCH", "WANTED", "IRON_BARS", "LADDER", "CHARRED", "AGAVE", "PRICKLY_PEAR", "ANVIL_SIDE", "ANVIL_TOP"]) T[k] = _t++;

const leafy = (cols, hole) => (x, y, R) => R() < hole ? [0, 0, 0, 0] : jit(R, cols[Math.floor(R() * cols.length)], 26);
const plank = (base, line) => (x, y, R) => y % 4 === 0 ? line : jit(R, ((x + (y >> 2) * 5) % 9 === 0) ? line : base, 12);
const stripes = (cols, w) => (x, y, R) => jit(R, cols[Math.floor((y + (x % 7 === 0 ? 1 : 0)) / w) % cols.length], 14);
const ore = (fleck) => (x, y, R) => { const s = hash2(x >> 1, y >> 1, 77 + fleck[0]); return s < 0.2 ? jit(R, fleck, 30) : jit(R, [128, 124, 120], 18); };

paint(T.GRASS_TOP, (x, y, R) => jit(R, R() < 0.2 ? [70, 128, 52] : [92, 150, 62], 24), 1);
paint(T.GRASS_SIDE, (x, y, R) => y < 3 + (hash2(x, 0, 3) < 0.4 ? 1 : 0) ? jit(R, [92, 150, 62], 22) : jit(R, [126, 92, 62], 26), 2);
paint(T.DIRT, (x, y, R) => jit(R, [126, 92, 62], 28), 3);
paint(T.STONE, (x, y, R) => R() < 0.12 ? jit(R, [104, 104, 108], 12) : jit(R, [132, 130, 128], 16), 4);
paint(T.SAND, (x, y, R) => jit(R, R() < 0.15 ? [204, 160, 98] : [222, 182, 118], 18), 5);
paint(T.REDROCK, stripes([[188, 84, 52], [176, 74, 46], [198, 98, 60], [180, 80, 50]], 4), 6);
paint(T.REDBAND, stripes([[132, 50, 36], [120, 44, 32], [146, 58, 40]], 3), 7);
paint(T.CLAY, stripes([[204, 124, 82], [214, 150, 100], [190, 104, 70], [226, 178, 128]], 3), 8);
paint(T.ADOBE, (x, y, R) => { const row = y >> 2, off = row % 2 ? 4 : 0, mortar = y % 4 === 3 || (x + off) % 8 === 7;
  return mortar ? jit(R, [178, 128, 88], 10) : jit(R, [206, 154, 108], 16); }, 9);
paint(T.PRAIRIE_TOP, (x, y, R) => jit(R, R() < 0.25 ? [176, 150, 70] : [204, 178, 92], 26), 10);
paint(T.PRAIRIE_SIDE, (x, y, R) => y < 4 + (hash2(x, 1, 5) < 0.5 ? 1 : 0) ? jit(R, [204, 178, 92], 22) : jit(R, [126, 92, 62], 26), 11);
paint(T.SNOW_TOP, (x, y, R) => jit(R, [240, 244, 250], 10), 12);
paint(T.SNOW_SIDE, (x, y, R) => y < 4 ? jit(R, [240, 244, 250], 10) : jit(R, [150, 148, 150], 16), 13);
paint(T.GRANITE, (x, y, R) => { const r = R(); return r < 0.1 ? [214, 210, 206] : r < 0.2 ? [70, 70, 76] : jit(R, [118, 116, 120], 18); }, 14);
paint(T.BADLANDS, stripes([[178, 150, 120], [140, 110, 90], [196, 176, 150], [120, 96, 82], [164, 120, 96]], 3), 15);
paint(T.TRAVERTINE, (x, y, R) => jit(R, y % 5 === 0 ? [222, 214, 196] : [240, 236, 224], 10), 16);
paint(T.WATER, (x, y, R) => [...jit(R, [52, 118, 196], 16), 190], 17);
paint(T.HOTSPRING, (x, y, R) => { const d = Math.hypot(x - 7.5, y - 7.5); return [...jit(R, d < 5 ? [70, 214, 230] : [120, 222, 214], 14), 210]; }, 18);
paint(T.LOG_SIDE, (x, y, R) => jit(R, x % 4 === 0 ? [72, 50, 34] : [98, 70, 46], 14), 19);
paint(T.LOG_TOP, (x, y, R) => { const d = Math.hypot(x - 7.5, y - 7.5); return d > 7 ? [80, 56, 36] : jit(R, Math.floor(d) % 3 === 0 ? [150, 112, 72] : [182, 140, 92], 10); }, 20);
paint(T.PINE_LEAVES, leafy([[34, 82, 52], [28, 70, 44], [44, 96, 60]], 0.08), 21);
paint(T.CACTUS_SIDE, (x, y, R) => x % 4 === 1 ? jit(R, [58, 120, 64], 12) : (x % 4 === 3 && y % 3 === 0) ? [232, 230, 200] : jit(R, [76, 146, 78], 16), 22);
paint(T.CACTUS_TOP, (x, y, R) => jit(R, [86, 156, 86], 16), 23);
paint(T.SAGE, (x, y, R) => { // a rounded silver-green bush silhouette with a ragged edge (drawn on crossed planes)
  const d = Math.hypot((x - 7.5) / 8, (y - 15) / 12) + (R() - 0.5) * 0.18; if (d > 1 || R() < 0.12) return [0, 0, 0, 0];
  return jit(R, [[132, 150, 110], [118, 138, 100], [156, 170, 128], [104, 96, 74]][Math.floor(R() * (y > 12 ? 4 : 3))], 22); }, 24);
paint(T.PLANKS, plank([134, 92, 52], [86, 56, 30]), 25);           // frontier cedar
paint(T.BRICK, (x, y, R) => { const row = y >> 2, off = row % 2 ? 4 : 0; return (y % 4 === 3 || (x + off) % 8 === 7) ? [136, 120, 104] : jit(R, [136, 56, 44], 16); }, 26);
paint(T.GLASS, (x, y, R) => (x === 0 || y === 0 || x === 15 || y === 15) ? [92, 60, 34, 255] : (x === 7 || y === 7) ? [108, 74, 44, 255] : (x - y === 3 && x < 7) || (x - y === 3 && x > 8 && y > 8) ? [255, 250, 235, 110] : [180, 205, 215, 70], 27); // 4-pane window in a wooden frame
const rail = (x, y, R, along) => { const a = along ? x : y, c = along ? y : x;
  if (a === 4 || a === 11) return jit(R, [150, 150, 160], 10);   // steel rails
  if (c % 4 < 2) return jit(R, [104, 72, 44], 12);               // wooden ties
  return jit(R, [120, 116, 110], 26); };                           // ballast
paint(T.RAIL_Z, (x, y, R) => rail(x, y, R, true), 28);
paint(T.RAIL_X, (x, y, R) => rail(x, y, R, false), 29);
paint(T.GRAVEL, (x, y, R) => jit(R, R() < 0.4 ? [138, 112, 90] : [178, 150, 120], 22), 30);
paint(T.BEDROCK, (x, y, R) => jit(R, R() < 0.5 ? [40, 40, 44] : [70, 70, 74], 20), 31);
paint(T.GOLD_ORE, ore([244, 200, 60]), 32);
paint(T.SILVER_ORE, ore([224, 230, 240]), 33);
paint(T.COAL_ORE, ore([30, 30, 34]), 34);
paint(T.TURQUOISE, (x, y, R) => hash2(x, y, 9) < 0.12 ? [60, 60, 50] : jit(R, [64, 196, 186], 22), 35);
paint(T.LEAVES, leafy([[98, 150, 60], [84, 136, 52], [120, 168, 70]], 0.15), 36);
paint(T.FLOWER, (x, y, R) => { const s = hash2(x >> 1, y >> 1, 4); return s < 0.25 ? [...hex([0xe8c547, 0xd9534f, 0x9b6fd0][Math.floor(s * 12) % 3]), 255] : s < 0.5 ? jit(R, [100, 150, 60], 20) : [0, 0, 0, 0]; }, 37);
paint(T.HAY_SIDE, (x, y, R) => (y === 4 || y === 11) ? [150, 110, 50] : jit(R, [222, 190, 92], 30), 38);
paint(T.HAY_TOP, (x, y, R) => jit(R, [210, 176, 84], 34), 39);
paint(T.FENCE, (x, y, R) => jit(R, [112, 80, 48], 14), 40);
paint(T.BOARD, (x, y, R) => { if (x < 1 || x > 14 || y < 1 || y > 14) return [80, 56, 36]; if (y % 3 === 1 && x > 2 && x < 13 && hash2(x, y, 6) < 0.7) return [60, 44, 30]; return jit(R, [228, 210, 170], 10); }, 41);
paint(T.LANTERN, (x, y, R) => (x < 3 || x > 12 || y < 2) ? [50, 44, 40] : jit(R, [255, 200, 90], 30), 42);
paint(T.FOSSIL, (x, y, R) => { const bone = (Math.abs(y - 8) < 2 && x > 1 && x < 14) || ((x === 4 || x === 8 || x === 12) && y > 3 && y < 13); return bone ? jit(R, [236, 226, 200], 10) : jit(R, [164, 128, 100], 16); }, 43);
paint(T.GOLD_BLOCK, (x, y, R) => (x === 0 || y === 0 || x === 15 || y === 15) ? [190, 140, 30] : jit(R, [250, 204, 70], 16), 44);
paint(T.CRACKED_BRICK, (x, y, R) => { const crack = Math.abs(x - 8 - Math.sin(y * 0.9) * 3) < 0.8; if (crack) return [40, 30, 28]; const row = y >> 2, off = row % 2 ? 4 : 0; return (y % 4 === 3 || (x + off) % 8 === 7) ? [190, 180, 166] : jit(R, [148, 64, 50], 22); }, 45);
paint(T.SANDSTONE, stripes([[230, 200, 150], [218, 186, 136], [236, 210, 164]], 5), 46);
paint(T.SANDSTONE_TOP, (x, y, R) => jit(R, [232, 204, 154], 14), 47);
paint(T.SHINGLE, (x, y, R) => (y % 4 === 3) ? [60, 46, 40] : jit(R, (x + (y >> 2) * 3) % 6 === 0 ? [70, 56, 48] : [104, 84, 70], 10), 48);
paint(T.WHITEWASH, (x, y, R) => jit(R, [236, 230, 214], 10), 49);
paint(T.CLOCK, (x, y, R) => { const d = Math.hypot(x - 7.5, y - 7.5); if (d > 7.4) return [120, 46, 36]; if (d > 6.4) return [40, 34, 30];
  if ((x === 7 || x === 8) && y > 2 && y < 9) return [30, 30, 30]; if (y === 8 && x > 7 && x < 12) return [30, 30, 30]; return [248, 242, 222]; }, 50);
paint(T.RED_PAINT, plank([176, 58, 46], [120, 36, 30]), 51);
paint(T.BLUE_PAINT, plank([58, 120, 176], [36, 80, 120]), 52);
paint(T.VENT, (x, y, R) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 3 ? [60, 160, 180] : jit(R, [228, 222, 206], 12); }, 53);
paint(T.JUNIPER, leafy([[98, 130, 104], [82, 116, 94], [116, 146, 114]], 0.12), 54);
paint(T.MAT_YELLOW, (x, y, R) => jit(R, [232, 196, 70], 20), 55);
paint(T.MAT_ORANGE, (x, y, R) => jit(R, R() < 0.3 ? [196, 90, 40] : [222, 122, 52], 18), 56);
paint(T.WHITE, () => [255, 255, 255], 57);
paint(T.CAMPFIRE, (x, y, R) => y > 11 ? jit(R, (x % 5 < 3) ? [96, 66, 40] : [70, 70, 72], 14) : (Math.abs(x - 7.5) < (16 - y) * 0.45 && R() < 0.85) ? jit(R, y < 6 ? [255, 220, 90] : [255, 130, 40], 30) : [0, 0, 0, 0], 58);
paint(T.CANVAS, (x, y, R) => (x === 0 || x === 15) ? [170, 150, 120] : jit(R, (y % 6 === 0) ? [214, 200, 172] : [232, 222, 196], 8), 59);

paint(T.GOLD_GRAVEL, (x, y, R) => { const r = R(); return r < 0.07 ? jit(R, [255, 214, 70], 20) : jit(R, r < 0.4 ? [96, 92, 88] : [140, 132, 120], 26); }, 60);
paint(T.WEATHERED, plank([122, 106, 86], [78, 66, 52]), 61);       // sun-baked barnwood
paint(T.TIN_ROOF, (x, y, R) => jit(R, x % 4 === 0 ? [92, 112, 102] : x % 4 === 1 ? [150, 168, 160] : [120, 140, 132], 10), 62);
paint(T.VAULT_STEEL, (x, y, R) => (x % 8 === 1 && y % 8 === 1) ? [180, 180, 190] : (x % 8 === 0 || y % 8 === 0) ? [40, 42, 48] : jit(R, [70, 74, 84], 10), 63);
paint(T.VAULT_DOOR, (x, y, R) => { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 2) return [200, 170, 70]; if (d < 6.5 && d > 5.2) return [212, 180, 80];
  if (d < 6.5 && (Math.abs(x - 7.5) < 0.8 || Math.abs(y - 7.5) < 0.8)) return [190, 160, 70]; return jit(R, [70, 74, 84], 10); }, 64);
paint(T.TNT_SIDE, (x, y, R) => (y > 5 && y < 10) ? ((x > 2 && x < 13 && (x + y) % 3) ? [240, 236, 220] : [200, 40, 30]) : jit(R, x % 4 === 0 ? [150, 30, 24] : [208, 48, 36], 14), 65);
paint(T.TNT_TOP, (x, y, R) => Math.hypot(x - 7.5, y - 7.5) < 2 ? [60, 50, 40] : jit(R, [200, 50, 36], 14), 66);
paint(T.SALOON_DOOR, (x, y, R) => (x === 7 || x === 8) ? [0, 0, 0, 0] : (y % 3 === 0 ? [96, 64, 36] : jit(R, [150, 104, 60], 12)), 67);
paint(T.HITCH, (x, y, R) => (y > 2 && y < 5 && x > 5 && x < 10) ? [180, 180, 190] : jit(R, [112, 80, 48], 14), 68);
paint(T.WANTED, (x, y, R) => { if (x < 1 || x > 14 || y < 1 || y > 14) return [80, 56, 36]; if (x > 4 && x < 11 && y > 3 && y < 10) return Math.hypot(x - 7.5, y - 6) < 2.2 ? [60, 44, 30] : [220, 200, 160];
  if (y === 2 || y === 12) return (x > 2 && x < 13) ? [60, 44, 30] : [236, 220, 180]; return jit(R, [236, 220, 180], 8); }, 69);
paint(T.IRON_BARS, (x, y, R) => (x % 5 === 1 || x % 5 === 2 || y === 1 || y === 14) ? jit(R, x % 5 === 1 ? [70, 72, 78] : [104, 106, 112], 8) : [0, 0, 0, 0], 70);
paint(T.LADDER, (x, y, R) => (x === 2 || x === 3 || x === 12 || x === 13) ? jit(R, x % 2 ? [120, 84, 48] : [150, 106, 62], 10) : (y % 4 === 1) ? jit(R, [160, 116, 70], 10) : [0, 0, 0, 0], 71);
paint(T.CHARRED, (x, y, R) => R() < 0.05 ? [230, 110, 40] : y % 4 === 0 ? [20, 18, 16] : jit(R, [44, 38, 34], 10), 72);
paint(T.AGAVE, (x, y, R) => { // a blue-green rosette of stiff pointed leaves fanning up from the ground, with dark spine tips
  const dx = x - 7.5, h = 15.5 - y; if (h < 0) return [0, 0, 0, 0];
  for (const a of [-1.15, -0.62, -0.2, 0.2, 0.62, 1.15]) { const ux = Math.sin(a), uy = Math.cos(a), along = dx * ux + h * uy, across = Math.abs(dx * uy - h * ux), len = 15 - Math.abs(a) * 4.5;
    if (along > 0 && along < len && across < 1.6 * (1 - along / len) + 0.35) return along > len - 1.6 ? [70, 52, 40] : jit(R, along < 4 ? [104, 150, 136] : [122, 170, 158], 16); }
  return [0, 0, 0, 0]; }, 73);
paint(T.ANVIL_SIDE, (x, y, R) => { // a dark iron anvil (horn on the left) sitting on a wooden stump
  if (y < 5) return (x < 3 && y > 1) || (x > 13 && y > 1) ? [0, 0, 0, 0] : jit(R, y === 0 ? [118, 124, 134] : [58, 60, 66], 8);
  if (y < 9) return x > 4 && x < 11 ? jit(R, [48, 50, 56], 6) : [0, 0, 0, 0];
  return x > 2 && x < 13 ? jit(R, x % 4 === 0 ? [92, 62, 34] : [128, 88, 50], 10) : [0, 0, 0, 0]; }, 74);
paint(T.ANVIL_TOP, (x, y, R) => (y > 3 && y < 12) ? jit(R, (x + y) % 7 === 0 ? [132, 138, 148] : [86, 90, 98], 8) : [0, 0, 0, 0], 75);
paint(T.PRICKLY_PEAR, (x, y, R) => { // flat oval pads stacked on each other, little spines, and red-purple fruit on the top edges
  for (const [cx, cy] of [[7.5, 13], [4.5, 8.5], [10.5, 8], [7, 4]]) if (Math.hypot((x - cx) / 2.9, (y - cy) / 3.4) < 1) return (hash2(x, y, 9) < 0.1) ? [236, 228, 190] : jit(R, [88, 146, 72], 18);
  for (const [fx, fy] of [[3.5, 4.5], [11.5, 4], [7, 0.5], [9.5, 1]]) if (Math.hypot(x - fx, y - fy) < 1.3) return jit(R, [196, 40, 92], 18);
  return [0, 0, 0, 0]; }, 74);
// which tile each face of a block uses. face: 0 -x, 1 +x, 2 -y (bottom), 3 +y (top), 4 -z, 5 +z
const TILE = [];
function tiles(id, side, top = side, bottom = top) { TILE[id] = [side, side, bottom, top, side, side]; }
tiles(B.GRASS, T.GRASS_SIDE, T.GRASS_TOP, T.DIRT); tiles(B.DIRT, T.DIRT); tiles(B.STONE, T.STONE); tiles(B.SAND, T.SAND);
tiles(B.REDROCK, T.REDROCK); tiles(B.REDBAND, T.REDBAND); tiles(B.CLAY, T.CLAY); tiles(B.ADOBE, T.ADOBE);
tiles(B.PRAIRIE, T.PRAIRIE_SIDE, T.PRAIRIE_TOP, T.DIRT); tiles(B.SNOW, T.SNOW_SIDE, T.SNOW_TOP, T.STONE); tiles(B.GRANITE, T.GRANITE);
tiles(B.BADLANDS, T.BADLANDS); tiles(B.TRAVERTINE, T.TRAVERTINE); tiles(B.WATER, T.WATER); tiles(B.HOTSPRING, T.HOTSPRING);
tiles(B.LOG, T.LOG_SIDE, T.LOG_TOP); tiles(B.PINE_LEAVES, T.PINE_LEAVES); tiles(B.CACTUS, T.CACTUS_SIDE, T.CACTUS_TOP); tiles(B.SAGE, T.SAGE);
tiles(B.PLANKS, T.PLANKS); tiles(B.BRICK, T.BRICK); tiles(B.GLASS, T.GLASS); tiles(B.RAIL_X, T.GRAVEL, T.RAIL_X); tiles(B.RAIL_Z, T.GRAVEL, T.RAIL_Z);
tiles(B.GRAVEL, T.GRAVEL); tiles(B.BEDROCK, T.BEDROCK); tiles(B.GOLD_ORE, T.GOLD_ORE); tiles(B.SILVER_ORE, T.SILVER_ORE); tiles(B.COAL_ORE, T.COAL_ORE);
tiles(B.TURQUOISE, T.TURQUOISE); tiles(B.LEAVES, T.LEAVES); tiles(B.FLOWER, T.FLOWER); tiles(B.HAY, T.HAY_SIDE, T.HAY_TOP); tiles(B.FENCE, T.FENCE);
tiles(B.TOWN_BOARD, T.BOARD, T.PLANKS); tiles(B.LANTERN, T.LANTERN); tiles(B.FOSSIL, T.FOSSIL); tiles(B.GOLD_BLOCK, T.GOLD_BLOCK);
tiles(B.CRACKED_BRICK, T.CRACKED_BRICK); tiles(B.SANDSTONE, T.SANDSTONE, T.SANDSTONE_TOP); tiles(B.SHINGLE, T.SHINGLE); tiles(B.WHITEWASH, T.WHITEWASH);
tiles(B.CLOCK, T.CLOCK, T.BRICK); tiles(B.RED_PAINT, T.RED_PAINT); tiles(B.BLUE_PAINT, T.BLUE_PAINT); tiles(B.VENT, T.TRAVERTINE, T.VENT);
tiles(B.JUNIPER, T.JUNIPER); tiles(B.CAMPFIRE, T.CAMPFIRE); tiles(B.CANVAS, T.CANVAS);
tiles(B.GOLD_GRAVEL, T.GOLD_GRAVEL); tiles(B.WEATHERED, T.WEATHERED); tiles(B.TIN_ROOF, T.TIN_ROOF); tiles(B.VAULT_STEEL, T.VAULT_STEEL);
tiles(B.ANVIL, T.ANVIL_SIDE, T.ANVIL_TOP); tiles(B.VAULT_DOOR, T.VAULT_DOOR, T.VAULT_STEEL); tiles(B.TNT, T.TNT_SIDE, T.TNT_TOP); tiles(B.SALOON_DOOR, T.SALOON_DOOR); tiles(B.HITCH_POST, T.HITCH, T.FENCE); tiles(B.WANTED, T.WANTED, T.PLANKS); tiles(B.IRON_BARS, T.IRON_BARS); tiles(B.LADDER, T.LADDER); tiles(B.CHARRED, T.CHARRED); tiles(B.AGAVE, T.AGAVE); tiles(B.PRICKLY_PEAR, T.PRICKLY_PEAR); tiles(B.TRACKBED, T.GRAVEL); tiles(B.MAT_YELLOW, T.MAT_YELLOW); tiles(B.MAT_ORANGE, T.MAT_ORANGE);

// hotbar / inventory icons: full blocks as little lit 3D cubes (top + two shaded sides), plants and thin blocks as flat sprites. Cached.
const ICON_CACHE = new Map();
function blockIcon(id, size = 32) {
  const key = id + ":" + size; if (ICON_CACHE.has(key)) return ICON_CACHE.get(key);
  const S = size * 2, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  const tl = TILE[id] || [0, 0, 0, 0, 0, 0], bk = BLOCK[id] || {}, src = t => [(t % AT) * TS, Math.floor(t / AT) * TS];
  const face = (t, a, b, cc, d, e, f, shade) => { const [sx, sy] = src(t); g.setTransform(a, b, cc, d, e, f); g.drawImage(atlas, sx, sy, TS, TS, 0, 0, TS, TS);
    if (shade) { g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(30,16,6,${shade})`; g.fillRect(0, 0, TS, TS); g.globalCompositeOperation = "source-over"; } };
  const sh = bk.shape, rail = id === B.RAIL_X || id === B.RAIL_Z, flat = rail || bk.cross || (sh && sh[4] - sh[1] < 0.3) || (sh && sh[3] - sh[0] < 0.5 && sh[5] - sh[2] < 0.5) || [B.SALOON_DOOR, B.IRON_BARS, B.LADDER, B.CAMPFIRE, B.HITCH_POST, B.LANTERN, B.AGAVE, B.PRICKLY_PEAR, B.ANVIL].includes(id); // thin / see-through blocks: a flat sprite
  if (flat) { const t = rail || (sh && sh[4] - sh[1] < 0.3) ? tl[3] : tl[0]; const [sx, sy] = src(t); g.drawImage(atlas, sx, sy, TS, TS, S * 0.1, S * 0.1, S * 0.8, S * 0.8); }
  else { const u = S / 2 / TS, m = S * 0.04; // isometric: top rhombus, left and right faces
    face(tl[3], u, u / 2, -u, u / 2, S / 2, m, 0);
    face(tl[0], u, u / 2, 0, u * 1.1, 0, S / 4 + m, 0.22);
    face(tl[4], u, -u / 2, 0, u * 1.1, S / 2, S / 2 + m, 0.42); }
  g.setTransform(1, 0, 0, 1, 0, 0); const url = c.toDataURL(); ICON_CACHE.set(key, url); return url; }
// average color of a block's top, for the minimap
const TOPCOL = new Array(NBLOCKS).fill([0, 0, 0]);
{ const d = actx.getImageData(0, 0, atlas.width, atlas.height).data;
  for (let id = 1; id < NBLOCKS; id++) { if (!TILE[id]) continue; const t = TILE[id][3], ox = (t % AT) * TS, oy = Math.floor(t / AT) * TS; let r = 0, g = 0, b = 0, n = 0;
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const o = ((oy + y) * atlas.width + ox + x) * 4; if (d[o + 3] < 128) continue; r += d[o]; g += d[o + 1]; b += d[o + 2]; n++; }
    if (n) TOPCOL[id] = [r / n | 0, g / n | 0, b / n | 0]; } }
