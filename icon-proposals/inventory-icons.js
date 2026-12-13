// ============================================================================
// icon-proposals/inventory-icons.js
// Standalone proposal for Red Canyon Dust inventory & hotbar icons.
// Does NOT modify any existing game files — safe for review & testing.
//
// Provides:
//   - toolIcon(key, size = 32)    : 16x16 Western pixel-art icons for all 9 tools
//   - blockIcon3D(id, size = 32)  : Cached isometric 3D cube block icons (+ flat
//                                   sprites for plants/rails/fences/etc.)
//   - findIcon(name, size = 24)   : 16x16 pixel-art icons for Saddlebag "Finds"
// ============================================================================
"use strict";

const _iconCache = new Map();

// Render a 16x16 character-grid sprite to a crisp pixelated data URL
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

// ============================================================================
// 1. TOOL & GADGET PIXEL ART (16x16)
// ============================================================================
const TOOL_SPRITES = {
  // Forged steel pickaxe on a hickory handle
  pick: {
    pal: {
      O: "#23140b", // outline
      W: "#9c6234", // wood handle
      w: "#c4844a", // wood highlight
      d: "#6d401e", // wood shadow
      S: "#8b98a6", // steel mid
      L: "#d4dfe8", // steel highlight
      D: "#4d5966", // steel shadow
    },
    rows: [
      "....OOOOOO......",
      "..OOLLLLLLOO....",
      ".OLLSSSSSSSLOO..",
      ".OSDDDOOOOSSLOO.",
      ".OO.....OOwSSLO.",
      "........OwdOSLO.",
      ".......OwdO.ODO.",
      "......OwdO..ODO.",
      ".....OwdO....OO.",
      "....OwdO........",
      "...OwdO.........",
      "..OwdO..........",
      ".OwdO...........",
      ".OWO............",
      ".OO.............",
      "................",
    ],
  },

  // Coiled hemp lariat / lasso with honda knot
  lasso: {
    pal: {
      O: "#28170b",
      R: "#d4a460", // rope mid
      L: "#f0cc8c", // rope highlight
      D: "#9e6f34", // rope shadow
      K: "#7c4e20", // knot darker
    },
    rows: [
      ".....OOOOOO.....",
      "...OORLLLLROO...",
      "..ORLROOOORLRO..",
      ".ORLO......ODRO.",
      ".ORO........ORO.",
      ".ORO........ORO.",
      ".ORDO......ORLO.",
      "..OORROOOORLRO..",
      "....OOKKKKROO...",
      ".....ORKRRO.....",
      "....ORLO.O......",
      "...ORLO.........",
      "..ORLO..........",
      ".ORDO...........",
      ".OOO............",
      "................",
    ],
  },

  // Classic Western lever-action repeater rifle (walnut stock + brass receiver + blued barrel)
  rifle: {
    pal: {
      O: "#1e130c",
      B: "#4e5c6b", // blued steel barrel
      L: "#8fa2b5", // steel highlight
      G: "#d9a238", // brass receiver
      g: "#ffe082", // brass glint
      W: "#8a4822", // walnut stock
      w: "#b66838", // walnut highlight
      D: "#582a12", // walnut shadow
    },
    rows: [
      ".............OO.",
      "............OBLO",
      "...........OBLO.",
      "..........OBLO..",
      ".........OBLO...",
      "........OBLO....",
      ".......OwgO.....",
      "......OwgGO.....",
      ".....OOGgGO.....",
      "....OWwOGOO.....",
      "...OWwWO.OO.....",
      "..OWwDO.........",
      ".OWWDO..........",
      ".OWDO...........",
      ".OOO............",
      "................",
    ],
  },

  // Collapsible brass spyglass with glinting blue glass lens
  spyglass: {
    pal: {
      O: "#24150a",
      G: "#d89c30", // brass mid
      L: "#ffe28a", // brass highlight
      D: "#8f5f16", // brass shadow
      R: "#7d4420", // leather wrap
      C: "#6fd8ff", // lens cyan
      W: "#e8fbff", // lens glint
    },
    rows: [
      "...........OOO..",
      "..........OWCCO.",
      ".........OWCCGO.",
      "........OOGGGLOO",
      ".......OGGLGGDO.",
      "......OGGLGDDO..",
      ".....OOGGDOOO...",
      "....ORRRRO......",
      "...ORRRRO.......",
      "..OOGGDO........",
      ".OGGLDO.........",
      ".OGLDO..........",
      ".OGDO...........",
      ".OOO............",
      "................",
      "................",
    ],
  },

  // Frontier canvas A-frame tent + warm campfire glow
  camp: {
    pal: {
      O: "#24150b",
      C: "#e8d6b3", // canvas light
      S: "#c4ab82", // canvas shade
      D: "#4a2c18", // tent interior
      W: "#7a4a24", // wood poles
      F: "#ff6b1a", // fire orange
      Y: "#ffe45e", // fire yellow
      R: "#d93616", // fire red
    },
    rows: [
      "......O..O......",
      "......OWWO......",
      ".....OCCCCO.....",
      "....OCCCSSSO....",
      "...OCCCCSSSSO...",
      "..OCCCCDSSSSSO..",
      "..OCCCDOOSSSSO..",
      ".OCCCDDDDOSSSSO.",
      ".OCCDDDDDOSSSO..",
      ".OCCDDDDDOSSOYO.",
      ".OCCDDDDDOSSFYO.",
      "OOCCDDDDDOORFYRO",
      "OOWWDDDDDOWWFFRO",
      "OOOOOOOOOOOOOOOO",
      "................",
      "................",
    ],
  },

  // Prospector's riveted tin gold pan with creek water & glittering gold flakes
  pan: {
    pal: {
      O: "#201814",
      T: "#8e9aa6", // tin mid
      L: "#cfd9e2", // tin rim highlight
      D: "#515c66", // tin shadow
      B: "#4e92b8", // creek water
      G: "#ffcc29", // gold nugget
      Y: "#fff29c", // gold sparkle
    },
    rows: [
      "................",
      "....OOOOOOOO....",
      "..OOLLLLLLLLOO..",
      ".OLLTTTTTTTTLLO.",
      "OLTTDDDDDDDDTTLO",
      "OLTDBBBGYBGGDTLO",
      "OTDBBBGYBBGBBDTO",
      "OTDBBGYBBGGYBDTO",
      "OTDDBBBGGYBBDDTO",
      "OOTDDDDDDDDDDTOO",
      ".OOTTTTTTTTTTOO.",
      "..OODDDDDDDDOO..",
      "....OOOOOOOO....",
      "................",
      "................",
      "................",
    ],
  },

  // Classic Western six-shooter pop-revolver (steel barrel/cylinder, walnut grip, tiny spark)
  revolver: {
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
  },

  // Bundled red cartoon TNT sticks with dark straps & lit sparking fuse
  tnt: {
    pal: {
      O: "#24120c",
      R: "#d93426", // dynamite red
      L: "#ff6654", // red highlight
      D: "#941c14", // red shadow
      B: "#3a3432", // black strap
      P: "#f5e4c3", // cream label
      F: "#c8a060", // fuse cord
      Y: "#ffea54", // spark yellow
      A: "#ff7a1a", // spark orange
    },
    rows: [
      "..........Y.A...",
      ".........AYY....",
      "........OF.A....",
      ".......OFO......",
      "....OOOOOOOO....",
      "...OLRROLRRLO...",
      "...OBBBOBBBBO...",
      "...OLRROLRRLO...",
      "...OPPPOPPPPO...",
      "...OLRROLRRLO...",
      "...OLRROLRRLO...",
      "...OBBBOBBBBO...",
      "...ODRDODRDDO...",
      "....OOOOOOOO....",
      "................",
      "................",
    ],
  },

  // Cast-iron smoke bomb with curling cloud of pale smoke
  smoke: {
    pal: {
      O: "#1e1a18",
      B: "#434952", // iron mid
      L: "#7b8491", // iron highlight
      D: "#272b30", // iron dark
      G: "#d9a238", // brass fuse collar
      W: "#f2f4f7", // bright smoke
      S: "#c4ccd6", // shaded smoke
    },
    rows: [
      "........WWWW....",
      ".......WWWWWWS..",
      "......WWSSWWWS..",
      ".......OOSWWS...",
      ".......OGGO.....",
      ".....OOOGGOO....",
      "....OBLLBBBBO...",
      "...OBLLBBBBDBO..",
      "...OBLBBBBBDBO..",
      "...OBBBBBBBDBO..",
      "...OBBBBBBBDBO..",
      "....OBBBBBDBO...",
      ".....ODDDDDO....",
      "......OOOOO.....",
      "................",
      "................",
    ],
  },
};

