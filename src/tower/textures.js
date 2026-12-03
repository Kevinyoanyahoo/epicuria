import * as THREE from 'three';

// Toutes les textures sont dessinées dans un canvas : aucun fichier externe.
const cache = new Map();
const memo = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

export function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function toTexture(canvas, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 2;
  return t;
}

// Largeur mesurée, tolérante aux contextes 2D sans mesure (tests hors navigateur).
function textWidth(g, text) {
  try {
    const m = g.measureText(text);
    return m && typeof m.width === 'number' ? m.width : 0;
  } catch (e) {
    return 0;
  }
}

// Ajuste la taille de police pour que le texte tienne entièrement dans le cadre.
export function fitFont(g, text, maxW, size, weight = '700') {
  let s = size;
  g.font = `${weight} ${s}px Outfit, Arial, sans-serif`;
  while (textWidth(g, text) > maxW && s > 9) {
    s -= 1;
    g.font = `${weight} ${s}px Outfit, Arial, sans-serif`;
  }
  return s;
}

export function wrapText(g, text, maxW, size, weight = '600', maxLines = 3) {
  g.font = `${weight} ${size}px Outfit, Arial, sans-serif`;
  const words = String(text).split(/\s+/);
  const out = [];
  let cur = '';
  words.forEach((w) => {
    const test = cur ? cur + ' ' + w : w;
    if (textWidth(g, test) > maxW && cur) {
      out.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  });
  if (cur) out.push(cur);
  if (out.length > maxLines) {
    const kept = out.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/[.,;: ]+$/, '') + '…';
    return kept;
  }
  return out;
}

export function skyTexture() {
  return memo('sky', () => {
    const [c, g] = canvas2d(16, 256);
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#2b1a52');
    gr.addColorStop(0.38, '#7b3a72');
    gr.addColorStop(0.62, '#d95f63');
    gr.addColorStop(0.8, '#ff9a5c');
    gr.addColorStop(1, '#ffd9a6');
    g.fillStyle = gr;
    g.fillRect(0, 0, 16, 256);
    return toTexture(c);
  });
}

export function glowTexture() {
  return memo('glow', () => {
    const [c, g] = canvas2d(128, 128);
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,246,214,1)');
    gr.addColorStop(0.45, 'rgba(255,190,110,0.55)');
    gr.addColorStop(1, 'rgba(255,120,80,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return toTexture(c);
  });
}

export function facadeTexture() {
  return memo('facade', () => {
    const [c, g] = canvas2d(64, 128);
    g.fillStyle = '#1a1430';
    g.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 8; x++) {
        const lit = (x * 7 + y * 13) % 5 !== 0;
        g.fillStyle = lit ? ['#ffd79a', '#ffbe78', '#ffe9c2'][(x + y) % 3] : '#2a2350';
        g.fillRect(x * 8 + 1, y * 8 + 1, 5, 5);
      }
    }
    return toTexture(c, 2, 3);
  });
}

