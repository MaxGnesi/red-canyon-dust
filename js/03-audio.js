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
// ---------- gunshots: all synthesized (no files). A shot = low thump + mid body + bright crack, then a canyon echo ----------
function gunNoise(dur, vol, type, freq, when = 0, q = 0.7, out = null) {
  if (!AC || !G.sound) return; const t = AC.currentTime + when, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out || sfxGain); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); }
function gunShot(big) {                                   // big = rifle: deeper, longer, louder
  const k = big ? 1.25 : 1;
  tone("sine", big ? 140 : 170, 38, 0.16 * k, 0.32, 0);                      // chest thump
  gunNoise(0.1 * k, 0.5, "lowpass", big ? 1100 : 1500, 0, 0.8);              // body
  gunNoise(0.035, 0.45, "highpass", 3500, 0, 0.7);                             // the CRACK
  for (const [w, v] of [[0.22, 0.12], [0.46, 0.06], [0.75, 0.03]]) gunNoise(0.22 * k, v * k, "bandpass", 700 - w * 300, w, 0.9);   // echo off the canyon walls
}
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
// ---------- Texas trail: modern country-rock mixed with classic western (fiddle, banjo, harmonica) ----------
// Own little studio: compressor "glue", a room reverb, and a slapback echo for the twangy lead guitar.
let TX = null;
function texBus() { if (TX) return TX;
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.2; const trim = AC.createGain(); trim.gain.value = 0.5; trim.connect(musicGain); comp.connect(trim);   // trim: sit level with the other styles
  const verb = AC.createConvolver(), len = Math.floor(AC.sampleRate * 1.7), ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  verb.buffer = ir; const vg = AC.createGain(); vg.gain.value = 0.5; verb.connect(vg); vg.connect(trim);
  const slap = AC.createDelay(0.5), fb = AC.createGain(), sg = AC.createGain(); slap.delayTime.value = 0.118; fb.gain.value = 0.22; sg.gain.value = 0.4; slap.connect(fb); fb.connect(slap); slap.connect(sg); sg.connect(comp);
  const shaper = AC.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 4); } shaper.curve = cv;
  return TX = { comp, verb, slap, cv }; }
function txOut(node, wet = 0.2, slap = false) { const T = texBus(); node.connect(T.comp); const s = AC.createGain(); s.gain.value = wet; node.connect(s); s.connect(T.verb); if (slap) node.connect(T.slap); }
function txOsc(type, f, t, end) { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.start(t); o.stop(end); return o; }
function txNoise(t, end) { const s = AC.createBufferSource(); s.buffer = noiseBuf; s.start(t, Math.random() * 0.5); s.stop(end); return s; }
function txFilt(type, f, q = 0.7) { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
function txEnv(t, a, vol, hold, rel) { const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); if (hold > 0) g.gain.setValueAtTime(vol, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + Math.max(0, hold) + rel); return g; }
// twangy electric lead (Telecaster-ish): bright pick, closing tone, country bends on long notes, slapback echo
function twang(f, when, dur, vol = 0.05) { if (!AC || !G.sound) return; const t = AC.currentTime + when, end = t + dur + 0.4;
  const o1 = txOsc("square", f, t, end), o2 = txOsc("sawtooth", f * 1.003, t, end), hp = txFilt("highpass", 260), lp = txFilt("lowpass", Math.min(7000, f * 10), 2.5), g = txEnv(t, 0.003, vol, dur * 0.5, dur * 0.5 + 0.3);
  if (dur > 0.35 && Math.random() < 0.5) for (const o of [o1, o2]) { const f0 = o.frequency.value; o.frequency.setValueAtTime(f0 * 0.944, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.09); }
  lp.frequency.setValueAtTime(Math.min(7000, f * 10), t); lp.frequency.exponentialRampToValueAtTime(Math.max(1100, f * 2.6), t + 0.3);
  o1.connect(hp); o2.connect(hp); hp.connect(lp); lp.connect(g); txOut(g, 0.18, true); }
// fiddle: two bowed saws, vibrato that blooms after the attack, a woody body resonance
function fiddle(f, when, dur, vol = 0.03) { if (!AC || !G.sound) return; const t = AC.currentTime + when, end = t + dur + 0.3;
  const o1 = txOsc("sawtooth", f * 0.998, t, end), o2 = txOsc("sawtooth", f * 1.003, t, end), lfo = txOsc("sine", 5.8, t, end), lg = AC.createGain();
  lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(0.3, dur * 0.6)); lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
  const body = txFilt("peaking", 1300, 1.2); body.gain.value = 6; const lp = txFilt("lowpass", 3800), g = txEnv(t, 0.06, vol, dur * 0.75, dur * 0.25 + 0.15);
  o1.connect(body); o2.connect(body); body.connect(lp); lp.connect(g); txOut(g, 0.35); }
