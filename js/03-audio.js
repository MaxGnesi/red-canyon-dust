// ============================================================================
// 03-audio.js — Web Audio synth (same approach as Sakura Ancient World: tone(), noiseBurst()),
// plus a twangy plucked guitar, harmonica-ish whistle, hooves, train whistle, and a
// procedural spaghetti-western music loop that changes with the region.
// ============================================================================
"use strict";
let AC = null, master = null, musicGain = null, sfxGain = null, noiseBuf = null;
G.music = true; G.sound = true;
function audioInit() {
  if (AC) { if (AC.state === "suspended") AC.resume(); return; }
  AC = new (window.AudioContext || window.webkitAudioContext)();
  master = AC.createGain(); master.gain.value = 0.8; master.connect(AC.destination);
  musicGain = AC.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
  sfxGain = AC.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(type, f0, f1, dur, vol = 0.1, when = 0, out = null) {
  if (!AC || !G.sound) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out || sfxGain); o.start(t); o.stop(t + dur + 0.05); }
function noiseBurst(dur, vol = 0.1, freq = 1200, when = 0, q = 1) {
  if (!AC || !G.sound) return; const t = AC.currentTime + when, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); }
// a plucked guitar string: bright attack through a closing low-pass filter
function pluck(freq, when = 0, vol = 0.12, out = null) {
  if (!AC || !G.sound) return; const t = AC.currentTime + when, o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
  o.type = "sawtooth"; o2.type = "triangle"; o.frequency.value = freq; o2.frequency.value = freq * 2.005;
  f.type = "lowpass"; f.frequency.setValueAtTime(freq * 8, t); f.frequency.exponentialRampToValueAtTime(freq * 1.2, t + 0.5); f.Q.value = 4;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
  o.connect(f); o2.connect(f); f.connect(g); g.connect(out || sfxGain); o.start(t); o2.start(t); o.stop(t + 1.4); o2.stop(t + 1.4); }
// lonely whistle melody voice (sine with vibrato)
function whistleNote(freq, when, dur, vol = 0.07, out = null) {
  if (!AC || !G.sound) return; const t = AC.currentTime + when, o = AC.createOscillator(), lfo = AC.createOscillator(), lg = AC.createGain(), g = AC.createGain();
  o.type = "sine"; o.frequency.value = freq; lfo.frequency.value = 5.5; lg.gain.value = freq * 0.012; lfo.connect(lg); lg.connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out || sfxGain); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05); }

// harmonica: two slightly out-of-tune reeds, a breathy opening, long notes bend up into pitch, and a cupped-hands wobble at the end
function harmonica(freq, when, dur, vol = 0.03, out = null, bend = false) {
  if (!AC || !G.sound) return; const t = AC.currentTime + when, o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), trem = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
  o.type = "sawtooth"; o2.type = "square";
  for (const [osc, k] of [[o, 1], [o2, 1.0045]]) { if (bend) { osc.frequency.setValueAtTime(freq * k * 0.93, t); osc.frequency.exponentialRampToValueAtTime(freq * k, t + Math.min(0.18, dur * 0.4)); } else osc.frequency.value = freq * k; }
  f.type = "lowpass"; f.Q.value = 2.2; f.frequency.setValueAtTime(freq * 2, t); f.frequency.linearRampToValueAtTime(freq * 4.5, t + 0.07);       // the reed "opens"
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.05); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(dur > 0.6 ? 0.35 : 0.1, t + dur * 0.9); trem.gain.value = 0.8; // wah-wah only on held notes
  lfo.connect(lg); lg.connect(trem.gain); o.connect(f); o2.connect(f); f.connect(trem); trem.connect(g); g.connect(out || sfxGain);
  for (const n of [o, o2, lfo]) { n.start(t); n.stop(t + dur + 0.05); } }
// the lead voice of a piece: whistle, harmonica, or (by day, now and then) a trumpet
function leadNote(freq, when, dur, vol, out) {
  const v = MUS.voice || "whistle";
  if (v === "harmonica") harmonica(freq / 2, when, dur, vol * 0.55, out, dur > 0.5 && Math.random() < 0.6);
  else if (v === "trumpet") brass(freq / 2, when, dur, vol * 0.8); else whistleNote(freq, when, dur, vol, out); }

