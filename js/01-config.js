// ============================================================================
// 01-config.js — world size, block table, items, characters, region & town data
// Every file shares one global namespace object G for live game state.
// Functions and constants are plain top-level globals (classic <script> tags,
// so the game also runs from file:// with no build step).
// ============================================================================
"use strict";
const G = {
  seed: 1869,          // the Transcontinental Railroad was finished in 1869
  edits: new Map(),    // chunkKey -> Map(localIndex -> block): only what the player changed
  gold: 0, fossils: 0,
  inv: {}, hotbar: [], slot: 0,
  town: { stage: 0 },  // Santa Fe rebuild stage (0..5)
  time: 0.3,           // 0..1 day cycle (0.25 = sunrise, 0.5 = noon)
  character: 0,
  view: 1,             // 1 = first person (default, like Sakura: easiest to aim), 3 = third person (V)
  renderDist: 7,       // in chunks
  started: false, paused: true,
};

// ---------- World size ----------
// The world is streamed: chunks are generated and drawn around the player as you ride,
// then dropped again behind you. Only the player's edits are kept (and saved).
const WX = 512, WZ = 512, H = 64, CH = 16; // compact enough that landmarks frame every town's skyline
const NCX = WX / CH, NCZ = WZ / CH;
const BASE = 20; // typical ground level

// ---------- Blocks ----------
const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, REDROCK: 5, REDBAND: 6, CLAY: 7, ADOBE: 8, PRAIRIE: 9,
  SNOW: 10, GRANITE: 11, BADLANDS: 12, TRAVERTINE: 13, WATER: 14, HOTSPRING: 15, LOG: 16, PINE_LEAVES: 17,
  CACTUS: 18, SAGE: 19, PLANKS: 20, BRICK: 21, GLASS: 22, RAIL_X: 23, RAIL_Z: 24, GRAVEL: 25, BEDROCK: 26,
  GOLD_ORE: 27, SILVER_ORE: 28, COAL_ORE: 29, TURQUOISE: 30, LEAVES: 31, FLOWER: 32, HAY: 33, FENCE: 34,
  TOWN_BOARD: 35, LANTERN: 36, FOSSIL: 37, GOLD_BLOCK: 38, CRACKED_BRICK: 39, SANDSTONE: 40, SHINGLE: 41,
  WHITEWASH: 42, CLOCK: 43, RED_PAINT: 44, BLUE_PAINT: 45, VENT: 46, JUNIPER: 47, MAT_YELLOW: 48, MAT_ORANGE: 49, CAMPFIRE: 50, CANVAS: 51,
  GOLD_GRAVEL: 52, WEATHERED: 53, TIN_ROOF: 54, VAULT_STEEL: 55, VAULT_DOOR: 56, TNT: 57, SALOON_DOOR: 58, HITCH_POST: 59, WANTED: 60, IRON_BARS: 61, LADDER: 62, CHARRED: 63, TRACKBED: 64, AGAVE: 65, PRICKLY_PEAR: 66, ANVIL: 67,
};
const NBLOCKS = 68;

