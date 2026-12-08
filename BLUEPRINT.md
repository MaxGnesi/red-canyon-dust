# Red Canyon Dust — Blueprint (living spec)

The whole design in one place: what is built (Phase 1), the decisions behind it, the research it rests on, and the roadmap. Update this file whenever a design decision changes.

## 1. Concept & tone

A sunny, kid-and-teen-friendly 3D voxel Wild West adventure, part Robin Hood, part masked-rider legend, part block sandbox. It runs free in the browser on desktop, laptop, tablet, iPhone in landscape, and with a controller.

- **The hero.** You are **the Canyon Mask**, played as one of four original heroes (cowboys Cody and Mateo, cowgirls Rosa and Juniper). You win back the taxes and land deeds hoarded by the railroad tycoon **Baron Ironjaw**, and you spend the gold rebuilding frontier towns. The hero is an original character: no Zorro or other licensed names.
- **Cartoon action, no gore.**
  - People are never hurt: you lasso them, knock their hats off, or leave them dizzy with spinning stars.
  - Hunting is cartoon style: the animal vanishes in a puff and leaves a rolled pelt. It is optional, with three modes: Trapper, Predators only, or Peaceful (study only).
  - Legendary and sacred animals can only be studied.
- **Audience & age.** Ages 10+, "mild cartoon violence" (that is the label on itch.io; no official rating). The tone is "Red Dead Redemption for younger players": LEGO / Lucky Luke / Rango-style comedy, blocky non-realistic characters, no blood. Outlaws, cronies, mini-bosses and bosses can be shot (hats fly off with a PING!), roped or bonked, and beaten ones fall over and burst into blocky bits, Sakura-style. Friendly townsfolk can never be targeted. The player's gun is the **trick-shot six-shooter** (no "corks" or toy wording). Below about 10 the controls and fights are too hard.
- **Rhythm.** Cozy and sandbox-y by day. At night, predators come out, and every attack has a fair warning first: a crouch, a rattle or a roar. A **Peaceful** setting turns attacks off.

## 2. The map (true-to-life layout)

The world is 512 × 64 × 512 blocks (1 block ≈ 1 m), and north is −Z. It was 1024 at first, but landmarks then sat 120–250 blocks from the towns, beyond the fog, so the frontier felt empty; at 512 every town has a landmark on its skyline (60–110 blocks away). The research showed the original sketch had Arizona and New Mexico swapped, so the regions follow the real geography (Cheyenne really is almost due north of Santa Fe):

| Region | Corner | Town (centre) | Signature terrain |
|---|---|---|---|
| Montana | NW | Virginia City (140, 125) | Ridged Rockies with snow above y≈49 and dense lodgepole pines; the Yellowstone geyser basin (228, 192) with a lake and the mountain river; Hell Creek badlands (272, 52) with fossils |
| Wyoming | NE | Cheyenne (400, 150) | Big Sky plains with ±6-block swells, golden prairie grass, wildflowers, cottonwoods by water; the granite Laramie Range to the west (x≈322) |
| Arizona | SW | Tombstone (140, 400) | Desert grassland with stepped red mesas, mesquite, yucca, red boulders and hoodoos; a Sonoran edge with saguaro clusters (x < ~98); Dragoon granite knobs (210, 345); a Monument Valley–style butte field (125, 285) |
| New Mexico | SE | Santa Fe (385, 400) | High-desert piedmont with stepped mesas (terrace math), arroyos, junipers, piñons and hoodoos; Ghost Ranch striped cliffs and the **Canyon Hideout** behind a waterfall (300, 362); Chimney Rock (276, 302); Tent Rocks cones (470, 470); Sangre de Cristo foothills to the east (x > 440) |

**Ranch outposts** (one per state, on the trails between towns): Rancho Rojo (300, 440), Windmill Silver Ranch (165, 320), Big Sky Cattle Ranch (100, 180), Plains Stagecoach Relay (350, 225).

**How the terrain is generated** (`04-world.js`):

- **Four height recipes:**
  - stepped terraces for mesas and buttes;
  - ridged noise for the Rockies;
  - low-amplitude noise for the plains;
  - cone fields for Tent Rocks.
- **Blending:** the recipes blend smoothly using domain-warped distances to each region's centre.
- **Rock layers:** stripes are picked by `y` plus a little noise, using each region's palette.
- **The river:** it only flows downhill, because its water level is the running minimum of the valley floor. It carves a gorge.
- **The railroad:** a closed Catmull-Rom spline through every town's depot (about 2 km long). Its height is the terrain smoothed over about 40 blocks with a 1-in-10 grade limit, and it is pulled to ground level at each town. Where hills rise above it, it becomes a cutting or tunnel; where valleys fall away, a timber trestle; small gaps get a gravel embankment.

## 3. Architecture (zero build tools)

These are plain ordered `<script>` files sharing a global `G`. They work from `file://`, GitHub Pages and itch.io.