// ---------- Folk rock on the trail: strummed guitar, walking bass, soft kit and a harmonica/whistle tune (our own melodies) ----------
const FOLKROCK = { root: 196.0, bpm: 116, progs: [[[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]], [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]]],
  tunes: [[[4, 1], [7, 1], [9, 2], [7, 1], [4, 1], [2, 2], [0, 1], [2, 1], [4, 2], [7, 4], [9, 1], [12, 1], [14, 2], [12, 1], [9, 1], [7, 2], [4, 1], [2, 1], [0, 4]],
          [[7, .5], [9, .5], [12, 2], [12, 1], [14, 1], [12, 1], [9, 1], [7, 2], [4, 2], [7, 1], [9, 1], [7, 2], [4, 1], [2, 1], [4, 4], [0, 2], [2, 2], [4, 2], [2, 2], [0, 4]],
          [[0, 1], [4, 1], [7, 1], [9, 1], [7, 2], [4, 2], [9, 1], [7, 1], [4, 1], [2, 1], [0, 4], [2, 1], [4, 1], [7, 2], [9, 1], [12, 1], [11, 2], [9, 1], [7, 1], [9, 4]]] };
function kick(when, vol = 0.16) { tone("sine", 130, 46, 0.2, vol, when, musicGain); }
function snare(when, vol = 0.05) { clap(when, vol); tone("triangle", 210, 170, 0.07, vol * 0.6, when, musicGain); }
function strum(freqs, when, vol, up) { const fs = up ? [...freqs].reverse() : freqs; fs.forEach((f, i) => pluck(f, when + i * 0.013, vol, musicGain)); }
function scheduleFolkRock() {
  const S = { root: FOLKROCK.root * Math.pow(2, (MUS.key || 0) / 12), bpm: FOLKROCK.bpm * (MUS.bpmK || 1) }, step = 60 / S.bpm / 2, w = MUS.t - AC.currentTime, bar = MUS.bar % 16;
  const ch = MUS.prog[MUS.bar % 4], chordF = [...ch.map(n => semi(S.root, n)), semi(S.root, ch[0] + 12)], drums = bar >= 2, soft = G.night ? 0.6 : 1;
  for (let i = 0; i < 8; i++) { const t = w + i * step;
    if ([0, 2, 3, 5, 6, 7].includes(i)) strum(chordF, t, (i === 0 || i === 2 || i === 6 ? 0.04 : 0.028) * soft, i === 3 || i === 5 || i === 7); // D . D U . U D U
    if (i === 0 || i === 4) pluck(semi(S.root / 4, ch[0]), t, 0.12 * soft, musicGain); if (i === 3) pluck(semi(S.root / 4, ch[0] + 7), t, 0.09 * soft, musicGain); if (i === 6) pluck(semi(S.root / 4, ch[0] + 12), t, 0.08 * soft, musicGain);
    if (drums) { if (i === 0 || i === 4 || (i === 5 && MUS.bar % 2)) kick(t, 0.14 * soft); if (i === 2 || i === 6) snare(t, 0.045 * soft); hat(t, (i % 2 ? 0.012 : 0.018) * soft); } }
  if (bar >= 4 && bar < 14) { let b = MUS.themeB || 0, i = MUS.themeI || 0; const TH = MUS.folkTune;                       // the tune comes in after the intro
    while (b < 4) { const [n, len] = TH[i % TH.length]; leadNote(semi(S.root * 2, n), w + b * step * 2, step * 2 * len * 0.92, 0.055, musicGain); b += len; i++; } MUS.themeB = b - 4; MUS.themeI = i; }
  else { MUS.themeB = 0; MUS.themeI = 0; if (bar === 15) { snare(w + step * 6, 0.04); snare(w + step * 7, 0.05); } }       // a little fill back to the top
  MUS.t += step * 8; MUS.bar++; if (MUS.ending && MUS.bar % 4 === 0) musicEnd(S.root, [0, 4, 7]); }

