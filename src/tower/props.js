import * as THREE from 'three';
import { floorTexture, signTexture, screenTexture, labelTexture } from './textures.js';

// Matériaux et géométries partagés : jamais libérés, donc un changement d'étage
// ne provoque aucune fuite mémoire ni recompilation de shader.
const mats = new Map();
// Clé stable : une texture ou une couleur d'émission ne doit pas être sérialisée en JSON.
function keyOf(color, opts) {
  if (!opts) return color;
  const o = { ...opts };
  if (o.map && o.map.uuid) o.map = 'map:' + o.map.uuid;
  if (o.emissive && typeof o.emissive.getHex === 'function') o.emissive = 'em:' + o.emissive.getHex();
  return color + '|' + JSON.stringify(o);
}
export function mat(color, opts) {
  const key = keyOf(color, opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.04, ...(opts || {}) }));
  return mats.get(key);
}
const basicMats = new Map();
export function basic(color, opts) {
  const key = keyOf(color, opts);
  if (!basicMats.has(key)) basicMats.set(key, new THREE.MeshBasicMaterial({ color, ...(opts || {}) }));
  return basicMats.get(key);
}
const geos = new Map();
export function boxGeo(w, h, d) {
  const k = `b${w}|${h}|${d}`;
  if (!geos.has(k)) geos.set(k, new THREE.BoxGeometry(w, h, d));
  return geos.get(k);
}
export function planeGeo(w, h) {
  const k = `p${w}|${h}`;
  if (!geos.has(k)) geos.set(k, new THREE.PlaneGeometry(w, h));
  return geos.get(k);
}
export function cylGeo(r, h, seg = 12) {
  const k = `c${r}|${h}|${seg}`;
  if (!geos.has(k)) geos.set(k, new THREE.CylinderGeometry(r, r, h, seg));
  return geos.get(k);
}
export function box(w, h, d, color, opts) {
  return new THREE.Mesh(boxGeo(w, h, d), mat(color, opts));
}
export function at(obj, x, y, z, ry = 0) {
  obj.position.set(x, y, z);
  obj.rotation.y = ry;
  return obj;
}

export const PALETTE = {
  wood: '#8a5a36',
  darkWood: '#4a2e1a',
  steel: '#9aa4b8',
  dark: '#232a3d',
  cream: '#efe2c6',
  glass: '#9fd4e6',
  neon: '#ff4fa3',
  cyan: '#35e0ff',
  amber: '#ffb45a',
  leaf: '#2f7a4a',
  carpet: '#3d3358',
};

export function deskParts() {
  return [
    { geo: boxGeo(1.7, 0.09, 0.85), mat: mat(PALETTE.cream), y: 0.74 },
    { geo: boxGeo(0.07, 0.72, 0.07), mat: mat(PALETTE.steel), x: -0.75, y: 0.36, z: -0.34 },
    { geo: boxGeo(0.07, 0.72, 0.07), mat: mat(PALETTE.steel), x: -0.75, y: 0.36, z: 0.34 },
    { geo: boxGeo(0.07, 0.72, 0.07), mat: mat(PALETTE.steel), x: 0.75, y: 0.36, z: -0.34 },
    { geo: boxGeo(0.07, 0.72, 0.07), mat: mat(PALETTE.steel), x: 0.75, y: 0.36, z: 0.34 },
    { geo: boxGeo(0.62, 0.42, 0.05), mat: mat('#101726'), x: 0.1, y: 1.06, z: -0.28 },
    { geo: boxGeo(0.58, 0.36, 0.02), mat: mat('#2b3a63', { emissive: new THREE.Color('#1b3a5c') }), x: 0.1, y: 1.06, z: -0.25 },
    { geo: boxGeo(0.5, 0.03, 0.16), mat: mat('#1b2233'), x: 0.1, y: 0.81, z: -0.12 },
  ];
}

export function chairParts() {
  return [
    { geo: boxGeo(0.5, 0.07, 0.5), mat: mat('#2c3142'), y: 0.46 },
    { geo: boxGeo(0.5, 0.5, 0.07), mat: mat('#2c3142'), y: 0.72, z: -0.22 },
    { geo: cylGeo(0.05, 0.42, 6), mat: mat('#2c3142'), y: 0.22 },
    { geo: cylGeo(0.26, 0.04, 8), mat: mat('#2c3142'), y: 0.03 },
  ];
}

