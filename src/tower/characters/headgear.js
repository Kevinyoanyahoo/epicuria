import * as THREE from 'three';

// Coiffures, barbes et couvre-chefs dessinés en mètres autour du CENTRE du crâne
// (+Y vers le haut, +Z vers l'avant). Les volumes sont calés sur les rayons
// réels de la tête (plus étroite que profonde) pour ne jamais déformer le crâne.

const GEOMETRIES = new Map();
const r3 = (v) => Math.round(v * 1000) / 1000;
const memo = (key, make) => {
  if (!GEOMETRIES.has(key)) GEOMETRIES.set(key, make());
  return GEOMETRIES.get(key);
};

// Proportions d'un crâne adulte, en rayons (mètres), pour un personnage de 1,78 m.
export const DEFAULT_HEAD = { rx: 0.071, ry: 0.105, rz: 0.094 };

// Calotte qui épouse le crâne : `theta` est la fraction de PI couverte depuis le sommet.
const capGeo = (rx, ry, rz, theta) =>
  memo(`cap:${r3(rx)}:${r3(ry)}:${r3(rz)}:${theta}`, () => {
    const g = new THREE.SphereGeometry(1, 26, 16, 0, Math.PI * 2, 0, Math.PI * theta);
    g.scale(rx, ry, rz);
    return g;
  });

const sphereGeo = (r) => memo(`sph:${r3(r)}`, () => new THREE.SphereGeometry(r, 18, 12));

// Pan de cheveux qui retombe dans le dos, jamais devant le visage.
const shellGeo = (r, h, arc) =>
  memo(`shell:${r3(r)}:${r3(h)}:${arc}`, () =>
    new THREE.CylinderGeometry(r, r * 0.94, h, 24, 1, true, Math.PI - (Math.PI * arc) / 2, Math.PI * arc)
  );

const tubeGeo = (r, h) => memo(`tube:${r3(r)}:${r3(h)}`, () => new THREE.CylinderGeometry(r * 0.72, r, h, 7, 1));

const boxGeo = (w, h, d) => memo(`box:${r3(w)}:${r3(h)}:${r3(d)}`, () => new THREE.BoxGeometry(w, h, d));

// Visière ou bord de casque : quartier de disque centré sur l'avant.
const brimGeo = (r, arc) =>
  memo(`brim:${r3(r)}:${arc}`, () =>
    new THREE.CylinderGeometry(r, r, 0.012, 24, 1, false, -Math.PI * (arc / 2), Math.PI * arc)
  );

function builder() {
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
  return { group, add };
}

// Mèches réparties sur l'arrière du crâne : le cou et le visage restent dégagés.
function strands(add, material, count, radius, length, thick, flat) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const a = Math.PI + (t - 0.5) * Math.PI * 0.78;
    const r = radius * (0.97 + 0.05 * Math.sin(i * 1.9));
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r * flat;
    const len = length * (0.9 + 0.18 * Math.abs(Math.sin(i * 2.3)));
    add(tubeGeo(thick, len), material, x, 0.01 - len / 2, z, 0.05, a, 0);
    add(sphereGeo(thick * 0.9), material, x * 1.02, 0.01 - len, z * 1.02);
  }
}

