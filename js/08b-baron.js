"use strict";
// 08b-baron.js — Baron Ironjaw, the gold-obsessed railroad tycoon (the finale villain).
// For now he stands on the Cheyenne depot steps and boasts; the armoured-engine finale comes later.

function baronMesh() {
  const g = new THREE.Group(), s = 1 / 16, part = (w, h, d, col, x, y, z) => boxMesh(w * s, h * s, d * s, col, x * s, y * s, z * s);
  const SUIT = 0x1e2a44, SKIN = 0xe9a066, HAIR = 0xf07a1e, HAIR2 = 0xf8a63c, GOLD = 0xe8b830, SHIRT = 0xf4ecd8, TIE = 0xc0302a;
  const hipL = new THREE.Group(), hipR = new THREE.Group(); hipL.position.set(-2.6 * s, 12 * s, 0); hipR.position.set(2.6 * s, 12 * s, 0);
  for (const hp of [hipL, hipR]) hp.add(part(4.6, 9, 5, SUIT, 0, -4.5, 0), part(5, 3, 6, 0x141414, 0, -10.4, -0.6));
  const body = new THREE.Group(); body.position.y = 12 * s;
  body.add(part(11, 12, 7, SUIT, 0, 6, 0));                                                  // a big navy frock coat
  for (let i = 0; i < 4; i++) body.add(part(4.4, 2, 0.6, i % 2 ? 0x7a2a2a : 0xc89a30, 0, 1.6 + i * 2, -3.6)); // striped waistcoat
  body.add(part(4.4, 2.4, 0.6, SHIRT, 0, 10.6, -3.6), part(1.8, 8, 0.5, TIE, 0, 6.4, -4.0));    // shirt collar and the long red tie
  for (const [x, y] of [[-0.6, 5.2], [-1.2, 4.7], [-1.8, 4.5], [-2.4, 4.7]]) body.add(part(0.7, 0.35, 0.3, GOLD, x, y, -3.95));        // watch chain, sagging
  body.add(part(1.4, 1.4, 0.35, GOLD, -2.9, 4.0, -3.85), part(0.8, 0.8, 0.2, 0xfff4d0, -2.9, 4.0, -4.05));      // the gold watch peeking from a pocket
  body.add(part(3, 3, 0.5, SUIT, -4.2, 9, -3.7), part(3, 3, 0.5, SUIT, 4.2, 9, -3.7));          // lapels
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-7 * s, 22 * s, 0); armR.position.set(7 * s, 22 * s, 0);
  for (const a of [armL, armR]) a.add(part(3.6, 10, 3.6, SUIT, 0, -5, 0), part(3.8, 1.2, 3.8, SHIRT, 0, -10.4, 0), part(3.2, 2.6, 3.2, SKIN, 0, -12.2, 0));
  armR.add(part(1.1, 3, 1.1, SKIN, 0, -14.8, -0.6));                                             // the pointing finger
  const head = new THREE.Group(); head.position.y = 24 * s;
  head.add(part(8.5, 8, 8, SKIN, 0, 4, 0), part(9.4, 3, 6, SKIN, 0, 1.2, -0.4));                // head and jowls
  head.add(part(1.8, 0.5, 0.4, 0x3a2010, -2, 4.6, -4.1), part(1.8, 0.5, 0.4, 0x3a2010, 2, 4.6, -4.1)); // squinting eyes
  head.add(part(2.4, 0.7, 0.4, HAIR, -2, 5.8, -4.1), part(2.4, 0.7, 0.4, HAIR, 2, 5.8, -4.1));   // eyebrows
  for (const [w, h, x, y] of [[3.4, 0.5, 2, 6.2], [3.4, 0.5, 2, 3.0], [0.5, 3.4, 0.3, 4.6], [0.5, 3.4, 3.7, 4.6]]) head.add(part(w, h, 0.5, GOLD, x, y, -4.3)); // gold monocle
  head.add(part(0.3, 4, 0.3, GOLD, 3.7, 1, -4.2));                                                // its chain
  head.add(part(1.4, 1.6, 1.2, 0xd88a58, 0, 3.4, -4.4));                                          // nose
  const mouth = part(2.4, 1.6, 0.4, 0x7a2018, 0, 1.4, -4.1); head.add(mouth, part(2, 0.4, 0.5, 0xffffff, 0, 2.0, -4.2));
  // the hair: a big swept golden-orange swoop over the forehead, fluffy sides, full at the back
  head.add(part(9.2, 4, 8.8, HAIR, 0, 9.2, 0.4), part(9.2, 5, 2.4, HAIR, 0, 6, 3.6));               // top and back
  head.add(part(2, 5, 6, HAIR, -4.9, 6.2, 0.8), part(2, 5, 6, HAIR, 4.9, 6.2, 0.8));               // fluffy sides over the ears
  const swoop = new THREE.Group(); swoop.position.set(0.5 * s, 8.8 * s, -4.4 * s); swoop.rotation.z = -0.16; swoop.rotation.x = 0.25;
  swoop.add(part(11.5, 3.2, 5, HAIR, 0, 0, 0), part(7, 1.6, 3.6, HAIR2, 1.5, 1.8, -0.6), part(4, 2.6, 3, HAIR, -6.2, -1.2, -0.8), part(3, 1.2, 2, HAIR2, -7.4, -2.6, -1)); head.add(swoop);
  // a ridiculously tall shiny black top hat with a gold band, perched high so the hair still shows
  const hat = new THREE.Group(); hat.position.y = 12 * s; hat.position.z = 1.2 * s; hat.rotation.z = 0.1; hat.rotation.x = 0.12;
  const shiny = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * s, h * s, d * s), new THREE.MeshLambertMaterial({ color: 0x18181c, emissive: 0x08080c })); m.position.set(x * s, y * s, z * s); return m; };
  hat.add(shiny(11, 0.8, 10, 0, 0, 0), shiny(7, 11, 7, 0, 5.9, 0), boxMesh(7.4 * s, 1.6 * s, 7.4 * s, GOLD, 0, 1.6 * s, 0), shiny(8, 0.6, 8, 0, 12.4, 0));
  head.add(hat);
  g.add(hipL, hipR, body, armL, armR, head); g.scale.setScalar(1.15);
  g.userData = { hipL, hipR, armL, armR, head, body, mouth, hat };
  return g; }

