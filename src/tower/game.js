// Passerelle vers le jeu existant (scope global du index.html classique).
// `S` est déclaré avec `let` : il n'est pas sur window, on le lit donc par eval indirect.
export function state() {
  // `S` est réassigné par le jeu (restauration de sauvegarde) : on relit toujours la liaison vivante.
  try {
    const live = (0, eval)('S');
    if (live) return live;
  } catch (e) {}
  return window.S || null;
}

export function level() {
  try {
    return typeof window.myLv === 'function' ? window.myLv() : 1;
  } catch (e) {
    return 1;
  }
}

export function credits() {
  const s = state();
  return s ? Math.max(0, Math.round(s.cr || 0)) : 0;
}

export function playerName() {
  const s = state();
  return String((s && s.name) || 'Joueur').slice(0, 18);
}

export function city() {
  const s = state();
  const map = {
    COD: 'kinshasa', COG: 'brazzaville', NGA: 'lagos', KEN: 'nairobi', RWA: 'kigali',
    CIV: 'abidjan', SEN: 'dakar', GHA: 'accra', EGY: 'le-caire', MAR: 'casablanca',
    ZAF: 'johannesburg', TZA: 'dar-es-salaam', ETH: 'addis-abeba', CMR: 'douala',
    BEN: 'cotonou', TGO: 'lome', MLI: 'bamako', BFA: 'ouagadougou', NER: 'niamey',
    TCD: 'ndjamena', GAB: 'libreville', AGO: 'luanda', MOZ: 'maputo', ZMB: 'lusaka',
    UGA: 'kampala', TUN: 'tunis', DZA: 'alger', GIN: 'conakry', MDG: 'antananarivo',
  };
  return (s && map[s.pays]) || 'kinshasa';
}

export function save() {
  try {
    if (typeof window.save === 'function') window.save();
  } catch (e) {}
}

export function toast(text) {
  try {
    if (typeof window.toast2 === 'function') window.toast2(text);
  } catch (e) {}
}

export function openPanel(name, ...args) {
  const fn = window[name];
  if (typeof fn !== 'function') return false;
  try {
    fn(...args);
    return true;
  } catch (e) {
    return false;
  }
}

// Couleurs de l'avatar joueur, tirées du catalogue du jeu (window.HXLOOK).
export function look() {
  const s = state() || {};
  const l = s.look || {};
  const hx = window.HXLOOK || {};
  const pick = (arr, i, fallback) => {
    if (!Array.isArray(arr) || !arr.length) return fallback;
    const n = Math.max(0, Math.min(arr.length - 1, Math.round(i) || 0));
    return arr[n] || fallback;
  };
  return {
    skin: pick(hx.SKINS, l.skin, '#c98c5c'),
    hair: pick(hx.HAIRCOLS, l.hc, '#1c1410'),
    outfit: pick(hx.OUTFITS, l.outfit, '#2a5bd7'),
    female: l.gender === 'f',
  };
}