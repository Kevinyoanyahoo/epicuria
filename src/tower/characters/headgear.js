import * as THREE from 'three';

// Coiffures, barbes et couvre-chefs dessinés en mètres autour du centre de la
// tête (os Head : +Y vers le haut, +Z vers l'avant). Le groupe est posé sur
// l'os de la tête, donc tout suit les mouvements du personnage.

const GEOMETRIES = new Map();
const memo = (key, make) => {
  if (!GEOMETRIES.has(key)) GEOMETRIES.set(key, make());
  return GEOMETRIES.get(key);
};

const capGeo = (r, sy, theta) =>
  memo(`cap:${r}:${sy}:${theta}`, () => {
    const g = new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, 0, Math.PI * theta);
    g.scale(1, sy, 1);
    return g;
  });

const sphereGeo = (r) => memo(`sph:${r}`, () => new THREE.SphereGeometry(r, 18, 12));

const shellGeo = (r, h, start, len) =>
  memo(`shell:${r}:${h}:${start}:${len}`, () => new THREE.CylinderGeometry(r, r * 0.94, h, 22, 1, true, start, len));

const tubeGeo = (r, h) => memo(`tube:${r}:${h}`, () => new THREE.CylinderGeometry(r * 0.8, r, h, 8, 1));

const boxGeo = (w, h, d) => memo(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d));

function builder(materials = []) {
  const group = new THREE.Group();
  const add = (geometry, material, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.userData.sharedGeo = true;
    group.add(mesh);
    return mesh;
  };
  return { group, add, materials };
}

// Tresses et locks : mèches réparties sur l'arrière du crâne.
function strands(add, material, count, radius, length, thick, from, to) {
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * i) / Math.max(1, count - 1);
    const x = Math.sin(a) * radius;
    const z = Math.cos(a) * radius;
    add(tubeGeo(thick, length), material, x, 0.045 - length / 2, z, 0.12, a, 0);
    add(sphereGeo(thick * 0.95), material, x * 1.05, 0.045 - length, z * 1.05);
  }
}

export function buildHair(style, color, accent) {
  const hairMat = new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0.02 });
  const clothMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.92, metalness: 0.02 });
  const { group, add, materials } = builder();
  materials.push(hairMat, clothMat);

  switch (style) {
    case 'court':
      add(capGeo(0.099, 1.0, 0.62), hairMat, 0, 0.088, -0.004, 0, 0, 0, 1.02, 1.0, 1.04);
      add(boxGeo(0.13, 0.028, 0.035), hairMat, 0, 0.135, 0.078, -0.25, 0, 0);
      break;
    case 'fade':
      add(capGeo(0.096, 0.92, 0.58), hairMat, 0, 0.092, -0.006, 0, 0, 0, 1.0, 0.94, 1.02);
      add(boxGeo(0.02, 0.05, 0.05), hairMat, -0.093, 0.07, 0.012);
      add(boxGeo(0.02, 0.05, 0.05), hairMat, 0.093, 0.07, 0.012);
      break;
    case 'afro':
      add(sphereGeo(0.15), hairMat, 0, 0.115, -0.012, 0, 0, 0, 1.02, 0.96, 1.02);
      add(boxGeo(0.15, 0.035, 0.03), hairMat, 0, 0.128, 0.088, -0.2, 0, 0);
      break;
    case 'locks':
      add(capGeo(0.1, 1.0, 0.6), hairMat, 0, 0.09, -0.004, 0, 0, 0, 1.03, 1.0, 1.04);
      strands(add, hairMat, 11, 0.082, 0.17, 0.019, -Math.PI * 0.78, Math.PI * 0.78);
      break;
    case 'tresses':
      add(capGeo(0.099, 1.0, 0.6), hairMat, 0, 0.09, -0.004, 0, 0, 0, 1.02, 1.0, 1.03);
      strands(add, hairMat, 9, 0.074, 0.26, 0.014, -Math.PI * 0.82, Math.PI * 0.82);
      break;
    case 'chignon':
      add(capGeo(0.098, 1.0, 0.6), hairMat, 0, 0.09, -0.004, 0, 0, 0, 1.02, 1.0, 1.03);
      add(sphereGeo(0.062), hairMat, 0, 0.145, -0.082, 0, 0, 0, 1.05, 0.9, 1.05);
      add(boxGeo(0.09, 0.02, 0.02), hairMat, 0, 0.118, -0.062, 0.35, 0, 0);
      break;
    case 'carre':
      add(capGeo(0.1, 1.0, 0.6), hairMat, 0, 0.09, -0.004, 0, 0, 0, 1.02, 1.0, 1.03);
      add(shellGeo(0.108, 0.2, -Math.PI * 0.66, Math.PI * 1.32), hairMat, 0, 0.02, -0.008, 0, 0, 0, 1.02, 1, 1.0);
      break;
    case 'long':
      add(capGeo(0.1, 1.0, 0.6), hairMat, 0, 0.09, -0.004, 0, 0, 0, 1.02, 1.0, 1.03);
      add(shellGeo(0.112, 0.38, -Math.PI * 0.7, Math.PI * 1.4), hairMat, 0, -0.07, -0.012, 0, 0, 0, 1.02, 1, 1.0);
      break;
    case 'queue':
      add(capGeo(0.098, 1.0, 0.6), hairMat, 0, 0.09, -0.004, 0, 0, 0, 1.02, 1.0, 1.03);
      add(tubeGeo(0.036, 0.3), hairMat, 0, -0.03, -0.115, 0.22, 0, 0);
      add(sphereGeo(0.04), hairMat, 0, 0.06, -0.108);
      break;
    case 'foulard':
      add(sphereGeo(0.112), clothMat, 0, 0.098, -0.004, 0, 0, 0, 1.05, 0.8, 1.05);
      add(sphereGeo(0.045), clothMat, 0, 0.1, -0.105);
      add(boxGeo(0.05, 0.16, 0.02), clothMat, 0, 0.0, -0.1, 0.18, 0, 0.12);
      break;
    default:
      break;
  }
  return { group, materials };
}

