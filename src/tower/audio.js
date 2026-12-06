// Ambiance afro-house douce et sons d'interface, entièrement synthétisés.
let ctx = null;
let master = null;
let musicGain = null;
let muted = false;
let timer = null;
let step = 0;
let nextTime = 0;
const listeners = new Set();

const KEY = 'epicuria.sound';

try {
  muted = localStorage.getItem(KEY) === 'off';
} catch (e) {
  muted = false;
}

function ac() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.34;
      musicGain.connect(master);
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type, gain, target) {
  const a = ctx;
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g);
  g.connect(target || master);
  o.start(at);
  o.stop(at + dur + 0.05);
}

function noise(at, dur, gain, hp) {
  const a = ctx;
  if (!a) return;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp || 4200;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(at);
}

/* ---------- sons d'interface ---------- */
export function uiClick() {
  if (!ac() || muted) return;
  tone(520, ctx.currentTime, 0.09, 'triangle', 0.06);
}

export function validate() {
  if (!ac() || muted) return;
  const t = ctx.currentTime;
  [660, 880, 1100].forEach((f, i) => tone(f, t + i * 0.07, 0.22, 'sine', 0.09));
}

export function levelUp() {
  if (!ac() || muted) return;
  const t = ctx.currentTime;
  [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.1, 0.34, 'triangle', 0.1));
}

export function elevator(open = true) {
  if (!ac() || muted) return;
  const t = ctx.currentTime;
  tone(open ? 880 : 620, t, 0.3, 'sine', 0.09);
  tone(open ? 1320 : 480, t + 0.11, 0.32, 'sine', 0.07);
}

/* ---------- musique ---------- */
// Ambiance feutrée : nappe harmonique posée, basse ronde et cloches espacées.
// Rien n'est mécanique : chaque note est légèrement décalée et nuancée.
const BPM = 84;
const PROG = [
  { root: 110.0, notes: [220.0, 261.6, 329.6, 392.0] }, // Am7
  { root: 87.3, notes: [174.6, 220.0, 261.6, 329.6] }, // Fmaj7
  { root: 130.8, notes: [261.6, 329.6, 392.0, 493.9] }, // Cmaj7
  { root: 98.0, notes: [196.0, 246.9, 293.7, 349.2] }, // G7
];
const BELLS = [523.3, 587.3, 659.3, 784.0, 880.0, 1046.5];
const CHORD_STEPS = 16;

let space = null;
let seed = 20261206;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// Un peu d'espace : léger écho pour les cloches, jamais pour la nappe.
function spaceNode() {
  if (space || !ctx || !musicGain) return space;
  const delay = ctx.createDelay(1.5);
  delay.delayTime.value = 0.38;
  const fb = ctx.createGain();
  fb.gain.value = 0.24;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2000;
  const wet = ctx.createGain();
  wet.gain.value = 0.45;
  delay.connect(lp);
  lp.connect(fb);
  fb.connect(delay);
  lp.connect(wet);
  wet.connect(musicGain);
  space = delay;
  return space;
}

function padNote(freq, at, dur, gain) {
  [0, 5].forEach((detune, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    o.type = i ? 'triangle' : 'sine';
    o.frequency.value = freq;
    o.detune.value = detune;
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 1.2);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(lp);
    lp.connect(g);
    g.connect(musicGain);
    o.start(at);
    o.stop(at + dur + 0.1);
  });
}

function bassNote(freq, at, dur, gain) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  o.type = 'sine';
  o.frequency.value = freq;
  lp.type = 'lowpass';
  lp.frequency.value = 340;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.09);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(lp);
  lp.connect(g);
  g.connect(musicGain);
  o.start(at);
  o.stop(at + dur + 0.05);
}

function bellNote(freq, at, gain) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 1.6);
  o.connect(g);
  g.connect(musicGain);
  const s = spaceNode();
  if (s) g.connect(s);
  o.start(at);
  o.stop(at + 1.7);
}

// Souffle très doux à la place des percussions sèches.
function brush(at, gain, hp) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.08));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.7;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f);
  f.connect(g);
  g.connect(musicGain);
  src.start(at);
}