```
index.html          HUD, menus, touch buttons, CSS, script tags
three.min.js        Three.js r15x (same bundle as Sakura Ancient World)
js/01-config.js     world size, block table, characters, regions, landmarks, towns, track points, rebuild stages
js/02-textures.js   procedural 16x16 tile atlas (60+ tiles), block→tile map, icons, minimap colours
js/03-audio.js      Web Audio synth: SFX, music moods, folk tunes, Morricone-style colours, ambience
js/04-world.js      noise, region heights, river/lake, railroad, plants, genChunk()
js/04b-chunks.js    chunk store, get/set, mesher (per-vertex AO + sky shade), streaming
js/05-towns.js      town builders, painted signs, interiors, hideout, landmarks, plaques (INFO), protected MONUMENTS, corrals, boards
js/05b-ranches.js   the four ranch outposts, their mini-boss showdowns, rewards (perks) and ranchers
js/06-physics.js    collision, raycasts, walking, mining/placing, the one smart button
js/06b-characters.js the four heroes (voxel models), third-person camera, portraits
js/07-horses.js     mustang / quarter horse / burro: taming, riding, whistle, hitching
js/07b-wildlife.js  species table, spawner, AI (herd, flee, predators with tells), hunting rules
js/08-folk.js       townsfolk, trail riders, Pony Express, prospectors, covered wagons, peddler, speech bubbles
js/08b-baron.js     Baron Ironjaw's look and boasting at the depot
js/09-gadgets.js    lasso, spyglass + field journal, repeater rifle, 4-click camp, horse-thief event
js/09b-panning.js   the forge (gold pan → riffled pan → rocker box), creek panning skill game, sluice boxes
js/10-sky.js        gradient sky dome, golden hour, crisp lighting, distant horizon silhouettes, dust motes, tumbleweeds
js/11-jobs.js       Act 1 story, Frontier Jobs, Town Board (jobs · trading post · rebuild)
js/11a-rodeo.js     Cheyenne rodeo: balance meter, three rounds, grandstand crowd
js/11b-heist.js     Act 2: rockslide gap, heist kit, Dead Eye, bank guards, vault dial, posse & Wanted heat
js/11c-train.js     Act 3: burned trestle gap, the Gold Express, roof heist, vault car
js/11d-quickdraw.js Main Street Quick-Draw (three rivals, no pre-aiming, Dead Eye cap)
js/11e-finale.js    Act 4: the Baron's armoured engine, Golden Spike, Golden Marshal, free train rides
js/11f-shops.js     trap shops (brawl, duel, chase, ambush), rooftop raid, story lookouts, Sakura-style defeats; also the brawl engine the bounties reuse
js/11g-doors.js     swinging saloon half-doors, parked covered wagons and barrels, breakable reward barrels
js/11h-glider.js    Canyon Glider (thermals), forge upgrades, consumables, the Forge block, the brass lantern's light
js/11i-gallery.js   Trick-Shot Gallery, hat-shot PING + slow-mo flash, quick-fan cylinder, brass sight
js/11j-bounty.js    Most Wanted bounties: posters, tiers, camps at landmarks, gang roles, dynamite & tracer shots, ranks
js/12-ui.js         input (keyboard, mouse, touch, controller), HUD, maps, pause menu, character select
js/13-save.js       localStorage autosave + JSON backup/restore (edits-only)
js/14-main.js       bootstrap, loop, particles, geysers, town signs, region & music mood, self-test
```


### Key engine decisions

- **Streaming.** A 512 × 64 × 512 world is about 17 M blocks; rather than generate it all up front, chunks (16 × 64 × 16) are generated on demand around the player.
  - Meshing gets a time budget each frame, closest chunks first.
  - Meshes are dropped beyond the view distance + 2, and block data beyond + 4.
  - View distance can be 4, 6, 8 or 10 chunks (phones default to 5).