export function buildBeard(kind, color) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.0 });
  const { group, add, materials } = builder();
  materials.push(mat);
  const moustache = () => add(boxGeo(0.062, 0.014, 0.022), mat, 0, 0.04, 0.088, -0.08, 0, 0);
  if (kind === 'moustache') moustache();
  if (kind === 'bouc') {
    moustache();
    add(boxGeo(0.034, 0.036, 0.024), mat, 0, -0.008, 0.083, 0.06, 0, 0);
  }
  if (kind === 'barbe' || kind === 'longue') {
    moustache();
    add(capGeo(0.1, 0.95, 0.5), mat, 0, 0.062, 0.008, Math.PI, 0, 0, 1.0, 0.98, 1.0);
    add(boxGeo(0.075, 0.03, 0.04), mat, 0, 0.0, 0.072, 0.1, 0, 0);
    if (kind === 'longue') add(boxGeo(0.06, 0.075, 0.035), mat, 0, -0.05, 0.062, 0.06, 0, 0);
  }
  return { group, materials };
}

export function buildHeadCap(kind) {
  const { group, add, materials } = builder();
  if (kind === 'casque') {
    const shell = new THREE.MeshStandardMaterial({ color: '#f2b73c', roughness: 0.45, metalness: 0.08 });
    const dark = new THREE.MeshStandardMaterial({ color: '#2b2b33', roughness: 0.7 });
    materials.push(shell, dark);
    add(capGeo(0.118, 0.92, 0.5), shell, 0, 0.128, -0.004);
    add(new THREE.CylinderGeometry(0.128, 0.145, 0.014, 22, 1, true), shell, 0, 0.128, -0.004);
    add(boxGeo(0.055, 0.022, 0.05), dark, 0, 0.2, -0.01);
  }
  if (kind === 'casquette') {
    const cloth = new THREE.MeshStandardMaterial({ color: '#232a40', roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: '#151a26', roughness: 0.8 });
    materials.push(cloth, dark);
    add(capGeo(0.108, 0.95, 0.52), cloth, 0, 0.11, -0.004);
    add(boxGeo(0.17, 0.012, 0.1), dark, 0, 0.1, 0.1, -0.16, 0, 0);
  }
  return { group, materials };
}

export const HAIR_COLORS = [
  ['#1c1410', 'Noir'],
  ['#2f2118', 'Brun foncé'],
  ['#4a3220', 'Châtain'],
  ['#6b3a1e', 'Auburn'],
  ['#8a5a2b', 'Noisette'],
  ['#b8863b', 'Blond'],
  ['#d9b26a', 'Blond clair'],
  ['#a83f2a', 'Roux'],
  ['#6f6a66', 'Gris'],
  ['#cfc9c2', 'Blanc'],
  ['#3a2a4a', 'Prune'],
  ['#1f3a5a', 'Bleu nuit'],
];