// ---------- Sound effects ----------
const SFX = {
  dig: () => noiseBurst(0.08, 0.12, 700 + Math.random() * 400, 0, 2),
  breakBlock: () => { noiseBurst(0.18, 0.2, 500, 0, 1); tone("square", 180, 90, 0.08, 0.04); },
  place: () => { noiseBurst(0.06, 0.15, 900, 0, 3); tone("triangle", 220, 200, 0.06, 0.05); },
  step: () => noiseBurst(0.05, 0.05, 400 + Math.random() * 200, 0, 2),
  hoof: (k = 1) => { noiseBurst(0.05, 0.13 * k, 1800 + Math.random() * 300, 0, 6); tone("sine", 260, 140, 0.05, 0.05 * k); },
  whistle: () => { whistleNote(1400, 0, 0.18, 0.12); whistleNote(2100, 0.2, 0.35, 0.12); },
  neigh: () => { for (let i = 0; i < 6; i++) tone("sawtooth", 700 - i * 40 + Math.random() * 60, 520 - i * 30, 0.09, 0.05, i * 0.08); tone("sawtooth", 420, 260, 0.35, 0.04, 0.5); },
  coin: () => { tone("square", 988, 988, 0.08, 0.06); tone("square", 1319, 1319, 0.25, 0.06, 0.08); },
  click: () => tone("square", 1800, 1600, 0.03, 0.05),
  toast: () => { pluck(392, 0, 0.08); pluck(587, 0.08, 0.08); },
  fanfare: () => { [392, 494, 587, 784].forEach((f, i) => pluck(f, i * 0.12, 0.12)); whistleNote(784, 0.5, 0.6, 0.08); },
  trainWhistle: () => { for (const f of [440, 554, 659]) tone("sawtooth", f, f * 0.97, 1.2, 0.025); noiseBurst(1.2, 0.04, 2400, 0, 0.6); },
  splash: () => noiseBurst(0.3, 0.18, 900, 0, 0.7),
  lasso: () => { for (let i = 0; i < 4; i++) noiseBurst(0.1, 0.06, 1200 + i * 200, i * 0.1, 3); },
  rope: () => tone("triangle", 300, 600, 0.15, 0.08),
  twang: () => { tone("triangle", 220, 110, 0.25, 0.12); noiseBurst(0.08, 0.08, 3000, 0, 4); },
  poof: () => { noiseBurst(0.35, 0.16, 1600, 0, 0.8); tone("sine", 600, 1200, 0.2, 0.05); },
  bray: () => { for (let i = 0; i < 4; i++) { tone("sawtooth", 520, 300, 0.22, 0.05, i * 0.42); tone("sawtooth", 210, 160, 0.2, 0.05, i * 0.42 + 0.22); } },
  moo: () => { tone("sawtooth", 150, 120, 0.8, 0.06); tone("sawtooth", 151, 118, 0.8, 0.03); },
  fire: () => { for (let i = 0; i < 5; i++) noiseBurst(0.04, 0.06, 2500 + Math.random() * 1500, Math.random() * 0.5, 4); },
  cheer: () => { for (let i = 0; i < 14; i++) noiseBurst(0.3, 0.05, 900 + Math.random() * 1200, Math.random() * 0.8, 2); },
};

// ---------- Music ----------
// Moods pick what plays; music alternates with quiet stretches of ambience (wind, crickets, birds),
// so the frontier feels wide and calm and the tunes stay special.
//   canyon  (NM/AZ):   twangy minor guitar + a lonely lead (whistle, harmonica, or a trumpet now and then) — spaghetti-western feel
//   modern  (NM/AZ/WY): the same, over a deep sub-bass, hi-hat rolls and claps — "modern trail" for teens
//   bigsky  (MT/WY):   warm major guitar + soaring whistle
//   saloon  (in town): public-domain 1850s tunes on a detuned honky-tonk piano + banjo
//   campfire (night by a fire): slow "Red River Valley" on a soft guitar, crickets and crackle
//   action  (charges, rodeo, chases): fast boom-chicka gallop with brass stabs
const semi = (f, s) => f * Math.pow(2, s / 12);
const KEYS = {
  canyon: { root: 220.0, bpm: 92, prog: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]], scale: [0, 3, 5, 7, 10, 12] },
  modern: { root: 196.0, bpm: 78, prog: [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-2, 2, 5]], scale: [0, 3, 5, 7, 10, 12, 15] },
  bigsky: { root: 261.6, bpm: 80, prog: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [7, 11, 14]], scale: [0, 2, 4, 7, 9, 12, 14] },
  action: { root: 220.0, bpm: 150, prog: [[0, 3, 7], [0, 3, 7], [-2, 2, 5], [-5, -1, 2]], scale: [0, 3, 5, 7, 10, 12] },
};
// Public-domain melodies: [semitones from C, beats]
const TUNES = {
  "Oh! Susanna (1848)": { bpm: 200, notes: [[0,.5],[2,.5],[4,1],[7,1],[7,1.5],[9,.5],[7,1],[4,1],[0,1.5],[2,.5],[4,1],[4,1],[2,1],[0,1],[2,3],[-1,1],
    [0,.5],[2,.5],[4,1],[7,1],[7,1.5],[9,.5],[7,1],[4,1],[0,1.5],[2,.5],[4,1],[4,1],[2,1],[2,1],[0,4],
    [5,2],[5,1],[9,1],[9,2],[7,1],[7,1],[4,1],[0,1],[2,3],[-1,1],
    [0,.5],[2,.5],[4,1],[7,1],[7,1.5],[9,.5],[7,1],[4,1],[0,1.5],[2,.5],[4,1],[4,1],[2,1],[2,1],[0,4]], chords: [0, 0, 7, 0, 0, 0, 7, 0, 5, 0, 7, 7, 0, 0, 7, 0] },
  "Camptown Races (1850)": { bpm: 220, notes: [[7,1],[7,1],[4,1],[7,1],[9,1],[7,1],[4,2],[4,1],[2,3],[4,1],[2,3],
    [7,1],[7,1],[4,1],[7,1],[9,1],[7,1],[4,2],[2,2],[4,1],[2,1],[0,4],
    [0,1.5],[0,.5],[4,1],[7,1],[12,4],[9,1.5],[9,.5],[12,1],[9,1],[7,4],
    [7,1],[7,1],[4,1],[4,1],[7,1],[7,1],[4,1],[4,1],[2,1],[4,1],[2,1],[0,1],[0,4]], chords: [0, 0, 0, 7, 0, 0, 7, 0, 0, 5, 0, 7, 0, 0, 7, 0] },
};
TUNES["Oh My Darling, Clementine (1884)"] = { bpm: 150, cpb: 3, pick: 1, notes: [[0,.75],[0,.25],[0,1],[-5,2],[4,.75],[4,.25],[4,1],[0,2],[0,.75],[4,.25],[7,1.5],[7,.5],[5,.5],[4,.5],[2,3],
  [2,.75],[4,.25],[5,1],[5,2],[4,.75],[2,.25],[4,1],[0,2],[0,.75],[4,.25],[2,1.5],[-5,.5],[-1,.5],[2,.5],[0,3]], chords: [0, 0, 0, 7, 7, 0, 7, 0] };
