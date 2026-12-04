import * as THREE from 'three';

// Logos d'entreprise dessinés au canvas : aucun fichier image, le même dessin
// sert dans l'interface, sur la façade de la tour et dans le hall.
export const LOGO_IDS = ['bolt', 'leaf', 'hex', 'star', 'wave', 'orbit', 'tower', 'diamond'];

const NAMES = {
  bolt: 'Éclair',
  leaf: 'Feuille',
  hex: 'Ruche',
  star: 'Étoile',
  wave: 'Vague',
  orbit: 'Orbite',
  tower: 'Tour',
  diamond: 'Diamant',
};

export const logoName = (id) => NAMES[id] || NAMES.hex;

function glyph(g, id, s, color) {
  const c = s / 2;
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineWidth = s * 0.07;
  g.lineJoin = 'round';
  if (id === 'bolt') {
    g.beginPath();
    g.moveTo(c + s * 0.1, s * 0.16);
    g.lineTo(c - s * 0.16, c + s * 0.04);
    g.lineTo(c + s * 0.02, c + s * 0.04);
    g.lineTo(c - s * 0.1, s * 0.84);
    g.lineTo(c + s * 0.18, c - s * 0.02);
    g.lineTo(c - s * 0.02, c - s * 0.02);
    g.closePath();
    g.fill();
  } else if (id === 'leaf') {
    g.beginPath();
    g.moveTo(c, s * 0.14);
    g.bezierCurveTo(s * 0.86, s * 0.3, s * 0.8, s * 0.74, c, s * 0.86);
    g.bezierCurveTo(s * 0.2, s * 0.74, s * 0.14, s * 0.3, c, s * 0.14);
    g.fill();
    g.strokeStyle = 'rgba(12,9,20,.55)';
    g.lineWidth = s * 0.035;
    g.beginPath();
    g.moveTo(c, s * 0.24);
    g.lineTo(c, s * 0.82);
    g.stroke();
  } else if (id === 'hex') {
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const x = c + Math.cos(a) * s * 0.34;
      const y = c + Math.sin(a) * s * 0.34;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.stroke();
    g.beginPath();
    g.arc(c, c, s * 0.13, 0, Math.PI * 2);
    g.fill();
  } else if (id === 'star') {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.16 : s * 0.36;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const x = c + Math.cos(a) * r;
      const y = c + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  } else if (id === 'wave') {
    g.beginPath();
    g.moveTo(s * 0.14, s * 0.62);
    g.bezierCurveTo(s * 0.3, s * 0.3, s * 0.42, s * 0.9, s * 0.56, s * 0.58);
    g.bezierCurveTo(s * 0.68, s * 0.3, s * 0.8, s * 0.76, s * 0.88, s * 0.5);
    g.stroke();
    g.beginPath();
    g.moveTo(s * 0.14, s * 0.78);
    g.bezierCurveTo(s * 0.3, s * 0.5, s * 0.42, s * 0.98, s * 0.56, s * 0.72);
    g.bezierCurveTo(s * 0.68, s * 0.5, s * 0.8, s * 0.9, s * 0.88, s * 0.66);
    g.globalAlpha = 0.55;
    g.stroke();
    g.globalAlpha = 1;
  } else if (id === 'orbit') {
    g.lineWidth = s * 0.06;
    g.beginPath();
    g.ellipse(c, c, s * 0.36, s * 0.16, Math.PI / 5, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(c, c, s * 0.11, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(c + s * 0.28, c - s * 0.16, s * 0.055, 0, Math.PI * 2);
    g.fill();
  } else if (id === 'tower') {
    g.beginPath();
    g.moveTo(c - s * 0.2, s * 0.84);
    g.lineTo(c - s * 0.14, s * 0.22);
    g.lineTo(c, s * 0.12);
    g.lineTo(c + s * 0.14, s * 0.22);
    g.lineTo(c + s * 0.2, s * 0.84);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(12,9,20,.5)';
    for (let i = 0; i < 4; i++) g.fillRect(c - s * 0.08, s * (0.36 + i * 0.12), s * 0.16, s * 0.05);
  } else {
    g.beginPath();
    g.moveTo(c, s * 0.14);
    g.lineTo(s * 0.84, c);
    g.lineTo(c, s * 0.86);
    g.lineTo(s * 0.16, c);
    g.closePath();
    g.fill();
  }
}

export function logoCanvas(id, color, size = 128, bg = '#140f20') {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const r = size * 0.24;
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(r, 0);
  g.arcTo(size, 0, size, size, r);
  g.arcTo(size, size, 0, size, r);
  g.arcTo(0, size, 0, 0, r);
  g.arcTo(0, 0, size, 0, r);
  g.closePath();
  g.fill();
  g.strokeStyle = color;
  g.lineWidth = size * 0.035;
  g.stroke();
  glyph(g, id, size, color);
  return c;
}

const urlCache = new Map();
export function logoDataUrl(id, color) {
  const k = `${id}|${color}`;
  if (!urlCache.has(k)) {
    try {
      urlCache.set(k, logoCanvas(id, color, 128).toDataURL());
    } catch (e) {
      urlCache.set(k, '');
    }
  }
  return urlCache.get(k);
}

const texCache = new Map();
export function logoTexture(id, color) {
  const k = `${id}|${color}`;
  if (!texCache.has(k)) {
    const tex = new THREE.CanvasTexture(logoCanvas(id, color, 256));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    texCache.set(k, tex);
  }
  return texCache.get(k);
}

// Enseigne de façade : logo + nom sur fond sombre.
export function signCanvas(name, id, color) {
  const w = 1024;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(14,10,22,0.92)';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = color;
  g.lineWidth = 10;
  g.strokeRect(5, 5, w - 10, h - 10);
  const logo = logoCanvas(id, color, 200, '#140f20');
  g.drawImage(logo, 28, 28, 200, 200);
  g.fillStyle = '#f6f1e6';
  g.font = '700 92px Outfit, Arial, sans-serif';
  g.textBaseline = 'middle';
  let label = String(name || 'Entreprise').toUpperCase().slice(0, 20);
  let size = 92;
  while (g.measureText(label).width > w - 300 && size > 40) {
    size -= 4;
    g.font = `700 ${size}px Outfit, Arial, sans-serif`;
  }
  g.fillText(label, 260, h / 2 + 4);
  return c;
}

export function signTexture(name, id, color) {
  const tex = new THREE.CanvasTexture(signCanvas(name, id, color));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}