- **Deterministic generation.** Terrain is a pure function of (x, z) and the seed. Towns and landmarks are *features* whose builders re-run, clipped, for each chunk they touch.
- **Saves are diffs.** Only player edits are stored, per chunk, as `[index, block, …]`, plus player state, tame horses, inventory, journal, jobs, story and settings.
- **Protected landmarks ("magic walls", same idea as Sakura).**
  - Protected: famous buildings, plus natural wonders (buttes, Chimney Rock, Tent Rocks, the Ghost Ranch cliff faces, the geyser, the springs, the terraces and the T. rex skull).
  - Clicking one shows its fact.
  - Always breakable: any block the player placed, and heist weak spots (the bank's cracked brick and skylight). The hideout cave stays diggable.
  - Rails, vault steel and the vault door are unbreakable.
- **The look** (`10-sky.js`, mesher).
  - A gradient sky dome (cobalt zenith, pale horizon) that the fog fades into; fog starts at 65% of the view distance.
  - A white-gold sun and cool blue-violet shadows by day; at golden hour the sun turns amber and the sky glows around it.
  - A horizon ring: for 256 compass directions the terrain generator is sampled from the fog edge out to ~640 blocks, keeping the highest silhouette in two bands drawn as hazed, camera-centred cylinders. Past the map edge, hazy backdrop ranges (snowy in Montana, stepped mesas in the south) close the world. It rebuilds a little each frame after you move ~48 blocks.
  - Sagebrush and wildflowers are crossed-X planes; drifting dust motes in dry country; up to three tumbleweeds bounce downwind in Arizona, New Mexico and Wyoming.
- **One smart button**, as in Sakura. The left click / ZR / ⛏ does the right thing for what you look at and what you hold. Touch players can also tap the world.

## 4. What Phase 1 contains (built)

- **Heroes.** Four heroes, all wearing the Canyon Mask; third and first person.
- **Riding animals:**

  | Breed | Speed (trot / gallop) | Tame time | Where |
  |---|---|---|---|
  | Mustang | 7.5 / 13 | 7 s | NM, AZ, WY |
  | Quarter horse | 8.5 / 16 | 9 s | Bought at the Santa Fe stable (rebuild stage 2) |
  | Burro | 5 / 8, gentle | 3 s | AZ, NM |

  - Wild horses buck while you ride them; trust grows the longer you stay on.
  - The whistle (R / Y / 📣) brings your horse from anywhere.
  - Dismounting next to a hitching post or fence ties the horse up.
- **Wildlife** (researched; see §6). Herds spawn around you and despawn far away.
  - Cattle and bison move away from a rider, which is how herding works.
  - Predators come out at night, with tells: wolves and coyotes crouch 0.6 s, rattlesnakes rattle 1 s, grizzlies rear and roar, bison paw the ground.
  - Campfires, lanterns and towns scare predators off.
  - Fainting is gentle: you wake at your tent or the hideout and lose 10% of your gold.
- **Gadgets:**
  - 🪢 Lasso: lead calm animals to corrals, or rope Coyote Pete.
  - 🔭 Spyglass: hold on an animal for 1.5 s to add a Field Journal entry, a fact and a small reward.
  - 🎯 Repeater rifle: follows the hunting rules above.
  - ⛺ Camp kit: four clicks (campfire, tent that sets your respawn, hitching post, beans that fully heal, then sleep until sunrise at night).
- **Horse-thief surprise.** After sleeping at a wild camp there is an 8% chance (1.5% if the horse is tied up) that your horse is stolen. Glowing hoofprints lead to Coyote Pete's camp; lasso him and he hops around tied up while you get your horse back plus 15 gold. You never lose a horse for good.
- **Frontier folk** (`08-folk.js`). Click anyone for a speech bubble with real history or a rumour.
  - Townsfolk: Santa Fe (adobe baker, turquoise weaver, plaza musician; more move in at every rebuild stage), Tombstone (silver miner, saloon pianist, a nervous bank clerk who leaks heist hints), Virginia City (gold panner, lumberjack, Bone Wars fossil hunter), Cheyenne (engineer, stationmaster, cattleman, telegraph clerk).
  - On the trail beside the railroad: cowboys who tip their hats, Pony Express riders, covered wagons (oxen, canvas hoops, a lantern at dusk), and a travelling peddler who stops to trade. Prospectors with pack-burros walk the Montana creek.
  - Wagon hero moments: Coyote Gang bandits hassling a wagon (rope them, +12 gold), or a wagon stuck in a wash (pull it out on horseback, +8 gold). Both show ❗ on the minimap.
- **Ranch outposts** (`05b-ranches.js`). Riding up to one starts a showdown: rope the two cronies, then beat the mini-boss by reading the tell. Every hit lands only in the boss's open window, three hits win. Cleared ranches get a flag, campfire, hitching posts, hay and friendly ranchers.

  | Ranch | Signature | Boss: tell → window | Reward |
  |---|---|---|---|
  | 🏜️ Rancho Rojo (NM) | walled hacienda with a tall arch, fountain | Coyote Pete spins his lasso → throws at where you stood → reels in (rope him) | Silver Spurs: gallop ×1.15, higher jumps, +25 gold |
  | 🌵 Windmill Silver Ranch (AZ) | spinning windmill, water tank, barn hiding a silver mine | "Dynamite" Dan lights TNT → red blast ring → after 3 barrels he catches his breath (shoot his hat off or rope him) | Quick-Draw Belt: rifle reload 0.55 → 0.3 s, 8 silver ore |
  | 🌲 Big Sky Cattle Ranch (MT) | log cabin + stone chimney, big red barn with white X-doors | "Iron-Pan" Hank paws → straight charge; his stove-lid stops ropes, so bait him into a wall or hay → dizzy (rope him) | Montana Fur Coat (+2 hearts), Patches the paint mustang, a longhorn herd |
  | 🌾 Plains Stagecoach Relay (WY) | watchtower, brick-and-timber station, red stagecoach | Captain Vance raises his rope while galloping laps → throws → his horse rears (rope him, but only from horseback) | Grappling Lasso: reach 18 → 28 |
- **Boss escalation.** Boss lassos do 2 damage, TNT and Hank's charge 3, crony ropes 1. After each hit a ⚡ tip says what changes:
  - Coyote Pete: after hit 1 he throws a second rope 0.6 s after the first; after hit 2 his spin and tell are faster; his reel-in window shrinks.
  - Dynamite Dan: 1 barrel, then 2 at once, then 3 (a hazard zone with gaps between the red rings); his breather shrinks.
  - Iron-Pan Hank: charge speed 11 → 13 → 15; from hit 1 on, a charge that misses is followed by a quick re-snort and a second charge.
  - Captain Vance: reverses direction after every hit and gallops faster; tell and open window shrink.
  - Cronies chase slowly when you are within 11 blocks (but stay in the yard) and, within 7, wind up ("Hyah!", arm raised, 0.7 s) and toss a short rope.
- **Celebrations** (`celebrate()` in `08-folk.js`, used by ranch wins and meant for heists later): nearby folk toss their hats and cheer, your horse rears, a fanfare plays. A cleared ranch's WANTED board becomes a HERO OF THE FRONTIER poster.
- **The Rodeo** (`11a-rodeo.js`, Cheyenne arena). A "3… 2… 1… OPEN THE CHUTE!" countdown, then 8 seconds of balance: the animal shoves your weight left and right and a curved green/yellow/red meter shows where you are. Lean against it (A/D or stick; over-correcting throws you the other way). When it snorts and rears, tap JUMP as it leaps to grip the horn; miss and you're jolted toward the red. Reach the red edge and you're launched into the sand. Style score /100 (time near centre, +grips, −jolts), high score kept per round. The camera switches to third person during the ride so you can see your rider lean.

  | Round | Animal | What's new | First-win reward |
  |---|---|---|---|
  | 🥉 1 | bronco "Tornado" | steady tilts, single bucks | 20 gold, finishes the Rodeo job |
  | 🥈 2 | wild stallion "Lightning" | snap reversals, double-bucks | 30 gold |
  | 🥇 3 | bull "El Diablo" (black, longhorns) | head-fake jukes, big leaps, tighter green | 60 gold, Golden Belt Buckle, Iron Grip perk (wild horses throw you half as often, half knock-back while riding) |

  Tuning was checked with a simulated rider (0.2–0.4 s reaction, on/off keys, sloppy jump timing): a careful rider wins the bull ~80% of the time, a sloppy one ~50%. Real players will do worse than the sim. The grandstand fills with about 26 cheering spectators when you're near.
- **Act 2: Under the Vault** (`11b-heist.js`). Story steps: clear the rockslide → buy a heist kit → clear Windmill Ranch → the bank heist.
  - **Railroad Gap #1, the Red Canyon rockslide** (on the line between Santa Fe and Tombstone, 🪨 on the map): red boulders bury about 6 blocks of track and its rails. Mine or blast them, then lay rails in the empty slots (the railroad crew gives 16 rails; placed rails turn to match the track). Done when every rail is back and nothing blocks the bed.
  - **Heist kit** (Tombstone Gunsmith, on the Town Board): trick-shot six-shooter 15 gold (corks pop hats off guards and posse riders, dizzy 6 s; also unlocks Dead Eye), cartoon TNT ×3 8 gold (2.6 s fuse, radius 2.6; breaks boulders and cracked brick, never protected buildings, rails or vault steel; LOUD), smoke bombs ×3 6 gold (7 s cloud; nobody can see in or through it). The hotbar grows to 12 slots (keys 1–9, 0, −, =).
  - **Dead Eye** (X, 🎯, D-pad ←): the world runs at 35% speed while the gauge drains (~3 s); it refills slowly and +15% per trick shot.
  - **The Frontier Bank**: lobby, teller cage, staff area, steel vault with a 2-high dial door. Three ways in: the old boarded-up mine tunnel (from the silver mine, dig through a cave-in, climb the ladder, break the loose floorboard into the vault), the skylight (drop into the staff area), or TNT the cracked back wall (goes straight into the vault, but the bang raises the alarm).
  - **Guards** (3: lobby staff area, back alley, roof) only care about restricted areas (behind the cage, the vault, the roof, the back alley). Yellow vision cone (8 blocks, ±34°, 6.5 at night) → ? (suspicious, comes to look) → ! (alarm, shouts HALT for 0.8 s then chases). Counterplay: timing, smoke, lasso (tied 20 s), trick shot (dizzy 6 s).
  - **Vault dial**: three numbers 0–39. Turn slowly; the right number CLICKs and the dial shakes. A wrong try CLUNKs, resets and alerts nearby guards.
  - **Loot & escape**: entering the vault grabs the stolen deeds and the gold. Stealthy: a silent alarm sends 1 rider after 20 s. Loud: 3 stars at once. Riders gallop at 9.7 / 10.9 / 12.1 (★ / ★★ / ★★★); they lose you if you're 45+ away or hidden (smoke, beside a hay bale, under a roof or overhang). Every 7 s unseen drops a star. Lasso a rider out of the saddle or pop his hat. At 0 stars and 40+ blocks from the bank: heist complete (+80 gold, deeds returned, celebration). Caught: back to the street, loot lost, half your pocket gold taken.
- **What folks say:** every townsperson rotates through (1) a true line about their own town, (2) a 💡 hint for your current story step (heist step: rotating tips about the tunnel, skylight, cracked wall, dial and posse; after Act 2: uncleared ranches, the rodeo, better pans), and (3) a Wild West fun fact. Travellers mix rumours, hints and facts the same way. Enemies (bandits, cronies, bosses, guards, posse) never give tips: they only taunt.
- **How to play** screen (❓ on screen, F1/?, Select on a controller, title screen, pause menu, the opening panel): tabs for keyboard & mouse, controller and touch, opening on the device in use.
- **Saloon personalities:** Tombstone's Crystal Palace (sarsaparilla and stew at the bar heal you; click the piano to change the tune), Virginia City's Bale of Hay (swinging doors, hay-bale seats, a gold-panners' rumour board), Cheyenne's Union Saloon (checkered floor, lantern chandelier, small stage with curtains).
- **Forge & panning** (`09b-panning.js`). The Town Board forge sells a tin pan (5 gold + 8 planks), a riffled steel pan (20 gold + 6 coal) and a rocker box (35 gold + 24 planks + 10 coal). Panning by any creek, river or lake is four swirls: tap while the needle is in the green (the zone shrinks with better pans; the needle speeds up each swirl). Finds depend on the state: Montana gold dust, nuggets and sapphires; New Mexico flakes and turquoise; Arizona silver nuggets and red jasper; Wyoming moss agates, and fool's gold everywhere (with a fact on telling it apart). Each 8 × 8 spot gives 4 washes, then refills after ~8 minutes. The Alder Gulch sluice boxes in Virginia City wash a whole bucket (3 finds) every 5 minutes.
- **Act 1 story** (on the HUD): tame a horse, then reach the Santa Fe Town Board, rebuild the Water Tower, finish a job, find the hideout, and rebuild the Stable.
- **Frontier Jobs:**
  - Santa Fe: Mustang Roundup, Great Cow Roundup (one cow on the tracks!)
  - Cheyenne: the Rodeo (see below), Count the Herd
  - Virginia City: Naturalists' Society, *That's Not a Cow Bone!* (fossils)
  - Tombstone: Varmint Trouble (hidden in Peaceful mode), Silver for the Town
- **Trading Post:** sell finds, buy block packs.
- **Santa Fe rebuild:** Water Tower → Stable → Blacksmith → Bakery with a horno oven → Plaza Festival with lanterns and nightly fireworks. Houses lose their boards as the stages go up.
- **Economy:** gold and silver ore, gold-flecked creek gravel, fossils and turquoise.
- **Plaques** (F / 📜) at every landmark and key building, with short, accurate kid facts.
- **Music:**
  - Moods: canyon (Morricone-style whip, choir, jaw-harp, bell and an original whistled theme; trumpet at sunset), modern trail (sub-bass, hi-hat rolls, claps), big sky, saloon (public-domain "Oh! Susanna" and "Camptown Races" on honky-tonk piano and banjo), campfire ("Red River Valley"), and action.
  - Music plays for about 1½–2½ minutes, then rests for about a minute of wind, crickets, birds and the odd distant howl.
  - Folk tunes sometimes play as "trail remixes" over the modern beat.

## 4b. Added after launch (built)
- **First Trail (tutorial):** Act 1 opens with 4 punchy steps (tame a mustang, Santa Fe Town Board, rope a mustang into the corral, rebuild the Water Tower), each with a ⭐ on the minimap and the live big map. Forge, spyglass, camping and digging are one-line tips at the right moment (first gold, first new animal nearby, first night outside town, first ore). Skippable from the pause menu; older saves are mapped onto the new step list.

- **Trap shops (`11f-shops.js`).** One per town, each a different kind of action: Santa Fe's Adobe Curios (a brawl: watch the wind-up, sidestep, bonk, rope), Tombstone's Dry Goods (a quick-draw across the counter, then the crony vaults it), Virginia City's Montana Post (a mail-bag thief to chase and rope), Cheyenne's Dry Goods (an ambush with rotten eggs from behind the counter, then untie the shopkeeper). A freed shop gives 25% off on that town's Town Board. A repeatable **rooftop ambush** on Allen Street, and two story **lookouts** on the roofs (Deputy Hank, the Baron's man in Cheyenne).
- **Town look pass.** Darker wood, brick with mortar, Santa Fe stucco colours and ramada patios, three sign styles (riveted metal for official buildings, dark wood with gold, cream), 4-pane wooden windows, 3-tall doors, Cheyenne's low false fronts with covered boardwalks (posts only at shop corners, never in front of a door), hitching posts, churches with bell towers, street clocks, the Hangman's Building in Virginia City, street plants and rolling tumbleweeds. Swinging saloon half-doors flap when you or your horse push through. Parked covered wagons and barrel stacks sit in town corners, never on the rails; barrels can be smashed for small rewards and come back after 10 minutes.
- **The Forge (`11h-glider.js`).** On every Town Board, plus the glowing **Forge block** (in the Canyon Hideout, the rebuilt Santa Fe smithy, or bought for 12 gold and placed anywhere). One-time upgrades: Canyon Glider, steel pickaxe (2× mining), lucky horseshoes (faster gallop, higher jump), brass spyglass (more zoom, 2× study), miner's brass lantern (a warm light at night and underground), quick-fan cylinder (6 fast shots, then a reload), brass sight (faster Dead Eye). Repeatable: 2 TNT or 2 smoke bombs from coal and planks.
- **Canyon Glider.** Press jump again in mid-air (at least 2.5 blocks up) to open the wings; jump again or land to fold them. You sink about 2.4 blocks/s, look down to dive. Hot springs give gentle lift, an erupting geyser a strong one. In third person the camera rises to show the canvas.
- **Hat-shots.** Every clean hat-shot plays a PING, throws gold sparkles and gives 0.45 s of slow motion with a warm screen-edge flash. A hat-shot posse rider rides home; pop them all and the Wanted posse gives up.
- **Trick-Shot Gallery (`11i-gallery.js`)** behind the Tombstone Gunsmith: 30 s rounds, 5 bottles and cans on a shelf, bottles tossed into the air for 3 points, combos ×2 at 3 hits and ×3 at 6, 1 gold per 5 points (max 8), +5 for a new personal best (10+ points).
- **Most Wanted bounties (`11j-bounty.js`).** WANTED posters offer three outlaws with silly cartoon crimes. Their camp (campfire, bedrolls, tent) sits on flat, dry ground near a landmark and shows as 🎯 on both maps. The showdown reuses the trap-shop brawl engine.
  - ⭐ Easy: 1–2 cronies, a 2-hit boss, any weapon works (≈20 gold).
  - ⭐⭐ Medium: 2 🛡️ iron-hat bruisers (shots CLANG off: bonk or smoke, then rope; Dead Eye cracks the pot), a 🧨 dynamite lobber (a red ring shows where it lands), a 3-hit boss who dodges plain shots (hit him in Dead Eye, in smoke, or right after he swings) (≈35 gold + a gem).
  - ⭐⭐⭐ Hard: fast bruisers, a lobber, a ✨ sharpshooter (a glint, then a tracer you can sidestep), a dodging boss with a 1.5 s shield after each hit (≈60 gold + a sapphire, TNT and smoke).
  - ⭐⭐⭐⭐ Infamous (after the Golden Spike): a random squad of 4–5 (bruisers, lobbers, sharpshooters, 🐎 riders circling the camp) and a 4-hit boss with 1–2 random traits (💨 Smoke-Dodger, ⚡ Quick-Step, 🐎 Mounted, 🧨 Mad Bomber), all shown on the poster (85–100 gold + rare gems).
  - Roles are readable at a glance: the boss is taller with a white hat and red-and-gold poncho, bruisers wear iron pots, lobbers straw hats, sharpshooters grey dusters. Each role has its own crosshair label, and the boss bar shows the boss's hits left.
  - Ranks: Tenderfoot → Deputy (3, ×1.25) → Frontier Ranger (8, ×1.5) → Legend of the West (15, ×2). The fastest capture is saved.

## 5. Towns & buildings (as built, simplified 1:1)

- **Santa Fe:**
  - The plaza, with the 1867 obelisk, cottonwoods and the Town Board.
  - The Palace of the Governors: a long adobe with a portal along the front.
  - San Miguel Chapel with its bell tower, and the "Oldest House" next to it.
  - Loretto Chapel: stone, pointed roof, tall windows.
  - The Cathedral under construction (flat towers and scaffolding, which was true in 1869–86).
  - The End of the Trail wagons, adobe homes with vigas and blue or turquoise doors, and the ranch corral.
- **Every false-front street** has painted signs (SHERIFF, BARBER, GENERAL STORE, LIVERY…), porch lanterns that glow at dusk, and simple interiors: a bar with a piano, jail bars, a bank teller cage, store shelves, hotel beds.
- **Tombstone:** Allen Street with weathered boardwalks and false fronts, the two-storey Crystal Palace Saloon (balcony, batwing doors, stairs) and Cosmopolitan Hotel, hitching posts, the O.K. Corral shown as a stable, the Bird Cage Theatre, the Frontier Bank (vault steel, vault door, gold, cracked back wall, skylight), and a silver mine (headframe and sloping tunnel through silver seams).
- **Virginia City:** Wallace Street false fronts, the two-storey Fairweather Hotel, the stone brewery (today a theatre), log cabins up the slope, and Alder Creek with gold gravel and sluice boxes.
- **Cheyenne:** a red-brick main street running north from the Union Pacific Depot (sandstone hall, tin roof, clock tower), a Golden Spike *replica* plaza with an honest sign, a votes-for-women plaque, and a rodeo arena with a grandstand (Frontier Days began in 1897, so this is a fun extra for the era).

## 6. Research notes (sources: NPS, BLM, USGS, Smithsonian, state historical societies, Wikipedia)

**Palettes, plants and building details per region**
- **NM:**
  - Colours: adobe #B5835A, Chinle red #A0442C, Entrada orange #D9853B, cream #EAD9B5, piñon green #4F5F3A, turquoise trim #3FA7A0.
  - Plants: piñon, juniper, chamisa, cholla; cottonwoods only along streams.
  - The "Pueblo Revival" look dates from the 1900s, so 1880s Santa Fe was plainer and muddier.
- **AZ:**
  - The town sits on Goose Flats above the mines; the Dragoon Mountains rise to the north-east.
  - Saguaros don't grow at Tombstone (they belong to the Sonoran Desert), so they are kept to a western sub-biome.
  - Monument Valley is far to the north, on the Navajo Nation, and its signs say so.
- **MT:**
  - Alder Gulch is a narrow V-valley.
  - Old Faithful erupts 32–56 m about every 90 min; the game compresses this to about 75 s.
  - Grand Prismatic's colour rings come from thermophile microbes.
  - Hell Creek has yielded more T. rex fossils than anywhere else.
- **WY:**
  - Cheyenne's first train arrived on 14 Nov 1867. The depot was built in 1886–87 and the clock added in 1890.
  - The real Golden Spike was driven at Promontory Summit, Utah, on 10 May 1869.

**Wildlife** (real for the 1860s–80s). ⚠ = keep your distance: spyglass only, never lassoed.
- **MT:** grizzly ⚠, elk, bighorn sheep, timber wolf (at night), beaver; legendary wolverine.
- **WY:** bison ⚠ (charges if crowded), pronghorn (the fastest land animal in North America, about 88 km/h), prairie dog, longhorn cattle, rattlesnake ⚠; legendary **white bison**, sacred to the Lakota and other Plains nations, so it can only be watched, never roped or hunted.
- **AZ:** javelina, roadrunner, rattlesnake ⚠, coyote; legendary jaguar.
- **NM:** mule deer, black bear ⚠, roadrunner (the state bird); legendary Mexican gray wolf (reintroduced since 1998).

**Sensitivities to keep**
- Present Pueblo, Apache, Navajo and Plains nations as living peoples. Don't copy sacred designs or specific villages.
- Avoid the O.K. Corral gunfight, the vigilante hangings and Boot Hill.
- Give a gentle, truthful note about the bison and the railroad's impact.
- Credit the Chinese and Irish railroad workers on the Golden Spike sign.
- Make hot springs off-limits ("stay on the boardwalk").
- Keep alcohol out (the brewery is a theatre, the saloon serves sarsaparilla).

**Commonly misstated facts we avoid**
- The 1881 gunfight was not inside the O.K. Corral.
- Old Faithful is not the tallest geyser and not perfectly regular.
- San Miguel's "oldest church" title rests on tradition.
- The Loretto staircase story is a legend.

## 7. Roadmap

**Progression: open world, guided Acts.** Every state can be explored at any time; nothing is locked by walls. The story, the heists and the train unlock town by town in 3–4 steps each (no long quest grind). The railroad loop is already laid; the player repairs three broken stretches, each one a big moment:

| Act | Town | Steps (as built) | Status |
|---|---|---|---|
| 1 | Santa Fe (NM) | tame a mustang → a Frontier Job → rebuild Water Tower & Stable → clear Rancho Rojo | built |
| 2 | Tombstone (AZ) | **Gap #1, Red Canyon Rockslide** (TNT/mine the boulders, lay rails) → buy the heist kit → clear Windmill Ranch → Frontier Bank heist (mine tunnel, skylight or TNT wall, vault dial, posse) | built (`11b-heist.js`) |
| 3 | Virginia City (MT) | **Gap #2, the Burned Trestle** (mine the charred timber, patch the deck with planks, lay rails; the Gold Express starts looping) → pan Alder Creek or dig Hell Creek → clear Big Sky Ranch → rob the moving Gold Express | built (`11c-train.js`) |
| 4 | Cheyenne (WY) | Frontier Days (a rodeo round or a Quick-Draw win) → the Baron's 3-phase engine fight at his railyard → **Gap #3, the Golden Spike** at the depot + fireworks festival | built (`11e-finale.js`) |

**Act 3, the Gold Express (built, `11c-train.js`).** A six-car train (engine, tender, guard car, steel vault car, box car, caboose) loops the whole railroad at 9 blocks/s. Gallop beside it (speed > 6) and press Jump to LEAP onto the nearest roof. The roof carries you along. Hold Shift / B / 🐎 to duck under tunnels or get bonked off (a ⚠️ warning comes first). Two roof guards patrol the guard car and shove you off if they reach you; pop their hats or rope them. Stand over the coupling between the guard car and the vault car and click to pull the pin: the vault, box car and caboose coast to a stop while the engine steams away. Crack the vault car with TNT (loud, heat ★★) or its own dial, click to grab the gold, then ride 40+ blocks away and lose the posse (+100 gold). If you're caught, you're marched to the nearest town and the train re-couples out of sight for another try.

**Train & track look (visual pass).**
- **Track:** the railroad bed is a plain ballast block (`TRACKBED`). Smooth steel rails and wooden ties are drawn as merged meshes along `TRACK.samples` near the player (`updateRails`, 64-sample sections). A stretch is skipped wherever its bed block is missing, so the broken gaps look broken until you repair them. The gravel is warmer, to suit the desert.
- **Cars:** spoked wheels on spinning axles, iron bogies and couplers, and roof catwalks with brake wheels. Each car pitches with the slope.
  - **Engine:** cylindrical boiler with brass bands, a funnel stack, side rods that move with the wheels, a lit headlamp and a cowcatcher.
  - **Boxcar:** plank battens, a sliding door on a rail, and a ladder.
  - **Vault car:** rivets, barred windows, a brass vault wheel and hinges on the door (gold bars show once it's open), a GOLD plaque, and wall lanterns.
  - **Guard coach:** lit windows with mullions, a clerestory roof and end balconies.
- **Performance:** parts are baked into one or two meshes per car (`bakeGroup`).

**Act 4 as built (`11e-finale.js`).**
- **Where:** the Baron's railyard is about 65 track-blocks out of Cheyenne (🚂 on the map). The fight starts when you ride within 45 blocks. The sheriff tops you up to 3 TNT and 2 smoke bombs, and gives you the revolver if you don't have one.
- **Phase 1:** the armoured brass engine rolls back and forth.
  - Every few seconds it *hisses*, then fires a steam blast to both sides (1 heart, unless you're in smoke or well back).
  - It then *vents* and stands still for 4.5 s. That's the moment to plant TNT beside one of its 3 armour plates (left and right boiler, coal bunker).
  - Three brass-hat guards chase you. Smoke hides you; pop their hats or rope them.
- **Phase 2:** the valve glows red. Lasso it and win a 6 s rodeo-style tug (the same balance meter as the rodeo). It blows the boiler hatch.
- **Phase 3:** the Baron jumps down with a golden cane.
  - His attacks have a tell, a swing for 2 hearts, then a "huff, puff" recovery.
  - Normal shots are blocked. In Dead Eye, each revolver hit knocks something off: first his monocle, then his cane (after that he belly-bumps), then his top hat.
  - When the hat goes, his orange hair poofs out. He runs to a handcar, yells "I'll be back!" and pumps away down the line.
- **Progress:** the phase and the plates already blown off are saved. Leaving or fainting resets only the current phase.
- **Golden Spike:** click three times at the Cheyenne depot (✨): CLANG, CLANG, DING!
  - Then a night fireworks festival over Cheyenne, and the 🌟 Golden Marshal's Star.
  - Every Town Board now offers free Frontier Express rides between the four towns.
  - Each town cheers the first time you ride in afterwards.

**Original Act 4 plan (from the user's design paste).**
1. *Frontier Days in Cheyenne:* win the townsfolk over at the rodeo and the **Main Street Quick-Draw** (`11d-quickdraw.js`). Then the Baron locks down the Cheyenne Railyard with the stolen Golden Spike.
2. *The Baron's armoured engine, 3 phases:*
   - **Phase 1:** TNT the armoured boiler and coal shields, and use smoke to slip past brass-hat guards and steam blasts.
   - **Phase 2:** when the engine overheats, lasso the glowing pressure valve (a rodeo-style tug) to blow the hatch.
   - **Phase 3:** the Baron jumps down swinging a golden cane. Use Dead Eye and pop his top hat off with the six-shooter; his orange hair flies out, and he flees on a handcar shouting "I'll be back!"
3. *Golden Spike:* hammer it at Cheyenne, then a night fireworks festival. The train becomes a rideable passenger express, all four towns cheer, and free exploring continues.

**Main Street Quick-Draw (skilled edition, built: `11d-quickdraw.js`).** Stand on the sandstone X in Cheyenne's Main Street (🔫 on the map) and click; the announcer stands beside it.
- **Setup:** you face your rival 18 blocks apart down Cheyenne's Main Street. Townsfolk cheer from the boardwalks and a tumbleweed rolls by.
- **No pre-aiming:** during the random 2.0–4.5 s "Steady…", your view is locked looking down at your holster. On "DRAW!" you must snap your aim up and fire.
- **False starts:** one early shot is a foul ("Wait for the bell!"); a second forfeits the round.
- **Rounds:**
  1. Tin-Can Toby (1.35 s, stands still).
  2. Dead-Eye Dolores (1.05 s): twitches once to fake you out, then sidesteps on the bell.
  3. Silver-Spur Vance (0.95 s, best of 3): sidesteps. A hat hit wins instantly; body hits need two.
- **Dead Eye** is capped at 0.8 s per duel.
- **Losing:** your own hat pops off with stars and the crowd goes "Ooooh!", then an instant rematch.
- **Rewards:** +35 gold, the ⭐ Fastest Gun Star, your best reaction time saved, and faster Dead Eye recharge.

**Baron Ironjaw's look** (`08b-baron.js`, chosen by the user): big swept orange hair with a swoop over the forehead, a tall shiny black top hat with a gold band, a gold monocle, a navy frock coat with a striped waistcoat, a long red tie and a giant gold watch chain, pointing and boasting ("THE BIGGEST, SHINIEST TRAIN IN THE WHOLE WEST!"). Until the finale he stands on the Cheyenne depot steps and boasts when you come close. His locomotive is over-the-top brass and gold. When you knock off his boiler valves, his top hat shoots up like a cork on a puff of steam and he stomps off grumbling while the gold rains back to the towns.

**Grand finale (after the Baron):**
1. Hammer the Golden Spike at Cheyenne Depot (CLANG, CLANG, DING!); the Transcontinental Express arrives in festival flags with a huge whistle and confetti.
2. A sunset ride on the festival train past the geyser and the mesas, carrying the gold home to Santa Fe.
3. Santa Fe Plaza Fiesta: lantern strings, all rescued ranchers, townsfolk and horses cheering and tossing hats, a jig, fireworks over the mesas.
- Trophy: the 🌟 Golden Marshal's Star (townsfolk salute as you ride by) and free train travel between all four depots.


**Phase 2 — The first bank heist (Tombstone)**
- **Gunsmith** at the Trading Post: trick-shot six-shooter (knocks hats off and leaves guards dizzy for 6 s), Twin Peacemakers, then a Repeater upgrade.
  - Ammo types: blanks, whistle-shots (distract guards), flare rounds (light up mines and scare wolves).
  - Gear: smoke bombs, cartoon TNT (red bundle with a sizzling fuse), Dead Eye slow motion (gauge refills on stunts and perfect dodges), saddlebags. (Spurs, the fur coat and the grappling lasso now come from the ranches.)
- **Baron's guards** with vision cones that go ? → !. Counterplay: sneak, smoke, lasso (they hop around tied up), or trick-shot their hats.
- **Mounted posse and Wanted heat** (★ to ★★★) shown on a wanted poster. Escape into canyons, or hide in hay or a cave. Getting caught costs half your pocket gold.
- **Break-in routes** into the Frontier Bank: tunnel up from the silver mine, drop through the skylight, or TNT the cracked wall. Then a dial safe-cracking puzzle (click pitch and a little shake), and the stolen deeds.
- **"Quick-Draw" Silas** high-noon hat duel at the O.K. Corral: watch for his belt glint, then Dead Eye.
- **Night outlaws:** the Coyote Gang, carrying lanterns on canyon roads.

**Phase 3 — The Gold Express**
- `08-train.js`: a multi-car steam train (engine, boxcars, vault car, caboose) following `TRACK.samples`.
- Leap aboard from horseback, run along the roofs, duck under tunnels, uncouple cars, TNT the vault car, then jump back into the saddle.
- **The Iron Conductor** boss (steam-whistle charge, shovel sweep).
- A Midnight Ghost Train easter egg.

**Phase 4 — Cheyenne finale & side activities**
- Baron Ironjaw's Armored Steam-Engine boss: coal fireballs and steam blasts with clear tells; shoot the glowing brass valves in Dead Eye.
- A Grand Central Bank infiltration, the full rebuild, and the Frontier Festival.
- **Side quests:**
  - Pony Express "fragile" delivery from Santa Fe to Tombstone (birthday cake or a chicken crate)
  - A cheeky raccoon that steals from your gold pan
  - Runaway saloon sheet music
  - The Sheriff's missing hat (on a butte or a saguaro)
  - Fishing for trout
  - Bandelier-style cliff dwellings, shown respectfully
  - The Loretto spiral staircase inside the chapel
  - Canyon Road with its acequia
  - Nevada City's relocated buildings
  - A Madison River valley ranch
  - A Dale Creek–style tall trestle
- Herding bonuses: a stampede event, and a trout to distract a grizzly.

**Phase 5 — Polish & release**
- An iPad and iPhone landscape pass.
- Pick and confirm the remaining public-domain folk melodies ("Home on the Range", "Shenandoah", "Streets of Laredo", "I've Been Working on the Railroad").
- An itch.io cover, banner and trailer.
- Publish on GitHub Pages and itch.io.
