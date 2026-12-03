import * as THREE from 'three';
import { surface } from '../../tower/assets.js';

// Mobilier urbain et détails de sol : bancs, poubelles, bornes, touffes d'herbe.
export function buildFurniture(assets, quality) {
  const level = (quality && quality.level) || 'medium';
  const g = new THREE.Group();
  const wood = surface(assets, 'wood', { repeat: [2, 1], color: '#9a7550', roughness: 0.85 });
  const metal = surface(assets, 'metal', { repeat: [1, 1], color: '#3b3b45', roughness: 0.45, metalness: 0.75 });
  const stone = surface(assets, 'concrete', { repeat: [1, 1], color: '#cfc4ad', roughness: 0.85 });

  const benchGeo = new THREE.BoxGeometry(2.6, 0.12, 0.62);
  const legGeo = new THREE.BoxGeometry(0.12, 0.44, 0.5);
  const backGeo = new THREE.BoxGeometry(2.6, 0.5, 0.1);
  const binGeo = new THREE.CylinderGeometry(0.34, 0.3, 0.95, 10);
  const bollardGeo = new THREE.CylinderGeometry(0.13, 0.16, 0.85, 8);

  const benchCount = level === 'low' ? 4 : 8;
  for (let i = 0; i < benchCount; i++) {
    const a = (i / benchCount) * Math.PI * 2 + 0.35;
    const r = 21.5;
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(benchGeo, wood);
    seat.position.y = 0.46;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(backGeo, wood);
    back.position.set(0, 0.74, -0.26);
    back.castShadow = true;
    bench.add(back);
    [-0.95, 0.95].forEach((x) => {
      const leg = new THREE.Mesh(legGeo, metal);
      leg.position.set(x, 0.22, 0);
      bench.add(leg);
    });
    bench.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    bench.rotation.y = -a + Math.PI / 2;
    g.add(bench);
  }

  const binCount = level === 'low' ? 3 : 6;
  for (let i = 0; i < binCount; i++) {
    const a = (i / binCount) * Math.PI * 2 + 0.9;
    const bin = new THREE.Mesh(binGeo, metal);
    bin.position.set(Math.cos(a) * 20, 0.48, Math.sin(a) * 20);
    bin.castShadow = true;
    g.add(bin);
  }

  // Bornes basses en couronne autour de l'esplanade (un seul appel de rendu).
  const bollards = new THREE.InstancedMesh(bollardGeo, stone, 34);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    m4.makeTranslation(Math.cos(a) * 28.4, 0.42, Math.sin(a) * 28.4);
    bollards.setMatrixAt(i, m4);
  }
  bollards.instanceMatrix.needsUpdate = true;
  bollards.castShadow = true;
  g.add(bollards);

  // Touffes d'herbe et petites plantes.
  const tuftCount = level === 'low' ? 40 : level === 'medium' ? 90 : 150;
  const tuftGeo = new THREE.ConeGeometry(0.28, 0.7, 4);
  const tuftMat = surface(assets, 'grass', { repeat: [1, 1], color: '#6f8f4a', roughness: 1 });
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  for (let i = 0; i < tuftCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 30 + Math.random() * 9;
    m4.makeTranslation(Math.cos(a) * r, 0.3, Math.sin(a) * r);
    tufts.setMatrixAt(i, m4);
  }
  tufts.instanceMatrix.needsUpdate = true;
  g.add(tufts);

  return { group: g };
}