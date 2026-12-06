import * as THREE from 'three';
import { box, mat, planeGeo } from '../props.js';
import { signTexture } from '../textures.js';
import { buildProp, propSize, T } from './props3d.js';
import { buildShell } from './shell3d.js';

// Salle 3D construite depuis la description de salle du jeu classique (R),
// mais dans la coque de la tour : mêmes baies vitrées, même plafond, même sol.
export const FLOOR_KIND = { wood: 'wood', carpet: 'carpet', tile: 'stone' };

export function floorKindOf(R) {
  const type = R && R.floor && R.floor.type;
  return FLOOR_KIND[type] || 'stone';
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

export function buildRoom(R, opts = {}) {
  const g = new THREE.Group();
  const W = R.w * T;
  const D = R.h * T;
  const shell = buildShell({ w: W, d: D, kind: opts.kind || floorKindOf(R), quality: opts.quality });
  g.add(shell.group);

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
    floor: shell.floor,
    glassMat: shell.glassMat,
    lampMat: shell.lampMat,
    dispose() {
      shell.dispose();
      g.traverse((o) => {
        if (!o.isMesh) return;
        if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
      });
    },
  };
}