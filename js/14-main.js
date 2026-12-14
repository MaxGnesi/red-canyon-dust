// ============================================================================
// 14-main.js — bootstrap and the game loop: renderer, sky & day/night, particles,
// geysers, town signs, block highlight, region detection, music mood, autosave.
// ============================================================================
"use strict";
G.sens = 1; G.baseFov = 72; G.clock = 0; G.frame = 0; G.hurtT = 0; G.fadeT = 0; G.night = false;
const DAY_LEN = 720; // seconds for a whole day

// ---------- Three.js ----------
function initRenderer() {
  const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  r.domElement.addEventListener("webglcontextlost", e => e.preventDefault()); r.domElement.addEventListener("webglcontextrestored", () => rebuildAllChunkMeshes());
  r.setPixelRatio(Math.min(devicePixelRatio, G.touch ? 1.5 : 2)); r.setSize(innerWidth, innerHeight); document.body.prepend(r.domElement); G.renderer = r;
  G.scene = new THREE.Scene(); G.scene.fog = new THREE.Fog(0xa9d6f6, 70, 110);
  G.camera = new THREE.PerspectiveCamera(G.baseFov, innerWidth / innerHeight, 0.05, 400); G.camera.rotation.order = "YXZ"; G.scene.add(G.camera);
  G.hemi = new THREE.HemisphereLight(0xdcecff, 0x5a5a80, 1.2); G.scene.add(G.hemi);
  G.sun = new THREE.DirectionalLight(0xfff0d8, 1.8); G.scene.add(G.sun, G.sun.target);
  addEventListener("resize", () => { r.setSize(innerWidth, innerHeight); G.camera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix(); });
  // sun, moon, stars
  G.sunMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ color: 0xfff2a8, fog: false }));
  G.moonMesh = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ color: 0xe8eeff, fog: false })); G.scene.add(G.sunMesh, G.moonMesh);
  const sp = [], R = rng(99); for (let i = 0; i < 900; i++) { const u = R() * 2 - 1, th = R() * 6.283, rr = Math.sqrt(1 - u * u); sp.push(rr * Math.cos(th) * 300, Math.abs(u) * 300, rr * Math.sin(th) * 300); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  G.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 })); G.scene.add(G.stars);
  // block highlight
  G.hl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 })); G.scene.add(G.hl);
  initParticles(); }
function applyRenderDist() { const d = G.renderDist * CH; G.scene.fog.near = d * 0.65; G.scene.fog.far = d * 0.98; if (typeof HZ !== "undefined") HZ.need = true; }

// ---------- Sky & day / night: see 10-sky.js ----------

// ---------- Particles (dust, sparks, steam, geysers, fireworks) ----------
const PMAX = 1500; let pGeo, pPos, pCol, pVel, pLife, pIdx = 0;
function initParticles() {
  pGeo = new THREE.BufferGeometry(); pPos = new Float32Array(PMAX * 3); pCol = new Float32Array(PMAX * 3); pVel = new Float32Array(PMAX * 3); pLife = new Float32Array(PMAX);
  for (let i = 0; i < PMAX; i++) pPos[i * 3 + 1] = -999;
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })); pts.frustumCulled = false; G.scene.add(pts); }
function burst(x, y, z, col, n = 8, sp = 2, up = 0) {
  const c = Array.isArray(col) ? col : [(col >> 16) & 255, (col >> 8) & 255, col & 255];
  for (let k = 0; k < n; k++) { const i = pIdx; pIdx = (pIdx + 1) % PMAX;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; pVel[i * 3] = (Math.random() - 0.5) * sp; pVel[i * 3 + 1] = Math.random() * sp + up; pVel[i * 3 + 2] = (Math.random() - 0.5) * sp;
    pCol[i * 3] = c[0] / 255; pCol[i * 3 + 1] = c[1] / 255; pCol[i * 3 + 2] = c[2] / 255; pLife[i] = 0.6 + Math.random() * 0.8 + (up ? 1.5 : 0); } }
function updateParticles(dt) {
  for (let i = 0; i < PMAX; i++) { if (pLife[i] <= 0) continue; pLife[i] -= dt; if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue; }
    pVel[i * 3 + 1] -= (pVel[i * 3 + 1] > 6 ? 6 : 9) * dt; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true; }

// ---------- Geysers & steam ----------
function updateGeysers(dt) {
  for (const g of GEYSERS) { const d = Math.hypot(g.x - P.pos.x, g.z - P.pos.z); if (d > 140) continue;
    if (g.steam) { if (Math.random() < dt * g.steam) burst(g.x + (Math.random() - 0.5) * 14, g.y + 0.5, g.z + (Math.random() - 0.5) * 14, [235, 240, 245], 1, 0.6, 1.5); continue; }
    g.t -= dt; if (Math.random() < dt * 4) burst(g.x, g.y, g.z, [235, 240, 245], 1, 0.5, 1.5);
    if (g.t <= 0 && g.t > -7) { for (let k = 0; k < 6; k++) burst(g.x + (Math.random() - 0.5) * 0.8, g.y, g.z + (Math.random() - 0.5) * 0.8, Math.random() < 0.5 ? [255, 255, 255] : [190, 225, 240], 1, 1.6, 20 + Math.random() * 8);
      if (!g.roar && d < 90) { g.roar = true; noiseBurst(6, 0.12, 700, 0, 0.4); if (d < 60) toast("♨️ The geyser erupts! Whoosh!"); } }
    if (g.t <= -7) { g.t = g.period; g.roar = false; } } }

// ---------- Town name signs ----------
function signSprite(text) { const c = document.createElement("canvas"), g = c.getContext("2d"); g.font = "bold 56px Georgia, serif"; const w = Math.ceil(g.measureText(text).width) + 50; c.width = w; c.height = 84;
  g.font = "bold 56px Georgia, serif"; g.fillStyle = "rgba(60,32,14,0.82)"; g.fillRect(0, 0, w, 84); g.strokeStyle = "#e8c070"; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, 78);
  g.fillStyle = "#f8e6b8"; g.textAlign = "center"; g.fillText(text, w / 2, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthTest: true })); s.scale.set(w / 84 * 3, 3, 1); return s; }
function addTownSigns() { for (const t of TOWNS) { const s = signSprite(t.name); s.position.set(t.cx, t.L + 16, t.cz); G.scene.add(s); }
  const h = signSprite("Canyon Hideout"); h.position.set(HIDEOUT.x, HIDEOUT.y + 12, HIDEOUT.z + 6); h.scale.multiplyScalar(0.6); G.scene.add(h); }

// ---------- Region & music mood ----------
let regionT = 0;
function updateRegion(dt) {
  regionT -= dt; if (regionT > 0) return; regionT = 0.5;
  const w = regionWeights(P.pos.x, P.pos.z); let best = 0, k = 0; for (let i = 0; i < 4; i++) if (w[i] > best) { best = w[i]; k = i; }
  const key = REGIONS[k].key; if (key !== G.regionKey && (best > 0.6 || !G.regionKey)) { const first = !G.regionKey; G.regionKey = key; refreshHud(); if (!first) { const R = REGIONS[k]; toast(`${R.icon} Welcome to ${R.name}! ${R.fact}`); } }
  // music mood
  const town = TOWNS.find(t => Math.hypot(P.pos.x - t.cx, P.pos.z - t.cz) < t.r + 6);
  const danger = G.rodeo || G.entities.some(e => !e.gone && (e.state === "tell" || e.state === "lunge") && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 20);
  const alt = Math.floor(G.clock / 240) % 2;
  G.musicMood = danger ? "action" : (G.night && nearLight(P.pos) && !town) ? "campfire" : town && town.key !== "santafe" ? "saloon"
    : (G.regionKey === "mt") ? "bigsky" : G.regionKey === "wy" ? (alt ? "modern" : "bigsky") : (alt ? "modern" : "canyon"); }

