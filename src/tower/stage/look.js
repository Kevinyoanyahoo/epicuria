// Apparence du jeu classique (indices) -> couleurs hexadécimales attendues par createAvatar.
const pick = (arr, i, fallback) => {
  if (!Array.isArray(arr) || !arr.length) return fallback;
  const n = Math.max(0, Math.min(arr.length - 1, Math.round(Number(i) || 0)));
  return arr[n] || fallback;
};

export function lookFrom(l) {
  const hx = window.HXLOOK || {};
  const src = l && typeof l === 'object' ? l : {};
  const skirt = src.bottom === 'skirt';
  const skin = pick(hx.SKINS, src.skin, '#c98c5c');
  return {
    skin,
    hair: pick(hx.HAIRCOLS, src.hc, '#1c1410'),
    outfit: pick(hx.OUTFITS, src.outfit, '#2a5bd7'),
    pants: skirt ? skin : '#2a3046',
    skirt,
    female: src.gender === 'f',
  };
}