export function floorTexture(kind = 'stone') {
  return memo('floor-' + kind, () => {
    const [c, g] = canvas2d(128, 128);
    const base = { stone: '#cbbfae', carpet: '#3d3358', wood: '#8a5a36', concrete: '#6b6b74' }[kind] || '#cbbfae';
    g.fillStyle = base;
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`;
      g.fillRect(x, y, 2, 2);
    }
    if (kind === 'stone') {
      g.strokeStyle = 'rgba(80,64,50,0.35)';
      g.lineWidth = 2;
      for (let i = 0; i <= 128; i += 64) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, 128);
        g.moveTo(0, i);
        g.lineTo(128, i);
        g.stroke();
      }
    }
    if (kind === 'carpet') {
      g.fillStyle = 'rgba(255,180,220,0.10)';
      for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) g.fillRect(x + 4, y + 4, 8, 8);
    }
    if (kind === 'wood') {
      g.strokeStyle = 'rgba(0,0,0,0.18)';
      for (let y = 0; y < 128; y += 16) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(128, y);
        g.stroke();
      }
    }
    return toTexture(c, 6, 6);
  });
}

export function screenTexture(lines, title) {
  return memo('screen|' + (title || '') + '|' + (lines || []).join('~'), () => {
  const [c, g] = canvas2d(512, 288);
  const gr = g.createLinearGradient(0, 0, 512, 288);
  gr.addColorStop(0, '#1a1327');
  gr.addColorStop(1, '#2c1b3d');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 288);
  g.fillStyle = '#1f1830';
  g.fillRect(0, 0, 512, 52);
  g.fillStyle = '#e9c37a';
  g.fillRect(0, 50, 512, 2);
  const head = String(title || 'EPICURIA · ACTUALITÉS');
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  const hs = fitFont(g, head, 468, 27);
  g.font = `700 ${hs}px Outfit, Arial, sans-serif`;
  g.fillStyle = '#f9e6ba';
  g.fillText(head, 22, 27);
  g.textBaseline = 'top';
  let y = 74;
  (lines || []).forEach((line, i) => {
    g.fillStyle = i % 2 ? '#9fd8e8' : '#f0e3cd';
    const text = '• ' + String(line);
    const size = fitFont(g, text, 466, 21, '600');
    const wrapped = wrapText(g, text, 466, size, '600', 2);
    wrapped.forEach((row) => {
      if (y < 262) {
        g.fillText(row, 22, y);
        y += size + 9;
      }
    });
    y += 12;
  });
  return toTexture(c);
  });
}

export function signTexture(title, sub, bg = '#1b1030', accent = '#ff4fa3') {
  return memo('sign|' + title + '|' + sub + '|' + bg + '|' + accent, () => {
  const [c, g] = canvas2d(512, 256);
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = accent;
  g.lineWidth = 8;
  g.strokeRect(10, 10, 492, 236);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const t = String(title || '');
  const ts = fitFont(g, t, 436, 58, '800');
  g.font = `800 ${ts}px Outfit, Arial, sans-serif`;
  g.fillStyle = '#f9e6ba';
  g.fillText(t, 256, sub ? 104 : 130);
  if (sub) {
    const s = String(sub);
    const ss = fitFont(g, s, 436, 30, '600');
    g.font = `600 ${ss}px Outfit, Arial, sans-serif`;
    g.fillStyle = accent;
    g.fillText(s, 256, 168);
  }
  return toTexture(c);
  });
}

export function labelTexture(text, color = '#ffe0a8') {
  return memo('label|' + text + '|' + color, () => {
  const [c, g] = canvas2d(256, 64);
  g.clearRect(0, 0, 256, 64);
  g.fillStyle = 'rgba(18,13,29,0.76)';
  g.fillRect(0, 10, 256, 44);
  g.strokeStyle = 'rgba(233,195,122,0.45)';
  g.lineWidth = 2;
  g.strokeRect(1, 11, 254, 42);
  const label = String(text || '');
  const size = fitFont(g, label, 232, 26, '700');
  g.fillStyle = color;
  g.font = `700 ${size}px Outfit, Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 128, 33);
  return toTexture(c);
  });
}

export function bubbleTexture(name, text) {
  const [c, g] = canvas2d(512, 160);
  g.fillStyle = 'rgba(20,10,34,0.92)';
  g.strokeStyle = '#e9c37a';
  g.lineWidth = 5;
  const r = 26;
  g.beginPath();
  g.moveTo(r, 12);
  g.arcTo(500, 12, 500, 118, r);
  g.arcTo(500, 118, 12, 118, r);
  g.lineTo(268, 118);
  g.lineTo(240, 148);
  g.lineTo(236, 118);
  g.arcTo(12, 118, 12, 12, r);
  g.arcTo(12, 12, 500, 12, r);
  g.closePath();
  g.fill();
  g.stroke();
  g.textBaseline = 'middle';
  if (name) {
    const n = String(name);
    const ns = fitFont(g, n, 300, 23, '700');
    g.font = `700 ${ns}px Outfit, Arial, sans-serif`;
    g.fillStyle = '#f9e6ba';
    g.fillText(n, 30, 44);
  }
  const body = String(text || '');
  const size = fitFont(g, body, 452, 25, '600');
  const rows = wrapText(g, body, 452, size, '600', 2);
  g.fillStyle = '#f4efe4';
  g.font = `600 ${size}px Outfit, Arial, sans-serif`;
  rows.forEach((row, i) => {
    g.fillText(row, 30, (name ? 84 : 70) + i * (size + 6));
  });
  return toTexture(c);
}