// ---------- Startup ----------
let saved = null;
// test hooks for automated screenshots: index.html?autostart=1&at=770,800&time=0.5&yaw=0&pitch=-0.2&view=3&ride=1&fresh=1
const TEST = Object.fromEntries(new URLSearchParams(location.search));
addEventListener("error", e => console.error("ERR " + e.message + " @ " + (e.filename || "").split("/").pop() + ":" + e.lineno));
function boot() {
  if (TEST.fresh) localStorage.removeItem(SAVE_KEY);
  if ("ontouchstart" in window && matchMedia("(pointer: coarse)").matches) setupTouch();
  if (G.touch) G.renderDist = 5;
  saved = loadSaveEarly(); G.hasSave = !!saved;
  if (!saved) { G.inv = Object.assign({}, START_INV); G.hotbar = START_HOTBAR.slice(); G.hotbar.splice(1, 0, "lasso", "rifle", "spyglass", "camp"); G.hotbar = G.hotbar.slice(0, 9); }
  initRenderer(); initMaterials(); applyRenderDist(); initSky();
  $("loadtxt").textContent = "Laying the railroad…";
  setTimeout(() => {
    initRiver(); initTowns(); initTrack(); initTownsAndLandmarks(); addTownSigns(); G.worldReady = true;
    const sf = TOWNS.find(t => t.key === "santafe");
    if (saved) loadSaveLate(saved);
    else { P.pos.set(sf.cx + 0.5, sf.L + 1, sf.cz + 12.5); P.yaw = 0; G.newGame = true;
      for (const [a, b, br] of [[60, -8, "mustang"], [64, -4, "mustang"], [68, -10, "burro"]]) makeHorse(sf.cx + a, sf.cz + b, -1, false, br); }
    if (TEST.at) { const [x, z] = TEST.at.split(",").map(Number); P.pos.set(x + 0.5, surfaceY(Math.floor(x), Math.floor(z)) + 0.2, z + 0.5); }
    if (TEST.time) G.time = +TEST.time; if (TEST.yaw) P.yaw = +TEST.yaw; if (TEST.pitch) P.pitch = +TEST.pitch;
    if (TEST.rodeo) { const rodeoGo = () => { if (TEST.rodeo === "play" && (!G.started || G.uiOpen)) return setTimeout(rodeoGo, 300); const ar = rodeoArena(); P.pos.set(ar.x0 + 4, P.pos.y, (ar.z0 + ar.z1) / 2); streamChunks(P.pos.x, P.pos.z, 3000); if (TEST.rodeo !== "play") G.rodeoBest = TEST.rodeo === "bull" ? [90, 90, 0] : [0, 0, 0]; setupRodeo(); mount(G.bronco); setTimeout(() => { if (G.rodeo && TEST.skip) G.rodeo.cd = 0.05; }, 400); }; setTimeout(rodeoGo, 300); } // ?rodeo=play: a direct link to the rodeo, you ride
    if (TEST.folk) setTimeout(() => { const i = nearestTrackIndex(P.pos.x, P.pos.z); const w0 = makeTraveller(TEST.folk === "gang" ? "wagon" : "peddler", i + 22, 1, TEST.folk === "gang" ? "gang" : undefined); w0.speed = 0; w0.lane = -3.2; makeTraveller("cowboy", i - 10, 1); makeTraveller("wagon", i + 40, -1, null);
      folkT = 0; updateFolk(0.05); const f = G.entities.find(e => e.kind === "folk" && e.town); if (f) talkFolk(f); }, 500);
    if (TEST.trestle) { P.pos.set(GAP2.x - GAP2.dzS * 14, 0, GAP2.z + GAP2.dxS * 14); P.pos.y = surfaceY(Math.floor(P.pos.x), Math.floor(P.pos.z)) + 4; P.yaw = Math.atan2(P.pos.x - GAP2.x, P.pos.z - GAP2.z); P.pitch = -0.25; }
    if (TEST.train) setTimeout(() => { G.act3.gap2 = true; startTrain(); const i = nearestTrackIndex(P.pos.x, P.pos.z); TR.s = i * 1 + 3 * CAR_SPACING; const c = carPose(3), w = toWorld(-1, 0, c);
      if (TEST.train === "side") { P.pos.set(c.x - c.dz * 9, 0, c.z + c.dx * 9); P.pos.y = surfaceY(Math.floor(P.pos.x), Math.floor(P.pos.z)) + 3; P.yaw = Math.atan2(P.pos.x - c.x, P.pos.z - c.z); P.pitch = -0.1; TR.s += 2; }
      else { P.pos.set(w.x, c.y + CAR_ROOF.vault[2], w.z); P.onTrain = { k: 3 }; P.yaw = Math.atan2(c.dx, c.dz); P.pitch = -0.2; } }, 300);
    if (TEST.qd) setTimeout(() => { const S = qdSpot(); P.pos.set(S.px, S.L + 1, S.pz); streamChunks(P.pos.x, P.pos.z, 3000); G.kit.revolver = true; G.qdRound = +TEST.qd - 1; duelAction();
      if (TEST.qdphase === "draw") setTimeout(() => { qdSteady(); QD.wait = 0.05; }, 2500); }, 300);
    if (TEST.fin) setTimeout(() => { G.story.step = STORY.findIndex(s => s.ev === "baron"); G.act4.fight = +TEST.fin; if (+TEST.fin >= 2) G.act4.shields = [0, 0, 0]; const S = finSite(), c = sampleAt(S.iA + 10);
      P.pos.set(c.x - c.dz * 11, 0, c.z + c.dx * 11); streamChunks(P.pos.x, P.pos.z, 3000); P.pos.y = surfaceY(Math.floor(P.pos.x), Math.floor(P.pos.z)); P.yaw = Math.atan2(P.pos.x - c.x, P.pos.z - c.z); P.pitch = 0.05; }, 300);
    if (TEST.ride) { const h = makeHorse(P.pos.x, P.pos.z, 2, true); G.myHorse = h; P.riding = h; }
    setCharacter(G.character); refreshHotbar();
    buildMapImage(() => preload()); }, 30); }
function preload() { // stream the first ring of chunks before the title screen goes away
  const step = () => { streamChunks(P.pos.x, P.pos.z, 40); const [n, all] = pendingChunks(P.pos.x, P.pos.z);
    $("loadtxt").textContent = `Raising mesas and canyons… ${Math.round((1 - n / all) * 100)}%`;
    if (n > all * 0.15) { requestAnimationFrame(step); return; }
    P.pos.y = Math.max(P.pos.y, surfaceY(Math.floor(P.pos.x), Math.floor(P.pos.z)));
    $("loading").style.display = "none"; showTitle(false); requestAnimationFrame(frame);
    if (TEST.autostart) { $("playBtn").click(); closePanel(); if (TEST.view) G.view = +TEST.view; if (TEST.help) setTimeout(() => openHelp(TEST.help), 300); if (TEST.selftest) setTimeout(selfTest, 500); } };
  step(); }
function startGame() {
  G.started = true; G.paused = false; G.uiOpen = false; if (!G.touch && !G.newGame) lockPointer(); // a new game opens the welcome window first: keep the mouse free to click it
  if (G.newGame) { G.newGame = false; const c = CHARACTERS[G.character];
    openPanel(`<h2>🤠 Act 1 — The Masked Rider</h2><p>Santa Fe, New Mexico Territory. Baron Ironjaw, the greedy railroad tycoon, has taxed the frontier towns dry and hoarded their gold and land deeds.</p>
      <p>By day you are <b>${c.name}</b>. By night, you are <b>the Canyon Mask</b>: you'll win back what was taken and help every town rebuild.</p>
      <p>First things first: a hero needs a horse. Wild mustangs are grazing just east of the plaza. Walk up slowly and climb on!</p>
      <p class="small">New here? <b>❓ How to play</b> shows every button for keyboard, controller and touch (F1 any time).</p>
      <button data-act="help">❓ How to play</button> <button class="close" data-act="close">Let's ride! 🐎</button>`, act => act === "help" ? openHelp() : closePanel()); }
  else toast(`Welcome back, ${CHARACTERS[G.character].name}! ⭐ ${STORY[G.story.step] ? STORY[G.story.step].text : ""}`); }

// ---------- The loop ----------
let last = performance.now(), saveT = 0, mmT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; G.frame++; G.clock += dt;
  if (G.started && !G.paused) {
    readInput(dt);
    if (!G.uiOpen) { updatePlayer(dt); updateMining(dt); }
    const wdt = worldDt(dt); updateAnimals(wdt); updateFolk(wdt); updateBaron(wdt); updateRanches(wdt); updateHeist(wdt); updateTrain(wdt); updateAct2(dt); updateAct3(dt); updateAct4(wdt); updateSpawner(dt); updateGadgets(dt); updateRodeo(dt); updateQuickdraw(dt); updateShops(dt); updateSwingDoors(dt); updateTownProps(dt); updateGallery(dt); updateBounty(dt); updateStory(dt); updateGeysers(dt); updateRegion(dt);
    updateArsenal(dt); updateGunView(dt); updateStars(dt); G.hurtT -= dt; G.fadeT -= dt;
    saveT += dt; if (saveT > 20 && G.saveDirty) { saveT = 0; saveGame(); }
    if (G.town.stage >= 5 && G.night && Math.random() < dt * 0.7) { const sf = TOWNS.find(t => t.key === "santafe"); if (Math.hypot(P.pos.x - sf.cx, P.pos.z - sf.cz) < 120) { const fx = sf.cx + (Math.random() - 0.5) * 30, fz = sf.cz + (Math.random() - 0.5) * 30, col = [[255, 90, 90], [255, 220, 90], [120, 200, 255], [200, 120, 255]][Math.floor(Math.random() * 4)]; burst(fx, sf.L + 26 + Math.random() * 8, fz, col, 40, 9); noiseBurst(0.4, 0.08, 400); } }
  }
  if (!G.started || G.paused) pollPad(dt); // controller on the title screen and the pause menu
  updateSky(G.started && !G.paused ? dt : 0); if (G.started && !G.paused) updateAtmosphere(dt); updateCamera(dt); animateHero(dt); updateGliderLook(dt); updateBeltLantern(dt); updateParticles(dt);
  // block highlight
  const it = heldItem(), h = G.started && !G.uiOpen && (it === "pick" || typeof it === "number" || it === "camp") ? targetBlock() : null;
  G.hl.visible = !!h; if (h) G.hl.position.set(h.x + 0.5, h.y + 0.5, h.z + 0.5);
  streamChunks(P.pos.x, P.pos.z, G.touch ? 4 : 6);
  if (G.started) { updateHud(); updateToasts(dt); mmT -= dt; if (mmT <= 0) { mmT = 0.15; drawMinimap(); } updateBigMap(dt); musicTick(); }
  G.renderer.render(G.scene, G.camera); renderGunView(); }
