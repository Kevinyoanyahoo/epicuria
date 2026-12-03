import * as THREE from 'three';
import { box, mat, planeGeo } from '../props.js';
import { canvas2d, toTexture, signTexture } from '../textures.js';
import { buildProp, propSize, T } from './props3d.js';

// Salle 3D construite depuis la description de salle du jeu classique (R).
const H = 3.4;

function floorTexture(R) {
  const px = 26;
  const [c, g] = canvas2d(R.w * px, R.h * px);
  const F = R.floor || { type: 'tile', c1: '#d8c09a', c2: '#ccb38a' };
  for (let i = 0; i < R.w; i++) {
    for (let j = 0; j < R.h; j++) {
      const even = (i + j) % 2 === 0;
      g.fillStyle = F.type === 'wood' || F.type === 'carpet' ? F.c1 || '#d8c09a' : even ? F.c1 : F.c2;
      g.fillRect(i * px, j * px, px, px);
      g.strokeStyle = 'rgba(0,0,0,.12)';
      g.lineWidth = 1;
      g.strokeRect(i * px + 0.5, j * px + 0.5, px - 1, px - 1);
      if (F.type === 'wood') {
        g.fillStyle = 'rgba(0,0,0,.07)';
        g.fillRect(i * px, j * px + px / 2, px, 1);
      }
    }
  }
  return toTexture(c);
}

function skyColor(light) {
  if (light === 'night') return '#0f1630';
  if (light === 'warm' || light === 'sunset') return '#ffb27a';
  return '#7ec8f0';
}

function wallItem(R, w) {
  const g = new THREE.Group();
  const W = R.w * T;
  const D = R.h * T;
  const len = (w.n || 1) * T;
  const isR = w.side !== 'L';
  const pos = (w.p || 0) * T + len / 2 - (isR ? W / 2 : D / 2);
  if (isR) g.position.set(pos, 0, -D / 2 + 0.1);
  else {
    g.position.set(-W / 2 + 0.1, 0, pos);
    g.rotation.y = Math.PI / 2;
  }
  const t = w.type;
  if (t === 'window') {
    g.add(put(box(len - 0.06, 2.1, 0.08, '#f2ece0'), 0, 1.9, 0));
    g.add(put(box(len - 0.22, 1.9, 0.04, skyColor(R.light), { emissive: skyColor(R.light), emissiveIntensity: 0.35 }), 0, 1.9, 0.07));
    g.add(put(box(0.06, 1.9, 0.06, '#f2ece0'), 0, 1.9, 0.09));
  } else if (t === 'screen') {
    g.add(put(box(len - 0.1, 1.4, 0.1, '#15131f'), 0, 1.95, 0));
    g.add(put(box(len - 0.3, 1.2, 0.03, w.scr || '#0b2531', { emissive: w.scr || '#0b2531', emissiveIntensity: 0.5 }), 0, 1.95, 0.08));
  } else if (t === 'door') {
    g.add(put(box(len - 0.06, 2.5, 0.1, '#c9a24a'), 0, 1.25, 0));
    g.add(put(box(len - 0.24, 2.32, 0.06, '#1a1428'), 0, 1.18, 0.07));
    g.add(put(box(len - 0.24, 0.1, 0.05, '#e9c37a', { emissive: '#e9c37a', emissiveIntensity: 0.5 }), 0, 0.12, 0.1));
  } else if (t === 'sign') {
    const tex = signTexture(String(w.txt || '').slice(0, 18), '');
    const p = new THREE.Mesh(planeGeo(len, len / 2), mat('#ffffff', { map: tex }));
    p.position.set(0, 2.2, 0.08);
    g.add(p);
  } else if (t === 'poster') {
    g.add(put(box(len - 0.3, 1.2, 0.06, w.c || '#ff6a2b'), 0, 2.0, 0));
    g.add(put(box(len - 0.55, 0.5, 0.03, '#f4efe4'), 0, 2.15, 0.06));
  } else if (t === 'board') {
    g.add(put(box(len - 0.2, 1.3, 0.07, '#fbfbf6'), 0, 2.0, 0));
    g.add(put(box(len - 0.5, 0.07, 0.03, '#2a5bd7'), 0, 2.35, 0.06));
    g.add(put(box(len - 0.7, 0.07, 0.03, '#e23a3a'), 0, 2.12, 0.06));
    g.add(put(box(len - 0.4, 0.07, 0.03, '#e8c05a'), 0, 1.9, 0.06));
  } else if (t === 'art') {
    g.add(put(box(len - 0.25, 1.3, 0.08, '#c9a24a'), 0, 2.0, 0));
    g.add(put(box(len - 0.45, 1.1, 0.03, '#3a2a6a', { emissive: '#ff8a5a', emissiveIntensity: 0.2 }), 0, 2.0, 0.06));
  } else {
    g.add(put(box(len - 0.2, 1.0, 0.06, '#3a3350'), 0, 2.0, 0));
  }
  return g;
}

function put(o, x, y, z) {
  o.position.set(x, y, z);
  return o;
}

export function buildRoom(R) {
  const g = new THREE.Group();
  const W = R.w * T;
  const D = R.h * T;
  const cN = (R.wallc && R.wallc[1]) || '#d7ccb6';
  const cW = (R.wallc && R.wallc[0]) || '#e9e2d2';

  const floor = new THREE.Mesh(planeGeo(W, D), mat('#ffffff', { map: floorTexture(R) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.001;
  g.add(floor);

  const north = box(W + 0.3, H, 0.18, cN);
  north.position.set(0, H / 2, -D / 2 - 0.09);
  g.add(north);
  const west = box(0.18, H, D + 0.3, cW);
  west.position.set(-W / 2 - 0.09, H / 2, 0);
  g.add(west);

  // Côtés face caméra : simples plinthes, pour ne jamais masquer la scène.
  g.add(put(box(W + 0.3, 0.28, 0.18, cN), 0, 0.14, D / 2 + 0.09));
  g.add(put(box(0.18, 0.28, D + 0.3, cW), W / 2 + 0.09, 0.14, 0));

  (R.wall || []).forEach((w) => g.add(wallItem(R, w)));

  (R.furni || []).forEach((f) => {
    if (!f || !f.t) return;
    const p = buildProp(f.t, f);
    if (!p) return;
    const sz = propSize(f.t, f);
    p.position.set((f.i + sz.w / 2 - R.w / 2) * T, 0, (f.j + sz.d / 2 - R.h / 2) * T);
    g.add(p);
  });

  return {
    group: g,
    floor,
    dispose() {
      g.traverse((o) => {
        if (!o.isMesh) return;
        if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
      });
    },
  };
}