// Géométries instanciées : un seul appel de dessin par pièce, quel que soit le nombre de postes.
export function instanced(parts, placements) {
  const group = new THREE.Group();
  const m4 = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const world = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const pos = new THREE.Vector3();
  parts.forEach((part) => {
    const mesh = new THREE.InstancedMesh(part.geo, part.mat, placements.length);
    placements.forEach((pl, i) => {
      e.set(0, pl.ry || 0, 0);
      q.setFromEuler(e);
      pos.set(pl.x, pl.y || 0, pl.z);
      world.compose(pos, q, one);
      local.makeTranslation(part.x || 0, part.y || 0, part.z || 0);
      m4.copy(world).multiply(local);
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  });
  return group;
}

export function desk() {
  const g = new THREE.Group();
  const top = at(box(1.7, 0.09, 0.85, PALETTE.cream), 0, 0.74, 0);
  g.add(top);
  [[-0.75, -0.34], [-0.75, 0.34], [0.75, -0.34], [0.75, 0.34]].forEach(([x, z]) => {
    g.add(at(box(0.07, 0.72, 0.07, PALETTE.steel), x, 0.36, z));
  });
  g.add(at(box(0.62, 0.42, 0.05, '#101726'), 0.1, 1.06, -0.28));
  g.add(at(box(0.58, 0.36, 0.02, '#2b3a63', { emissive: new THREE.Color('#1b3a5c') }), 0.1, 1.06, -0.25));
  g.add(at(box(0.5, 0.03, 0.16, '#1b2233'), 0.1, 0.81, -0.12));
  return g;
}

export function chair(color = '#2c3142') {
  const g = new THREE.Group();
  g.add(at(box(0.5, 0.07, 0.5, color), 0, 0.46, 0));
  g.add(at(box(0.5, 0.5, 0.07, color), 0, 0.72, -0.22));
  g.add(at(new THREE.Mesh(cylGeo(0.05, 0.42, 6), mat(color)), 0, 0.22, 0));
  g.add(at(new THREE.Mesh(cylGeo(0.26, 0.04, 8), mat(color)), 0, 0.03, 0));
  return g;
}

export function sofa(color = '#7a2846') {
  const g = new THREE.Group();
  g.add(at(box(2.4, 0.34, 1, color), 0, 0.32, 0));
  g.add(at(box(2.4, 0.55, 0.24, color), 0, 0.62, -0.4));
  g.add(at(box(0.22, 0.5, 1, color), -1.1, 0.5, 0));
  g.add(at(box(0.22, 0.5, 1, color), 1.1, 0.5, 0));
  g.add(at(box(2.1, 0.1, 0.8, '#d9d4c5'), 0, 0.52, 0.02));
  return g;
}

export function plant(scale = 1) {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(cylGeo(0.28, 0.42, 10), mat('#6b4a34')), 0, 0.21, 0));
  const leaf = mat(PALETTE.leaf);
  [[0, 0.85, 0, 0.34], [0.16, 1.1, 0.1, 0.26], [-0.18, 1.02, -0.08, 0.24]].forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), leaf);
    g.add(at(m, x, y, z));
  });
  g.scale.setScalar(scale);
  return g;
}

export function fountain() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(cylGeo(1.9, 0.5, 18), mat('#b9b1a4')), 0, 0.25, 0));
  g.add(at(new THREE.Mesh(cylGeo(1.7, 0.08, 18), basic('#2f6f8a')), 0, 0.5, 0));
  g.add(at(new THREE.Mesh(cylGeo(0.28, 1.1, 10), mat('#b9b1a4')), 0, 0.9, 0));
  g.add(at(new THREE.Mesh(cylGeo(0.8, 0.1, 14), mat('#cfc7b8')), 0, 1.45, 0));
  const water = new THREE.Mesh(cylGeo(0.7, 0.04, 14), basic('#7fe6ff', { transparent: true, opacity: 0.85 }));
  g.add(at(water, 0, 1.51, 0));
  return g;
}

export function counter(len = 7) {
  const g = new THREE.Group();
  g.add(at(box(len, 1.05, 1.1, '#3a2a4e'), 0, 0.52, 0));
  g.add(at(box(len + 0.2, 0.1, 1.3, PALETTE.cream), 0, 1.08, 0));
  g.add(at(box(len - 0.4, 0.06, 0.06, PALETTE.neon, { emissive: new THREE.Color(PALETTE.neon), emissiveIntensity: 1.4 }), 0, 0.2, 0.56));
  g.add(at(box(len + 0.24, 0.12, 1.34, PALETTE.amber, { emissive: new THREE.Color(PALETTE.amber), emissiveIntensity: 0.8 }), 0, 1.14, 0));
  return g;
}