TUNES["Yankee Doodle (1780s)"] = { bpm: 200, cpb: 4, notes: [[0,1],[0,1],[2,1],[4,1],[0,1],[4,1],[2,2],[0,1],[0,1],[2,1],[4,1],[0,2],[-1,2],
  [0,1],[0,1],[2,1],[4,1],[5,1],[4,1],[2,1],[0,1],[-1,1],[-5,1],[-3,1],[-1,1],[0,2],[0,2]], chords: [0, 7, 0, 7, 0, 0, 7, 0] };
const CAMPFIRE_TUNE = { name: "Red River Valley (traditional)", bpm: 84, notes: [[-5,.5],[0,.5],[4,1],[4,1],[4,1],[2,.5],[4,.5],[2,1],[0,3],
  [-5,.5],[0,.5],[4,1],[0,1],[4,1],[7,1],[5,1],[4,1],[2,3],
  [7,.5],[5,.5],[4,1],[4,1],[2,1],[0,.5],[2,.5],[4,1],[7,1],[5,2],[9,.5],[9,.5],[7,1],[7,1],[5,1],[4,.5],[2,.5],[4,1],[2,1],[0,4]], chords: [0, 0, 7, 7, 7, 7, 0, 0, 5, 5, 0, 0, 7, 7, 0, 0] };

function piano(freq, when, vol = 0.06) { // honky-tonk: two slightly detuned strings
  if (!AC || !G.sound) return; const t = AC.currentTime + when;
  for (const det of [0.996, 1.006]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = "triangle"; o.frequency.value = freq * det;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 1); } }
function sub808(freq, when, vol = 0.22) {
  if (!AC || !G.sound) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain(); o.type = "sine";
  o.frequency.setValueAtTime(freq * 2, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.75); }
function hat(when, vol = 0.03) { if (!AC || !G.sound) return; const t = AC.currentTime + when, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 7000; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(f); f.connect(g); g.connect(musicGain); s.start(t, Math.random() * 0.5); s.stop(t + 0.06); }
function clap(when, vol = 0.08) { if (!AC || !G.sound) return; const t = AC.currentTime + when, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = 0.8; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  s.connect(f); f.connect(g); g.connect(musicGain); s.start(t, Math.random() * 0.5); s.stop(t + 0.2); }
function brass(freq, when, dur, vol = 0.05) { if (!AC || !G.sound) return; const t = AC.currentTime + when, o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
  o.type = "sawtooth"; o.frequency.value = freq; f.type = "lowpass"; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(2200, t + 0.08);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(f); f.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.05); }

// ---------- Morricone-inspired colours (original tunes, his kind of instruments) ----------
function choir(freq, when, dur, vol = 0.035) { // wordless "aah": detuned saws through two vowel formants
  if (!AC || !G.sound) return; const t = AC.currentTime + when, g = AC.createGain(), f1 = AC.createBiquadFilter(), f2 = AC.createBiquadFilter(), mix = AC.createGain();
  f1.type = f2.type = "bandpass"; f1.frequency.value = 800; f2.frequency.value = 1150; f1.Q.value = f2.Q.value = 6; mix.gain.value = 3;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  for (const det of [0.994, 1, 1.007]) { const o = AC.createOscillator(); o.type = "sawtooth"; o.frequency.value = freq * det; o.connect(f1); o.connect(f2); o.start(t); o.stop(t + dur + 0.1); }
  f1.connect(mix); f2.connect(mix); mix.connect(g); g.connect(musicGain); }