// banjo: a quick, plinky pluck
function banjo(f, when, vol = 0.03) { if (!AC || !G.sound) return; const t = AC.currentTime + when, end = t + 0.5;
  const o1 = txOsc("square", f, t, end), o2 = txOsc("triangle", f * 2.002, t, end), lp = txFilt("lowpass", 7000, 1.5), g = txEnv(t, 0.002, vol, 0, 0.38);
  lp.frequency.setValueAtTime(7000, t); lp.frequency.exponentialRampToValueAtTime(1400, t + 0.18); o1.connect(lp); o2.connect(lp); lp.connect(g); txOut(g, 0.2); }
// electric bass: round and punchy
function ebass(f, when, dur, vol = 0.12) { if (!AC || !G.sound) return; const t = AC.currentTime + when, end = t + dur + 0.2;
  const o1 = txOsc("triangle", f, t, end), o2 = txOsc("square", f, t, end), lp = txFilt("lowpass", 650, 1.2), m = AC.createGain(), g = txEnv(t, 0.006, vol, dur * 0.6, dur * 0.4 + 0.08);
  m.gain.value = 0.35; o1.connect(lp); o2.connect(m); m.connect(lp); lp.connect(g); txOut(g, 0.03); }
// overdriven rhythm guitar: palm-muted chugs or big open power chords
function chug(freqs, when, dur, vol = 0.03, mute = true) { if (!AC || !G.sound) return; const T = texBus(), t = AC.currentTime + when, end = t + dur + 0.3;
  const sh = AC.createWaveShaper(); sh.curve = T.cv; const pre = AC.createGain(); pre.gain.value = 0.6; const lp = txFilt("lowpass", mute ? 900 : 2600, 0.8), g = txEnv(t, 0.004, vol, mute ? 0 : dur * 0.7, mute ? 0.11 : dur * 0.3 + 0.2);
  for (const f of freqs) { const o = txOsc("sawtooth", f, t, end), o2 = txOsc("sawtooth", f * 1.006, t, end); o.connect(pre); o2.connect(pre); }
  pre.connect(sh); sh.connect(lp); lp.connect(g); txOut(g, mute ? 0.05 : 0.2); }
// strings pad for the "big sky adventure" lift
function strings(f, when, dur, vol = 0.012) { if (!AC || !G.sound) return; const t = AC.currentTime + when, end = t + dur + 0.9;
  const lp = txFilt("lowpass", 1700), g = txEnv(t, Math.min(0.6, dur * 0.4), vol, dur * 0.5, 0.8); for (const d of [0.993, 1, 1.008]) txOsc("sawtooth", f * d, t, end).connect(lp); lp.connect(g); txOut(g, 0.6); }
// drums
function kickT(when, v = 1) { if (!AC || !G.sound) return; const t = AC.currentTime + when, o = txOsc("sine", 160, t, t + 0.35), g = txEnv(t, 0.002, 0.5 * v, 0.02, 0.28);
  o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.12); o.connect(g); txOut(g, 0.02);
  const n = txNoise(t, t + 0.03), hp = txFilt("highpass", 2500), gn = txEnv(t, 0.001, 0.08 * v, 0, 0.015); n.connect(hp); hp.connect(gn); txOut(gn, 0); }
function snareT(when, v = 1) { if (!AC || !G.sound) return; const t = AC.currentTime + when, n = txNoise(t, t + 0.25), bp = txFilt("bandpass", 1900, 0.6), g = txEnv(t, 0.002, 0.22 * v, 0, 0.17);
  n.connect(bp); bp.connect(g); txOut(g, 0.3); const o = txOsc("triangle", 200, t, t + 0.12), go = txEnv(t, 0.002, 0.12 * v, 0, 0.08); o.frequency.exponentialRampToValueAtTime(150, t + 0.08); o.connect(go); txOut(go, 0.1); }