// name, hardness (seconds by hand; pickaxe is 3x faster), flags
// solid: you bump into it. opaque: hides faces behind it and casts shade. glow: lit at night.
// shape: [x0,y0,z0,x1,y1,z1] for blocks smaller than a cube.
const BLOCK = [];
function defBlock(id, name, o) { BLOCK[id] = Object.assign({ id, name, hard: 1, solid: true, opaque: true, glow: false, liquid: false, shape: null, drop: id }, o); }
defBlock(B.AIR, "Air", { solid: false, opaque: false, hard: 0 });
defBlock(B.GRASS, "Mountain grass", { hard: 0.7, drop: B.DIRT });
defBlock(B.DIRT, "Dirt", { hard: 0.6 });
defBlock(B.STONE, "Stone", { hard: 2.2 });
defBlock(B.SAND, "Desert sand", { hard: 0.5 });
defBlock(B.REDROCK, "Red sandstone", { hard: 1.8 });
defBlock(B.REDBAND, "Dark red cliff rock", { hard: 1.9 });
defBlock(B.CLAY, "Terracotta clay", { hard: 1.2 });
defBlock(B.ADOBE, "Adobe brick", { hard: 1.1 });
defBlock(B.PRAIRIE, "Prairie grass", { hard: 0.7, drop: B.DIRT });
defBlock(B.SNOW, "Snow", { hard: 0.5 });
defBlock(B.GRANITE, "Mountain granite", { hard: 2.6 });
defBlock(B.BADLANDS, "Badlands rock", { hard: 1.4 });
defBlock(B.TRAVERTINE, "Travertine", { hard: 1.3 });
defBlock(B.WATER, "Water", { solid: false, opaque: false, liquid: true, hard: Infinity });
defBlock(B.HOTSPRING, "Hot spring", { solid: false, opaque: false, liquid: true, glow: true, hard: Infinity });
defBlock(B.LOG, "Pine log", { hard: 1.4 });
defBlock(B.PINE_LEAVES, "Pine needles", { opaque: false, hard: 0.2, drop: 0 });
defBlock(B.CACTUS, "Cactus", { hard: 0.5 });
defBlock(B.SAGE, "Sagebrush", { solid: false, opaque: false, hard: 0.1, shape: [0.12, 0, 0.12, 0.88, 0.7, 0.88], cross: 0.9, drop: 0 });
defBlock(B.PLANKS, "Planks", { hard: 1.0 });
defBlock(B.BRICK, "Red brick", { hard: 2.0 });
defBlock(B.GLASS, "Glass", { opaque: false, hard: 0.3 });
defBlock(B.RAIL_X, "Railroad track", { hard: Infinity });
defBlock(B.RAIL_Z, "Railroad track", { hard: Infinity });
defBlock(B.GRAVEL, "Gravel ballast", { hard: 0.7 });
defBlock(B.BEDROCK, "Bedrock", { hard: Infinity });
defBlock(B.GOLD_ORE, "Gold ore", { hard: 2.6 });
defBlock(B.SILVER_ORE, "Silver ore", { hard: 2.4 });
defBlock(B.COAL_ORE, "Coal", { hard: 2.0 });
defBlock(B.TURQUOISE, "Turquoise", { hard: 1.5 });
defBlock(B.LEAVES, "Cottonwood leaves", { opaque: false, hard: 0.2, drop: 0 });
defBlock(B.FLOWER, "Wildflowers", { solid: false, opaque: false, hard: 0.05, shape: [0.25, 0, 0.25, 0.75, 0.5, 0.75], cross: 0.8, drop: 0 });
defBlock(B.HAY, "Hay bale", { hard: 0.5 });
defBlock(B.FENCE, "Fence post", { opaque: false, hard: 0.8, shape: [0.375, 0, 0.375, 0.625, 1, 0.625] });
defBlock(B.TOWN_BOARD, "Town Board", { hard: Infinity });
defBlock(B.LANTERN, "Lantern", { opaque: false, glow: true, hard: 0.3, shape: [0.3, 0, 0.3, 0.7, 0.6, 0.7] });
defBlock(B.FOSSIL, "Dinosaur fossil", { hard: 1.6 });
defBlock(B.GOLD_BLOCK, "Gold block", { hard: 2.0 });
defBlock(B.CRACKED_BRICK, "Cracked brick", { hard: Infinity });
defBlock(B.SANDSTONE, "Pale sandstone", { hard: 1.6 });
defBlock(B.SHINGLE, "Roof shingles", { hard: 0.9 });
defBlock(B.WHITEWASH, "Whitewash plaster", { hard: 1.0 });
defBlock(B.CLOCK, "Clock face", { hard: Infinity });
defBlock(B.RED_PAINT, "Red painted planks", { hard: 1.0 });
defBlock(B.BLUE_PAINT, "Blue painted planks", { hard: 1.0 });
defBlock(B.VENT, "Geyser vent", { hard: Infinity });
defBlock(B.JUNIPER, "Juniper", { opaque: false, hard: 0.2, drop: 0 });
defBlock(B.MAT_YELLOW, "Yellow spring mat", { hard: 0.8 });
defBlock(B.MAT_ORANGE, "Orange spring mat", { hard: 0.8 });
defBlock(B.CAMPFIRE, "Campfire", { solid: false, opaque: false, glow: true, hard: 0.3, shape: [0.1, 0, 0.1, 0.9, 0.4, 0.9], drop: 0 });
defBlock(B.CANVAS, "Tent canvas", { opaque: false, hard: 0.3, drop: 0 });
defBlock(B.GOLD_GRAVEL, "Gold-flecked creek gravel", { hard: 0.8 });
defBlock(B.WEATHERED, "Weathered planks", { hard: 1.0 });
defBlock(B.TIN_ROOF, "Tin roof", { hard: 1.2 });
defBlock(B.VAULT_STEEL, "Vault steel", { hard: Infinity });
defBlock(B.VAULT_DOOR, "Vault door", { hard: Infinity });
defBlock(B.TNT, "Cartoon TNT crate", { hard: 0.4 });
defBlock(B.SALOON_DOOR, "Saloon doors", { solid: false, opaque: false, hard: 0.6, shape: [0, 0.35, 0.45, 1, 1.0, 0.55] });
defBlock(B.HITCH_POST, "Hitching post", { opaque: false, hard: 0.8, shape: [0.375, 0, 0.375, 0.625, 1, 0.625] });
defBlock(B.WANTED, "Wanted board", { hard: Infinity });
defBlock(B.IRON_BARS, "Iron bars", { opaque: false, hard: 2.5 });
defBlock(B.LADDER, "Ladder", { opaque: false, solid: false, hard: 0.5 });
defBlock(B.CHARRED, "Charred timber", { hard: 0.5, drop: 0 });
defBlock(B.TRACKBED, "Railroad track", { hard: Infinity, drop: 0 });
// desert plants you can harvest: agave hearts (roast, then distil into tequila) and prickly pear fruit (boil into candy)
defBlock(B.AGAVE, "Blue agave", { solid: false, opaque: false, hard: 0.5, shape: [0.05, 0, 0.05, 0.95, 0.9, 0.95], cross: 1, drop: 0 });
defBlock(B.ANVIL, "Blacksmith's anvil", { opaque: false, hard: 1.5, shape: [0.05, 0, 0.1, 0.95, 0.95, 0.9] });
defBlock(B.PRICKLY_PEAR, "Prickly pear cactus", { solid: false, opaque: false, hard: 0.3, shape: [0.1, 0, 0.1, 0.9, 1, 0.9], cross: 1, drop: 0 });
function isRail(b) { return b === B.RAIL_X || b === B.RAIL_Z || b === B.TRACKBED; }