export function bookshelf() {
  const g = new THREE.Group();
  g.add(at(box(0.5, 2.4, 3.4, PALETTE.darkWood), 0, 1.2, 0));
  const colors = ['#c8322b', '#2a5bd7', '#1f8f5a', '#e0901f', '#6a3fc0', '#d9d4c5'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 9; i++) {
      const h = 0.24 + ((i * 7 + row * 3) % 4) * 0.03;
      g.add(at(box(0.34, h, 0.18, colors[(i + row) % colors.length]), 0.02, 0.42 + row * 0.56, -1.5 + i * 0.34));
    }
  }
  return g;
}

export function roundTable(color = '#e6d9bd') {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(cylGeo(0.85, 0.09, 16), mat(color)), 0, 0.75, 0));
  g.add(at(new THREE.Mesh(cylGeo(0.09, 0.72, 8), mat('#8a7358')), 0, 0.37, 0));
  g.add(at(new THREE.Mesh(cylGeo(0.42, 0.05, 12), mat('#8a7358')), 0, 0.03, 0));
  return g;
}

export function coffeeBar() {
  const g = new THREE.Group();
  g.add(at(box(4.4, 1.05, 1.2, '#4a2e1a'), 0, 0.52, 0));
  g.add(at(box(4.6, 0.1, 1.4, PALETTE.cream), 0, 1.08, 0));
  g.add(at(box(0.7, 0.55, 0.6, PALETTE.steel), -1.2, 1.4, -0.1));
  g.add(at(box(0.5, 0.35, 0.45, '#2a2f45'), 0.4, 1.3, 0));
  for (let i = 0; i < 4; i++) g.add(at(new THREE.Mesh(cylGeo(0.09, 0.16, 8), mat('#f4f0e4')), 1.4 + i * 0.22, 1.21, 0.2));
  g.add(at(box(4.4, 0.07, 0.06, PALETTE.cyan, { emissive: new THREE.Color(PALETTE.cyan), emissiveIntensity: 1.6 }), 0, 0.95, 0.62));
  return g;
}

export function bigScreen(title, lines) {
  const g = new THREE.Group();
  const frame = at(box(12.4, 3.2, 0.22, '#12101f'), 0, 0, 0);
  g.add(frame);
  const face = new THREE.Mesh(planeGeo(11.8, 2.8), basic('#ffffff', { map: screenTexture(lines, title) }));
  face.position.set(0, 0, 0.13);
  g.add(face);
  return g;
}

export function wallSign(title, sub, w = 3.4, h = 1.7) {
  const g = new THREE.Group();
  g.add(at(box(w + 0.2, h + 0.2, 0.1, '#12101f'), 0, 0, 0));
  const face = new THREE.Mesh(planeGeo(w, h), basic('#ffffff', { map: signTexture(title, sub) }));
  face.position.z = 0.07;
  g.add(face);
  return g;
}

export function rug(w, d, color = PALETTE.carpet) {
  const m = new THREE.Mesh(planeGeo(w, d), mat(color));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  return m;
}

export function person(color = '#2a5bd7', skin = '#c98c5c') {
  const g = new THREE.Group();
  g.add(at(box(0.2, 0.8, 0.22, '#232a3d'), -0.13, 0.4, 0));
  g.add(at(box(0.2, 0.8, 0.22, '#232a3d'), 0.13, 0.4, 0));
  g.add(at(box(0.56, 0.72, 0.3, color), 0, 1.16, 0));
  g.add(at(box(0.15, 0.66, 0.18, color), -0.35, 1.14, 0));
  g.add(at(box(0.15, 0.66, 0.18, color), 0.35, 1.14, 0));
  g.add(at(box(0.38, 0.4, 0.34, skin), 0, 1.72, 0));
  g.add(at(box(0.42, 0.14, 0.38, '#1c1410'), 0, 1.92, 0));
  return g;
}

export function floatingLabel(text, y = 2.4) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(text), transparent: true, depthWrite: false }));
  sprite.scale.set(1.7, 0.42, 1);
  sprite.position.y = y;
  return sprite;
}

export function constructionSign() {
  const g = new THREE.Group();
  const sign = wallSign('En construction', 'Livraison prochaine', 6, 3);
  sign.position.y = 2.4;
  g.add(sign);
  const tape = mat('#ffb45a');
  [[-3.4, 1.1], [3.4, 1.1]].forEach(([x, y]) => g.add(at(box(0.12, 1.6, 0.12, '#8a5a36'), x, y, 0)));
  return g;
}

export { floorTexture, signTexture, labelTexture };