function hatT(when, v = 1, open = false) { if (!AC || !G.sound) return; const t = AC.currentTime + when, n = txNoise(t, t + 0.3), hp = txFilt("highpass", 8000), g = txEnv(t, 0.001, 0.07 * v, 0, open ? 0.2 : 0.04); n.connect(hp); hp.connect(g); txOut(g, 0.05); }
function tom(when, f = 110, v = 1) { if (!AC || !G.sound) return; const t = AC.currentTime + when, o = txOsc("sine", f, t, t + 0.4), g = txEnv(t, 0.003, 0.3 * v, 0, 0.3); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.25); o.connect(g); txOut(g, 0.25); }
function crash(when, v = 1) { if (!AC || !G.sound) return; const t = AC.currentTime + when, n = txNoise(t, t + 1.8), hp = txFilt("highpass", 4500), g = txEnv(t, 0.002, 0.09 * v, 0, 1.5); n.connect(hp); hp.connect(g); txOut(g, 0.35); }
// two original songs: [verse melody for the fiddle, chorus hook for the electric guitar] — [semitone, beats], 32 beats each
const TEXAS = { root: 164.81, bpm: 112,
  verse: [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]], chorus: [[5, 9, 12], [0, 4, 7], [7, 11, 14], [9, 12, 16]],
  epicVerse: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], epicChorus: [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]],
  tunes: [
    [[[7, 1], [9, .5], [7, .5], [4, 1], [2, 1], [0, 2], [4, 1], [7, 1], [9, 1], [12, 1], [9, 1], [7, 1], [4, 3], [2, 1], [4, 1], [7, .5], [9, .5], [12, 1], [14, 1], [12, 2], [9, 1], [7, 1], [9, 1], [7, 1], [4, 1], [2, 1], [0, 4]],
     [[12, .5], [14, .5], [16, 1], [14, .5], [12, .5], [9, 1], [12, 2], [9, 1], [7, 1], [7, .5], [9, .5], [12, 1], [9, .5], [7, .5], [4, 1], [7, 3], [0, 1], [12, .5], [14, .5], [16, 1], [19, 1], [16, 1], [14, 2], [12, 1], [9, 1], [12, 1], [9, 1], [7, .5], [4, .5], [2, 1], [0, 4]]],
    [[[0, 1], [2, 1], [4, 1], [7, 1], [9, 2], [7, 2], [4, 1], [7, 1], [4, 1], [2, 1], [0, 4], [9, 1], [7, 1], [9, 1], [12, 1], [14, 2], [12, 2], [9, 1], [7, 1], [4, 1], [2, 1], [4, 4]],
     [[7, 1], [12, 1], [12, .5], [11, .5], [12, 1], [14, 1], [12, 1], [9, 2], [7, 1], [9, 1], [12, 1], [9, 1], [7, 4], [5, 1], [9, 1], [12, 1], [14, 1], [16, 2], [14, 1], [12, 1], [14, 1], [12, 1], [9, 1], [7, 1], [12, 4]]],
    // "big adventure": pop-movie chords, brass + strings hook, galloping toms (what kids know from adventure films)
    [[[0, 1.5], [7, .5], [7, 1], [9, 1], [7, 2], [4, 2], [5, 1.5], [4, .5], [2, 1], [4, 1], [7, 4], [0, 1.5], [7, .5], [7, 1], [12, 1], [11, 2], [9, 2], [7, 1], [9, 1], [11, 1], [12, 1], [14, 4]],
     [[9, 1], [12, 1], [16, 2], [14, 1], [12, 1], [9, 2], [12, 1.5], [14, .5], [16, 1], [19, 1], [19, 4], [16, 1], [14, 1], [12, 2], [14, 1], [16, 1], [17, 2], [16, 1.5], [14, .5], [12, 1], [11, 1], [14, 4]], { epic: true }]],
  licks: [[[7, 1], [9, .5], [7, .5], [4, 2]], [[12, 1.5], [9, .5], [7, 1], [4, 1]], [[4, .5], [7, .5], [9, 1], [7, 2]], [[2, 1], [4, 1], [0, 2]]] };