function whip(when) { if (!AC || !G.sound) return; noiseBurst(0.09, 0.35, 4500, when, 1.5); tone("sawtooth", 2400, 300, 0.07, 0.05, when, musicGain); }
function jawHarp(freq, when) { // "boing"
  if (!AC || !G.sound) return; const t = AC.currentTime + when, o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
  o.type = "square"; o.frequency.value = freq; f.type = "lowpass"; f.Q.value = 14; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(1800, t + 0.12); f.frequency.exponentialRampToValueAtTime(500, t + 0.35);
  g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(f); f.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.45); }
function bell(freq, when, vol = 0.04) { for (const [m, v] of [[1, 1], [2.76, 0.5], [5.4, 0.25]]) tone("sine", freq * m, freq * m, 2.2 / m, vol * v, when, musicGain); }
// An original theme in that style: big fifth/octave leaps, long held notes, a fall at the end (semitones from root, beats)
// more chord loops per mood, so each piece sounds a bit different
const PROGS = {
  canyon: [KEYS.canyon.prog, [[0, 3, 7], [5, 8, 12], [-2, 2, 5], [0, 3, 7]], [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-2, 2, 5]], [[0, 3, 7], [3, 7, 10], [-2, 2, 5], [-5, -1, 2]]],
  bigsky: [KEYS.bigsky.prog, [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], [[0, 4, 7], [7, 11, 14], [-3, 0, 4], [5, 9, 12]]],
  modern: [KEYS.modern.prog, [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-2, 2, 5]]],
};
// two more whistled melodies for the canyon (all our own)
const CANYON_THEMES = () => [MESA_THEME,
  [[7, 2], [5, 1], [3, 1], [5, 2], [0, 2], [3, 1], [5, 1], [7, 1], [10, 1], [7, 4], [12, 2], [10, 1], [7, 1], [5, 2], [3, 2], [2, 1], [3, 1], [0, 6]],
  [[0, .5], [3, .5], [7, 3], [5, 1], [3, 1], [5, 1], [7, 4], [-2, 1], [0, 1], [3, 2], [2, 2], [0, 2], [3, .5], [5, .5], [7, 2], [10, 1], [12, 5]]];
