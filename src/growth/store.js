// État local du programme de croissance : langue, code de parrainage, préférences.
const KEY = 'epicuria.growth';

export function g() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch (e) {
    return {};
  }
}

export function setG(patch) {
  const v = Object.assign(g(), patch);
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch (e) {}
  return v;
}

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase();
}

// Code de parrainage propre à l'appareil, stable d'une visite à l'autre.
export function deviceCode() {
  const st = g();
  if (st.code) return st.code;
  let id = '';
  try {
    id = localStorage.getItem('epicuria.device') || '';
  } catch (e) {}
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    try {
      localStorage.setItem('epicuria.device', id);
    } catch (e) {}
  }
  const code = 'EP' + hash(id).slice(0, 5);
  setG({ code });
  return code;
}

export function lang() {
  return g().lang === 'en' ? 'en' : 'fr';
}

export function setLang(v) {
  setG({ lang: v === 'en' ? 'en' : 'fr' });
}

export const t = (fr, en) => (lang() === 'en' ? en : fr);