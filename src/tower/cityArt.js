import * as THREE from 'three';
import { canvas2d, toTexture, fitFont } from './textures.js';

// Direction artistique « jeu de ville des années 2000 » : textures peintes en
// basse résolution, ciel saturé, façades variées, enseignes et marques fictives.
// Aucun fichier externe : tout est dessiné dans un canvas.
const cache = new Map();
const memo = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

function rng(seed) {
  let s = Math.max(1, Math.floor(seed) || 1) % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function shade(hex, k) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * k)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * k)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * k)));
  return `rgb(${r},${g},${b})`;
}

/* ---------- façades peintes ---------- */
export function paintedFacade({ seed = 1, style = 'office', base = '#3a3048', lit = '#ffd79a', dark = '#171225' } = {}) {
  return memo(`pf|${seed}|${style}|${base}|${lit}|${dark}`, () => {
    const [c, g] = canvas2d(128, 256);
    const r = rng(seed * 37 + 11);
    g.fillStyle = base;
    g.fillRect(0, 0, 128, 256);

    // Peinture : coups de pinceau translucides, jamais de couleur unie.
    for (let i = 0; i < 260; i++) {
      const x = r() * 128;
      const y = r() * 256;
      const w = 4 + r() * 24;
      const h = 2 + r() * 11;
      const light = r() > 0.5;
      g.fillStyle = `rgba(${light ? 255 : 0},${light ? 236 : 0},${light ? 210 : 0},${0.02 + r() * 0.055})`;
      g.fillRect(x, y, w, h);
    }

    const cols = style === 'residential' ? 5 : style === 'tower' ? 7 : 6;
    const rows = 14;
    const cw = 128 / cols;
    const ch = 256 / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cw + cw * 0.19;
        const py = y * ch + ch * 0.22;
        const w = cw * 0.62;
        const h = ch * 0.5;
        const on = r() > 0.52;
        g.fillStyle = on ? (r() > 0.62 ? '#ffeec6' : lit) : dark;
        g.fillRect(px, py, w, h);
        g.fillStyle = 'rgba(0,0,0,.4)';
        g.fillRect(px, py + h, w, 1.6);
        if (on) {
          g.fillStyle = 'rgba(255,214,150,.22)';
          g.fillRect(px - 1.5, py - 1.5, w + 3, h + 3);
        }
        // Climatiseurs et balcons, au hasard : aucune trame régulière.
        if (r() > 0.9) {
          g.fillStyle = '#b9b6ae';
          g.fillRect(px + w * 0.2, py + h + 3, w * 0.5, 3);
        }
        if (style === 'residential' && y % 3 === 0 && r() > 0.4) {
          g.fillStyle = 'rgba(30,20,16,.55)';
          g.fillRect(px - 3, py + h + 5, w + 6, 2);
        }
      }
    }

    if (style === 'tower') {
      g.fillStyle = 'rgba(255,236,190,.9)';
      g.fillRect(6, 14, 3, 150);
      g.fillStyle = 'rgba(255,150,90,.75)';
      g.fillRect(6, 14, 3, 40);
    }

    // Salissure et ombre portée en pied de façade.
    const gr = g.createLinearGradient(0, 190, 0, 256);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(10,6,14,.6)');
    g.fillStyle = gr;
    g.fillRect(0, 190, 128, 66);
    g.fillStyle = 'rgba(255,240,214,.22)';
    g.fillRect(0, 0, 128, 3);

    const t = toTexture(c);
    t.magFilter = THREE.NearestFilter;
    return t;
  });
}

