// Couch Royale soundtrack: an original procedural chiptune score with one shared beat clock.
// Classic script, loaded after the main inline script; reads run, M, mode, VOL, muted, AC directly.
// Everything is written as scale degrees, so songs, jingles and the rhythm-shooting players all stay in key.
(function () {
'use strict';
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (a, n) => ((a % n) + n) % n;
const safe = (fn, d) => { try { const v = fn(); return v === undefined ? d : v; } catch (e) { return d; } };
const MODES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], harm: [0, 2, 3, 5, 7, 8, 11] };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

// ---------------- the songs ----------------
// mel: 8 bars of eighth notes as scale degrees (8 = octave above 1), '.' rest, '-' hold. ch: chord root per bar.
// bass: 16 steps, 1 root, 5 fifth, 8 octave. k/s/h: kick, snare, hat (o = open).
const S = (o) => Object.assign({ mode: 'minor', swing: 0, arp: [0, 1, 2, 3, 2, 1], lead: 'p25', arpW: 'p12', h: 'x.x.x.x.x.x.x.x.' }, o, { mel: o.mel.trim().split(/\s+/) });
const SONGS = {
  couch: S({ n: 'Couch Commander', bpm: 132, root: 57, mode: 'minor', ch: [1, 6, 3, 7, 1, 6, 4, 7],
    mel: `5 . 3 5 . 8 . 7   8 . 6 . 5 6 . .   7 . 5 7 . 10 . 9   9 - 7 . 5 . 4 .   5 . 3 5 . 8 . 10   10 . 8 . 6 8 . .   8 6 4 . 6 . 8 9   9 - - 7 9 . 11 .`,
    bass: '1..1..8.1.1.5.8.', k: 'x...x...x...x...', s: '....x.......x..x', h: 'x.xxx.x.x.xxx.o.' }),
  zebra: S({ n: 'Zipline Zebra', bpm: 124, root: 62, mode: 'dorian', swing: .16, ch: [1, 4, 1, 4, 3, 4, 1, 7], lead: 'p50',
    mel: `1 . . 3 . 4 5 .   6 . 5 4 . . 3 4   5 . . 8 . 7 5 .   6 - . 4 . 3 . 1   7 . 7 5 . 3 . 5   8 . 8 6 . 4 . 6   5 4 3 . 1 . 3 4   2 - - . 4 . 7 .`,
    bass: '1.8..1.81..15.8.', k: 'x..x..x.x..x....', s: '....x..x....x...', h: 'x.x.x.o.x.x.x.o.' }),
  taco: S({ n: 'Taco Turbo', bpm: 140, root: 55, mode: 'major', ch: [1, 5, 6, 4, 1, 5, 4, 4],
    mel: `3 5 . 3 2 . 1 .   2 . 5 . 7 5 . .   8 . 6 8 . 10 . 8   6 - 5 . 4 . 3 .   3 5 . 8 . 5 3 .   9 . 7 . 5 . 7 9   8 . 6 . 4 6 . 8   6 - - - . 5 4 .`,
    bass: '1.1.8.1.1.1.8.5.', k: 'x..x..x.x.x...x.', s: '....x.......x...', h: 'xxx.xxx.xxx.xxo.', arp: [0, 2, 1, 3] }),
  storm: S({ n: 'Storm Chaser', bpm: 136, root: 52, mode: 'harm', ch: [1, 1, 6, 7, 1, 1, 4, 5], arpW: 'p25',
    mel: `1 1 . 1 3 . 2 1   5 . 4 3 . 2 . .   6 6 . 6 8 . 7 6   7 - . 5 . 4 . 2   1 1 . 3 5 . 8 7   8 . 7 5 . 3 . .   4 . 6 . 8 . 6 4   5 - - . 7 . 9 .`,
    bass: '1.1.1.8.1.1.1.81', k: 'x.....x.x.x.....', s: '....x.......x.x.', h: 'x.x.x.x.x.x.xxxx', up: 12 }),
  llama: S({ n: 'Llama Lounge', bpm: 118, root: 53, mode: 'lydian', swing: .22, ch: [1, 2, 1, 2, 6, 5, 4, 5], lead: 'p50',
    mel: `5 . 4 . 3 . 5 .   6 - . 4 . 2 . 4   7 . 5 . 4 5 . 3   2 - - . . 4 6 .   8 . 10 . 8 6 . 8   7 . 9 . 7 5 . 7   6 . 8 . 6 4 . 3   5 - - - . . . .`,
    bass: '1..5..8.1..5.8..', k: 'x...x..xx...x...', s: '....x.......x...', h: 'x.xox.xox.xox.xo', up: 12 }),
  island: S({ n: 'Couch Island', bpm: 96, root: 60, mode: 'major', swing: .14, ch: [1, 6, 4, 5, 1, 3, 4, 5], lead: 'tri', soft: 1, stab: '..x...x...x...x.',
    mel: `3 . . 5 . . 3 .   1 . . 3 . 2 1 .   4 . . 6 . . 8 .   7 - . 5 . . . .   8 . . 7 . 5 . 3   5 . . 3 . . 2 3   4 . 6 . 5 . 4 .   2 - - - . . . .`,
    bass: '1.....5.8.....5.', k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.', up: 12 }),
  palm: S({ n: 'Palm Tree Wifi', bpm: 92, root: 57, mode: 'major', swing: .18, ch: [1, 4, 1, 5, 6, 4, 2, 5], lead: 'tri', soft: 1, stab: '....x..x....x...',
    mel: `5 . 6 . 8 . . .   6 . 4 . . 3 4 .   5 . . 3 . 1 . .   2 - . . 3 . 2 .   8 . 7 . 6 . . 5   6 . . 4 . . 6 .   4 . 2 . 4 . 6 .   5 - - . . . . .`,
    bass: '1...5...8...5...', k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', up: 12 }),
  theme: S({ n: "Steve's Day Off", bpm: 88, root: 53, mode: 'major', ch: [1, 5, 6, 3, 4, 1, 4, 5], lead: 'p50', soft: 1, stab: 'x.......x.......',
    mel: `1 . 3 . 5 . . .   7 . . 5 . . 2 .   6 . 8 . 10 . . .   7 . . 5 . . . .   6 . 8 . 6 . 4 .   5 . . 3 . . 1 .   4 . 5 . 6 . 8 .   7 - - - 5 - - -`,
    bass: '1.....1.5.....5.', k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.', up: 12 }),
  dishes: S({ n: 'Dishes and Wishes', bpm: 80, root: 58, mode: 'major', swing: .2, ch: [1, 4, 3, 6, 2, 5, 1, 5], lead: 'tri', soft: 1, sev: 1, stab: 'x.........x.....',
    mel: `5 . . . 7 . 5 .   6 . . 4 . . . .   7 . . . 5 . 3 .   8 . . 6 . . . .   4 . 6 . 8 . . 6   7 . 5 . 2 . . .   3 . . . 5 . . .   . . 2 . . . 4 .`,
    bass: '1.......5.....8.', k: 'x...............', s: '........x.......', h: '..x...x...x...x.', up: 12 }),
  lamb: S({ n: 'Counting Lambs', bpm: 64, root: 63, mode: 'major', ch: [1, 3, 4, 4, 2, 5, 1, 1], lead: 'sine', soft: 1, box: 1,
    mel: `5 . 3 . 5 . . .   7 . 5 . . . 3 .   6 . 4 . 8 . . .   6 . . . 4 . . .   4 . 6 . 9 . . .   7 . 5 . 2 . . .   3 . 5 . 1 . . .   . . . . . . . .`,
    bass: '1...............', k: '................', s: '................', h: '................', up: 12 })
};
const MATCH_SONGS = ['couch', 'zebra', 'taco', 'storm', 'llama'], LOBBY_SONGS = ['island', 'palm'];

// ---------------- clock: works from the audio clock, or the page clock when there is no sound ----------------
let src = 'perf', anchors = [], d16 = 60 / 96 / 4, nextS = 0, nextT = 0, gesture = false, ready = false;
const tnow = () => src === 'ac' ? AC.currentTime : performance.now() / 1000;
anchors = [{ t: tnow(), s: 0, d: d16 }]; nextT = anchors[0].t + .05;
function anchorAt(t) { let a = anchors[0]; for (const q of anchors) if (q.t <= t) a = q; return a; }
function pos16(t = tnow()) { const a = anchorAt(t); return a.s + (t - a.t) / a.d; }
function timeOf(s) { let a = anchors[0]; for (const q of anchors) if (q.s <= s) a = q; return a.t + (s - a.s) * a.d; }
function setTempo(bpm) { const d = 60 / bpm / 4; if (Math.abs(d - d16) < 1e-6) return; d16 = d; anchors.push({ t: nextT, s: nextS, d }); const n = tnow(); while (anchors.length > 2 && anchors[1].t < n) anchors.shift(); if (ready) N.echo.delayTime.setTargetAtTime(clampN(d * 3, .05, .9), AC.currentTime, .1); }
function syncSource() { const want = safe(() => AC && AC.state === 'running', false) ? 'ac' : 'perf'; if (want === src) return;
  const p = pos16(); src = want; const n = tnow(), fl = Math.floor(p); anchors = [{ t: n - (p - fl) * d16, s: fl, d: d16 }]; nextS = fl + 1; nextT = timeOf(nextS); }

// ---------------- sound ----------------
const N = {}; let PW = {}, noiseBuf = null;
function build() { if (ready || !safe(() => AC && AC.state === 'running', false)) return ready;
  try {
    const c = AC, pulse = duty => { const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) { re[i] = Math.sin(2 * Math.PI * i * duty) / (Math.PI * i); im[i] = (1 - Math.cos(2 * Math.PI * i * duty)) / (Math.PI * i); } return c.createPeriodicWave(re, im); };
    PW = { p12: pulse(.125), p25: pulse(.25), p50: pulse(.5) };
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = noiseBuf.getChannelData(0); let h = 0; for (let i = 0; i < nd.length; i++) { if (i % 3 === 0) h = Math.random() * 2 - 1; nd[i] = h; }
    N.out = c.createGain(); N.out.gain.value = 0; N.comp = c.createDynamicsCompressor(); N.comp.threshold.value = -4; if (N.comp.knee) N.comp.knee.value = 4; N.comp.ratio.value = 4; N.lp = c.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.frequency.value = 16000; N.lp.Q.value = .4;
    N.bus = c.createGain(); N.echo = c.createDelay(1); N.echo.delayTime.value = clampN(d16 * 3, .05, .9); N.fb = c.createGain(); N.fb.gain.value = .26; N.wet = c.createGain(); N.wet.gain.value = .3;
    N.echo.connect(N.fb); N.fb.connect(N.echo); N.echo.connect(N.wet); N.wet.connect(N.bus); N.bus.connect(N.lp); N.lp.connect(N.comp); N.comp.connect(N.out); N.out.connect(c.destination);
    N.bend = c.createConstantSource ? c.createConstantSource() : null; if (N.bend) { N.bend.offset.value = 0; N.bend.start(); }
    N.vib = c.createOscillator(); N.vib.frequency.value = 5.4; N.vibG = c.createGain(); N.vibG.gain.value = 9; N.vib.connect(N.vibG); N.vib.start();
    ready = true;
  } catch (e) { ready = false; }
  return ready; }
const audible = () => ready && src === 'ac' && !muted && VOL.m * VOL.mu > .001 && !document.hidden;
function tone(dest, t, midi, dur, o) { if (!audible()) return; const c = AC, os = c.createOscillator(), g = c.createGain(), v = o.v, a = o.a || .004;
  if (PW[o.w]) os.setPeriodicWave(PW[o.w]); else os.type = o.w === 'tri' ? 'triangle' : o.w === 'saw' ? 'sawtooth' : o.w === 'sine' ? 'sine' : 'square';
  const f = mtof(midi); if (o.from != null) { os.frequency.setValueAtTime(mtof(midi + o.from), t); os.frequency.exponentialRampToValueAtTime(f, t + (o.slide || .05)); } else os.frequency.setValueAtTime(f, t);
  if (o.to != null) os.frequency.exponentialRampToValueAtTime(mtof(midi + o.to), t + dur);
  if (N.bend) N.bend.connect(os.detune); if (o.vib) N.vibG.connect(os.detune);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(v * (o.sus == null ? .55 : o.sus), t + a, o.dec || .09); g.gain.setTargetAtTime(.0001, t + dur, o.rel || .03);
  const end = t + dur + (o.rel || .03) * 6; os.connect(g); g.connect(dest); if (o.echo) g.connect(N.echo); os.start(t); os.stop(end); os.onended = () => { try { os.disconnect(); g.disconnect(); if (N.bend) N.bend.disconnect(os.detune); if (o.vib) N.vibG.disconnect(os.detune); } catch (e) { } }; }
function noise(dest, t, dur, type, freq, v, q) { if (!audible()) return; const c = AC, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q || .7; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * .6, dur + .05); s.onended = () => { try { s.disconnect(); f.disconnect(); g.disconnect(); } catch (e) { } }; }
const kick = (d, t, v) => tone(d, t, 33, .09, { w: 'sine', v: .085 * v, from: 26, slide: .07, sus: .5, rel: .025 });
const snare = (d, t, v) => { noise(d, t, .13, 'bandpass', 1900, .036 * v, .6); tone(d, t, 52, .05, { w: 'tri', v: .03 * v, from: 9, slide: .04 }); };
const hat = (d, t, v, open) => noise(d, t, open ? .16 : .035, 'highpass', 7200, .011 * v);
const crash = (d, t, v) => noise(d, t, 1.1, 'highpass', 4200, .03 * v);

// ---------------- playing a song ----------------
const deg = (sg, dg, tr) => sg.root + (tr || 0) + 12 * Math.floor((dg - 1) / 7) + MODES[sg.mode][mod(dg - 1, 7)];
function rng(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
// a fresh eight-bar solo for every pass, built from chord tones on the strong beats and steps in between
function solo(sg, seed) { const r = rng(seed), out = [], RH = ['x.xx.x.x', 'x..x..xx', 'xx.xx.x.', 'x.x.xxx.', 'x--x.xx.', '.xx.xx.x']; let p = 5; const a = RH[r() * 6 | 0], b = RH[r() * 6 | 0];
  for (let bar = 0; bar < 8; bar++) { const c = sg.ch[bar], rh = bar % 4 === 3 ? 'x---x...' : bar % 2 ? b : a; for (let i = 0; i < 8; i++) { const q = rh[i]; if (q !== 'x') { out.push(q === '-' ? '-' : '.'); continue; }
      if (i % 4 === 0) { const ct = [c, c + 2, c + 4, c + 7, c - 3, c - 5].filter(z => z > 0 && z < 13); ct.sort((m, n) => Math.abs(m - p) - Math.abs(n - p)); p = ct[r() < .7 ? 0 : Math.min(1, ct.length - 1)]; } else p += r() < .5 ? 1 : -1; if (r() < .12) p += r() < .5 ? 2 : -2; p = clampN(p, 1, 12); out.push(String(p)); } }
  return out; }
let deck = null, old = null, matchFor = null, matchSong = 'couch', bag = [], lobbySong = 'island', heat = 0, tr = 0, passes = 0;
function mkDeck(id, arr) { const d = { id, sg: SONGS[id], arr, s0: nextS, seed: (Math.random() * 1e9) | 0, solos: {}, g: null }; if (ready) { d.g = AC.createGain(); d.g.gain.value = 0; d.g.connect(N.bus); } return d; }
function deckOut(d) { if (!d.g && ready) { d.g = AC.createGain(); d.g.gain.value = 1; d.g.connect(N.bus); } return d.g; }
function fade(d, v, sec, t) { if (!d || !d.g || !ready) return; const g = d.g.gain, n = Math.max(AC.currentTime, t || 0); g.cancelScheduledValues(n); g.setTargetAtTime(v, n, sec / 3); }
function swap(id, arr, sec) { if (old && old.g) { const o = old; fade(o, 0, .1); setTimeout(() => { try { o.g.disconnect(); } catch (e) { } }, 600); } old = deck; if (old) { fade(old, 0, sec, src === 'ac' ? nextT : 0); old.until = nextS + 8; } deck = id ? mkDeck(id, arr) : null; if (deck) { setTempo(tempoFor(deck)); fade(deck, 1, id === 'lamb' || id === 'dishes' ? 1.2 : .25, src === 'ac' ? nextT : 0); } }
const tempoFor = d => d.sg.bpm * (d.arr === 'final' ? 1.1 : d.arr === 'crown' ? 1.36 : 1);
function step(d, s, t) { const sg = d.sg, st = s - d.s0, bar = Math.floor(st / 16), b8 = mod(bar, 8), i = mod(st, 16), pass = Math.floor(bar / 8), form = pass % 4, out = deckOut(d); if (!out || !audible()) return;
  const A = d.arr, ch = sg.ch[b8], x = (i % 2 ? sg.swing * d16 : 0), T = t + x, key = tr, soft = sg.soft && A !== 'crown', H = A === 'final' ? 1 : A === 'crown' ? .8 : A === 'bus' ? .3 : soft ? .3 : heat;
  // bass
  const bs = A === 'final' ? '1.1.1.1.1.1.1.8.' : A === 'bus' ? 'x.x.x.x.x.x.x.x.' : sg.bass, bt = bs[i];
  if (bt !== '.') { const r = deg(sg, ch, key), base = r - (r >= 60 ? 24 : 12), up = bt === '5' ? 7 : bt === '8' ? 12 : 0; tone(out, T, (A === 'bus' ? deg(sg, 1, key) - (sg.root >= 60 ? 24 : 12) : base) + up, d16 * (soft ? 2.4 : 1.3), { w: 'tri', v: soft ? .048 : .055, sus: .75 }); if (H > .55 && !soft) tone(out, T, base + up + 12, d16 * .7, { w: 'p25', v: .008 }); }
  // drums
  if (A === 'bus') { const k = clampN(st / 96, 0, 1); if (i % 4 === 0) kick(out, T, .5 + .4 * k); const div = k > .8 ? 1 : k > .5 ? 2 : 4; if (i % div === 0) noise(out, T, .05, 'bandpass', 1500 + 1600 * k, .008 + .022 * k); }
  else { const fill = b8 === 7 && i >= 12 && H > .3 && !soft;
    if (sg.k[i] === 'x' && (soft || H > .12 || i % 8 === 0)) kick(out, T, soft ? .5 : .75 + .25 * H);
    if (sg.s[i] === 'x' && (soft || H > .22)) snare(out, T, soft ? .28 : .55 + .4 * H); if (fill) snare(out, T, .35 + .12 * (i - 12));
    const hh = A === 'final' ? 'xxxxxxxxxxxxxxxo' : sg.h; if (hh[i] !== '.') hat(out, T, soft ? .5 : .5 + .5 * H, hh[i] === 'o');
    if (i === 0 && b8 === 0 && (st === 0 || H > .4) && !soft) crash(out, T, st === 0 ? 1 : .6); }
  const cd = [ch, ch + 2, ch + 4, sg.sev ? ch + 6 : ch + 7];
  // offbeat chord stabs for the relaxed songs
  if (sg.stab && sg.stab[i] === 'x') cd.slice(0, sg.sev ? 4 : 3).forEach((c, n) => tone(out, T + n * (sg.sev ? .012 : 0), deg(sg, c, key) + (deg(sg, c, key) < 60 ? 12 : 0), d16 * (sg.sev ? 7 : 1.6), { w: sg.sev ? 'tri' : 'p25', v: sg.sev ? .011 : .0065, sus: sg.sev ? .5 : .3, rel: sg.sev ? .15 : .03 }));
  // arpeggio: comes in with the action
  const arpOn = A === 'bus' || A === 'final' || (!soft && (H > .45 || form === 2)); if (arpOn && (H > .7 || A === 'bus' || i % 2 === 0)) { const c = cd[sg.arp[(H > .7 || A === 'bus' ? i : i >> 1) % sg.arp.length]]; const k = A === 'bus' ? clampN(st / 80, .15, 1) : 1; tone(out, T, deg(sg, A === 'bus' ? c - ch + 1 : c, key) + 12 + (A === 'bus' && st > 64 ? 12 : 0), d16 * .75, { w: sg.arpW, v: (.0075 + .004 * H) * k, sus: .3, echo: i % 4 === 0 }); }
  if (sg.box && i % 4 === 0) tone(out, T, deg(sg, cd[(i >> 2) % 3], key) + 12, d16 * 3, { w: 'sine', v: .014, sus: .2, dec: .25, rel: .2, echo: 1 });
  // melody, then a harmony pass, a brand new solo, and home again
  if (A !== 'bus' && i % 2 === 0) { const e = b8 * 8 + (i >> 1), src2 = !soft && form === 2 ? (d.solos[pass] || (d.solos[pass] = solo(sg, d.seed + pass))) : sg.mel, tk = src2[e];
    if (tk && tk !== '.' && tk !== '-') { let len = 1; while (e + len < 64 && src2[e + len] === '-') len++; const dg = +tk, m0 = deg(sg, dg, key) + (sg.up || (sg.root < 58 ? 12 : 0)), m = m0 + (form === 3 && b8 >= 6 && !soft && m0 <= 77 ? 12 : 0), dur = d16 * 2 * len * (soft ? .95 : .8), v = (soft ? (sg.lead === 'tri' || sg.lead === 'sine' ? .034 : .013) : .0165) * (A === 'match' ? .72 + .28 * Math.max(heat, .35) : 1);
      tone(out, T, m, dur, { w: sg.lead, v, sus: .6, vib: len > 1, echo: 1, dec: sg.box ? .3 : .12, rel: sg.box ? .25 : .04 });
      if ((form === 1 || form === 3 || A === 'final' || A === 'crown') && !sg.box) tone(out, T, deg(sg, dg - 2, key) + (sg.up || (sg.root < 58 ? 12 : 0)), dur * .9, { w: 'p12', v: v * .42, sus: .5 }); } }
}
function sting(name) { if (!audible()) return; const t0 = AC.currentTime + .04, sg = deck ? deck.sg : SONGS.couch, maj = { root: sg.root, mode: 'major' }, min = { root: sg.root, mode: 'harm' }, b = .17;
  if (name === 'win' || name === 'crown') { const q = name === 'crown' ? [[1, 1], [5, 1], [3, 1], [5, 1], [8, 2], [7, 1], [9, 1], [10, 2], [8, 1], [12, 5]] : [[1, 1], [3, 1], [5, 1], [8, 2], [7, 1], [8, 1], [10, 5]]; let t = t0;
    for (const [d, l] of q) { [0, -2, -4].forEach((o, n) => tone(N.bus, t, deg(maj, d + o, 0) + 12, b * l * .9, { w: n ? 'p12' : 'p25', v: n ? .011 : .024, sus: .7, vib: l > 2, echo: !n })); tone(N.bus, t, deg(maj, d > 7 ? 1 : 5, 0) - 12, b * l * .9, { w: 'tri', v: .06 }); kick(N.bus, t, .8); t += b * l; }
    crash(N.bus, t0, 1); crash(N.bus, t - b * 5, 1.2); for (let i = 0; i < 12; i++) tone(N.bus, t - b * 5 + i * .055, deg(maj, [1, 3, 5][i % 3] + 7 * Math.floor(i / 3), 0) + 12, .05, { w: 'p12', v: .009, echo: 1 }); }
  else if (name === 'close') { let t = t0; for (const [d, l] of [[3, 1], [5, 1], [6, 1], [5, 1], [3, 1], [4, 1], [5, 4]]) { tone(N.bus, t, deg(maj, d, 0) + 12, b * l * .95, { w: 'p25', v: .018, vib: l > 2, echo: 1 }); tone(N.bus, t, deg(maj, d - 2, 0), b * l * .9, { w: 'tri', v: .03 }); t += b * l; } }
  else { let t = t0; for (const [d, l] of [[5, 1.5], [4, 1.5], [3, 1.5], [2, 1], [1, 5]]) { tone(N.bus, t, deg(min, d, 0) + 12, b * l * .95, { w: 'p50', v: .017, vib: l > 2, to: l > 2 ? -3 : -.4, sus: .8 }); tone(N.bus, t, deg(min, d, 0) - 12, b * l * .9, { w: 'tri', v: .05, to: l > 2 ? -5 : null }); t += b * l; } kick(N.bus, t0, 1); } }

// ---------------- what should be playing ----------------
let show = false, showN = 0, endedFor = null, awayT = 0, lastT = 0, want = 'menu', wantT = 0, lastMode = '', wasPower = true, crownPlayed = false, storm = false, down = false;
function readMood(dt) { if (!run || mode === 'menu') return 'menu';
  if (mode === 'over') return run.crowned && run.king >= 100 ? 'crown' : 'menu'; if (run.power === false) return 'off';
  const away = run.afk || (run.steve && run.steve.x !== SPOT.couch); awayT = away ? awayT + dt : 0;
  if (run.phase === 'match' && M) { if (M.ended) return 'ended'; if (awayT > 5 && !M.fps) return 'house'; if (M.phase === 'bus' || M.phase === 'glide') return 'bus'; return brT() > M.T * .74 || (M.players && M.players <= 8) ? 'final' : 'match'; }
  if (awayT > 5) return isNight() ? 'night' : 'house'; return isNight() ? 'night' : 'lobby'; }
function chooseMatch() { if (matchFor === M) return; matchFor = M; if (!bag.length) { bag = MATCH_SONGS.slice().sort(() => Math.random() - .5); if (bag[bag.length - 1] === matchSong) bag.unshift(bag.pop()); } matchSong = bag.pop(); lobbySong = LOBBY_SONGS[(LOBBY_SONGS.indexOf(lobbySong) + 1) % LOBBY_SONGS.length]; }
function apply(m) { const was = MUSIC.mood; MUSIC.mood = m; tr = m === 'final' ? 2 : 0;
  if (m === 'off' || m === 'ended') swap(null, null, m === 'off' ? .5 : .12); else if (m === 'menu') swap('theme', 'menu', .8); else if (m === 'crown') swap('theme', 'crown', .3);
  else if (m === 'lobby') swap(lobbySong, 'lobby', .8); else if (m === 'house') swap('dishes', 'house', 1); else if (m === 'night') swap('lamb', 'night', 1);
  else { chooseMatch(); if (deck && deck.id === matchSong && m === 'final') { deck.arr = 'final'; setTempo(tempoFor(deck)); } else swap(matchSong, m, was === 'bus' ? .1 : .5); } }
function pump() { const now = tnow(); if (nextT < now - .12) { nextS = Math.floor(pos16(now)) + 1; nextT = timeOf(nextS); }
  const ahead = src === 'ac' ? .2 : .05; let guard = 0;
  while (nextT < now + ahead && guard++ < 64) { if (want !== MUSIC.mood && (nextS % 4 === 0 || !deck)) apply(want);
    if (deck) step(deck, nextS, nextT); if (old) { if (nextS < old.until) step(old, nextS, nextT); else { const o = old; old = null; setTimeout(() => { try { o.g && o.g.disconnect(); } catch (e) { } }, 1500); } }
    nextS++; nextT = timeOf(nextS); } }
function feel(dt) { let near = 0, eng = 0; storm = false; down = false; const inM = run && run.phase === 'match' && M && !M.ended && M.phase === 'play' && M.squad;
  if (inM) { const me = M.squad[0]; for (const e of M.enemies) if (!e.hidden && Math.hypot(e.x - me.x, e.y - me.y) < 110) near++; eng = ENG(); storm = !me.out && inStorm(me); down = !!me.down; }
  const tgt = inM ? clampN(.18 + near * .24 + eng * .45, 0, 1) : .3; heat += (tgt - heat) * Math.min(1, dt * (tgt > heat ? 2.2 : .5)); MUSIC.intensity = heat;
  if (!ready) return; const t = AC.currentTime, up = document.body.classList.contains('phoneUp'), call = !!(run && run.call && run.call.live), task = !!(run && run.task);
  if (++showN % 12 === 1) show = safe(() => getComputedStyle(document.getElementById('prize')).display !== 'none', false);
  const duck = (mode === 'pause' ? .35 : 1) * (call ? .4 : 1) * (show ? .15 : 1) * (task ? .8 : 1) * (awayT > 0 && MUSIC.mood !== 'house' && MUSIC.mood !== 'night' ? .55 : 1);
  N.out.gain.setTargetAtTime(muted || document.hidden ? 0 : VOL.m * VOL.mu * 1.15 * duck, t, .06);
  const cut = down ? 520 : awayT > 0 && MUSIC.mood !== 'house' && MUSIC.mood !== 'night' ? 750 : storm ? 1500 + Math.sin(t * 2.2) * 600 : up ? 2600 : mode === 'pause' ? 1200 : MUSIC.mood === 'bus' && deck ? clampN(900 + (nextS - deck.s0) * 70, 900, 9000) : 16000; N.lp.frequency.setTargetAtTime(cut, t, .12);
  if (N.bend) N.bend.offset.setTargetAtTime(MUSIC.mood === 'off' ? -2600 : down ? -120 : 0, t, MUSIC.mood === 'off' ? .22 : .08); }

// ---------------- public ----------------
const cur = () => deck ? deck.sg : SONGS[lobbySong];
const chordNow = () => { const sg = cur(), b = deck ? mod(Math.floor((pos16() - deck.s0) / 16), 8) : 0, c = sg.ch[b]; return [c, c + 2, c + 4, c + 7]; };
const toRange = (m, lo) => { while (m < lo) m += 12; while (m >= lo + 12) m -= 12; return m; };
const MUSIC = window.MUSIC = {
  mood: '', intensity: 0,
  step8: () => Math.floor(pos16() / 2), frac: () => { const p = pos16() / 2; return p - Math.floor(p); }, step16: () => Math.floor(pos16()), timeOf8: n => timeOf(n * 2),
  bpm: () => 60 / d16 / 4, song: () => deck ? deck.sg.n : '',
  // two octaves of the current key as a pentatonic set (always safe over the chords), from about 330 Hz up
  scale: () => { const sg = cur(), minor = MODES[sg.mode][2] === 3, pick = minor ? [1, 3, 4, 5, 7] : [1, 2, 3, 5, 6], r = toRange(sg.root + tr, 64) - sg.root - tr; return [...pick, ...pick.map(d => d + 7)].map(d => mtof(deg(sg, d, tr) + r)); },
  chord: () => { const sg = cur(); return chordNow().map(c => mtof(toRange(deg(sg, c, tr), 64) + (c > 7 ? 12 : 0))).sort((a, b) => a - b); },
  sting: n => safe(() => sting(n)),
  tune(f) { if (!(f >= 300) || !deck || !audible()) return f; const sg = deck.sg, m = 69 + 12 * Math.log2(f / 440), r = Math.round(m); for (const o of [0, -1, 1]) if (MODES[sg.mode].includes(mod(r + o - sg.root - tr, 12))) return mtof(r + o); return f; },
  // a musical "pew": a shot that lands on a note. when = audio time (optional), pan -1..1
  pew(f, v = .02, when, pan = 0) { if (!ready || src !== 'ac' || muted || VOL.m * VOL.fx <= .001) return; try { const c = AC, t = Math.max(c.currentTime, when || 0), o = c.createOscillator(), g = c.createGain(); o.setPeriodicWave(PW.p25); o.frequency.setValueAtTime(f * 3, t); o.frequency.exponentialRampToValueAtTime(f, t + .035); const a = Math.max(.0002, v * VOL.m * VOL.fx * 1.4); g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(.0001, t + .07, .035); o.connect(g); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clampN(pan, -1, 1); g.connect(p); p.connect(c.destination); } else g.connect(c.destination); o.start(t); o.stop(t + .3); } catch (e) { } },
  update() { try { const n = performance.now() / 1000, dt = clampN(n - lastT, 0, .25); if (n - lastT < .008) return; lastT = n; syncSource(); build();
      if (document.hidden) { if (ready) N.out.gain.setTargetAtTime(0, AC.currentTime, .05); return; }
      const m = readMood(dt); if (mode === 'pause') { /* hold the current song under the menu */ } else want = m;
      if (run && M && M.ended && endedFor !== M) { endedFor = M; if (!M.power) { apply('ended'); want = 'ended'; sting(M.win ? 'win' : M.place <= 5 ? 'close' : 'lose'); } }
      if (m === 'crown' && !crownPlayed) { crownPlayed = true; sting('crown'); } if (m !== 'crown') crownPlayed = false;
      feel(dt); pump(); } catch (e) { if (!MUSIC._warned) { MUSIC._warned = 1; console.warn('music', e); } } }
};
setInterval(() => MUSIC.update(), 40);
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => { gesture = true; try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume().catch(() => { }); } catch (e) { } }, { capture: true, passive: true });

// ---------------- hooks into the game ----------------
// the old two-line sequencer goes through note(): silence it so two tracks never play together
if (typeof note === 'function') window.note = function () { };
if (typeof beep === 'function') { const ob = beep; window.beep = function (f, d, type, v) { return ob(f === undefined ? f : MUSIC.tune(f), d, type, v); }; }
// prize and level-up jingles follow the song's key
if (typeof jingle === 'function') { const oj = jingle; window.jingle = function (l) { try { const s = MUSIC.scale(); if (!s || s.length < 8) return oj(l); const q = l >= 3 ? [0, 2, 3, 5, 7] : l >= 2 ? [2, 3, 5, 7] : [3, 5]; q.forEach((i, n) => setTimeout(() => beep(s[i], .09, 'triangle', .045), n * 75)); } catch (e) { return oj(l); } }; }
// clueless players who shoot on the beat now play along: the song's eighth notes, the song's chord
const RIFFS = [[0, 1, 2, 1], [2, 1, 0, 1], [0, 2, 3, 2], [3, 2, 1, 0], [0, 0, 2, 3], [1, 2, 3, 1]];
if (typeof noobTick === 'function') { const on = noobTick; window.noobTick = function (e, near, dt) { if (!e.beat) return on.apply(this, arguments);
    e.lastStep = Math.floor(M.t / .25); const r = on.apply(this, arguments);                       // keeps the goofy moves, skips the old off-beat shots
    try { const s = MUSIC.step8(), g = e.goof; if (s !== e.mStep) { e.mStep = s; const me = M.squad[0], pat = e.beat, play = g === 'air' || g === 'spin' || g === 'jump', d = Math.hypot(e.x - me.x, e.y - me.y);
        if (play && pat[mod(s, pat.length)] === 'x') M.fx.push({ t: 'shot', x1: e.x, y1: e.y, x2: e.x + (Math.random() * 12 - 6), y2: e.y - 40, life: .1, c: '#ffe08a' });
        if (play && d < 170 && pat[mod(s + 1, pat.length)] === 'x') { const rf = RIFFS[mod(e.note || 0, RIFFS.length)], c = MUSIC.chord(); MUSIC.pew(c[rf[mod(s + 1, 4)]] * ((e.note || 0) % 2 ? 2 : 1), .021 * (1 - d / 230), timeOf(2 * (s + 1)), (e.x - me.x) / 130); } } } catch (err) { }
    return r; }; }
})();
