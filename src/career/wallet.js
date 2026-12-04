import { S, save } from './state.js';

// Portefeuille de crédits : lit et modifie S.cr, la monnaie du jeu.
export function cr() {
  const s = S();
  return s ? Math.max(0, Math.round(s.cr || 0)) : 0;
}

export function canPay(n) {
  return cr() >= Math.max(0, Math.round(n || 0));
}

export function spend(n) {
  const s = S();
  const v = Math.max(0, Math.round(n || 0));
  if (!s || cr() < v) return false;
  s.cr = cr() - v;
  save();
  return true;
}

export function earn(n) {
  const s = S();
  if (!s) return 0;
  const v = Math.max(0, Math.round(n || 0));
  s.cr = cr() + v;
  save();
  return v;
}

export function fmt(n) {
  return String(Math.max(0, Math.round(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}