// fast flag lookups for the mesher and physics
const SOLID = new Uint8Array(256), OPAQUE = new Uint8Array(256), GLOW = new Uint8Array(256), LIQUID = new Uint8Array(256), SHAPED = new Uint8Array(256), CROSS = new Uint8Array(256);
for (const b of BLOCK) if (b) { SOLID[b.id] = b.solid ? 1 : 0; OPAQUE[b.id] = b.opaque && !b.shape ? 1 : 0; GLOW[b.id] = b.glow ? 1 : 0; LIQUID[b.id] = b.liquid ? 1 : 0; SHAPED[b.id] = b.shape ? 1 : 0; CROSS[b.id] = b.cross ? 1 : 0; }

// blocks you start with, and what the hotbar holds. "pick" is the pickaxe.
const START_INV = { [B.HITCH_POST]: 4, [B.WEATHERED]: 32, [B.ADOBE]: 64, [B.PLANKS]: 64, [B.BRICK]: 32, [B.GLASS]: 16, [B.HAY]: 16, [B.FENCE]: 32, [B.LANTERN]: 12, [B.REDROCK]: 32, [B.BLUE_PAINT]: 16 };
const START_HOTBAR = ["pick", B.ADOBE, B.PLANKS, B.BRICK, B.GLASS, B.FENCE, B.HAY, B.LANTERN, B.BLUE_PAINT];

