import * as THREE from 'three';
import { box, cylGeo, mat } from '../props.js';

// Mobilier des salles de mission, en volumes low-poly réutilisant les matériaux de la tour.
export const T = 1.4;

const grp = () => new THREE.Group();
const cyl = (r, h, c, seg = 12) => new THREE.Mesh(cylGeo(r, h, seg), mat(c));
const sph = (r, c, seg = 12) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), mat(c));
const put = (o, x, y, z) => {
  o.position.set(x, y, z);
  return o;
};

const SIZE = {
  desk: [2, 1], longtable: [4, 2], table: [2, 2], chair: [1, 1], armchair: [1, 1], sofa: [2, 1],
  bench: [2, 1], rug: [2, 2], goldrug: [2, 2], shelf: [1, 1], plant: [1, 1], bigplant: [1, 1],
  palm: [1, 1], lamp: [1, 1], cooler: [1, 1], globe: [1, 1], server: [1, 1], screen: [1, 1],
  tv: [2, 1], aquarium: [2, 1], trophy: [1, 1], billard: [2, 2], fireplace: [2, 1], statue: [1, 1],
  podium: [1, 1], flag: [1, 1], fountain: [2, 2], bar: [2, 1], arcade: [1, 1], piano: [2, 2],
  massage: [1, 1], jacuzzi: [2, 2], pool: [3, 3], art: [1, 1],
};

export function propSize(t, f) {
  const s = SIZE[t] || [1, 1];
  return { w: (f && f.w) || s[0], d: (f && f.d) || s[1] };
}

function legs(g, w, d, h, c = '#3a2a1c') {
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    g.add(put(box(0.09, h, 0.09, c), sx * (w / 2 - 0.12), h / 2, sz * (d / 2 - 0.12)));
  });
}

function screen(g, w, h, col, x, y, z) {
  g.add(put(box(w + 0.08, h + 0.08, 0.06, '#15131f'), x, y, z));
  g.add(put(box(w, h, 0.03, col, { emissive: col, emissiveIntensity: 0.5 }), x, y, z + 0.05));
}