const BARON_BOASTS = ["THE BIGGEST, SHINIEST TRAIN IN THE WHOLE WEST! Believe me!", "Every rail, every nugget, every BEAN in this territory... MINE!", "My locomotive is pure brass and GOLD. Tremendous!",
  "Ha-HA! Nobody builds railroads like Baron Ironjaw!", "You there, cowpoke! Stay off my tracks!", "Gold! More gold! Polish my hat!"];
let BARON = null;
function updateBaron(dt) {
  const ch = TOWNS.find(t => t.key === "cheyenne"); if (!ch || !G.worldReady) return;
  const x = ch.cx + 7.5, z = ch.cz + 27.2, d = Math.hypot(P.pos.x - x, P.pos.z - z);
  if (G.baronBeaten || G.story.step >= STORY.findIndex(s => s.ev === "baron") || d > 90) { if (BARON) { G.scene.remove(BARON.mesh.g); BARON = null; } return; }
  if (!BARON) { BARON = { pos: new THREE.Vector3(x, ch.L + 1, z), mesh: { g: baronMesh() }, bubbleY: 3.9, boastT: 1, i: 0 }; BARON.mesh.g.position.copy(BARON.pos); G.scene.add(BARON.mesh.g); }
  const u = BARON.mesh.g.userData, talking = !!BARON.bubble;
  BARON.mesh.g.rotation.y = Math.atan2(-(P.pos.x - x), -(P.pos.z - z));
  u.armR.rotation.x = -2.7 + (talking ? Math.sin(G.clock * 7) * 0.25 : 0); u.mouth.scale.y = talking ? 0.6 + Math.abs(Math.sin(G.clock * 12)) : 0.4;
  u.body.rotation.z = Math.sin(G.clock * 1.5) * 0.04;
  if (d < 16 && (BARON.boastT -= dt) <= 0) { say(BARON, BARON_BOASTS[BARON.i++ % BARON_BOASTS.length], 4.5); BARON.boastT = 7; if (BARON.i === 1) tip("🎩 That's Baron Ironjaw, the railroad tycoon who's been grabbing all the frontier's gold. Your day will come, partner!"); }
  tickBubble(BARON, dt); }
