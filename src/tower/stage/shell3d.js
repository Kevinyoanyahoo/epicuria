import * as THREE from 'three';
import { ROOM } from '../config.js';
import { floorTexture } from '../props.js';

// Même coque que les étages de la tour : dalle, baies vitrées tout autour,
// plafond lumineux, plinthes et montants. Les salles de mission, le comité et
// les appels d'offres baignent ainsi dans le même décor que le hall.
export const H = ROOM.h;

export function buildShell({ w, d, kind = 'stone', quality } = {}) {
  const group = new THREE.Group();
  const halfW = w / 2;
  const halfD = d / 2;
  const h = ROOM.h;

  const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.3, d + 0.6), new THREE.MeshStandardMaterial({ color: '#3b3152', roughness: 0.9, metalness: 0.04 }));
  slab.position.y = -0.16;
  group.add(slab);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ color: '#ffffff', map: floorTexture(kind), roughness: 0.9, metalness: 0.03 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.01;
  floor.name = 'floor';
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.25, d + 0.6), new THREE.MeshStandardMaterial({ color: '#3a3050', roughness: 0.9 }));
  ceiling.name = 'ceiling';
  ceiling.position.y = h + 0.12;
  group.add(ceiling);

  const glassMat = new THREE.MeshPhongMaterial({
    color: '#a9dcea',
    transparent: true,
    opacity: 0.18,
    shininess: 90,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#4a3f66', roughness: 0.7, metalness: 0.15 });
  const panes = [];
  [
    [w, 0, -halfD, 0],
    [w, 0, halfD, 0],
    [d, -halfW, 0, Math.PI / 2],
    [d, halfW, 0, Math.PI / 2],
  ].forEach(([len, x, z, ry]) => {
    const geo = new THREE.PlaneGeometry(len, h);
    const pane = new THREE.Mesh(geo, glassMat);
    pane.position.set(x, h / 2, z);
    pane.rotation.y = ry;
    panes.push(geo);
    group.add(pane);
  });

  // Montants et linteaux, comme les baies des étages.
  const per = Math.max(4, Math.round((w * 2 + d * 2) / 2.9));
  const mullions = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, h, 0.14), trimMat, per);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < per; i++) {
    const t = (i / per) * 4;
    const edge = Math.floor(t);
    const local = t % 1;
    let x = 0;
    let z = 0;
    if (edge === 0) { x = -halfW + local * w; z = -halfD; }
    else if (edge === 1) { x = halfW; z = -halfD + local * d; }
    else if (edge === 2) { x = halfW - local * w; z = halfD; }
    else { x = -halfW; z = halfD - local * d; }
    m4.compose(new THREE.Vector3(x, h / 2, z), q, one);
    mullions.setMatrixAt(i, m4);
  }
  mullions.instanceMatrix.needsUpdate = true;
  group.add(mullions);

  const railGeo = new THREE.BoxGeometry(1, 1, 1);
  [
    [w + 0.2, 0.18, 0.2, 0, h - 0.1, -halfD], [w + 0.2, 0.18, 0.2, 0, h - 0.1, halfD],
    [0.2, 0.18, d + 0.2, -halfW, h - 0.1, 0], [0.2, 0.18, d + 0.2, halfW, h - 0.1, 0],
    [w + 0.2, 0.14, 0.2, 0, 0.1, -halfD], [w + 0.2, 0.14, 0.2, 0, 0.1, halfD],
    [0.2, 0.14, d + 0.2, -halfW, 0.1, 0], [0.2, 0.14, d + 0.2, halfW, 0.1, 0],
  ].forEach(([bw, bh, bd, x, y, z]) => {
    const m = new THREE.Mesh(railGeo, trimMat);
    m.scale.set(bw, bh, bd);
    m.position.set(x, y, z);
    group.add(m);
  });

  // Plafonniers : même halo chaud que les étages.
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffe6b8' });
  const cols = Math.max(2, Math.round(w / 8));
  const rows = Math.max(2, Math.round(d / 7));
  const lampGeo = new THREE.PlaneGeometry(3.2, 0.9);
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, cols * rows);
  let li = 0;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = -halfW + (i + 0.5) * (w / cols);
      const z = -halfD + (j + 0.5) * (d / rows);
      m4.compose(new THREE.Vector3(x, h - 0.06, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), one);
      lamps.setMatrixAt(li++, m4);
    }
  }
  lamps.count = li;
  lamps.instanceMatrix.needsUpdate = true;
  group.add(lamps);

  return {
    group,
    floor,
    glassMat,
    lampMat,
    bounds: { minX: -halfW + 0.5, maxX: halfW - 0.5, minZ: -halfD + 0.5, maxZ: halfD - 0.5 },
    dispose() {
      slab.geometry.dispose();
      floor.geometry.dispose();
      ceiling.geometry.dispose();
      panes.forEach((g) => g.dispose());
      mullions.geometry.dispose();
      railGeo.dispose();
      lampGeo.dispose();
      glassMat.dispose();
      lampMat.dispose();
      trimMat.dispose();
      floor.material.dispose();
      slab.material.dispose();
      ceiling.material.dispose();
    },
  };
}