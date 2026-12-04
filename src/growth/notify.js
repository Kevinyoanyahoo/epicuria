import { g, setG } from './store.js';
import { toast } from './ui.js';
import { dayKey, isNight } from './clock.js';

// Notifications : deux par jour au maximum, jamais entre 22 h et 8 h.
// Sur acceptation, la notification système est utilisée ; sinon un message discret.
const MAX_PER_DAY = 2;

export function permission() {
  try {
    return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
  } catch (e) {
    return 'unsupported';
  }
}

export async function ask() {
  if (permission() !== 'default') return permission();
  try {
    return await Notification.requestPermission();
  } catch (e) {
    return 'denied';
  }
}

function countToday() {
  const n = g().notif || {};
  return n.day === dayKey() ? Number(n.n) || 0 : 0;
}

export function notify(title, body, opts) {
  if (isNight()) return false;
  if (countToday() >= MAX_PER_DAY) return false;
  setG({ notif: { day: dayKey(), n: countToday() + 1 } });
  const quiet = opts && opts.quiet;
  if (permission() === 'granted') {
    try {
      new Notification(title, { body, icon: '/icon.svg', badge: '/icon.svg' });
      return true;
    } catch (e) {}
  }
  if (!quiet) toast(`${title} · ${body}`);
  return true;
}

export function left() {
  return Math.max(0, MAX_PER_DAY - countToday());
}