const ROLL = [0, 1, 3, 0, 2, 3, 1, 3];                                                                    // a forward banjo roll over 4 chord tones
function scheduleTexas() {
  const TT = MUS.texTune || TEXAS.tunes[0], epic = !!(TT[2] && TT[2].epic);
  const root = TEXAS.root * Math.pow(2, (MUS.key || 0) / 12), step = 60 / (TEXAS.bpm * (epic ? 1.1 : 1) * (MUS.bpmK || 1)) / 2, beat = step * 2, w = MUS.t - AC.currentTime, bar = MUS.bar % 32, soft = G.night ? 0.65 : 1;
  const sec = bar < 4 ? "intro" : bar < 12 ? "verse" : bar < 20 ? "chorus" : bar < 24 ? "break" : "chorus2", chorus = sec === "chorus" || sec === "chorus2";
  const ch = (chorus ? (epic ? TEXAS.epicChorus : TEXAS.chorus) : (epic ? TEXAS.epicVerse : TEXAS.verse))[bar % 4], R = semi(root, ch[0]), tones = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24];
  if (bar === 4 || bar === 12 || bar === 24) { MUS.themeB = 0; MUS.themeI = 0; }
  if (bar % 4 === 0 && (chorus || sec === "intro")) for (const n of ch) strings(semi(root, n + 12), w, beat * 4, (sec === "intro" ? 0.009 : 0.011) * soft);
  for (let i = 0; i < 8; i++) { const t = w + i * step;
    if (i === 0 && (bar === 4 || bar === 12 || bar === 24 || (chorus && bar % 4 === 0))) crash(t, soft);
    if (sec === "intro") { if (bar === 3 && i >= 2) snareT(t, (0.25 + i * 0.09) * soft); if (bar >= 2) hatT(t, 0.4 * soft); }
    else if (sec === "break") { if (i === 0 || i === 4) kickT(t, 0.75 * soft); hatT(t, (i % 2 ? 0.25 : 0.4) * soft); if (bar === 23 && i >= 4) snareT(t, (0.4 + (i - 4) * 0.15) * soft); }
    else { if (i === 0 || i === 4 || (chorus && i === 3)) kickT(t, soft); if (i === 2 || i === 6) snareT(t, (chorus ? 1 : 0.8) * soft);
      hatT(t, (i % 2 ? 0.28 : 0.45) * soft, chorus && i === 7); if (epic && chorus && (i === 5 || i === 7)) tom(t, i === 5 ? 130 : 98, 0.9 * soft); if (sec === "verse" && i % 2) hatT(t + step / 2, 0.15 * soft); }
    if (sec !== "intro") { if (i === 0) ebass(semi(root / 4, ch[0]), t, step * 1.8, 0.13 * soft); if (i === 4) ebass(semi(root / 4, ch[0] + 7), t, step * 1.8, 0.12 * soft);
      if (i === 6) ebass(semi(root / 4, ch[0] + (bar % 2 ? 9 : 4)), t, step * 0.9, 0.1 * soft); }
    if (sec === "verse") chug([R / 2, semi(R / 2, 7)], t, step * 0.9, (i % 2 ? 0.018 : 0.026) * soft, true);
    if (chorus && (i === 0 || i === 3 || i === 6)) chug([R / 2, semi(R / 2, 7), R], t, step * (i === 6 ? 2 : 3) * 0.95, 0.024 * soft, false);
    if (sec === "intro" || sec === "break") for (const j of [0, 1]) banjo(semi(root, tones[ROLL[(i * 2 + j) % 8]]), t + j * step / 2, (j ? 0.022 : 0.03) * soft); }
  const [VA, HB] = TT;
  if (sec === "verse" || chorus) { const TH = sec === "verse" ? VA : HB; let b = MUS.themeB || 0, i = MUS.themeI || 0;
    while (b < 4) { const [n, len] = TH[i % TH.length], f = semi(root * 2, n);
      if (sec === "verse") fiddle(f, w + b * beat, beat * len * 0.95, 0.032 * soft);
      else if (epic) { brass(f / 2, w + b * beat, beat * len * 0.95, 0.045 * soft); strings(f, w + b * beat, beat * len * 0.95, 0.008 * soft); }
      else { twang(f, w + b * beat, beat * len * 0.9, 0.04 * soft); if (sec === "chorus2") fiddle(f / 2, w + b * beat, beat * len * 0.95, 0.018 * soft); }
      b += len; i++; } MUS.themeB = b - 4; MUS.themeI = i; }
  if (sec === "break" && bar < 23) { let b = 0; for (const [n, len] of TEXAS.licks[(bar - 20) % 4]) { harmonica(semi(root, n), w + b * beat, beat * len * 0.95, 0.035 * soft, musicGain, len >= 1); b += len; } }
  MUS.t += step * 8; MUS.bar++; if (MUS.ending && MUS.bar % 4 === 0) musicEnd(root, [0, 4, 7]); }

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
  revolver: () => { gunShot(false); for (let i = 0; i < 3; i++) gunNoise(0.02, 0.05, "bandpass", 4200, 0.28 + i * 0.05, 8); },     // shot + cylinder clicks round
  rifle: () => { gunShot(true); gunNoise(0.03, 0.14, "bandpass", 2600, 0.3, 6); tone("square", 520, 300, 0.03, 0.04, 0.3);              // lever: CHICK…
    gunNoise(0.04, 0.18, "bandpass", 1900, 0.42, 5); tone("square", 330, 200, 0.04, 0.05, 0.42); },                                         // …CLACK
  ping: () => { tone("triangle", 2350, 2250, 0.35, 0.09); tone("sine", 3520, 3400, 0.25, 0.05); },                                         // hat shot: bright metal PING
  ricochet: () => { if (!AC || !G.sound) return; tone("sine", 3200, 900, 0.38, 0.05, 0.05); tone("sine", 3260, 950, 0.38, 0.03, 0.05); },     // miss: Western ZING
  hitTick: () => tone("square", 1800, 1800, 0.03, 0.05),
  shotgun: () => { tone("sine", 95, 28, 0.32, 0.42, 0); gunNoise(0.26, 0.6, "lowpass", 700, 0, 0.7); gunNoise(0.05, 0.4, "highpass", 2600, 0, 0.6);   // KA-BOOM: deep, wide
    for (const [w, v] of [[0.3, 0.16], [0.62, 0.08], [1.0, 0.04]]) gunNoise(0.35, v, "bandpass", 420 - w * 120, w, 0.8);
    gunNoise(0.03, 0.16, "bandpass", 3000, 0.72, 7); tone("triangle", 1500, 1300, 0.05, 0.05, 0.72);          // break-barrel: clink…
    gunNoise(0.05, 0.2, "bandpass", 1500, 0.98, 5); tone("square", 300, 180, 0.05, 0.05, 0.98); },            // …shells in, CLACK shut
  sharps: () => { tone("sine", 120, 30, 0.22, 0.38, 0); gunNoise(0.14, 0.55, "lowpass", 1300, 0, 0.8); gunNoise(0.05, 0.55, "highpass", 4200, 0, 0.7);  // big long-range CRACK
    for (const [w, v] of [[0.35, 0.14], [0.8, 0.08], [1.3, 0.05], [1.9, 0.025]]) gunNoise(0.3, v, "bandpass", 650 - w * 150, w, 0.9);                   // rolling canyon echo
    gunNoise(0.05, 0.14, "bandpass", 2200, 0.55, 6); tone("square", 420, 260, 0.04, 0.04, 0.55); },            // the falling block clunks
  bolas: () => { for (let i = 0; i < 5; i++) gunNoise(0.09, 0.09 + i * 0.015, "bandpass", 600 + i * 180, i * 0.07, 3); },   // whup-whup-whup
  bolasWrap: () => { gunNoise(0.12, 0.2, "bandpass", 900, 0, 2); tone("triangle", 260, 180, 0.12, 0.08, 0.05); tone("triangle", 230, 160, 0.12, 0.07, 0.14); },
  spin: () => { for (let i = 0; i < 9; i++) gunNoise(0.015, 0.06, "bandpass", 4000 + i * 120, i * 0.035, 9); },   // a cylinder spun for show
  partFound: () => { [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, 0.18, 0.07, i * 0.08)); gunNoise(0.03, 0.1, "bandpass", 3500, 0.35, 8); },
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
  const rs = Math.random(), trail = mood === "canyon" || mood === "bigsky" || mood === "modern";             // the band: Texas trail (modern country-rock) is the main daytime sound
  MUS.style = trail && !G.night ? (rs < 0.5 ? "texas" : rs < 0.65 ? "folkrock" : null) : trail && rs < 0.2 ? "texas" : null;
  if (MUS.style === "texas") { MUS.texTune = pick(TEXAS.tunes); MUS.key = pick([0, 0, 3, -2]); MUS.bpmK = 0.95 + Math.random() * 0.1; }
  if (MUS.style === "folkrock") { MUS.prog = pick(FOLKROCK.progs); MUS.folkTune = pick(FOLKROCK.tunes); MUS.voice = pick(["harmonica", "harmonica", "whistle"]); MUS.key = pick([-2, 0, 0, 2]); }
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
  if (MUS.style === "texas") return scheduleTexas();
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