/* ---------- enseignes ---------- */
export function logoTexture(text, accent = '#e9c37a', bg = 'rgba(12,9,20,0.9)') {
  return memo(`logo|${text}|${accent}|${bg}`, () => {
    const [c, g] = canvas2d(512, 128);
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = accent;
    g.lineWidth = 5;
    g.strokeRect(6, 6, 500, 116);
    const size = fitFont(g, String(text), 452, 64, '800');
    g.font = `800 ${size}px Outfit, Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = accent;
    g.shadowBlur = 22;
    g.fillStyle = '#fff6e2';
    g.fillText(String(text), 256, 68);
    return toTexture(c);
  });
}

export function billboardTexture(title, sub, bg = '#241a3d', accent = '#ff5fa2') {
  return memo(`bb|${title}|${sub}|${bg}|${accent}`, () => {
    const [c, g] = canvas2d(256, 128);
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = accent;
    g.fillRect(0, 0, 256, 8);
    g.fillRect(0, 120, 256, 8);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const ts = fitFont(g, String(title), 220, 46, '800');
    g.font = `800 ${ts}px Outfit, Arial, sans-serif`;
    g.fillStyle = '#fff4dd';
    g.fillText(String(title), 128, 52);
    const ss = fitFont(g, String(sub), 220, 24, '700');
    g.font = `700 ${ss}px Outfit, Arial, sans-serif`;
    g.fillStyle = accent;
    g.fillText(String(sub), 128, 92);
    return toTexture(c);
  });
}

/* ---------- sols ---------- */
export function pavingTexture(kind = 'plaza') {
  return memo('pave|' + kind, () => {
    const [c, g] = canvas2d(256, 256);
    const r = rng(kind === 'road' ? 91 : 47);
    g.fillStyle = kind === 'road' ? '#2f2b36' : kind === 'grass' ? '#3d5a34' : '#8b7f72';
    g.fillRect(0, 0, 256, 256);
    if (kind === 'road') {
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(255,240,220,${0.015 + r() * 0.03})`;
        g.fillRect(r() * 256, r() * 256, 2 + r() * 6, 2 + r() * 4);
      }
    } else if (kind === 'grass') {
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = `rgba(${r() > 0.5 ? 120 : 30},${90 + r() * 90},${40 + r() * 50},${0.2 + r() * 0.35})`;
        g.fillRect(r() * 256, r() * 256, 2, 3 + r() * 4);
      }
    } else {
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          g.fillStyle = `rgba(255,238,212,${0.03 + r() * 0.09})`;
          g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
        }
      }
      g.strokeStyle = 'rgba(30,22,18,.45)';
      g.lineWidth = 2;
      for (let i = 0; i <= 256; i += 64) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, 256);
        g.moveTo(0, i);
        g.lineTo(256, i);
        g.stroke();
      }
      for (let i = 0; i < 220; i++) {
        g.fillStyle = `rgba(20,14,10,${0.02 + r() * 0.05})`;
        g.fillRect(r() * 256, r() * 256, 3 + r() * 14, 2 + r() * 6);
      }
    }
    return toTexture(c);
  });
}

export function riverTexture() {
  return memo('river', () => {
    const [c, g] = canvas2d(256, 256);
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#ffcf8a');
    gr.addColorStop(0.22, '#e8834f');
    gr.addColorStop(0.55, '#7a3f5e');
    gr.addColorStop(1, '#2a1c3f');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      const y = 14 + Math.random() * 236;
      const w = 5 + Math.random() * 46;
      g.fillStyle = `rgba(255,226,176,${0.05 + Math.random() * 0.2})`;
      g.fillRect(Math.random() * 256, y, w, 1.6);
    }
    return toTexture(c);
  });
}

/* ---------- ciel de coucher de soleil saturé ---------- */
export function sunsetSky() {
  return memo('sunsetSky', () => {
    const [c, g] = canvas2d(256, 512);
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#33184f');
    gr.addColorStop(0.2, '#6f2a6b');
    gr.addColorStop(0.4, '#c2437b');
    gr.addColorStop(0.58, '#f2734f');
    gr.addColorStop(0.74, '#ffb168');
    gr.addColorStop(0.88, '#ffd7a1');
    gr.addColorStop(1, '#ffeccd');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 512);

    // Soleil bas et brume de chaleur.
    const sun = g.createRadialGradient(128, 400, 4, 128, 400, 120);
    sun.addColorStop(0, 'rgba(255,246,214,0.98)');
    sun.addColorStop(0.3, 'rgba(255,208,140,0.55)');
    sun.addColorStop(1, 'rgba(255,150,90,0)');
    g.fillStyle = sun;
    g.fillRect(0, 280, 256, 232);

    for (let i = 0; i < 26; i++) {
      const y = 250 + Math.random() * 240;
      g.fillStyle = `rgba(255,226,190,${0.03 + Math.random() * 0.06})`;
      g.fillRect(0, y, 256, 1 + Math.random() * 5);
    }
    // Nuages peints, étirés à l'horizon.
    for (let i = 0; i < 12; i++) {
      const y = 120 + Math.random() * 200;
      const w = 40 + Math.random() * 120;
      g.fillStyle = `rgba(255,180,160,${0.05 + Math.random() * 0.09})`;
      g.fillRect(Math.random() * 256, y, w, 2 + Math.random() * 5);
    }
    return toTexture(c);
  });
}

