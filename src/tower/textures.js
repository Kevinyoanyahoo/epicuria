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
  gr.addColorStop(0, '#1b1240');
  gr.addColorStop(1, '#3a1450');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 288);
  g.fillStyle = '#ff4fa3';
  g.fillRect(0, 0, 512, 46);
  g.fillStyle = '#1b0d2a';
  g.font = 'bold 26px Arial, sans-serif';
  g.fillText(title || 'EPICURIA · ACTUALITÉS', 16, 32);
  g.font = '20px Arial, sans-serif';
  (lines || []).forEach((line, i) => {
    g.fillStyle = i % 2 ? '#8ff0ff' : '#ffe0a8';
    g.fillText('• ' + String(line).slice(0, 46), 20, 92 + i * 44);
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
  g.lineWidth = 10;
  g.strokeRect(8, 8, 496, 240);
  g.fillStyle = '#ffe0a8';
  g.font = 'bold 54px Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText(title, 256, 118);
  if (sub) {
    g.fillStyle = accent;
    g.font = 'bold 30px Arial, sans-serif';
    g.fillText(sub, 256, 176);
  }
  return toTexture(c);
  });
}

export function labelTexture(text, color = '#ffe0a8') {
  return memo('label|' + text + '|' + color, () => {
  const [c, g] = canvas2d(256, 64);
  g.clearRect(0, 0, 256, 64);
  g.fillStyle = 'rgba(20,10,34,0.72)';
  g.fillRect(0, 8, 256, 48);
  g.fillStyle = color;
  g.font = 'bold 26px Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText(String(text).slice(0, 22), 128, 41);
  return toTexture(c);
  });
}

export function bubbleTexture(name, text) {
  const [c, g] = canvas2d(512, 160);
  g.fillStyle = 'rgba(20,10,34,0.92)';
  g.strokeStyle = '#35e0ff';
  g.lineWidth = 6;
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
  if (name) {
    g.fillStyle = '#ff4fa3';
    g.font = 'bold 22px Arial, sans-serif';
    g.fillText(String(name).slice(0, 18), 28, 44);
  }
  g.fillStyle = '#f4ecff';
  g.font = '26px Arial, sans-serif';
  g.fillText(String(text).slice(0, 34), 28, name ? 88 : 70);
  return toTexture(c);
}