// ---------- automated smoke test of the gameplay systems (index.html?fresh=1&autostart=1&selftest=1) ----------
function memBreakdown() { let chunkB = 0, otherB = 0, meshes = 0; const geos = new Set(), mats = new Set(), chunkGeos = new Set();
  for (const c of chunks.values()) if (c.mesh) for (const k in c.mesh) chunkGeos.add(c.mesh[k].geometry);
  G.scene.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isSprite) return; meshes++; if (o.material) mats.add(o.material); if (!o.geometry || geos.has(o.geometry)) return; geos.add(o.geometry);
    let b = 0; for (const k in o.geometry.attributes) b += o.geometry.attributes[k].array ? o.geometry.attributes[k].array.byteLength : 0; if (o.geometry.index && o.geometry.index.array) b += o.geometry.index.array.byteLength;
    if (chunkGeos.has(o.geometry)) chunkB += b; else otherB += b; });
  let dataB = 0; for (const c of chunks.values()) dataB += c.data.byteLength + c.top.byteLength;
  console.log(`TEST mem breakdown: chunk meshes ${(chunkB / 1048576).toFixed(1)} MB, other meshes ${(otherB / 1048576).toFixed(1)} MB, chunk block data ${(dataB / 1048576).toFixed(1)} MB, meshes ${meshes}, unique geometries ${geos.size}, materials ${mats.size}`); }
function memReport(tag) { if (tag !== "start") memBreakdown(); const m = performance.memory, r = G.renderer.info, save = localStorage.getItem(SAVE_KEY) || "";
  let ls = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls += k.length + (localStorage.getItem(k) || "").length; }
  console.log(`TEST mem ${tag}: heap ${m ? (m.usedJSHeapSize / 1048576).toFixed(0) : "?"} MB of ${m ? (m.jsHeapSizeLimit / 1048576).toFixed(0) : "?"} MB, geometries ${r.memory.geometries}, textures ${r.memory.textures}, draw calls ${r.render.calls}, triangles ${r.render.triangles}, chunks ${chunks.size}, entities ${G.entities.length}, save ${(save.length / 1024).toFixed(1)} KB, localStorage ${(ls * 2 / 1024).toFixed(0)} KB`); }
