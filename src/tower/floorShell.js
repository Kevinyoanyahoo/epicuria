import * as THREE from 'three';
import { ROOM } from './config.js';
import { mat, basic, box, at, PALETTE } from './props.js';
import { labelTexture } from './textures.js';

// Coque réutilisable : dalle, baies vitrées tout autour, plafond lumineux, noyau d'ascenseur.
export function buildShell(quality) {
  const group = new THREE.Group();
  const { w, d, h, core } = ROOM;

  const slab = box(w + 0.6, 0.3, d + 0.6, '#1a1526');
  slab.position.y = -0.16;
  group.add(slab);

  const ceiling = box(w + 0.6, 0.25, d + 0.6, '#241d38');
  ceiling.name = 'ceiling';
  ceiling.position.y = h + 0.12;
  group.add(ceiling);

  const glassMat = new THREE.MeshPhongMaterial({
    color: '#a9dcea',
    transparent: true,
    opacity: 0.2,
    shininess: 90,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const walls = [
    [w, 0, -d / 2, 0],
    [w, 0, d / 2, 0],
    [d, -w / 2, 0, Math.PI / 2],
    [d, w / 2, 0, Math.PI / 2],
  ];
  walls.forEach(([len, x, z, ry]) => {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, h), glassMat);
    pane.position.set(x, h / 2, z);
    pane.rotation.y = ry;
    group.add(pane);
  });

  // Montants instanciés + linteaux.
  const per = Math.round((w * 2 + d * 2) / 2.9);
  const mullions = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, h, 0.14), mat('#2a2148'), per);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  let idx = 0;
  const halfW = w / 2;
  const halfD = d / 2;
  for (let i = 0; i < per; i++) {
    const t = i / per;
    const edge = Math.floor(t * 4);
    const local = (t * 4) % 1;
    let x = 0;
    let z = 0;
    if (edge === 0) { x = -halfW + local * w; z = -halfD; }
    else if (edge === 1) { x = halfW; z = -halfD + local * d; }
    else if (edge === 2) { x = halfW - local * w; z = halfD; }
    else { x = -halfW; z = halfD - local * d; }
    m4.compose(new THREE.Vector3(x, h / 2, z), q, s);
    mullions.setMatrixAt(idx++, m4);
  }
  mullions.count = idx;
  mullions.instanceMatrix.needsUpdate = true;
  group.add(mullions);

  [[w + 0.2, 0.18, 0.2, 0, h - 0.1, -halfD], [w + 0.2, 0.18, 0.2, 0, h - 0.1, halfD],
    [0.2, 0.18, d + 0.2, -halfW, h - 0.1, 0], [0.2, 0.18, d + 0.2, halfW, h - 0.1, 0],
    [w + 0.2, 0.14, 0.2, 0, 0.1, -halfD], [w + 0.2, 0.14, 0.2, 0, 0.1, halfD],
    [0.2, 0.14, d + 0.2, -halfW, 0.1, 0], [0.2, 0.14, d + 0.2, halfW, 0.1, 0]].forEach(([bw, bh, bd, x, y, z]) => {
    group.add(at(box(bw, bh, bd, '#2a2148'), x, y, z));
  });

  // Noyau d'ascenseur au centre.
  const body = box(core, h, core, '#2b2244');
  body.position.y = h / 2;
  group.add(body);
  const trim = box(core + 0.2, 0.16, core + 0.2, '#3d3163');
  trim.position.y = h - 0.1;
  group.add(trim);
  [1.05, 2.35].forEach((y) => {
    const band = box(core + 0.08, 0.05, core + 0.08, PALETTE.neon, { emissive: new THREE.Color(PALETTE.neon), emissiveIntensity: 1.2 });
    band.position.y = y;
    group.add(band);
  });

  // Portes sur la face +z.
  const doorZ = core / 2 + 0.02;
  group.add(at(box(3.1, 2.75, 0.16, '#151022'), 0, 1.38, doorZ));
  const doorMat = mat('#8f86b8', { emissive: new THREE.Color('#3a2f66'), emissiveIntensity: 0.35 });
  const left = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.5, 0.1), doorMat);
  const right = left.clone();
  left.position.set(-0.7, 1.25, doorZ + 0.12);
  right.position.set(0.7, 1.25, doorZ + 0.12);
  group.add(left, right);
  const halo = box(3.3, 0.06, 0.06, PALETTE.cyan, { emissive: new THREE.Color(PALETTE.cyan), emissiveIntensity: 1.5 });
  halo.position.set(0, 2.8, doorZ + 0.1);
  group.add(halo);
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture('ASCENSEUR', '#35e0ff'), transparent: true, depthWrite: false }));
  sign.scale.set(2.1, 0.52, 1);
  sign.position.set(0, 3.15, doorZ + 0.2);
  group.add(sign);

  // Plafonniers instanciés : leur intensité monte le soir.
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffe6b8' });
  const cols = Math.max(2, Math.round(w / 8));
  const rows = Math.max(2, Math.round(d / 7));
  const lamps = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 0.9), lampMat, cols * rows);
  let li = 0;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = -w / 2 + (i + 0.5) * (w / cols);
      const z = -d / 2 + (j + 0.5) * (d / rows);
      if (Math.abs(x) < core / 2 + 1.5 && Math.abs(z) < core / 2 + 1.5) continue;
      m4.compose(new THREE.Vector3(x, h - 0.06, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1));
      lamps.setMatrixAt(li++, m4);
    }
  }
  lamps.count = li;
  lamps.instanceMatrix.needsUpdate = true;
  group.add(lamps);

  const bounds = { minX: -w / 2 + 0.6, maxX: w / 2 - 0.6, minZ: -d / 2 + 0.6, maxZ: d / 2 - 0.6 };
  const colliders = [{ x: 0, z: 0, w: core, d: core, tall: true }];

  return { group, glassMat, lampMat, lamps, bounds, colliders, doorLeft: left, doorRight: right };
}