import * as THREE from 'three';

// Coiffures, barbes et couvre-chefs dessinés en mètres autour du CENTRE du crâne
// (+Y vers le haut, +Z vers l'avant, rayon du crâne ≈ 0.10 m). Le groupe est posé
// sur la tête du personnage : tout suit ses mouvements.

const GEOMETRIES = new Map();
const memo = (key, make) => {
  if (!GEOMETRIES.has(key)) GEOMETRIES.set(key, make());
  return GEOMETRIES.get(key);
};

// Calotte posée sur le crâne : `theta` est la fraction de PI couverte depuis le sommet.
const capGeo = (r, sy, theta) =>
  memo(`cap:${r}:${sy}:${theta}`, () => {
    const g = new THREE.SphereGeometry(r, 22, 14, 0, Math.PI * 2, 0, Math.PI * theta);
    g.scale(1, sy, 1);
    return g;
  });

const sphereGeo = (r) => memo(`sph:${r}`, () => new THREE.SphereGeometry(r, 18, 12));

// Pan de cheveux qui retombe dans le dos, jamais devant le visage.
const shellGeo = (r, h, arc) =>
  memo(`shell:${r}:${h}:${arc}`, () =>
    new THREE.CylinderGeometry(r, r * 0.92, h, 24, 1, true, Math.PI - (Math.PI * arc) / 2, Math.PI * arc)
  );

const tubeGeo = (r, h) => memo(`tube:${r}:${h}`, () => new THREE.CylinderGeometry(r * 0.72, r, h, 7, 1));

const boxGeo = (w, h, d) => memo(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d));

// Visière ou bord de casque : quartier de disque centré sur l'avant.
const brimGeo = (r, arc) =>
  memo(`brim:${r}:${arc}`, () =>
    new THREE.CylinderGeometry(r, r, 0.012, 24, 1, false, -Math.PI * (arc / 2), Math.PI * arc)
  );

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

// Mèches réparties sur l'arrière du crâne : le cou et le visage restent dégagés.
function strands(add, material, count, radius, length, thick) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const a = Math.PI + (t - 0.5) * Math.PI * 0.82;
    const r = radius * (0.95 + 0.07 * Math.sin(i * 1.9));
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    const len = length * (0.88 + 0.22 * Math.abs(Math.sin(i * 2.3)));
    add(tubeGeo(thick, len), material, x, 0.015 - len / 2, z, 0.05, a, 0);
    add(sphereGeo(thick * 0.9), material, x * 1.02, 0.015 - len, z * 1.02);
  }
}

export function buildHair(style, color, accent) {
  // Un léger brillant fait lire les mèches, y compris sur les cheveux noirs.
  const hairMat = new THREE.MeshStandardMaterial({ color, roughness: 0.68, metalness: 0.08 });
  const clothMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.92, metalness: 0.02 });
  const { group, add, materials } = builder();
  materials.push(hairMat, clothMat);

  switch (style) {
    case 'court':
      add(capGeo(0.104, 1.04, 0.46), hairMat, 0, 0.006, -0.006);
      add(boxGeo(0.15, 0.028, 0.05), hairMat, 0, 0.05, 0.06, -0.32, 0, 0);
      break;
    case 'fade':
      add(capGeo(0.1, 0.96, 0.42), hairMat, 0, 0.012, -0.006);
      add(boxGeo(0.022, 0.05, 0.05), hairMat, -0.091, 0.0, 0.006);
      add(boxGeo(0.022, 0.05, 0.05), hairMat, 0.091, 0.0, 0.006);
      break;
    case 'afro':
      add(sphereGeo(0.145), hairMat, 0, 0.032, -0.01, 0, 0, 0, 1.02, 0.98, 1.02);
      break;
    case 'locks':
      add(capGeo(0.105, 1.0, 0.48), hairMat, 0, 0.008, -0.006);
      strands(add, hairMat, 12, 0.09, 0.2, 0.016);
      break;
    case 'tresses':
      add(capGeo(0.105, 1.0, 0.48), hairMat, 0, 0.008, -0.006);
      strands(add, hairMat, 10, 0.088, 0.3, 0.012);
      break;
    case 'chignon':
      add(capGeo(0.104, 1.0, 0.46), hairMat, 0, 0.008, -0.006);
      add(sphereGeo(0.058), hairMat, 0, 0.05, -0.106, 0, 0, 0, 1.05, 0.9, 1.05);
      break;
    case 'carre':
      add(capGeo(0.106, 1.0, 0.46), hairMat, 0, 0.008, -0.006);
      add(shellGeo(0.108, 0.19, 0.62), hairMat, 0, -0.05, -0.008);
      break;
    case 'long':
      add(capGeo(0.106, 1.0, 0.46), hairMat, 0, 0.008, -0.006);
      add(shellGeo(0.11, 0.36, 0.58), hairMat, 0, -0.13, -0.012);
      break;
    case 'queue':
      add(capGeo(0.104, 1.0, 0.46), hairMat, 0, 0.008, -0.006);
      add(sphereGeo(0.042), hairMat, 0, 0.012, -0.098);
      add(tubeGeo(0.034, 0.3), hairMat, 0, -0.155, -0.106, 0.16, 0, 0);
      break;
    case 'foulard':
      add(capGeo(0.113, 1.0, 0.52), clothMat, 0, 0.008, -0.006);
      add(shellGeo(0.113, 0.16, 0.7), clothMat, 0, -0.06, -0.008);
      add(sphereGeo(0.04), clothMat, 0, -0.03, -0.118);
      break;
    default:
      break;
  }
  return { group, materials };
}

export function buildBeard(kind, color) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.0 });
  const { group, add, materials } = builder();
  materials.push(mat);
  const moustache = () => add(boxGeo(0.06, 0.014, 0.022), mat, 0, -0.05, 0.086, -0.05, 0, 0);
  if (kind === 'moustache') moustache();
  if (kind === 'bouc') {
    moustache();
    add(boxGeo(0.05, 0.05, 0.03), mat, 0, -0.1, 0.072, 0.05, 0, 0);
  }
  return { group, materials };
}

export function buildHeadCap(kind) {
  const { group, add, materials } = builder();
  if (kind === 'casque') {
    const shell = new THREE.MeshStandardMaterial({ color: '#f2b73c', roughness: 0.42, metalness: 0.1 });
    const dark = new THREE.MeshStandardMaterial({ color: '#2b2b33', roughness: 0.7 });
    materials.push(shell, dark);
    add(capGeo(0.122, 0.92, 0.5), shell, 0, 0.034, -0.004);
    add(brimGeo(0.142, 1), shell, 0, 0.016, -0.004);
    add(boxGeo(0.05, 0.03, 0.05), dark, 0, 0.13, -0.004);
    add(boxGeo(0.13, 0.018, 0.085), shell, 0, 0.12, 0.028, -0.16, 0, 0);
  }
  if (kind === 'casquette') {
    const cloth = new THREE.MeshStandardMaterial({ color: '#232a40', roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: '#151a26', roughness: 0.8 });
    materials.push(cloth, dark);
    add(capGeo(0.112, 0.95, 0.48), cloth, 0, 0.022, -0.006);
    add(brimGeo(0.152, 0.55), dark, 0, -0.004, 0.022, -0.06, 0, 0);
    add(sphereGeo(0.013), cloth, 0, 0.126, -0.006);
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