function schedule() {
  if (!ctx || !musicGain) return;
  const beat = 60 / BPM / 2; // une croche
  while (nextTime < ctx.currentTime + 0.9) {
    const bar = Math.floor(step / CHORD_STEPS) % PROG.length;
    const chord = PROG[bar];
    const pos = step % CHORD_STEPS;
    if (pos === 0) {
      chord.notes.forEach((f, i) => padNote(f, nextTime, beat * CHORD_STEPS * 1.02, 0.03 - i * 0.004));
      bassNote(chord.root, nextTime + 0.01, beat * 7, 0.2);
    }
    if (pos === 8) bassNote(chord.root * 1.5, nextTime + 0.01, beat * 5, 0.12);
    if (pos === 0 || pos === 8) brush(nextTime, 0.012, 6800);
    if (pos === 5 || pos === 11) brush(nextTime + 0.01, 0.007, 8000);
    // Cloches : quelques notes de la gamme, jamais au même endroit deux fois.
    if ((pos === 3 || pos === 6 || pos === 10 || pos === 14) && rand() < 0.45) {
      bellNote(BELLS[Math.floor(rand() * BELLS.length)], nextTime + rand() * 0.02, 0.03 + rand() * 0.015);
    }
    nextTime += beat;
    step += 1;
  }
}

export function startMusic() {
  if (!ac() || muted || timer) return;
  nextTime = ctx.currentTime + 0.15;
  step = 0;
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setTargetAtTime(0.34, ctx.currentTime, 0.5);
  schedule();
  timer = setInterval(schedule, 400);
}

export function stopMusic() {
  if (timer) clearInterval(timer);
  timer = null;
  if (musicGain && ctx) musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
}

/* ---------- ambiance de ville (quartier des affaires) ---------- */
let cityTimer = null;
let cityLoop = null;

function cityBed(a) {
  const len = Math.floor(a.sampleRate * 2);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  let v = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    v = (v + 0.02 * w) / 1.02;
    d[i] = v * 3.4;
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 560;
  const g = a.createGain();
  g.gain.value = 0.0001;
  src.connect(lp);
  lp.connect(g);
  g.connect(master);
  src.start();
  g.gain.setTargetAtTime(0.15, a.currentTime, 1.4);
  return { src, g };
}

function horn() {
  if (!ctx || muted) return;
  const t = ctx.currentTime + Math.random() * 0.25;
  const f = 250 + Math.random() * 150;
  tone(f, t, 0.16, 'sawtooth', 0.03);
  tone(f * 1.24, t + 0.15, 0.2, 'sawtooth', 0.024);
}

export function startCity() {
  if (!ac() || muted || cityTimer) return;
  if (!cityLoop) cityLoop = cityBed(ctx);
  cityTimer = setInterval(() => {
    if (Math.random() < 0.55) horn();
  }, 3200);
}

export function stopCity() {
  if (cityTimer) clearInterval(cityTimer);
  cityTimer = null;
  if (cityLoop && ctx) {
    const loop = cityLoop;
    cityLoop = null;
    loop.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
    setTimeout(() => {
      try {
        loop.src.stop();
      } catch (e) {}
    }, 900);
  }
}

// Baisse la musique à l'entrée des tours, la remonte sur l'esplanade.
export function setMusicLevel(v) {
  if (!musicGain || !ctx) return;
  musicGain.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), ctx.currentTime, 0.5);
}

export function isMuted() {
  return muted;
}

export function setMuted(next) {
  muted = !!next;
  try {
    localStorage.setItem(KEY, muted ? 'off' : 'on');
  } catch (e) {}
  if (master && ctx) master.gain.value = muted ? 0 : 0.9;
  if (muted) stopMusic();
  else startMusic();
  listeners.forEach((fn) => {
    try {
      fn(muted);
    } catch (e) {}
  });
  return muted;
}

export function toggleMute() {
  return setMuted(!muted);
}

export function onMuteChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/* ---------- déblocage du son sur téléphone ---------- */
// Un navigateur mobile ne libère le son qu'après un premier geste : on reprend
// le contexte à ce moment-là, sinon la musique reste muette malgré le bouton.
function unlock() {
  const a = ac();
  if (!a) return;
  if (a.state === 'suspended') a.resume().catch(() => {});
  // L'ambiance ne démarre qu'une fois la tour ouverte, jamais sur l'accueil.
  if (window.__twTower && !muted && !timer) startMusic();
}

if (typeof window !== 'undefined') {
  ['pointerdown', 'touchstart', 'keydown'].forEach((t) => window.addEventListener(t, unlock, { passive: true }));
  // Le bouton son du jeu pilote aussi l'ambiance de la tour.
  window.__epMusic = { isMuted, setMuted };
}