function selfTest() { memReport("start");
  const log = (...a) => console.log("TEST " + a.join(" ")), sf = TOWNS.find(t => t.key === "santafe");
  const step = (name, fn) => { try { const r = fn(); log("ok  ", name, r === undefined ? "" : JSON.stringify(r)); } catch (e) { console.error("TEST FAIL " + name + ": " + e.message + " " + (e.stack || "").split("\n")[1]); } };
  step("chunks loaded", () => chunks.size);
  step("track length", () => Math.round(TRACK.length));
  step("monument protects palace", () => !!magicWall(sf.cx, sf.L + 2, sf.cz - 34, B.ADOBE));
  step("plain ground not protected", () => !magicWall(sf.cx, terrain(sf.cx, sf.cz + 75).h - 1, sf.cz + 75, B.SAND));
  let h; step("wild horse", () => { h = G.entities.find(e => e.kind === "horse" && !e.tame); return !!h; });
  step("mount + tame", () => { mount(h); h.trust = h.br.tame - 0.01; G.input.fwd = 1; for (let i = 0; i < 30; i++) { updatePlayer(0.05); } G.input.fwd = 0; return [h.tame, h.name, G.story.step]; });
  step("dismount", () => { dismount(); return !P.riding; });
  step("whistle", () => { P.pos.x += 100; whistle(); for (let i = 0; i < 20; i++) updateAnimals(0.05); return Math.round(Math.hypot(h.pos.x - P.pos.x, h.pos.z - P.pos.z)); });
  step("spawn animals", () => { for (const k of ["longhorn", "bison", "coyote", "rattlesnake", "elk", "roadrunner", "prairiedog", "whitebison"]) spawnAnimal(SPECIES[k], P.pos.x + 6, P.pos.z + 6); for (let i = 0; i < 40; i++) updateAnimals(0.05); return G.entities.length; });
  step("lasso cow", () => { const c = G.entities.find(e => e.sp && e.sp.key === "longhorn"); G.camera.position.set(c.pos.x, c.pos.y + 1, c.pos.z + 4); G.camera.lookAt(c.pos.x, c.pos.y + 0.5, c.pos.z); G.view = 1; P.pos.set(c.pos.x, c.pos.y, c.pos.z + 4);
    const te = targetEntity(18); if (te) { G.lead = null; c.led = true; G.lead = c; } updateRope(); return !!te; });
  step("pen cow", () => { const c = G.lead; const co = CORRALS[0]; startJob("cows"); c.job = "cows"; c.pos.set((co.x0 + co.x1) / 2, sf.L + 1, (co.z0 + co.z1) / 2); checkPen(c); return [!!c.penned, G.jobs.n]; });
  step("hunt coyote", () => { const c = G.entities.find(e => e.sp && e.sp.key === "coyote"); c.hp = 1; G.camera.position.set(c.pos.x, c.pos.y + 0.4, c.pos.z + 5); G.camera.lookAt(c.pos.x, c.pos.y + 0.3, c.pos.z); rifleT = 0; G.hotbar[G.slot] = "rifle"; shootRifle(); return [!!c.gone, G.items]; });
  step("protected white bison", () => { const w = G.entities.find(e => e.sp && e.sp.key === "whitebison"); G.camera.position.set(w.pos.x, w.pos.y + 0.8, w.pos.z + 6); G.camera.lookAt(w.pos.x, w.pos.y + 0.8, w.pos.z); rifleT = 0; shootRifle(); return !w.gone; });
  step("spyglass study", () => { const w = G.entities.find(e => e.sp && e.sp.key === "bison" && !e.gone); G.camera.position.set(w.pos.x, w.pos.y + 1, w.pos.z + 8); G.camera.lookAt(w.pos.x, w.pos.y + 0.8, w.pos.z); G.hotbar[G.slot] = "spyglass"; G.input.act = true; for (let i = 0; i < 40; i++) updateSpyglass(0.05); G.input.act = false; return Object.keys(G.journal); });
  step("camp 4 clicks", () => { G.view = 3; const cx = sf.cx - 20, cz = sf.cz + 80; P.pos.set(cx, 0, cz); P.pos.y = surfaceY(cx, cz); const y = P.pos.y; const hit = { x: cx, y: y - 1, z: cz - 3, n: [0, 1, 0], b: get(cx, y - 1, cz - 3) };
    G.hotbar[G.slot] = "camp"; campClick(hit); campClick(hit); campClick(hit); G.time = 0.9; G.forceThief = true; G.myHorse.pos.set(cx + 2, y, cz); G.myHorse.tied = null; campClick(hit); return [get(cx, y, cz - 3), G.camp.stage, G.time]; });
  saveGame(); memReport("after tour");
  setTimeout(() => { saveGame(); memReport("end"); }, 4000); setTimeout(() => { G.frame = 0; streamChunks(P.pos.x, P.pos.z, 1); console.log("TEST mem gc available: " + !!window.gc); if (window.gc) { gc(); gc(); } setTimeout(() => { if (window.gc) gc(); memReport("after unload + gc"); }, 3000); }, 20000);
  setTimeout(() => step("horse thief", () => [!!G.thief, G.myHorse.stolen]), 2000);
  setTimeout(() => step("lasso pete", () => { if (!G.thief) return "no thief"; lassoBandit(G.thief.pete); return [G.myHorse.stolen, G.gold]; }), 2500);
  step("board + donate", () => { G.gold += 100; openBoard(BOARDS.find(b => b.town === "santafe")); panelCb("donate"); return [G.town.stage, G.story.step]; });
  step("rebuild regen", () => { const t = sf; return get(t.cx - 16, t.L + 3, t.cz - 30); });
  step("mine silver", () => { breakBlock(sf.cx + 60, 10, sf.cz); setBlock(sf.cx + 60, 10, sf.cz, B.SILVER_ORE); const s0 = G.inv[B.SILVER_ORE] || 0; breakBlock(sf.cx + 60, 10, sf.cz); if ((G.inv[B.SILVER_ORE] || 0) !== s0 + 1) throw new Error("no ore in bag"); return G.gold; });
  step("rodeo", () => { closePanel(); G.jobs.active = null; startJob("rodeo"); const ride = (bot, secs) => { setupRodeo(); mount(G.bronco); updateRodeo(0.05); const k = G.rodeo.k; let res = null;
      for (let i = 0; i < secs * 20 && G.rodeo; i++) { const R = G.rodeo; G.input.strafe = bot ? clamp(-(R.b * 2.2 + R.v * 0.8 + R.push * 0.45), -1, 1) : 0;
        G.input.jump = bot && R.leapAt >= 0 && !R.gripped && !G.input.jump; updateRodeo(0.05); res = R; }
      G.input.strafe = 0; G.input.jump = false; return [k, +res.t.toFixed(1), res.grips, G.rodeoBest[k]]; };
    const r1 = ride(true, 14), r2 = ride(true, 14), r3 = ride(false, 14), r4 = ride(true, 14); if (P.riding) dismount();
    return [r1, r2, r3, r4, G.buckle, !!G.perks.irongrip, G.jobs.done.rodeo || 0, CROWD ? CROWD.length : 0]; });
  step("save roundtrip", () => { saveGame(); const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return [Object.keys(d.edits).length, d.horses.length, d.town.stage]; });
  step("townsfolk", () => { if (P.riding) dismount(); G.rodeo = null; P.pos.set(sf.cx + 0.5, sf.L + 1, sf.cz + 12.5); streamChunks(P.pos.x, P.pos.z, 2000); updateFolk(0.05); folkT = 0; updateFolk(0.05); const f = G.entities.filter(e => e.kind === "folk" && e.town === "santafe" && !e.gone); if (f[0]) talkFolk(f[0]); return [f.length, !!(f[0] && f[0].bubble)]; });
  step("travellers", () => { const i0 = nearestTrackIndex(P.pos.x, P.pos.z), w = makeTraveller("wagon", i0, 1), c = makeTraveller("cowboy", i0 + 40, -1), x = makeTraveller("express", i0 + 80, 1), pd = makeTraveller("peddler", i0 + 120, 1);
    for (let i = 0; i < 20; i++) updateFolk(0.05); return [w.pos.y | 0, c.mesh.legs.length, x.speed, pd.role]; });
  step("gang rescue", () => { const w = makeTraveller("wagon", nearestTrackIndex(P.pos.x, P.pos.z), 1, "gang"), g0 = G.gold; w.gang.forEach(shooGang); for (let i = 0; i < 80; i++) updateFolk(0.05); return [w.event, G.gold - g0]; });
  step("stuck wagon", () => { const w = makeTraveller("wagon", nearestTrackIndex(P.pos.x, P.pos.z), 1, "stuck"); const g0 = G.gold; P.riding = G.myHorse; talkFolk(w); P.riding = null; return [w.event, G.gold - g0]; });
  for (const rk of ["rojo", "windmill", "bigsky", "relay"]) step("ranch " + rk, () => { const r = ranch(rk); if (P.riding) dismount(); P.pos.set(r.cx + 0.5, r.L + 1, r.cz + 14); streamChunks(P.pos.x, P.pos.z, 3000);
    updateRanches(0.05); if (!RF) return "no fight"; RF.cronies.forEach(ranchLasso); for (let i = 0; i < 60; i++) updateRanches(0.05);
    const b = RF.boss, st0 = b.state; for (let i = 0; i < 40; i++) updateRanches(0.05);
    if (rk === "relay") P.riding = G.myHorse;
    for (let k = 0; k < 3; k++) { b.state = rk === "hank" || rk === "bigsky" ? "dizzy" : "open"; b.t = 2; rk === "windmill" ? ranchShot(b) : ranchLasso(b); }
    P.riding = null; for (let i = 0; i < 90; i++) updateRanches(0.05); return [st0, cleared(rk), Object.keys(G.perks).join("+"), P.maxHp]; });
  step("ranch relay: rifle pops hats (cronies flee, Vance loses)", () => { delete G.ranches.relay; const r = ranch("relay"); if (P.riding) dismount(); if (RF) endRanchFight(); P.pos.set(r.cx + 0.5, r.L + 1, r.cz + 14); streamChunks(P.pos.x, P.pos.z, 3000);
    updateRanches(0.05); if (!RF) throw new Error("no fight"); RF.cronies.forEach(ranchShot); const hats = RF.cronies.every(c => c.hatless); for (let i = 0; i < 60; i++) updateRanches(0.05);
    const b = RF.boss; for (let i = 0; i < 40; i++) updateRanches(0.05); P.riding = G.myHorse;
    for (let k = 0; k < 3; k++) { b.state = "open"; b.t = 2; ranchShot(b); } P.riding = null; for (let i = 0; i < 90; i++) updateRanches(0.05);
    const th = G.entities.find(e => e.champ && !e.gone); saveGame(); const sv = JSON.parse(localStorage.getItem(SAVE_KEY)).horses.find(h => h.champ);
    if (!hats || !cleared("relay") || !th || th.br.gallop !== 19 || !sv) throw new Error(`hats=${hats} cleared=${cleared("relay")} thunder=${!!th} saved=${!!sv}`); return [hats, cleared("relay"), th.name, th.br.gallop]; });
  step("boss escalation", () => { const out = {}; P.riding = null;
    for (const rk of ["windmill", "relay", "rojo"]) { delete G.ranches[rk]; const r = ranch(rk); P.pos.set(r.cx + 0.5, r.L + 1, r.cz + 12); streamChunks(P.pos.x, P.pos.z, 3000); updateRanches(0.05); const b = RF.boss;
      if (rk === "windmill") { b.hits = 2; b.state = "tell"; b.t = 0; bossAI(b, 0.01); out.barrels = RFX.filter(f => f.kind === "tnt").length; P.hp = P.maxHp; for (let i = 0; i < 60; i++) updateRanchFX(0.05); out.tntDmg = P.maxHp - P.hp; }
      if (rk === "relay") { b.lapDir = 1; bossHit(b); out.vanceDir = b.lapDir; }
      if (rk === "rojo") { const c = RF.cronies[0]; c.ropeT = 0; P.hp = P.maxHp; P.pos.set(c.pos.x + 4, c.pos.y, c.pos.z); for (let i = 0; i < 40; i++) { P.pos.set(c.pos.x + 4, c.pos.y, c.pos.z); P.vel.set(0, 0, 0); updateRanches(0.05); } out.cronyDmg = P.maxHp - P.hp; }
      endRanchFight(); G.ranches[rk] = { cleared: true }; }
    P.hp = P.maxHp; return out; });
  step("baron cameo", () => { const ch = TOWNS.find(t => t.key === "cheyenne"); if (P.riding) dismount(); P.pos.set(ch.cx + 6.5, ch.L + 1, ch.cz + 20); for (let i = 0; i < 25; i++) updateBaron(0.1); return [!!BARON, !!(BARON && BARON.bubble)]; });
  step("act2 rockslide", () => { if (P.riding) dismount(); G.story.step = STORY.findIndex(s => s.ev === "gap1"); updateAct2(1); const n0 = G.inv[B.RAIL_X];
    P.pos.set(GAP1.x + 6, GAP1.y + 8, GAP1.z + 6); streamChunks(P.pos.x, P.pos.z, 3000); const left0 = gapLeft(), prot = monumentAt(Math.floor(GAP1.x), GAP1.y + 1, Math.floor(GAP1.z));
    explode(GAP1.x, GAP1.y + 1, GAP1.z); const left1 = gapLeft();
    for (const c of [...GAP1.rails, ...GAP1.bed]) for (let y = c.y + 1; y <= c.y + 3; y++) setBlock(c.x, y, c.z, 0);
    for (const c of GAP1.rails) { setBlock(c.x, c.y, c.z, 0); placeBlock({ x: c.x, y: c.y - 1, z: c.z, n: [0, 1, 0] }, B.RAIL_X); }
    const ok = GAP1.rails.every(c => isRail(get(c.x, c.y, c.z))); P.pos.set(GAP1.x, GAP1.y + 1, GAP1.z); act2T = 0; updateAct2(0.1);
    return [GAP1.rails.length, n0, left0, left1, !!prot, ok, G.act2.gap1, STORY[G.story.step].ev]; });
  step("act2 kit", () => { G.gold += 100; buyKit("revolver"); buyKit("tnt"); buyKit("smoke"); toggleDeadEye(); const on = G.deadEyeOn; toggleDeadEye(); return [G.hotbar.filter(x => typeof x === "string").join(","), G.kit, on, STORY[G.story.step].ev]; });
  step("act2 guards", () => { const t = bankT(); P.pos.set(t.cx - 26, t.L + 1, t.cz + 4); streamChunks(P.pos.x, P.pos.z, 3000); updateHeist(0.1);
    const g = HST.guards[0]; g.pos.set(t.cx - 34.5, t.L + 1, t.cz + 15.5); g.wait = 9; g.yaw = -Math.PI / 2; P.pos.set(t.cx - 30.5, t.L + 1, t.cz + 15.5); const s0 = guardSees(g).toFixed(2);
    let st = ""; for (let i = 0; i < 20; i++) { updateHeist(0.1); if (!st.endsWith(g.state[0])) st += g.state[0]; } const r = [HST.guards.length, s0, st, HST.alarm, G.heat, HST.posse.length]; G.gold = 40; caught("test"); return [...r, G.gold, G.heat, HST.posse.length]; });
  step("act2 smoke + trick shot", () => { const t = bankT(), g = HST.guards[0]; g.pos.set(t.cx - 34.5, t.L + 1, t.cz + 15.5); g.yaw = -Math.PI / 2; g.wait = 9; P.pos.set(t.cx - 30.5, t.L + 1, t.cz + 15.5);
    SMOKES.push({ x: t.cx - 32.5, y: t.L + 1, z: t.cz + 15.5, t: 5, puffs: [] }); const blind = guardSees(g); SMOKES.length = 0; trickShot(g); const dz = g.dizzyT; g.dizzyT = 0; g.sus = 0; g.state = "patrol"; return [blind, dz]; });
  step("act2 fixes", () => { const t = bankT(); const boards = get(t.cx - 2, t.L - 3, t.cz + 38) === B.WEATHERED && get(t.cx - 2, t.L - 2, t.cz + 38) === B.WEATHERED;
    openDial(); closePanel(); const dialClosed = !DIAL.open; P.pos.set(t.cx - 26.5, t.L + 1, t.cz + 18.5); const hiddenInBank = playerHidden(); return [boards, dialClosed, hiddenInBank]; });
  step("act2 dial", () => { openDial(); const c = G.act2.combo; for (const n of c) { DIAL.v = n; tryDial(); } const t = bankT(); closePanel(); return [c, G.act2.vaultOpen, get(t.cx - 32, t.L + 1, t.cz + 16), get(t.cx - 32, t.L + 2, t.cz + 16)]; });
  step("act2 TNT wall + ladder", () => { const t = bankT(); explode(t.cx - 31.5, t.L + 1.5, t.cz + 23.5); const wall = [get(t.cx - 32, t.L + 2, t.cz + 21), get(t.cx - 32, t.L + 2, t.cz + 22), get(t.cx - 35, t.L + 2, t.cz + 22) === B.BRICK];
    P.pos.set(t.cx - 31.5, t.L - 3, t.cz + 18.5); P.vel.set(0, 0, 0); G.input.jump = true; for (let i = 0; i < 20; i++) updatePlayer(0.05); G.input.jump = false; return [...wall, +(P.pos.y - t.L).toFixed(1)]; });
  step("act2 loot + escape", () => { const t = bankT(); for (const g of HST.guards) g.dizzyT = 99; P.pos.set(t.cx - 32.5, t.L + 1, t.cz + 18.5); updateHeist(0.1); const loot = HST.loot;
    P.pos.set(t.cx + 180, t.L + 1, t.cz - 150); for (let i = 0; i < 90 && !G.act2.heistDone; i++) updateHeist(0.25); const g0 = G.gold;
    return [loot, G.act2.heistDone, G.heat, HST.posse.length, STORY[G.story.step].ev, HST.guards.length]; });
  step("act3 trestle", () => { if (P.riding) dismount(); G.story.step = STORY.findIndex(s => s.ev === "gap2"); act3T = 0; updateAct3(1);
    P.pos.set(GAP2.x + 3, GAP2.y + 6, GAP2.z + 3); streamChunks(P.pos.x, P.pos.z, 3000); const left0 = gap2Left(), mats = [G.inv[B.RAIL_X], G.inv[B.PLANKS]];
    for (const c of GAP2.cells) { if (get(c.x, c.y, c.z) === B.CHARRED) breakBlock(c.x, c.y, c.z); if (c.kind !== 2) setBlock(c.x, c.y, c.z, B.PLANKS); }
    for (const c of GAP2.rails) { setBlock(c.x, c.y - 1, c.z, B.PLANKS); setBlock(c.x, c.y, c.z, c.axisX ? B.RAIL_X : B.RAIL_Z); }
    const left1 = gap2Left(); updateTrain(0.05); act3T = 0; updateAct3(0.1);
    return [GAP2.cells.length, GAP2.rails.length, Math.round(GAP2.y - TRACK.samples[GAP2.i].g), left0, mats, left1, G.act3.gap2, TR.on, STORY[G.story.step].ev]; });
  step("act3 train poses", () => { updateTrain(0.05); const p = [0, 1, 3].map(k => carPose(k)); const gaps = [Math.hypot(p[0].x - p[1].x, p[0].z - p[1].z).toFixed(1), Math.hypot(p[1].x - p[2].x, p[1].z - p[2].z).toFixed(1)];
    const m = TR.cars[0], fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(m.quaternion), s0 = TR.s; const a = carPose(0); updateTrain(0.5); const b = carPose(0);
    const dir = ((b.x - a.x) * fwd.x + (b.z - a.z) * fwd.z) > 0; return [TR.cars.length, gaps, dir, +(TR.s - s0).toFixed(1), TR.guards.length]; });
  step("act3 leap + carry", () => { for (const g of TR.guards) g.dizzyT = 99; const c = carPose(4), h = G.myHorse; h.stolen = false; mount(h); P.riding.pos.set(c.x - c.dz * 3, c.y, c.z + c.dx * 3); P.pos.copy(P.riding.pos); P.riding.speed = 10;
    G.input.jump = true; TR.jPrev = false; updateTrain(0.05); G.input.jump = false; const leapt = P.onTrain && P.onTrain.k; const y0 = P.pos.y - carPose(leapt).y;
    for (let i = 0; i < 20; i++) { updatePlayer(0.05); updateTrain(0.05); } const c2 = carPose(P.onTrain ? P.onTrain.k : 0), l = toLocal(P.pos, c2);
    return [leapt, +y0.toFixed(1), !!P.onTrain, +l.s.toFixed(2), +(P.pos.y - c2.y).toFixed(2)]; });
  step("act3 uncouple", () => { const c = carPose(3), w = toWorld(-3, 0, c); P.pos.set(w.x, c.y + CAR_ROOF.vault[2], w.z); P.vel.set(0, 0, 0); P.onTrain = { k: 3 }; updateTrain(0.05); const hint = TR.hint; const did = trainAction();
    for (let i = 0; i < 160; i++) { updatePlayer(0.05); updateTrain(0.05); } return [hint, did, TR.split, +TR.vRear.toFixed(2), Math.round(TR.s - TR.sRear), !!P.onTrain]; });
  step("act3 vault + loot", () => { const v = carPose(3); P.onTrain = null; P.pos.set(v.x - v.dz * 2, v.y, v.z + v.dx * 2); updateTrain(0.05); const h1 = TR.hint; openDial("train"); for (const n of G.act3.combo) { DIAL.v = n; tryDial(); } closePanel();
    updateTrain(0.05); const h2 = TR.hint; trainAction(); return [h1, h2, TR.vaultOpen, TR.looted, HST.loot, HST.job, G.heat]; });
  step("act3 escape", () => { if (P.riding) dismount(); P.onTrain = null; P.pos.set(HST.site.x + 150, P.pos.y, HST.site.z); P.pos.y = surfaceY(P.pos.x, P.pos.z); const g0 = G.gold;
    for (let i = 0; i < 120 && !G.act3.trainDone; i++) { updateHeist(0.25); updateTrain(0.05); } act3T = 0; updateAct3(0.1); return [G.act3.trainDone, G.gold - g0, G.heat, STORY[G.story.step].ev, TR.split]; });
  step("act3 tunnel bonk + duck", () => { const c = carPose(1), w = toWorld(0, 0, c); P.pos.set(w.x, c.y + CAR_ROOF.tender[2], w.z); P.onTrain = { k: 1 }; const y = Math.floor(c.y + 5.6);
    const cells = []; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const x = Math.floor(P.pos.x) + dx, z = Math.floor(P.pos.z) + dz; cells.push([x, z, get(x, y, z)]); setBlock(x, y, z, B.STONE); }
    G.input.duck = true; updateTrain(0.001); const ducked = !!P.onTrain; G.input.duck = false; updateTrain(0.001); const bonked = !P.onTrain; for (const [x, z, b] of cells) setBlock(x, y, z, b); return [ducked, bonked]; });
  step("quickdraw", () => { if (P.riding) dismount(); P.onTrain = null; const S = qdSpot(); P.pos.set(S.px, S.L + 1, S.pz); streamChunks(P.pos.x, P.pos.z, 3000); G.kit.revolver = true; G.qdRound = 0; G.view = 1;
    const aim = y => { const r = QD.rival.pos, e = eyePos(); G.camera.position.copy(e); G.camera.lookAt(r.x, r.y + y, r.z); };
    const out = []; const g0 = G.gold; out.push(duelAction(), QD.k); updateQuickdraw(3); out.push(QD.phase, +P.pitch.toFixed(2));
    qdShoot(); out.push(QD.fouls, QD.phase);
    QD.t = QD.wait; updateQuickdraw(0.01); out.push(QD.phase); updateQuickdraw(0.3); aim(2.0); qdShoot(); out.push(QD.phase, G.qdRound, G.qdBest);
    qdShoot(); out.push(QD.k, QD.phase); updateQuickdraw(3); QD.t = QD.wait; updateQuickdraw(0.01); for (let i = 0; i < 30; i++) updateQuickdraw(0.05); out.push(QD.phase, G.qdRound);
    qdShoot(); updateQuickdraw(3); QD.t = QD.wait; updateQuickdraw(0.01); updateQuickdraw(0.3); aim(1.0); qdShoot(); out.push(QD.phase, G.qdRound);
    qdShoot(); out.push(QD.k); updateQuickdraw(3); qdShoot(); qdShoot(); out.push(QD.phase, QD.losses);
    qdShoot(); for (let b = 0; b < 2; b++) { updateQuickdraw(3); QD.t = QD.wait; updateQuickdraw(0.01); updateQuickdraw(0.05); aim(1.0); qdShoot(); const hits = QD.hits; updateQuickdraw(0.2); aim(1.0); qdShoot(); out.push(hits + ":" + QD.wins); }
    out.push(QD.phase, G.qdStar, !!G.perks.fastgun, G.gold - g0); P.pos.x += 8; updateQuickdraw(0.05); out.push(QD === null, G.view); return out; });
  step("bugfixes", () => { const t = TOWNS.find(t => t.key === "virginia"); P.pos.set(t.cx + 0.5, t.L + 1, t.cz + 0.5); streamChunks(P.pos.x, P.pos.z, 3000);
    const g = HST.guards[0] || TR.guards[0]; G.hotbar[G.slot] = "spyglass"; G.input.act = true; G.camera.position.set(g.pos.x, g.pos.y + 1, g.pos.z + 4); G.camera.lookAt(g.pos.x, g.pos.y + 1, g.pos.z); updateSpyglass(0.05); G.input.act = false;
    HST.job = "train"; HST.loot = true; caught("test"); const h = G.myHorse, hd = Math.hypot(h.pos.x - P.pos.x, h.pos.z - P.pos.z).toFixed(1);
    TR.hint = "vault"; TR.charge = 2; const n = G.kit.tnt; trainAction(); const r = [hd, G.kit.tnt === n, !DIAL.open]; TR.charge = 0; HST.loot = false; return r; });
  step("act4 finale", () => { if (P.riding) dismount(); P.onTrain = null; const out = [];
    G.story.step = STORY.findIndex(s => s.ev === "frontier"); G.qdRound = Math.max(1, G.qdRound); act4T = 0; updateAct4(0.05); out.push(STORY[G.story.step].ev);
    const S = finSite(), c0 = sampleAt(S.iA); P.pos.set(c0.x - c0.dz * 8, 0, c0.z + c0.dx * 8); streamChunks(P.pos.x, P.pos.z, 3000); P.pos.y = surfaceY(Math.floor(P.pos.x), Math.floor(P.pos.z)); P.hp = P.maxHp;
    updateAct4(0.05); out.push(FIN.on, G.act4.fight, FIN.guards.length, Math.round(Math.hypot(S.ax - S.ch.cx, S.az - S.ch.cz)));
    const c = finPose(), w = toWorld(0, 3, c); P.pos.set(w.x, c.y, w.z); const hp0 = P.hp; FIN.state = "hiss"; FIN.stT = 0; updateAct4(0.01); out.push(hp0 - P.hp, FIN.state); P.hp = P.maxHp;
    for (const sh of SHIELDS) { const q = finWorld(sh); finaleBlast(q.x, q.y - 1, q.z); } out.push(G.act4.shields.join(""), G.act4.fight);
    for (const e of FIN.guards) e.dizzyT = 99; P.pos.set(c.x - c.dz * 9, 0, c.z + c.dx * 9); P.pos.y = surfaceY(Math.floor(P.pos.x), Math.floor(P.pos.z)); G.view = 1;
    const v = finWorld(VALVE), e0 = eyePos(); G.camera.position.copy(e0); G.camera.lookAt(v.x, v.y, v.z); G.hotbar[G.slot] = "lasso"; finaleAction(); out.push(!!FIN.tug); FIN.stT = 99;
    TEST.fin = 1; for (let i = 0; i < 140 && FIN.tug; i++) updateAct4(0.05); TEST.fin = 0; out.push(G.act4.fight); if (!FIN.baron) spawnBaronFoot();
    const B = FIN.baron, aimB = () => { const e = eyePos(); G.camera.position.copy(e); G.camera.lookAt(B.pos.x, B.pos.y + 1.5, B.pos.z); };
    B.pos.set(P.pos.x + 6, P.pos.y, P.pos.z); B.mesh.g.position.copy(B.pos); aimB(); revT = 0; G.deadEyeOn = false; shootRevolver(); out.push(B.hits);
    for (let i = 0; i < 3; i++) { G.deadEyeOn = true; B.stagger = 0; revT = 0; aimB(); shootRevolver(); } G.deadEyeOn = false; out.push(B.hits, !!FIN.flee);
    for (let i = 0; i < 300 && G.act4.fight < 4; i++) updateAct4(0.1); out.push(G.act4.fight, STORY[G.story.step].ev);
    const sp = sampleAt(S.i0); P.pos.set(sp.x, sp.y, sp.z); streamChunks(P.pos.x, P.pos.z, 3000); updateAct4(0.05); for (let i = 0; i < 3; i++) finaleAction(); out.push(G.act4.spike, G.act4.marshal, STORY[G.story.step].ev, !!travelHtml("cheyenne"));
    rideTo("santafe"); const sf2 = TOWNS.find(t => t.key === "santafe"); out.push(Math.round(Math.hypot(P.pos.x - sf2.cx, P.pos.z - sf2.cz))); updateAct4(0.05); out.push(!!G.act4.cheered.santafe); return out; });
  step("act4 edge cases", () => { const S = finSite(), c0 = sampleAt(S.iA); G.story.step = STORY.findIndex(s => s.ev === "baron"); G.act4.fight = 1; G.act4.shields = [1, 1, 1];
    P.pos.set(c0.x - c0.dz * 8, 0, c0.z + c0.dx * 8); P.pos.y = surfaceY(Math.floor(P.pos.x), Math.floor(P.pos.z)); updateAct4(0.05); const on = FIN.on;
    G.kit.tnt = 0; TNTS.length = 0; updateAct4(0.05); const refill = G.kit.tnt; TR.on || startTrain(); updateTrain(0.05); const hidden = TR.cars.every(m => !m.visible);
    G.act4.fight = 2; const g = FIN.guards[0]; g.dizzyT = 0; g.tiedT = 0; g.pos.set(P.pos.x + 3, P.pos.y, P.pos.z); g.mesh.g.position.copy(g.pos); G.view = 1; const e = eyePos(); G.camera.position.copy(e); G.camera.lookAt(g.pos.x, g.pos.y + 1, g.pos.z);
    G.hotbar[G.slot] = "lasso"; const swallowed = finaleAction(); FIN.flee = { car: new THREE.Group(), s: 0, t: 0, onCar: true }; P.pos.x += 200; updateAct4(0.05); const kept = FIN.on;
    FIN.flee = null; updateAct4(0.05); G.act4.fight = 4; G.act4.baron = true; return [on, refill, hidden, swallowed, kept, FIN.on]; });
  step("folk talk", () => { const e = G.entities.find(e => e.kind === "folk" && e.def && !e.gone); if (!e) return "no folk"; const out = [];
    const orig = say; for (let i = 0; i < 3; i++) { talkFolk(e); out.push(e.bubble ? "bubble" : "none"); } return [e.def.role, out.join(","), storyHint(e).slice(0, 60)]; });
  step("forge + pan", () => { G.gold += 100; G.inv[B.COAL_ORE] = 20; G.inv[B.PLANKS] = 64; forge(1); forge(2); const z = 60, x = Math.round(riverX(z)); if (P.riding) dismount();
    P.pos.set(x + 0.5, 0, z + 0.5); streamChunks(x, z, 3000); P.pos.y = surfaceY(x, z); G.slot = G.hotbar.indexOf("pan"); const g0 = G.gold, w = waterNear(); panClick(); if (!PAN) return ["no pan", w];
    const reg = PAN.reg; for (let i = 0; i < 4; i++) { PAN.zone = [0, 1]; panTap(); } return [G.perks.pan, w, reg, G.gold - g0, JSON.stringify(G.items).slice(0, 80), spotLeft()]; });
  step("sluice", () => { const t = TOWNS.find(t => t.key === "virginia"); const ok = useSluice({ b: B.PLANKS, x: t.cx + 12, y: t.L + 1, z: t.cz + 19 }); const again = useSluice({ b: B.PLANKS, x: t.cx + 12, y: t.L + 1, z: t.cz + 19 }); return [ok, again, G.sluiceT > Date.now()]; });
  step("agave & tequila", () => { const cx = 320, cz = 420; P.pos.set(cx, 40, cz); for (let i = 0; i < 40; i++) streamChunks(cx, cz, 1000);
    let f = null, pp = null; for (let x = cx - 60; x <= cx + 60; x++) for (let z = cz - 60; z <= cz + 60; z++) { const y = surfaceY(x, z), b = get(x, y, z); if (b === B.AGAVE && !f) f = [x, y, z]; if (b === B.PRICKLY_PEAR && !pp) pp = [x, y, z]; }
    if (!f || !pp) return [false, "no plants", !!f, !!pp];
    G.items = {}; breakBlock(...f); breakBlock(...pp); G.items["agave heart"] = 4; G.items["prickly pear fruit"] = 4;
    const cooked = cookAtFire(); distil(); const g0 = G.gold; const html = distilHtml();
    return [cooked && G.items["bottle of tequila"] === 1 && G.items["prickly pear candy"] === 2 && get(...f) === 0 && html.includes("Distil"), JSON.stringify(G.items)]; });
  step("saloons", () => { const kinds = {}; for (const k of ["tombstone", "virginia", "cheyenne"]) { const t = TOWNS.find(t => t.key === k); P.pos.set(t.cx, t.L + 1, t.cz); streamChunks(t.cx, t.cz, 3000); }
    for (const v of SALOON_SPOTS.values()) kinds[v] = (kinds[v] || 0) + 1; const hp0 = P.hp = 4, g0 = G.gold = 10; const t = TOWNS.find(t => t.key === "virginia");
    openBar({ x: t.cx, y: t.L + 1, z: t.cz }); panelCb("buy", "2"); closePanel(); playPiano(); readRumors(); return [kinds, P.hp, g0 - G.gold]; });
  for (const k of ["santafe", "tombstone", "virginia", "cheyenne", "roofraid"]) step("shop trap " + k, () => { const r = shopTrapSelfTest(k); if (!r[0] || r[r.length - 1] !== true || r[r.length - 2] !== true) throw new Error(JSON.stringify(r)); return r; });
  step("canyon glider", () => gliderSelfTest());
  step("trick-shot gallery", () => gallerySelfTest());
  step("bounty hunt", () => bountySelfTest());
  step("forge block + upgrades", () => { G.gold += 200; G.inv[B.PLANKS] = 64; G.inv[B.COAL_ORE] = 40; G.inv[B.SILVER_ORE] = 10; G.inv[B.GLASS] = 10; for (const u of UPGRADES) forgeUpgrade(u.key); const t0 = G.kit.tnt; forgeMake("tnt"); forgeMake("smoke"); if (G.kit.tnt !== t0 + 2) throw new Error("make tnt"); if (!UPGRADES.every(u => G.perks[u.key])) throw new Error("upgrades"); openForge(); const ok = $("panel").innerHTML.includes("Canyon Glider") && $("panel").innerHTML.includes("pan"); closePanel(); if (!ok || BLOCK[B.FORGE].name !== "Blacksmith's forge") throw new Error("forge"); return UPGRADES.map(u => u.key); });
  step("smash a barrel", () => { const t = TOWNS.find(t => t.key === "tombstone"), p = TOWN_PROPS.find(p => p.town === "tombstone" && p.kind === "barrels"); P.pos.set(t.cx + p.dx + 2, t.L + 1, t.cz + p.dz + 0.5); streamChunks(P.pos.x, P.pos.z, 3000);
    propScanT = 0; updateTownProps(0.1); const b = p.barrels[0], w = new THREE.Vector3(); b.m.getWorldPosition(w); G.camera.position.copy(eyePos()); G.camera.lookAt(w.x, w.y + 0.5, w.z); G.camera.updateMatrixWorld();
    const g0 = G.gold + (G.inv[B.HAY] || 0) + (G.inv[B.LANTERN] || 0) + (G.items["silver nugget"] || 0); const ok = barrelAction(), hidden = !b.m.visible;
    const got = G.gold + (G.inv[B.HAY] || 0) + (G.inv[B.LANTERN] || 0) + (G.items["silver nugget"] || 0) - g0; BARREL_BACK.set(b.key, 0); propScanT = 0; updateTownProps(0.1);
    if (!ok || !hidden || !b.m.visible) throw new Error([ok, hidden, b.m.visible].join()); return [ok, hidden, got >= 0, b.m.visible]; });
  step("wagons and barrels are solid", () => { const pw = TOWN_PROPS.find(p => p.town === "tombstone" && p.kind === "wagon" && p.m), pb = TOWN_PROPS.find(p => p.town === "tombstone" && p.kind === "barrels" && p.m);
    if (!pw || !pb) throw new Error("props not built"); const out = [];
    P.pos.set(pw.m.position.x + 0.2, pw.m.position.y, pw.m.position.z + 0.3); propPush(P, 0.3); const c = Math.cos(pw.rot), s = Math.sin(pw.rot), dx = P.pos.x - pw.m.position.x, dz = P.pos.z - pw.m.position.z;
    out.push(Math.abs(dx * c - dz * s) >= 1.24 || Math.abs(dx * s + dz * c) >= 2.04);
    const w = new THREE.Vector3(); pb.barrels[0].m.getWorldPosition(w); P.pos.set(w.x + 0.1, pb.m.position.y, w.z); propPush(P, 0.3); out.push(Math.hypot(P.pos.x - w.x, P.pos.z - w.z) >= 0.69);
    if (!out.every(Boolean)) throw new Error(out.join()); return out; });
  step("story goal star on the map", () => { const s0 = G.story.step, out = []; try { for (let i = 0; i < STORY.length; i++) { G.story.step = i; const t = storyTarget(); out.push(t ? t.name : "-"); if (t && !(isFinite(t.x) && isFinite(t.z))) throw new Error("bad " + i); drawMinimap(); } } finally { G.story.step = s0; }
    if (out[1] !== "Town Board" || out.filter(n => n !== "-").length < 12) throw new Error(out.join()); return out; });
  step("F opens the Town Board beside the monument", () => { const s0 = G.story.step, b = BOARDS.find(b => b.town === "santafe"); if (P.riding) dismount(); P.pos.set(b.x - 1.5, b.y - 1, b.z - 1.5); G.story.step = 1;
    const nb = nearBoardSpot(); readInfo(); const open = G.uiOpen, step = G.story.step; closePanel(); G.story.step = Math.max(s0, 0);
    if (!nb || step !== 2 || !open) throw new Error([!!nb, step, open].join()); return [!!nb, step, open]; });
  step("first trail", () => { const keep = JSON.stringify(G.story), out = []; if (P.riding) dismount();
    try { const sf = TOWNS.find(t => t.key === "santafe"); P.pos.set(sf.cx, sf.L + 1, sf.cz); streamChunks(P.pos.x, P.pos.z, 3000);
      G.story = { step: STORY.findIndex(s => s.ev === "pen"), v: 3 }; out.push(storyTarget().name); jobEvent("pen"); out.push(STORY[G.story.step].ev, inTrail(), STORY.filter(s => s.learned).length);
      for (const [v, old, want] of [[undefined, 1, "board_santafe"], [undefined, 2, "stage1"], [undefined, 3, "hideout"], [undefined, 5, "stage2"], [undefined, 6, "gap1"], [2, 2, "pen"], [2, 5, "stage1"], [2, 8, "hideout"], [2, 10, "gap1"]]) {
        G.story = { step: old, v }; migrateStory(); out.push(STORY[G.story.step].ev === want); }
      G.story = { step: 3, v: 3 }; const g0 = G.started, n0 = G.night; G.started = true; G.uiOpen = false; G.night = true; P.pos.set(sf.cx + 200, sf.L + 1, sf.cz); storyTips(); out.push(!!G.story.tipCamp); G.night = n0; G.started = g0;
    } finally { G.story = JSON.parse(keep); }
    if (out[0] !== "Town Board" || !["stage1", "hideout"].includes(out[1]) || out[2] !== false || out[3] !== 4 || out.slice(4).includes(false)) throw new Error(JSON.stringify(out)); return out; });
  step("mustangs at night + riders avoid houses", () => { const keep = JSON.stringify(G.story), n0 = G.night, out = []; if (P.riding) dismount();
    try { const sf = TOWNS.find(t => t.key === "santafe"); P.pos.set(sf.cx + 100, sf.L + 1, sf.cz + 60); streamChunks(P.pos.x, P.pos.z, 3000);
      for (const e of G.entities) if (e.kind === "horse" && !e.tame) removeEntity(e); G.story = { step: 0, v: 3 }; G.night = true; herdT = 0; ensureMustangs(0.5);
      out.push(G.entities.filter(e => e.kind === "horse" && !e.tame && !e.gone).length >= 3, storyTarget() && storyTarget().name);
      const S = TRACK.samples; let blocked = 0, checked = 0; P.pos.set(sf.cx, sf.L + 1, sf.cz); streamChunks(P.pos.x, P.pos.z, 3000);
      for (let i = 0; i < S.length; i += 3) { if (Math.hypot(S[i].x - sf.cx, S[i].z - sf.cz) > 70) continue; for (const dir of [1, -1]) { const e = { ti: i, dir, lane: dir > 0 ? 3 : -3, hw: 0.5 }; const p = trailPos(e, true); checked++;
        const y = Math.floor(p.y); if (solidAt(Math.floor(p.x), y + 1, Math.floor(p.z)) || solidAt(Math.floor(p.x), y + 2, Math.floor(p.z))) blocked++; } }
      out.push(checked, blocked);
    } finally { G.story = JSON.parse(keep); G.night = n0; }
    if (!out[0] || out[1] !== "Wild mustang" || out[3] > 0) throw new Error(JSON.stringify(out)); return out; });
  step("food heals", () => { const h0 = P.hp, it0 = JSON.stringify(G.items), g0 = G.gold; P.hp = 2; G.items["can of beans"] = 1; G.items["apple pie"] = 1; G.items["prickly pear candy"] = 1;
    eatBest(); const a = P.hp; P.hp = P.maxHp - 1; eatBest(); const b = P.hp, left = Object.keys(FOODS).filter(n => G.items[n] > 0); G.gold = 10; const j0 = G.items["beef jerky"] || 0; openBoard(BOARDS.find(x => x.town === "santafe")); panelCb("food", "beef jerky"); closePanel();
    const jerky = (G.items["beef jerky"] || 0) - j0;   // count only what we bought (a barrel earlier may already have given jerky) P.hp = h0; G.items = JSON.parse(it0); G.gold = g0;
    if (a !== P.maxHp || b !== P.maxHp || jerky !== 1) throw new Error([a, b, left, jerky].join()); return [a, b, left.join("+"), jerky]; });
  step("people indoors", () => { const t = TOWNS.find(t => t.key === "tombstone"); if (P.riding) dismount(); P.pos.set(t.cx, t.L + 1, t.cz); streamChunks(P.pos.x, P.pos.z, 3000); indoorT = 0; updateIndoorFolk(2);
    const rooms = [...ROOMS.values()].filter(r => Math.hypot((r.x0 + r.x1) / 2 - t.cx, (r.z0 + r.z1) / 2 - t.cz) < 50), shops = rooms.filter(r => roomKind(r)), staffed = shops.filter(r => r.folk && r.folk.length).length;
    const homes = rooms.filter(r => !roomKind(r) && !r.boarded), lived = homes.filter(r => r.folk && r.folk.length).length, e = shops.find(r => r.folk && r.folk.length)?.folk[0];
    if (e) talkFolk(e); if (!shops.length || staffed < shops.length - 1 || lived > homes.length) throw new Error([shops.length, staffed, homes.length, lived].join()); return [shops.length, staffed, homes.length, lived, e && e.role]; });
  step("homes: furniture + pottering", () => homesSelfTest());
  step("rodeo button near the arena", () => { if (P.riding) dismount(); G.rodeo = null; const ar = rodeoArena(); P.pos.set(ar.x0 - 6, P.pos.y, (ar.z0 + ar.z1) / 2); streamChunks(P.pos.x, P.pos.z, 3000);
    updateRodeo(0.05); const shown = $("rodeoGo").style.display === "block"; rodeoGo(); const ok = !!P.riding && P.riding.bronco; updateRodeo(0.05); const started = !!G.rodeo;
    if (P.riding) dismount(); if (G.rodeo) rodeoOver(false); if (!shown || !ok || !started) throw new Error(`shown=${shown} mounted=${ok} started=${started}`); return [shown, ok, started]; });
  step("whistle: horse shut in a house still comes", () => { if (P.riding) dismount(); const t = TOWNS.find(t => t.key === "tombstone"); P.pos.set(t.cx + 0.5, t.L + 1, t.cz + 0.5); P.yaw = 0; streamChunks(P.pos.x, P.pos.z, 3000);
    const room = [...ROOMS.values()].filter(r => !r.boarded).sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - P.pos.x, (a.z0 + a.z1) / 2 - P.pos.z) - Math.hypot((b.x0 + b.x1) / 2 - P.pos.x, (b.z0 + b.z1) / 2 - P.pos.z))[0];
    const h = G.myHorse || makeHorse(P.pos.x, P.pos.z, 2, true); G.myHorse = h; h.gone = false; h.stolen = false; h.tied = null; h.pos.set((room.x0 + room.x1) / 2, room.L + 1, (room.z0 + room.z1) / 2); h.vel.set(0, 0, 0);
    const d0 = Math.hypot(h.pos.x - P.pos.x, h.pos.z - P.pos.z); whistle(); for (let i = 0; i < 200 && h.callT > 0; i++) updateAnimals(0.05);
    const d1 = Math.hypot(h.pos.x - P.pos.x, h.pos.z - P.pos.z); if (d1 > 4 || Math.abs(h.pos.y - P.pos.y) > 3) throw new Error(`horse stuck: d0 ${d0.toFixed(1)} → d1 ${d1.toFixed(1)}, dy ${(h.pos.y - P.pos.y).toFixed(1)}`);
    return [+d0.toFixed(1), +d1.toFixed(1)]; });
  step("music moods", () => { audioInit(); for (const m of ["canyon", "modern", "bigsky", "saloon", "campfire", "action"]) { startSession(m, 0); MUS.t = 0; G.musicMood = m; try { musicTick(); } catch (e) { throw new Error(m + ": " + e.message); } } return "ok"; });
  step("golden stars: 20 placed up high, one collected", () => { const s0 = STARS[0]; P.pos.set(s0.ax + 0.5, sf.L + 1, s0.az + 0.5); updateStars(0.05);
    if (STARS.length !== 20 || !s0.pos || !s0.mesh) throw new Error(`stars ${STARS.length}, placed ${!!s0.pos}`); const y = s0.pos.y; P.pos.set(s0.pos.x, s0.pos.y - 1, s0.pos.z); updateStars(0.05);
    const got = G.goldStars.includes(s0.id); G.goldStars = []; if (!got) throw new Error("not collected"); return [STARS.length, +y.toFixed(1)]; });
  step("horse head stops at a wall", () => { if (P.riding) dismount(); const x = sf.cx + 40, z = sf.cz + 30, y = surfaceY(x, z); streamChunks(x, z, 3000);
    const h = makeHorse(x + 0.5, z + 0.5, 2, true); h.pos.set(x + 0.5, y, z + 0.5); h.yaw = 0; P.yaw = 0; mount(h); const wz = z - 3, saved = [];
    for (let dx = -2; dx <= 2; dx++) for (let dy = 0; dy < 4; dy++) { saved.push([x + dx, y + dy, wz, get(x + dx, y + dy, wz)]); setBlock(x + dx, y + dy, wz, B.ADOBE, false); }
    G.input.fwd = 1; for (let i = 0; i < 80; i++) updateRiding(0.05); G.input.fwd = 0; const gap = h.pos.z - (wz + 1);
    dismount(); for (const [a, b, c, k] of saved) setBlock(a, b, c, k, false); removeEntity(h);
    if (gap < 0.8) throw new Error(`body ${gap.toFixed(2)} from the wall: the head pokes through`); return +gap.toFixed(2); });
  step("gun parts → the Gunsmith builds 4 weapons", () => { if (P.riding) dismount(); const spot = [...SHOP_SPOTS.values()].some(v => v.kind === "gunsmith");
    for (const k in GPARTS) { const xz = GPARTS[k].at(); P.pos.set(xz[0], 60, xz[1]); updateGunParts(0.05); const F = PART_FX[k]; P.pos.copy(F.pos); updateGunParts(0.05); }
    G.gold += 300; G.kit.revolver = true; for (const a of ARMS) { openGunsmith(a.town); panelCb("build", a.k); } closePanel();
    const shops = gunShops().map(S => S.town).sort().join(","); if (shops !== "cheyenne,santafe,tombstone,virginia") throw new Error("gun shops: " + shops);
    const got = ARMS.filter(a => G.kit[a.k]).length, tools = ["shotgun", "bolas", "sharps"].filter(k => G.hotbar.includes(k)).length;
    if (!spot || G.gunParts.length !== 8 || got !== 4 || tools !== 3) throw new Error(`counter ${spot} parts ${G.gunParts.length} built ${got} tools ${tools}`); return [G.gunParts.length, got, tools]; });
  const testFoes = (n, dist, spread, dir = -1) => { const t = TOWNS.find(t => t.key === "santafe"); P.pos.set(t.cx + 0.5, t.L + 1, t.cz + 30.5); streamChunks(P.pos.x, P.pos.z, 3000);
    const foes = []; for (let i = 0; i < n; i++) { const e = spawnOutlaw("Test " + i, i % 3, t.cx + 0.5 + (i - (n - 1) / 2) * spread, t.cz + 30.5 + dir * dist, t.L); e.state = "up"; e.t = 9; foes.push(e); }
    const eye = eyePos(); G.camera.position.copy(eye); G.camera.lookAt(t.cx + 0.5, t.L + 2.4, t.cz + 30.5 + dir * dist); G.camera.updateMatrixWorld(); return foes; };
  step("shotgun: hats off a whole group", () => { const foes = testFoes(3, 9, 1.6); G.hotbar[G.slot] = "shotgun"; shotT = 0; shootShotgun();
    const n = foes.filter(e => e.hatless).length; foes.forEach(removeEntity); if (n < 3) throw new Error(`${n}/3 hats`); return n; });
  step("bolas wrap an outlaw from afar", () => { const [e] = testFoes(1, 25, 0); G.hotbar[G.slot] = "bolas"; bolasT = 0; throwBolas(); for (let i = 0; i < 30; i++) updateBolas(0.05);
    const ok = e.state === "tied"; removeEntity(e); if (!ok) throw new Error("state " + e.state); return e.state; });
  step("Sharps: hold to scope, release to shoot", () => { const [e] = testFoes(1, 90, 0, 1); G.hotbar[G.slot] = "sharps"; sharpsT = 0; sharpsDown(); G.input.act = true; G.actHeld = 0.5; updateArsenal(0.05);
    const scoped = G.scoped; G.input.act = false; const eye = eyePos(); G.camera.position.copy(eye); G.camera.lookAt(e.pos.x, e.pos.y + 1.2, e.pos.z); G.camera.updateMatrixWorld(); sharpsRelease();
    const ok = e.hatless; removeEntity(e); $("scope").style.display = "none"; if (!scoped || !ok) throw new Error(`scoped ${scoped} hat ${ok}`); return [scoped, ok]; });
  setTimeout(() => log("done"), 3000);
}
boot();