/* ---------- skyline peinte, réutilisée par la tour et l'accueil ---------- */
export function buildSkyline({ count = 80, span = 340, baseY = -30, seed = 1, roofs = true } = {}) {
  const group = new THREE.Group();
  const r = rng(seed + 7);
  const variants = [
    { tex: paintedFacade({ seed: seed + 1, style: 'office', base: '#4a3f63', lit: '#ffd79a' }), tint: '#a293bd' },
    { tex: paintedFacade({ seed: seed + 2, style: 'residential', base: '#5a4433', lit: '#ffc98a' }), tint: '#bda184' },
    { tex: paintedFacade({ seed: seed + 3, style: 'tower', base: '#33475f', lit: '#cfe9ff' }), tint: '#93abc4' },
  ];
  const mats = variants.map(
    (v) =>
      new THREE.MeshLambertMaterial({
        map: v.tex,
        color: v.tint,
        emissive: new THREE.Color('#ffb066'),
        emissiveMap: v.tex,
        emissiveIntensity: 0.3,
      })
  );
  const lists = variants.map(() => []);
  const tops = [];
  for (let i = 0; i < count; i++) {
    const ring = i % 3 === 0 ? 1 : 0;
    const ang = (i / count) * Math.PI * 2 + (ring ? 0.35 : 0) + r() * 0.09;
    const radius = ring ? span * 0.55 + r() * span * 0.3 : span * 0.4 + r() * span * 0.16;
    const w = 12 + r() * 22;
    const d = 12 + r() * 22;
    const h = 34 + r() * (ring ? 110 : 170);
    const x = Math.cos(ang) * radius;
    const z = Math.sin(ang) * radius;
    if (Math.abs(x) < 32 && Math.abs(z) < 32) continue;
    lists[Math.floor(r() * 3)].push({ x, y: baseY + h / 2, z, w, h, d, rot: r() * 0.5 });
    if (roofs) tops.push({ x, y: baseY + h, z, w, d });
  }

  const geo = new THREE.BoxGeometry(1, 1, 1);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  lists.forEach((list, vi) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mats[vi], list.length);
    list.forEach((b, i) => {
      e.set(0, b.rot, 0);
      q.setFromEuler(e);
      m4.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.w, b.h, b.d));
      im.setMatrixAt(i, m4);
    });
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    group.add(im);
  });

  // Toits : réservoirs et antennes, pour casser la ligne des blocs.
  if (tops.length) {
    const tankMat = new THREE.MeshLambertMaterial({ color: '#3b2f46' });
    const tank = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.7, 1.7, 3.2, 8), tankMat, tops.length);
    const ant = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.16, 9, 4), tankMat, tops.length);
    tops.forEach((b, i) => {
      m4.compose(new THREE.Vector3(b.x + b.w * 0.22, b.y + 1.7, b.z - b.d * 0.14), new THREE.Quaternion(), one);
      tank.setMatrixAt(i, m4);
      m4.compose(new THREE.Vector3(b.x - b.w * 0.24, b.y + 4.6, b.z), new THREE.Quaternion(), one);
      ant.setMatrixAt(i, m4);
    });
    tank.instanceMatrix.needsUpdate = true;
    ant.instanceMatrix.needsUpdate = true;
    tank.frustumCulled = false;
    ant.frustumCulled = false;
    group.add(tank, ant);
  }

  return { group, materials: mats };
}