// ---------- Playable characters (all wear the Canyon Mask) ----------
// colors: hat, hatBand, skin, hair, shirt, vest, pants, boots, bandana, mask
const CHARACTERS = [
  { name: "Cody", kind: "cowboy", blurb: "Quick on the lasso, slow to anger.", hat: 0x6b4a2b, band: 0x2b1d12, skin: 0xe8b48a, hair: 0x4a2e18, shirt: 0x3f6fb0, vest: 0x7a4f2a, pants: 0x3a4a68, boots: 0x3b2414, bandana: 0xc0392b, mask: 0x1a1a1a, hairLong: false },
  { name: "Mateo", kind: "cowboy", blurb: "Grew up breaking mustangs in New Mexico.", hat: 0xd8c39a, band: 0x8a2a1a, skin: 0xb98058, hair: 0x1e1410, shirt: 0xe8e0cc, vest: 0x2f2f33, pants: 0x5a4632, boots: 0x2a1a10, bandana: 0x2f8f8a, mask: 0x1a1a1a, hairLong: false },
  { name: "Rosa", kind: "cowgirl", blurb: "Can hear a safe dial click from across the room.", hat: 0x8a2f2f, band: 0xe8c04a, skin: 0xc98d62, hair: 0x2a1610, shirt: 0xf0d9a8, vest: 0x9a3a2a, pants: 0x3b3b55, boots: 0x4a2a16, bandana: 0xf2c14e, mask: 0x1a1a1a, hairLong: true },
  { name: "Juniper", kind: "cowgirl", blurb: "Fastest rider between Cheyenne and Santa Fe.", hat: 0xf0ead8, band: 0x3a7a4a, skin: 0xf0c8a0, hair: 0xd9a441, shirt: 0x6a9a5a, vest: 0x5a3a22, pants: 0x6a5238, boots: 0x6b3a1e, bandana: 0x8e44ad, mask: 0x1a1a1a, hairLong: true },
];

// ---------- Regions (four corners of the frontier) ----------
// Laid out like the real map: Montana north-west, Wyoming north-east, Arizona south-west,
// New Mexico south-east (Cheyenne really is almost due north of Santa Fe). North is -Z.
// cx/cz: heart of the region. Blending between them is smooth, so riding from one to the next
// feels like a real journey across the West.
const REGIONS = [
  { key: "mt", name: "Montana", town: "Virginia City", icon: "🌲", cx: 140, cz: 125,
    fact: "Gold was found in Alder Gulch in May 1863, and more than 10,000 people rushed to Virginia City within months." },
  { key: "wy", name: "Wyoming", town: "Cheyenne", icon: "🚂", cx: 400, cz: 150,
    fact: "Cheyenne grew so fast after the railroad arrived in 1867 that people called it 'The Magic City of the Plains'." },
  { key: "az", name: "Arizona", town: "Tombstone", icon: "🌵", cx: 140, cz: 400,
    fact: "Prospector Ed Schieffelin was told he'd only find his tombstone. He found silver instead, and named his claim Tombstone." },
  { key: "nm", name: "New Mexico", town: "Santa Fe", icon: "🏜️", cx: 385, cz: 400,
    fact: "Santa Fe became a Spanish capital around 1610: it is the oldest capital city in the United States." },
];

