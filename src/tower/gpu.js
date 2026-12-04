import * as THREE from 'three';

// Affichage 3D : détection, création tolérante du moteur, et message lisible
// quand l'appareil ne peut pas ouvrir de contexte WebGL (fini l'écran noir).

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) {
    return false;
  }
}

// Deux tentatives : réglages hauts puis réglages sûrs (sans antialias, carte
// graphique par défaut). Beaucoup de téléphones refusent la première.
export function createRenderer(canvas, quality) {
  const tries = [
    { antialias: !!(quality && quality.antialias), powerPreference: 'high-performance' },
    { antialias: false, powerPreference: 'default' },
  ];
  let last = null;
  for (let i = 0; i < tries.length; i++) {
    try {
      const renderer = new THREE.WebGLRenderer(Object.assign({ canvas }, tries[i]));
      return { renderer, fallback: i > 0 };
    } catch (e) {
      last = e;
    }
  }
  throw last || new Error('WebGL indisponible');
}

// Perte de contexte : on autorise le navigateur à restaurer, et on prévient le jeu.
export function guardContext(canvas, onLost) {
  const lost = (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (typeof onLost === 'function') onLost();
  };
  canvas.addEventListener('webglcontextlost', lost, false);
  return () => canvas.removeEventListener('webglcontextlost', lost, false);
}

const CSS = `
#epFatal{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;padding:22px;
  background:radial-gradient(ellipse at 50% 35%,#241a35 0%,#120d1d 62%,#0b0713 100%);
  font-family:var(--ep-font,'Outfit',sans-serif);color:#f4efe4;text-align:center}
#epFatal .box{max-width:420px;display:flex;flex-direction:column;gap:10px;align-items:center}
#epFatal b{font-size:19px;color:#f9e6ba}
#epFatal p{margin:0;font-size:14px;line-height:1.55;color:#b6a8c4}
#epFatal button{margin-top:8px;padding:12px 24px;border-radius:12px;border:0;
  background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer}
`;

export function showFatal({ title, text, action, onAction }) {
  if (!document.getElementById('epFatalStyles')) {
    const s = document.createElement('style');
    s.id = 'epFatalStyles';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  const old = document.getElementById('epFatal');
  if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'epFatal';
  el.innerHTML = `<div class="box"><b></b><p></p><button type="button"></button></div>`;
  el.querySelector('b').textContent = String(title || 'Le jeu n’a pas pu démarrer');
  el.querySelector('p').textContent = String(text || '');
  const btn = el.querySelector('button');
  btn.textContent = String(action || 'Réessayer');
  btn.onclick = () => {
    if (typeof onAction === 'function') onAction();
  };
  document.body.appendChild(el);
  return el;
}

export function clearFatal() {
  const el = document.getElementById('epFatal');
  if (el) el.remove();
}