const MESA_THEME = [[0, 1], [7, 1], [12, 3], [10, .5], [8, .5], [7, 3], [0, 1], [7, 1], [5, 1], [3, 1], [2, 4], [0, 1], [7, 1], [12, 2], [15, 1], [14, 1], [12, 3], [7, 1], [3, 1], [2, 1], [0, 6]];
// session: { mode: "play" | "rest", until, mood, tune }
const MUS = { mode: "rest", until: 8 + Math.random() * 6, key: 0, bpmK: 1, prog: null, theme: null, tex: "full", mood: null, t: 0, bar: 0, note: 0, tune: null };
G.musicMood = "canyon";
function musicTick() {
  if (!AC || !G.sound) return; const now = AC.currentTime;
  ambienceTick(now);
  if (!G.music) return;
  const mood = G.musicMood, urgent = mood === "action";
  if (MUS.mode === "rest") { if (now < MUS.until && !urgent) return; startSession(mood, now); }
  if (MUS.mood !== mood && (urgent || MUS.mood === "action" || mood === "saloon" || mood === "campfire" || MUS.mood === "saloon" || MUS.mood === "campfire")) startSession(mood, now);
  if (now > MUS.until && !urgent && !MUS.ending) MUS.ending = true;                             // time's up: finish the phrase first
  if (MUS.ending && now > MUS.until + 14) { MUS.ending = false; musicEnd(220, [0, 3, 7]); return; } // (safety net)
  while (MUS.mode === "play" && MUS.t < now + 0.4) { if (MUS.t < now) MUS.t = now + 0.05; MUS.tune ? scheduleTune() : scheduleBar(); }
}
function startSession(mood, now) {
  MUS.ending = false; MUS.beatAcc = 0; MUS.trail = false;
  if (musicGain) { const g = musicGain.gain; g.cancelScheduledValues(now); g.setValueAtTime(Math.max(0.0001, g.value), now); g.linearRampToValueAtTime(0.32, now + (mood === "action" ? 0.3 : 2.5)); }
  MUS.mode = "play"; MUS.mood = mood; MUS.until = now + (mood === "action" ? 30 : 110 + Math.random() * 20);   // each piece: about 2 minutes, then a long quiet and something different
  const pick = a => a[Math.floor(Math.random() * a.length)];                                     // every piece: its own chords, key, tempo and melody
  MUS.prog = PROGS[mood] ? pick(PROGS[mood]) : null; MUS.key = mood === "action" ? 0 : pick([-3, -2, 0, 0, 2, 3]); MUS.bpmK = mood === "action" ? 1 : 0.9 + Math.random() * 0.2;
  MUS.voice = G.night ? pick(["harmonica", "harmonica", "harmonica", "whistle"]) : pick(["whistle", "whistle", "harmonica", "harmonica", "trumpet"]);
  MUS.style = (mood === "canyon" || mood === "bigsky" || mood === "modern") && !G.night && Math.random() < 0.25 ? "folkrock" : null;   // now and then: a folk-rock trail song
  if (MUS.style) { MUS.prog = pick(FOLKROCK.progs); MUS.folkTune = pick(FOLKROCK.tunes); MUS.voice = pick(["harmonica", "harmonica", "whistle"]); MUS.key = pick([-2, 0, 0, 2]); }
  MUS.theme = pick(CANYON_THEMES()); MUS.themeB = MUS.themeI = 0;
  MUS.pure = false; if (!MUS.firstDone && mood === "canyon") { MUS.firstDone = true; MUS.pure = true; MUS.style = null; MUS.prog = KEYS.canyon.prog; MUS.key = 0; MUS.bpmK = 1; MUS.theme = MESA_THEME; MUS.voice = "whistle"; } // the game always opens with the original theme
  MUS.tex = "full"; MUS.t = now + 0.1; MUS.bar = 0; MUS.note = 0;   // (this reset used to sit inside the comment above and never ran)
  MUS.arcBars = Math.max(12, Math.round((MUS.until - now) / (240 / ((KEYS[mood] || KEYS.canyon).bpm * (MUS.bpmK || 1)))));   // how many bars this piece gets, for its arc
  if (mood === "saloon") { const names = Object.keys(TUNES); const n = MUS.forceTune || names[Math.floor(Math.random() * names.length)]; MUS.forceTune = null; MUS.tune = TUNES[n]; MUS.tuneName = n; }
  else if (mood === "campfire") { MUS.tune = CAMPFIRE_TUNE; MUS.tuneName = CAMPFIRE_TUNE.name + (Math.random() < 0.6 ? " — on harmonica" : ""); MUS.harpTune = MUS.tuneName.includes("harmonica"); }
  else if (mood === "modern" && Math.random() < 0.35) { const names = Object.keys(TUNES); const n = names[Math.floor(Math.random() * names.length)]; MUS.tune = TUNES[n]; MUS.tuneName = n + " — trail remix"; MUS.remix = true; }
  else if ((mood === "canyon" || mood === "bigsky") && !MUS.pure && Math.random() < 0.18) { const n = pick([...Object.keys(TUNES), CAMPFIRE_TUNE.name]); MUS.tune = TUNES[n] || CAMPFIRE_TUNE; MUS.trail = true; MUS.style = null;
    MUS.voice = pick(["harmonica", "harmonica", "whistle"]); MUS.tuneName = n + " — on the trail"; }
  else MUS.tune = null;
  if (!(mood === "modern" && MUS.tune)) MUS.remix = false;
  if (MUS.tuneName && MUS.tune && G.started) toast(`🎵 ${MUS.tuneName}`); MUS.tuneName = null; }
function scheduleTune() { // one phrase of a melody (about 8 beats) with an oom-pah / strum accompaniment
  const T = MUS.tune, bpm = MUS.remix ? 150 : MUS.trail ? T.bpm * (T.bpm > 140 ? 0.62 : 1) : T.bpm, beat = 60 / bpm, root = MUS.mood === "campfire" || MUS.trail ? 261.6 : 523.25, w = MUS.t - AC.currentTime; let b = 0;
  while (b < 8) { const [n, len] = T.notes[MUS.note % T.notes.length];
    if (MUS.remix) { whistleNote(semi(root, n), w + b * beat, beat * len * 0.9, 0.05, musicGain); pluck(semi(root / 2, n), w + b * beat, 0.03, musicGain); }
    else if (MUS.trail) leadNote(semi(root * 2, n), w + b * beat, beat * len * 0.92, 0.055, musicGain);
    else if (MUS.mood === "campfire") { if (MUS.harpTune) harmonica(semi(root, n), w + b * beat, beat * len * 0.92, 0.045, musicGain, len >= 2); else pluck(semi(root, n), w + b * beat, 0.08, musicGain); } else { piano(semi(root, n), w + b * beat, 0.05); if (Math.random() < 0.5) pluck(semi(root * 2, n), w + b * beat, 0.02, musicGain); }
    b += len; MUS.note++; }
  const cpb = T.cpb || 8, chordAt = B => { const ch = T.chords[Math.floor(Math.max(0, B - (T.pick || 0)) / cpb) % T.chords.length]; return [ch, ch === 7 ? [7, 11, 14] : ch === 5 ? [5, 9, 12] : [0, 4, 7]]; };
  const nb = Math.round(b);
  for (let i = 0; i < nb; i++) { const t = w + i * beat, [ch, tri] = chordAt((MUS.beatAcc || 0) + i), inBar = cpb === 3 ? i % 3 : i % 2;
    if (MUS.remix) { if (i === 0 || i === 3) sub808(semi(65.4, ch), t); if (i === 2 || i === 6) clap(t, 0.06); hat(t, 0.025); if (i === 7 && MUS.bar % 2) { hat(t + beat / 3, 0.02); hat(t + beat * 2 / 3, 0.02); } continue; }
    if (MUS.trail) { if (inBar === 0) pluck(semi(root / 4, ch + ((MUS.beatAcc + i) % (cpb * 2) >= cpb ? 7 : 0)), t, 0.11, musicGain); else strum(tri.map(k => semi(root / 2, k)), t, 0.03, false); continue; } // boom-chick guitar
    if (MUS.mood === "campfire") { if (i % 2 === 0) pluck(semi(root / 2, tri[(i / 2) % 3]), t, 0.04, musicGain); }
    else if (inBar === 0) piano(semi(root / 4, ch + (i % 4 === 2 ? 7 : 0)), t, 0.06); else for (const k of tri) piano(semi(root / 2, k), t, 0.025); }
  MUS.beatAcc = (MUS.beatAcc || 0) + nb; MUS.t += b * beat; MUS.bar++;
  if (MUS.ending && (MUS.note % T.notes.length === 0 || MUS.bar % 2 === 0)) musicEnd(root / 2, [0, 4, 7]); }
