import { g, setG } from './store.js';

// Relevé de banque : les mouvements de crédits utiles au joueur, sans historique
// complet. Les écritures restent locales et limitées à quarante lignes.
export function add(label, amount) {
  const n = Math.round(Number(amount) || 0);
  if (!n) return;
  const list = g().ledger || [];
  list.unshift({ t: Date.now(), l: String(label).slice(0, 40), a: n });
  setG({ ledger: list.slice(0, 40) });
}

// Compare le solde courant au dernier relevé et enregistre l'écart.
export function snapshot(label) {
  const s = (() => {
    try {
      const live = (0, eval)('S');
      if (live) return live;
    } catch (e) {}
    return window.S || null;
  })();
  if (!s) return 0;
  const now = Math.round(Number(s.cr) || 0);
  const prev = g().lastCr;
  setG({ lastCr: now });
  if (typeof prev !== 'number') return 0;
  const d = now - prev;
  if (Math.abs(d) >= 5) add(label, d);
  return d;
}

export function entries() {
  return g().ledger || [];
}

export function balance() {
  try {
    const live = (0, eval)('S');
    if (live) return Math.round(Number(live.cr) || 0);
  } catch (e) {}
  return 0;
}