function toolIcon(key, size = 32) {
  const ck = `tool:${key}@${size}`;
  if (_iconCache.has(ck)) return _iconCache.get(ck);
  const sp = TOOL_SPRITES[key];
  if (!sp) return "";
  const url = renderPixelSprite(sp.rows, sp.pal, size);
  _iconCache.set(ck, url);
  return url;
}

// ============================================================================
// 2. ISOMETRIC 3D BLOCK ICONS (with automatic 2D fallback for non-cube blocks)
// ============================================================================

// Blocks that should render as flat 2D sprites rather than full 3D cubes.
// RAIL_X / RAIL_Z use their TOP tile (index 3) so they look like rails, not gravel!
function isFlatIconBlock(id) {
  if (typeof B === "undefined") return false;
  return (
    id === B.RAIL_X || id === B.RAIL_Z || id === B.TRACKBED ||
    id === B.SAGE || id === B.FLOWER || id === B.AGAVE || id === B.PRICKLY_PEAR ||
    id === B.CAMPFIRE || id === B.FENCE || id === B.HITCH_POST || id === B.LANTERN ||
    id === B.SALOON_DOOR || id === B.IRON_BARS || id === B.LADDER
  );
}

function blockIcon3D(id, size = 32) {
  const ck = `blk3d:${id}@${size}`;
  if (_iconCache.has(ck)) return _iconCache.get(ck);

  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;

  const faces = typeof TILE !== "undefined" && TILE[id] ? TILE[id] : [0, 0, 0, 0, 0, 0];

  // Helper to grab a tile index from the global atlas
  const drawTile = (tileIdx, dx, dy, dw, dh) => {
    g.drawImage(atlas, (tileIdx % AT) * TS, Math.floor(tileIdx / AT) * TS, TS, TS, dx, dy, dw, dh);
  };

  if (isFlatIconBlock(id)) {
    // Use TOP face for railroad tracks so they actually show rails instead of gravel
    const useTop = id === B.RAIL_X || id === B.RAIL_Z;
    const tileIdx = useTop ? faces[3] : faces[0];
    const pad = Math.round(size * 0.08);
    drawTile(tileIdx, pad, pad, size - pad * 2, size - pad * 2);
    const url = c.toDataURL();
    _iconCache.set(ck, url);
    return url;
  }

  // Isometric 2:1 cube projection
  const cx = size * 0.5;
  const cy = size * 0.5;
  const w = size * 0.43; // horizontal half-width
  const h = w * 0.5;     // vertical quarter-height

  const topTile = faces[3];
  const leftTile = faces[0];
  const rightTile = faces[1];

  // Top face: (0,0)->(cx, cy-2h), (TS,0)->(cx+w, cy-h), (0,TS)->(cx-w, cy-h)
  g.save();
  g.setTransform(w / TS, h / TS, -w / TS, h / TS, cx, cy - 2 * h);
  drawTile(topTile, 0, 0, TS, TS);
  g.restore();

  // Left face: (0,0)->(cx-w, cy-h), (TS,0)->(cx, cy), (0,TS)->(cx-w, cy+h)
  g.save();
  g.setTransform(w / TS, h / TS, 0, (2 * h) / TS, cx - w, cy - h);
  drawTile(leftTile, 0, 0, TS, TS);
  g.fillStyle = "rgba(24, 12, 4, 0.16)";
  g.fillRect(0, 0, TS, TS);
  g.restore();

  // Right face: (0,0)->(cx, cy), (TS,0)->(cx+w, cy-h), (0,TS)->(cx, cy+2h)
  g.save();
  g.setTransform(w / TS, -h / TS, 0, (2 * h) / TS, cx, cy);
  drawTile(rightTile, 0, 0, TS, TS);
  g.fillStyle = "rgba(24, 12, 4, 0.34)";
  g.fillRect(0, 0, TS, TS);
  g.restore();

  // Crisp subtle silhouette outline so light blocks (snow, sandstone, whitewash) stand out on parchment
  g.save();
  g.beginPath();
  g.moveTo(cx, cy - 2 * h);
  g.lineTo(cx + w, cy - h);
  g.lineTo(cx + w, cy + h);
  g.lineTo(cx, cy + 2 * h);
  g.lineTo(cx - w, cy + h);
  g.lineTo(cx - w, cy - h);
  g.closePath();
  g.strokeStyle = "rgba(32, 18, 8, 0.72)";
  g.lineWidth = Math.max(1, size / 28);
  g.lineJoin = "round";
  g.stroke();
  g.restore();

  const url = c.toDataURL();
  _iconCache.set(ck, url);
  return url;
}

// ============================================================================
// 3. SADDLEBAG "FINDS" PIXEL-ART ICONS (16x16)
// ============================================================================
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