// ---------- Landmarks shaped into the terrain (see 04-world.js) ----------
const LM = {
  ghost: { cx: 300, cz: 335 },      // Ghost Ranch–style striped cliffs (NM): the hideout waterfall is on their south face
  chimney: { cx: 276, cz: 302 },    // a Chimney Rock–style spire next to them
  tent: { cx: 470, cz: 470 },       // Tent Rocks–style cones (NM)
  sangre: { x: 440 },               // Sangre de Cristo foothills east of Santa Fe
  dragoon: { cx: 210, cz: 345 },    // Dragoon Mountains granite north-east of Tombstone
  monument: { cx: 125, cz: 285 },   // Monument Valley–style buttes (Navajo Nation, AZ/UT border)
  sonoran: { x: 98 },                // saguaros grow only in the Sonoran edge, west of Tombstone
  yellow: { cx: 228, cz: 192 },     // Yellowstone geyser basin (mostly in Wyoming)
  hell: { cx: 272, cz: 52 },        // Hell Creek–style badlands with fossils (MT)
  laramie: { x: 322 },              // Laramie Range granite, west of Cheyenne
  lake: { cz: 252, r: 22 },         // a Yellowstone Lake–style lake at the end of the mountain river
};

// ---------- Towns: flattened areas where buildings are placed ----------
// r: radius of the flat ground. The builders live in 05-towns.js.
const TOWNS = [
  { key: "virginia", region: "mt", name: "Virginia City", cx: 140, cz: 125, r: 42 },
  { key: "cheyenne", region: "wy", name: "Cheyenne", cx: 400, cz: 150, r: 50 },
  { key: "tombstone", region: "az", name: "Tombstone", cx: 140, cz: 400, r: 50 },
  { key: "santafe", region: "nm", name: "Santa Fe", cx: 385, cz: 400, r: 56 },
];

// The railroad loop: control points of a closed spline that passes each town's depot.
// Four ranch outposts on the trails between towns, held by Baron Ironjaw's cronies until you clear them (05b-ranches.js)
const RANCHES = [
  { key: "rojo", region: "nm", name: "Rancho Rojo", cx: 300, cz: 440, r: 18, boss: "pete", icon: "🏜️" },
  { key: "windmill", region: "az", name: "Windmill Silver Ranch", cx: 165, cz: 320, r: 18, boss: "dan", icon: "🌵" },
  { key: "bigsky", region: "mt", name: "Big Sky Cattle Ranch", cx: 100, cz: 180, r: 18, boss: "hank", icon: "🌲" },
  { key: "relay", region: "wy", name: "Plains Stagecoach Relay", cx: 350, cz: 225, r: 18, boss: "vance", icon: "🌾" },
];
G.ranches = {}; G.perks = {};
const TRACK_PTS = [
  [400, 202], [468, 300], [440, 420], [385, 452], [262, 474], [140, 452], [58, 330], [150, 171], [232, 92], [322, 136],
];

// ---------- Santa Fe rebuild stages (gold from mining & heists) ----------
const STAGES = [
  { name: "Water Tower", cost: 15, icon: "💧", text: "Fresh water for the plaza and the horse trough." },
  { name: "Stable", cost: 30, icon: "🐎", text: "A home for tame mustangs, with hay and a paddock." },
  { name: "Blacksmith", cost: 50, icon: "⚒️", text: "Horseshoes, tools, and (one day) a grappling lasso." },
  { name: "Bakery", cost: 75, icon: "🥖", text: "A beehive-shaped horno oven bakes bread for everyone." },
  { name: "Plaza Festival", cost: 100, icon: "🎆", text: "Lanterns, music and fireworks: Santa Fe is alive again!" },
];

// ---------- Small helpers ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(x, z, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function hash3(x, y, z, s) { return hash2(x + Math.imul(y, 7919), z - Math.imul(y, 104729), s); }
const $ = id => document.getElementById(id);
