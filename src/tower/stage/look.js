// Apparence du jeu classique (indices) -> description lue par createAvatar.
const STYLE_KEYS = ['short', 'afro', 'long', 'bun', 'locks', 'bald', 'bob', 'braids', 'wrap', 'fade', 'ponytail'];
const TOP_KEYS = ['suit', 'blazer', 'shirt', 'turtleneck', 'dress', 'evening', 'blouse', 'boubou', 'polo', 'trench', 'vest', 'smoking'];
const MODEL_KEYS = ['suit', 'worker', 'casual2', 'hoodie', 'suit1', 'formal', 'casual', 'worker1'];
const DRESSES = ['dress', 'evening'];

const pick = (arr, i, fallback) => {
  if (!Array.isArray(arr) || !arr.length) return fallback;
  const n = Math.max(0, Math.min(arr.length - 1, Math.round(Number(i) || 0)));
  return arr[n] || fallback;
};

function shade(hex, p) {
  const n = parseInt(String(hex).slice(1), 16);
  if (Number.isNaN(n)) return hex;
  const f = (v) => Math.max(0, Math.min(255, Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p)));
  const r = f(n >> 16);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

export function lookFrom(l) {
  const hx = window.HXLOOK || {};
  const src = l && typeof l === 'object' ? l : {};
  const female = src.gender === 'f';
  const outfit = pick(hx.OUTFITS, src.outfit, '#2a5bd7');
  const light = (Array.isArray(hx.OUTFITS) && hx.OUTFITS[7]) || '#e8e2d4';
  const outfit2 = src.c2 == null ? light : pick(hx.OUTFITS, src.c2, light);
  const style = STYLE_KEYS[Math.max(0, Math.min(STYLE_KEYS.length - 1, Math.round(Number(src.hs) || 0)))] || 'short';
  const top = TOP_KEYS[Math.max(0, Math.min(TOP_KEYS.length - 1, Math.round(Number(src.garm) || 0)))] || 'suit';
  const skirt = src.bottom === 'skirt' || DRESSES.indexOf(top) >= 0;
  const skin = pick(hx.SKINS, src.skin, '#c98c5c');
  const accs = Array.isArray(src.accs) ? src.accs.slice(0, 8).map(String) : [];
  if (src.acc && src.acc !== 'none' && accs.indexOf(src.acc) < 0) accs.push(String(src.acc));
  return {
    skin,
    hair: pick(hx.HAIRCOLS, src.hc, '#1c1410'),
    outfit,
    outfit2,
    pants: skirt ? skin : shade(outfit2, -0.28),
    skirt,
    female,
    model: MODEL_KEYS[Math.max(0, Math.min(MODEL_KEYS.length - 1, Math.round(Number(src.model) || 0)))],
    style,
    hairShape: String(src.lh || 'auto'),
    faceSrc: String(src.faceSrc || 'auto'),
    top,
    shoes: Math.max(0, Math.min(2, Math.round(Number(src.shoes) || 0))),
    face: Math.max(0, Math.min(2, Math.round(Number(src.face) || 0))),
    eyes: Math.max(0, Math.min(2, Math.round(Number(src.eyes) || 0))),
    brows: Math.max(0, Math.min(2, Math.round(Number(src.brows) || 0))),
    facial: female ? 'none' : String(src.facial || 'none'),
    freckles: !!src.freckles,
    accs,
  };
}