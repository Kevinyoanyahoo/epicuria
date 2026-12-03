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
const CHORDS = [
  [174.6, 220, 261.6],
  [196, 246.9, 293.7],
  [146.8, 185, 220],
  [164.8, 207.7, 246.9],
];

function schedule() {
  if (!ctx || !musicGain) return;
  const beat = 60 / 104 / 2;
  while (nextTime < ctx.currentTime + 0.7) {
    const bar = Math.floor(step / 8) % CHORDS.length;
    const chord = CHORDS[bar];
    if (step % 4 === 0) tone(58, nextTime, 0.34, 'sine', 0.5, musicGain);
    if (step % 8 === 4) tone(88, nextTime, 0.2, 'sine', 0.22, musicGain);
    if (step % 2 === 1) noise(nextTime, 0.05, 0.035, 6200);
    if (step % 8 === 0) {
      chord.forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        o.type = 'sawtooth';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, nextTime);
        g.gain.exponentialRampToValueAtTime(0.05 - i * 0.008, nextTime + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, nextTime + beat * 7);
        o.connect(lp);
        lp.connect(g);
        g.connect(musicGain);
        o.start(nextTime);
        o.stop(nextTime + beat * 7 + 0.1);
      });
    }
    if (step % 8 === 3 || step % 8 === 6) {
      const f = chord[(step + bar) % chord.length] * 2;
      tone(f, nextTime, 0.3, 'triangle', 0.045, musicGain);
    }
    nextTime += beat;
    step += 1;
  }
}

export function startMusic() {
  if (!ac() || muted || timer) return;
  nextTime = ctx.currentTime + 0.1;
  step = 0;
  schedule();
  timer = setInterval(schedule, 400);
}

export function stopMusic() {
  if (timer) clearInterval(timer);
  timer = null;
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