// ---------- Endings: finish the phrase, land on a home chord, let it ring and fade; the next piece fades in ----------
function musicEnd(root, tri) { const w = MUS.t - AC.currentTime;
  if (MUS.mood !== "action") { strum([...tri.map(k => semi(root, k)), semi(root, 12)], w, 0.05, false); pluck(semi(root / 2, 0), w, 0.12, musicGain);
    if (MUS.mood === "canyon" && !MUS.style) bell(semi(root, 12), w + 0.3); else leadNote(semi(root * 2, 0), w + 0.05, 2.6, 0.05, musicGain); }
  const t = AC.currentTime + w, g = musicGain.gain; g.cancelScheduledValues(AC.currentTime); g.setValueAtTime(g.value, AC.currentTime); g.setValueAtTime(g.value, t + 0.8); g.linearRampToValueAtTime(0.0001, t + 4.5);
  MUS.mode = "rest"; MUS.ending = false; MUS.until = AC.currentTime + w + (MUS.mood === "saloon" || MUS.mood === "campfire" ? 30 + Math.random() * 30 : 120 + Math.random() * 60); }   // 2–3 min of silence on the trail
function musicArc(b, n) { const intro = Math.max(1, Math.round(n * 0.17)), groove = Math.round(n * 0.55), rest = Math.max(groove + 1, Math.round(n * 0.75));
  if (b < intro) return "sparse"; if (b < groove) return "full"; if (b < rest) return b === rest - 1 && rest - groove > 1 ? "breath" : (b - groove) % 2 ? "sparse" : "solo"; return "full"; }