export function buildHair(style, color, accent, head) {
  // Un léger brillant fait lire les mèches, y compris sur les cheveux noirs.
  const hairMat = new THREE.MeshStandardMaterial({ color, roughness: 0.68, metalness: 0.08 });
  const clothMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.92, metalness: 0.02 });
  const { group, add } = builder();
  const materials = [hairMat, clothMat];
  const H = head || DEFAULT_HEAD;
  const flat = H.rz / H.rx;
  // Calotte : 3 à 5 % plus large que le crâne, jamais plus.
  const cap = (theta, k = 1.05) => capGeo(H.rx * k, H.ry * k, H.rz * k, theta);
  const back = (k, h, arc, y) => add(shellGeo(H.rx * k, h, arc), hairMat, 0, y, -H.rz * 0.04, 0, 0, 0, 1, 1, flat);

  switch (style) {
    case 'court':
      add(cap(0.46), hairMat, 0, 0.002, -0.004);
      add(boxGeo(H.rx * 2.05, 0.026, 0.05), hairMat, 0, H.ry * 0.44, H.rz * 0.62, -0.3, 0, 0);
      break;
    case 'fade':
      add(cap(0.42, 1.02), hairMat, 0, 0.004, -0.004);
      add(boxGeo(0.02, 0.045, 0.045), hairMat, -H.rx * 1.02, -0.005, 0.004);
      add(boxGeo(0.02, 0.045, 0.045), hairMat, H.rx * 1.02, -0.005, 0.004);
      break;
    case 'afro':
      // Volume rond autour du crâne, ouvert sur le visage.
      add(cap(0.5, 1.42), hairMat, 0, 0.006, -0.004);
      back(1.38, H.ry * 1.15, 0.76, -H.ry * 0.42);
      break;
    case 'locks':
      add(cap(0.48), hairMat, 0, 0.002, -0.004);
      strands(add, hairMat, 12, H.rx * 1.04, 0.2, 0.015, flat);
      break;
    case 'tresses':
      add(cap(0.48), hairMat, 0, 0.002, -0.004);
      strands(add, hairMat, 10, H.rx * 1.02, 0.3, 0.011, flat);
      break;
    case 'chignon':
      add(cap(0.46), hairMat, 0, 0.002, -0.004);
      add(sphereGeo(H.ry * 0.56), hairMat, 0, H.ry * 0.42, -H.rz * 1.02, 0, 0, 0, 1.05, 0.92, 1.05);
      break;
    case 'carre':
      add(cap(0.46), hairMat, 0, 0.002, -0.004);
      back(1.04, H.ry * 1.75, 0.62, -H.ry * 0.44);
      break;
    case 'long':
      add(cap(0.46), hairMat, 0, 0.002, -0.004);
      back(1.06, H.ry * 3.1, 0.58, -H.ry * 1.1);
      break;
    case 'queue':
      add(cap(0.46), hairMat, 0, 0.002, -0.004);
      add(sphereGeo(H.rx * 0.5), hairMat, 0, H.ry * 0.1, -H.rz * 0.96);
      add(tubeGeo(0.03, H.ry * 2.7), hairMat, 0, -H.ry * 1.25, -H.rz * 1.02, 0.14, 0, 0);
      break;
    case 'foulard':
      add(cap(0.5, 1.1), clothMat, 0, 0.002, -0.004);
      add(shellGeo(H.rx * 1.1, H.ry * 1.5, 0.7), clothMat, 0, -H.ry * 0.5, -H.rz * 0.04, 0, 0, 0, 1, 1, flat);
      add(sphereGeo(0.038), clothMat, 0, -H.ry * 0.3, -H.rz * 1.15);
      break;
    default:
      break;
  }
  return { group, materials };
}

export function buildBeard(kind, color, head) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.0 });
  const { group, add } = builder();
  const materials = [mat];
  const H = head || DEFAULT_HEAD;
  const moustache = () => add(boxGeo(0.058, 0.014, 0.022), mat, 0, -H.ry * 0.48, H.rz * 0.9, -0.05, 0, 0);
  if (kind === 'moustache') moustache();
  if (kind === 'bouc') {
    moustache();
    add(boxGeo(0.048, 0.05, 0.03), mat, 0, -H.ry * 0.95, H.rz * 0.75, 0.05, 0, 0);
  }
  return { group, materials };
}

export function buildHeadCap(kind, head) {
  const { group, add } = builder();
  const H = head || DEFAULT_HEAD;
  const materials = [];
  if (kind === 'casque') {
    const shell = new THREE.MeshStandardMaterial({ color: '#f2b73c', roughness: 0.42, metalness: 0.1 });
    const dark = new THREE.MeshStandardMaterial({ color: '#2b2b33', roughness: 0.7 });
    materials.push(shell, dark);
    // Coque posée sur le crâne, ourlet au niveau des oreilles.
    add(capGeo(H.rx * 1.2, H.ry * 1.18, H.rz * 1.2, 0.5), shell, 0, H.ry * 0.06, -0.004);
    add(brimGeo(H.rx * 1.5, 1), shell, 0, H.ry * 0.02, -0.004, 0, 0, 0, 1, 1, H.rz / H.rx);
    add(boxGeo(0.048, 0.028, 0.048), dark, 0, H.ry * 1.3, -0.004);
    add(boxGeo(H.rx * 1.7, 0.016, 0.08), shell, 0, H.ry * 1.2, H.rz * 0.3, -0.16, 0, 0);
  }
  if (kind === 'casquette') {
    const cloth = new THREE.MeshStandardMaterial({ color: '#232a40', roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: '#151a26', roughness: 0.8 });
    materials.push(cloth, dark);
    add(capGeo(H.rx * 1.12, H.ry * 1.1, H.rz * 1.12, 0.48), cloth, 0, H.ry * 0.03, -0.006);
    add(brimGeo(H.rx * 1.6, 0.55), dark, 0, -0.002, H.rz * 0.24, -0.06, 0, 0, 1, 1, H.rz / H.rx);
    add(sphereGeo(0.012), cloth, 0, H.ry * 1.26, -0.006);
  }
  return { group, materials };
}

export const HAIR_COLORS = [
  ['#241b18', 'Noir'],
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