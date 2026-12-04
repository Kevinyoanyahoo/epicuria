import { g, setG } from './store.js';

// Repères de temps partagés par la fidélisation : jour, semaine, nuit, comptes à rebours.
export const DAY = 86400000;

export function dayKey(d) {
  const x = d ? new Date(d) : new Date();
  return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  if (!a || !b) return 0;
  return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / DAY);
}

export function hourNow() {
  return new Date().getHours();
}

// Aucune notification entre 22 h et 8 h.
export function isNight() {
  const h = hourNow();
  return h >= 22 || h < 8;
}

export function weekKey(d) {
  const x = d ? new Date(d) : new Date();
  const t = new Date(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const w = Math.ceil(((t - y0) / DAY + 1) / 7);
  return t.getUTCFullYear() + '-W' + String(w).padStart(2, '0');
}

export function weekNumber() {
  return Number(weekKey().slice(6)) || 1;
}

export function nextWeekday(target) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let diff = (target - d.getDay() + 7) % 7;
  if (diff === 0) diff = 7;
  d.setDate(d.getDate() + diff);
  return d;
}

export function inDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

export function fmtLeft(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return m + ' min';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' h ' + String(m % 60).padStart(2, '0');
  return Math.floor(h / 24) + ' j ' + (h % 24) + ' h';
}

export function since(ts) {
  return fmtLeft(Date.now() - (Number(ts) || Date.now()));
}

export function stampSeen() {
  setG({ lastSeen: Date.now() });
}

export function lastSeen() {
  return Number(g().lastSeen) || 0;
}