function scheduleBar() {
  if (MUS.style === "folkrock") return scheduleFolkRock();
  const mood = MUS.mood, K = KEYS[mood] || KEYS.canyon, S = { ...K, root: K.root * Math.pow(2, (MUS.key || 0) / 12), bpm: K.bpm * (MUS.bpmK || 1) }, step = 60 / S.bpm / 2,
    chord = (MUS.prog || S.prog)[MUS.bar % 4], w = MUS.t - AC.currentTime, night = G.night, soft = night ? 0.6 : 1;
  // every piece has an arc, in 4-bar blocks: intro (sparse) -> main groove (full) -> breather (melody alone, then sparse, then a breath) -> finale (full)
  if (MUS.bar % 4 === 0 && mood !== "action" && mood !== "modern") MUS.tex = musicArc(MUS.bar >> 2, Math.ceil((MUS.arcBars || 48) / 4));
  if (MUS.tex === "breath" && MUS.bar % 4 < 2) { if (MUS.bar % 4 === 0 && mood === "canyon") bell(semi(S.root, chord[0] + 12), w + step * 2); MUS.t += step * 8; MUS.bar++; if (MUS.ending && MUS.bar % 4 === 0) musicEnd(S.root, mood === "bigsky" ? [0, 4, 7] : [0, 3, 7]); return; }
  const tex = mood === "action" || mood === "modern" ? "full" : MUS.tex;
  if (mood === "modern") {
    for (let i = 0; i < 8; i++) { const t = w + i * step;
      if (i === 0 || i === 3) sub808(semi(S.root / 4, chord[0]), t);                         // deep sub bass
      if (i === 2 || i === 6) clap(t, 0.06 * soft);
      hat(t, 0.025 * soft); if ((MUS.bar % 4 === 3 && i >= 6) || Math.random() < 0.12) { hat(t + step / 3, 0.02); hat(t + step * 2 / 3, 0.02); } // hi-hat rolls
      if (i % 2 === 0) pluck(semi(S.root, chord[(i / 2) % 3] + 12), t, 0.04 * soft, musicGain); } // sparse twangy arpeggio
    if ((MUS.bar >> 2) % 2 === 1) { const R = rng(MUS.bar * 13 + 5); for (let i = 0; i < 3; i++) if (R() < 0.8) whistleNote(semi(S.root * 2, S.scale[Math.floor(R() * S.scale.length)]), w + i * step * 2.6, step * 2.4, 0.045, musicGain); }
  } else {
    if (mood === "canyon") { // Morricone colours: whip crack, choir swells, jaw-harp, a bell, and the theme on whistle (or trumpet at sunset)
      if (MUS.bar % 8 === 0) whip(w);
      if (MUS.bar % 4 === 0) for (const n of [chord[0], chord[0] + 7, chord[0] + 12]) choir(semi(S.root, n), w, step * 30, 0.03 * soft);
      if (MUS.bar % 4 === 2) { jawHarp(semi(S.root / 2, chord[0]), w + step * 2); jawHarp(semi(S.root / 2, chord[0]), w + step * 5); }
      if (MUS.bar % 16 === 15) bell(semi(S.root, chord[0] + 12), w + step * 6);
      const dusk = Math.abs(G.time - 0.75) < 0.04;
      if ((MUS.bar >> 3) % 2 === 1) { let b = MUS.themeB || 0, i = MUS.themeI || 0; // theme over 8 bars
        const TH = MUS.theme || MESA_THEME; while (b < 4) { const [n, len] = TH[i % TH.length]; if (dusk) brass(semi(S.root, n), w + b * step * 2, step * 2 * len * 0.95, 0.045); else leadNote(semi(S.root * 2, n), w + b * step * 2, step * 2 * len * 0.95, 0.06, musicGain); b += len; i++; }
        MUS.themeB = b - 4; MUS.themeI = i; } else { MUS.themeB = 0; MUS.themeI = 0; } }
    for (let i = 0; i < 8; i++) { const t = w + i * step;                                      // boom-chicka gallop
      if (tex === "solo" && i % 4) continue; if (tex === "sparse" && i !== 0) continue;
      if (i === 0 || i === 4) pluck(semi(S.root / 2, chord[0] + (i === 4 ? 7 : 0)), t, (tex === "full" ? 0.13 : 0.09) * soft, musicGain);
      else if (i === 2 || i === 3 || i === 6 || i === 7) for (const n of chord) pluck(semi(S.root, n), t + Math.random() * 0.015, 0.045 * soft, musicGain);
      if (mood === "action") { hat(t, 0.04); if (i === 0 && MUS.bar % 2 === 0) brass(semi(S.root, chord[0]), t, 0.5); if (i % 2 === 0) noiseBurst(0.08, 0.06, 300, t); } }
    if ((MUS.bar >> 2) % 2 === 1 && mood !== "action" && mood !== "canyon") { const R = rng(MUS.bar * 31 + 7);
      for (let i = 0; i < 4; i++) if (R() < 0.75) leadNote(semi(S.root * 2, S.scale[Math.floor(R() * S.scale.length)]), w + i * step * 2, step * (R() < 0.3 ? 3.5 : 1.8), mood === "bigsky" ? 0.06 : 0.05, musicGain); }
  }
  MUS.t += step * 8; MUS.bar++; if (MUS.ending && MUS.bar % 4 === 0) musicEnd(S.root, mood === "bigsky" ? [0, 4, 7] : [0, 3, 7]); }

// ---------- Ambience (always on, quietly): wind, crickets, birds, a far-off howl ----------
let ambT = 0;
function ambienceTick(now) {
  if (now < ambT) return; ambT = now + 0.5;
  const reg = G.regionKey || "nm", night = G.night;
  if (Math.random() < 0.18) noiseBurst(2.5 + Math.random() * 2, 0.018, 300 + Math.random() * 300, 0, 0.5);           // wind
  if (night && Math.random() < 0.6) for (let i = 0; i < 3; i++) tone("sine", 4200 + Math.random() * 300, 4200, 0.03, 0.008, i * 0.07 + Math.random() * 0.3); // crickets
  if (!night && (reg === "mt" || reg === "wy") && Math.random() < 0.06) { const f = 2000 + Math.random() * 1200; tone("sine", f, f * 1.3, 0.12, 0.012); tone("sine", f * 1.2, f, 0.15, 0.012, 0.15); } // birds
  if (night && Math.random() < 0.01) howl();
}