const BUILD = {
  desk(f) {
    const g = grp();
    const w = T * 1.9;
    const d = T * 0.9;
    g.add(put(box(w, 0.1, d, f.c || '#b07a48'), 0, 0.75, 0));
    legs(g, w, d, 0.75);
    screen(g, 0.58, 0.36, f.scr || '#5fd0e6', 0, 1.0, -0.16);
    g.add(put(box(0.5, 0.03, 0.18, '#e8e4dc'), 0, 0.81, 0.22));
    return g;
  },
  longtable(f) {
    const g = grp();
    const w = (f.w || 4) * T - 0.25;
    const d = (f.d || 2) * T - 0.35;
    g.add(put(box(w, 0.12, d, f.c || '#7a4e2e'), 0, 0.74, 0));
    legs(g, w, d, 0.74);
    return g;
  },
  table(f) {
    const g = grp();
    g.add(put(new THREE.Mesh(cylGeo(T * 0.62, 0.1, 20), mat(f.c || '#efe2c6')), 0, 0.74, 0));
    g.add(put(new THREE.Mesh(cylGeo(0.1, 0.72, 10), mat('#5a4632')), 0, 0.37, 0));
    return g;
  },
  chair(f) {
    const g = grp();
    const c = f.c || '#2a3046';
    g.add(put(box(0.62, 0.09, 0.62, c), 0, 0.45, 0));
    g.add(put(box(0.62, 0.55, 0.09, c), 0, 0.72, -0.27));
    legs(g, 0.62, 0.62, 0.45, '#2a2a2e');
    return g;
  },
  armchair(f) {
    const g = grp();
    const c = f.c || '#6a3fc0';
    g.add(put(box(0.78, 0.16, 0.78, c), 0, 0.42, 0));
    g.add(put(box(0.78, 0.6, 0.14, c), 0, 0.68, -0.32));
    g.add(put(box(0.14, 0.3, 0.78, c), -0.32, 0.56, 0));
    g.add(put(box(0.14, 0.3, 0.78, c), 0.32, 0.56, 0));
    legs(g, 0.78, 0.78, 0.34, '#2a2a2e');
    return g;
  },
  sofa(f) {
    const g = grp();
    const c = f.c || '#c8643c';
    const w = T * 1.9;
    g.add(put(box(w, 0.42, 0.85, c), 0, 0.34, 0));
    g.add(put(box(w, 0.5, 0.2, c), 0, 0.6, -0.33));
    g.add(put(box(0.2, 0.3, 0.85, c), -w / 2 + 0.1, 0.6, 0));
    g.add(put(box(0.2, 0.3, 0.85, c), w / 2 - 0.1, 0.6, 0));
    g.add(put(box(0.7, 0.12, 0.62, '#efe2c6'), -0.36, 0.6, 0.05));
    g.add(put(box(0.7, 0.12, 0.62, '#efe2c6'), 0.36, 0.6, 0.05));
    return g;
  },
  bench(f) {
    const g = grp();
    const w = T * 1.9;
    g.add(put(box(w, 0.12, 0.55, f.c || '#8a5a36'), 0, 0.45, 0));
    g.add(put(box(0.12, 0.45, 0.5, '#5a3c22'), -w / 2 + 0.2, 0.22, 0));
    g.add(put(box(0.12, 0.45, 0.5, '#5a3c22'), w / 2 - 0.2, 0.22, 0));
    return g;
  },
  rug(f) {
    const g = grp();
    const w = (f.w || 2) * T;
    const d = (f.d || 2) * T;
    g.add(put(box(w, 0.04, d, f.c || '#3f6f9a'), 0, 0.02, 0));
    return g;
  },
  goldrug(f) {
    const g = BUILD.rug({ ...f, c: f.c || '#b78d43' });
    return g;
  },
  shelf() {
    const g = grp();
    g.add(put(box(T * 0.9, 1.9, 0.36, '#6b4526'), 0, 0.95, 0));
    [0.5, 0.95, 1.4].forEach((y) => g.add(put(box(T * 0.8, 0.05, 0.3, '#a8763f'), 0, y, 0.04)));
    [0.42, 0.78, 1.12, 1.55].forEach((y, i) => {
      g.add(put(box(0.12, 0.26, 0.2, ['#c0392b', '#2c6fbb', '#2f8f5a', '#c9a24a'][i % 4]), -0.28 + (i % 3) * 0.24, y + 0.16, 0.06));
    });
    return g;
  },
  plant() {
    const g = grp();
    g.add(put(new THREE.Mesh(cylGeo(0.24, 0.34, 10), mat('#b5653a')), 0, 0.17, 0));
    [[0, 0.62, 0, 0.26, '#2c8a3e'], [-0.16, 0.5, 0.1, 0.2, '#3fae55'], [0.16, 0.55, -0.08, 0.2, '#56c46a']].forEach(([x, y, z, r, c]) => {
      g.add(put(sph(r, c, 10), x, y, z));
    });
    return g;
  },
  bigplant() {
    const g = grp();
    g.add(put(new THREE.Mesh(cylGeo(0.32, 0.5, 10), mat('#8a5a36')), 0, 0.25, 0));
    [[0, 1.15, 0, 0.4, '#2c8a3e'], [-0.24, 0.85, 0.12, 0.3, '#3fae55'], [0.26, 0.9, -0.1, 0.3, '#56c46a'], [0.05, 0.72, -0.24, 0.26, '#2c8a3e']].forEach(([x, y, z, r, c]) => {
      g.add(put(sph(r, c, 10), x, y, z));
    });
    return g;
  },
  palm() {
    const g = grp();
    g.add(put(new THREE.Mesh(cylGeo(0.28, 0.4, 10), mat('#9a6b42')), 0, 0.2, 0));
    g.add(put(new THREE.Mesh(cylGeo(0.09, 1.3, 8), mat('#7a5a34')), 0, 0.95, 0));
    for (let i = 0; i < 6; i++) {
      const leaf = box(0.85, 0.05, 0.26, '#3fae55');
      leaf.position.set(Math.cos((i * Math.PI) / 3) * 0.4, 1.55, Math.sin((i * Math.PI) / 3) * 0.4);
      leaf.rotation.y = (i * Math.PI) / 3;
      leaf.rotation.z = -0.35;
      g.add(leaf);
    }
    return g;
  },
  lamp() {
    const g = grp();
    g.add(put(new THREE.Mesh(cylGeo(0.22, 0.05, 12), mat('#3a3348')), 0, 0.03, 0));
    g.add(put(new THREE.Mesh(cylGeo(0.045, 1.6, 8), mat('#4a4358')), 0, 0.8, 0));
    g.add(put(sph(0.2, '#fff3d0', 12), 0, 1.66, 0));
    return g;
  },
  cooler() {
    const g = grp();
    g.add(put(box(0.4, 0.9, 0.4, '#dfe6ee'), 0, 0.45, 0));
    g.add(put(new THREE.Mesh(cylGeo(0.16, 0.42, 12), mat('#8fd3ea', { transparent: true, opacity: 0.8 })), 0, 1.15, 0));
    return g;
  },
  globe() {
    const g = grp();
    g.add(put(new THREE.Mesh(cylGeo(0.24, 0.06, 12), mat('#4a3a2a')), 0, 0.03, 0));
    g.add(put(new THREE.Mesh(cylGeo(0.035, 0.7, 8), mat('#8a6a3a')), 0, 0.36, 0));
    g.add(put(sph(0.28, '#2f6f9a', 14), 0, 0.85, 0));
    return g;
  },
  server() {
    const g = grp();
    g.add(put(box(0.6, 1.9, 0.6, '#22283a'), 0, 0.95, 0));
    for (let i = 0; i < 6; i++) {
      g.add(put(box(0.1, 0.04, 0.02, i % 2 ? '#4be08a' : '#e8c05a', { emissive: i % 2 ? '#4be08a' : '#e8c05a', emissiveIntensity: 0.8 }), -0.15 + (i % 3) * 0.15, 0.5 + Math.floor(i / 3) * 0.3, 0.31));
    }
    return g;
  },
  screen(f) {
    const g = grp();
    g.add(put(box(0.3, 0.1, 0.3, '#232a3d'), 0, 0.05, 0));
    g.add(put(box(0.12, 1.3, 0.12, '#2a2f42'), 0, 0.7, 0));
    screen(g, T * 1.5, 0.95, f.scr || '#0b2531', 0, 1.9, 0);
    return g;
  },
  tv() {
    const g = grp();
    g.add(put(box(1.1, 0.5, 0.4, '#2a2f42'), 0, 0.25, 0));
    screen(g, T * 1.7, 1.0, '#12203a', 0, 1.35, 0);
    return g;
  },
  aquarium() {
    const g = grp();
    g.add(put(box(T * 1.8, 0.75, 0.7, '#2a2f42'), 0, 0.4, 0));
    g.add(put(box(T * 1.7, 0.9, 0.6, '#5ec8e8', { transparent: true, opacity: 0.45 }), 0, 1.2, 0));
    g.add(put(box(T * 1.6, 0.06, 0.5, '#1f8f9e'), 0, 0.8, 0));
    return g;
  },
  trophy() {
    const g = grp();
    g.add(put(box(0.7, 1.0, 0.7, '#3a3350'), 0, 0.5, 0));
    g.add(put(box(0.6, 0.7, 0.6, '#8fd3ea', { transparent: true, opacity: 0.3 }), 0, 1.45, 0));
    g.add(put(new THREE.Mesh(cylGeo(0.16, 0.1, 10), mat('#c9a24a')), 0, 1.1, 0));
    g.add(put(sph(0.16, '#e9c37a', 12), 0, 1.3, 0));
    return g;
  },
  billard() {
    const g = grp();
    const w = T * 1.9;
    g.add(put(box(w, 0.22, T * 1.6, '#5a3c22'), 0, 0.7, 0));
    g.add(put(box(w - 0.24, 0.06, T * 1.6 - 0.24, '#1f6b3a'), 0, 0.83, 0));
    legs(g, w, T * 1.6, 0.7);
    return g;
  },
  fireplace() {
    const g = grp();
    g.add(put(box(T * 1.8, 1.5, 0.6, '#4a4152'), 0, 0.75, 0));
    g.add(put(box(T * 1.2, 0.7, 0.2, '#1a0f14'), 0, 0.55, 0.25));
    g.add(put(box(T * 1.0, 0.42, 0.06, '#ff8a3c', { emissive: '#ff8a3c', emissiveIntensity: 0.9 }), 0, 0.5, 0.34));
    return g;
  },
  statue() {
    const g = grp();
    g.add(put(box(0.8, 0.6, 0.8, '#3a3350'), 0, 0.3, 0));
    g.add(put(new THREE.Mesh(cylGeo(0.2, 1.2, 10), mat('#c9a24a')), 0, 1.2, 0));
    g.add(put(sph(0.2, '#e9c37a', 12), 0, 1.9, 0));
    return g;
  },
  podium() {
    const g = grp();
    g.add(put(box(0.85, 1.1, 0.7, '#8a5a36'), 0, 0.55, 0));
    const top = box(0.95, 0.08, 0.8, '#a8763f');
    top.position.set(0, 1.14, 0);
    top.rotation.x = -0.22;
    g.add(top);
    return g;
  },
  flag() {
    const g = grp();
    g.add(put(new THREE.Mesh(cylGeo(0.04, 2.2, 8), mat('#9aa4b8')), 0, 1.1, 0));
    g.add(put(box(0.9, 0.6, 0.03, '#1f8f5a'), 0.47, 1.85, 0));
    return g;
  },
  fountain() {
    const g = grp();
    g.add(put(new THREE.Mesh(cylGeo(T * 0.9, 0.35, 18), mat('#cfc6b4')), 0, 0.18, 0));
    g.add(put(new THREE.Mesh(cylGeo(T * 0.78, 0.06, 18), mat('#5ec8e8', { transparent: true, opacity: 0.7 })), 0, 0.36, 0));
    g.add(put(new THREE.Mesh(cylGeo(0.14, 0.7, 10), mat('#cfc6b4')), 0, 0.6, 0));
    return g;
  },
  bar() {
    const g = grp();
    const w = T * 1.9;
    g.add(put(box(w, 1.05, 0.6, '#5a3c22'), 0, 0.52, 0));
    g.add(put(box(w + 0.1, 0.08, 0.72, '#c9a24a'), 0, 1.08, 0));
    [-0.5, 0, 0.5].forEach((x, i) => {
      g.add(put(new THREE.Mesh(cylGeo(0.07, 0.3, 8), mat(['#2f8f5a', '#c0392b', '#e8c05a'][i])), x, 1.27, -0.1));
    });
    return g;
  },
  arcade() {
    const g = grp();
    g.add(put(box(0.7, 1.8, 0.6, '#2a2440'), 0, 0.9, 0));
    screen(g, 0.5, 0.42, '#ff4fa3', 0, 1.4, 0.3);
    g.add(put(box(0.6, 0.08, 0.3, '#3a3350'), 0, 1.05, 0.35));
    return g;
  },
  piano() {
    const g = grp();
    g.add(put(box(T * 1.9, 0.35, T * 1.5, '#1a1420'), 0, 0.9, 0));
    g.add(put(box(T * 1.8, 0.05, T * 1.3, '#f4efe4'), 0, 1.09, 0));
    g.add(put(box(T * 1.7, 0.5, T * 0.9, '#241a2c'), 0, 1.3, -0.3));
    legs(g, T * 1.9, T * 1.5, 0.72, '#1a1420');
    return g;
  },
  massage() {
    const g = grp();
    g.add(put(box(0.8, 0.3, 0.8, '#3a2a44'), 0, 0.42, 0));
    g.add(put(box(0.8, 0.85, 0.18, '#4a3656'), 0, 0.85, -0.32));
    g.add(put(box(0.18, 0.3, 0.8, '#4a3656'), -0.32, 0.6, 0));
    g.add(put(box(0.18, 0.3, 0.8, '#4a3656'), 0.32, 0.6, 0));
    return g;
  },
  jacuzzi() {
    const g = grp();
    g.add(put(new THREE.Mesh(cylGeo(T * 1.0, 0.6, 20), mat('#d8d2c4')), 0, 0.3, 0));
    g.add(put(new THREE.Mesh(cylGeo(T * 0.86, 0.08, 20), mat('#5ec8e8', { transparent: true, opacity: 0.75 })), 0, 0.56, 0));
    return g;
  },
  pool() {
    const g = grp();
    const w = T * 2.9;
    g.add(put(box(w, 0.16, w, '#cfc6b4'), 0, 0.08, 0));
    g.add(put(box(w - 0.4, 0.08, w - 0.4, '#3aa8d8', { transparent: true, opacity: 0.8 }), 0, 0.17, 0));
    return g;
  },
  art() {
    const g = grp();
    g.add(put(box(0.12, 1.5, 0.12, '#2a2f42'), 0, 0.75, 0));
    g.add(put(box(T * 0.9, 1.0, 0.06, '#c9a24a'), 0, 1.5, 0));
    g.add(put(box(T * 0.75, 0.85, 0.02, '#2a1f5a'), 0, 1.5, 0.05));
    return g;
  },
};

export function buildProp(t, f) {
  const fn = BUILD[t];
  if (fn) return fn(f || {});
  // Type inconnu : un petit meuble neutre, jamais une case vide.
  const g = grp();
  g.add(put(box(T * 0.8, 0.55, T * 0.8, '#8a7a5a'), 0, 0.28, 0));
  return g;
}