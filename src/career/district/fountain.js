import * as THREE from 'three';
import { surface, glazing } from '../../tower/assets.js';
import { glowSprite } from '../../tower/lux.js';

// Fontaine 3D au centre de l'esplanade : bassin, vasques, colonne et jets d'eau.
export function buildFountain(assets) {
  const g = new THREE.Group();
  const stone = surface(assets, 'concrete', { repeat: [3, 1], color: '#ded3bd', roughness: 0.78, normalScale: 1.1 });
  const stoneDark = surface(assets, 'concrete', { repeat: [2, 1], color: '#b8ac96', roughness: 0.85 });
  const waterMat = glazing(assets, { color: '#6fa3b8', roughness: 0.06, metalness: 0.35 });

  const pool = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.6, 1.1, 40), stone);
  pool.position.y = 0.55;
  pool.castShadow = true;
  pool.receiveShadow = true;
  g.add(pool);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(6.7, 6.7, 0.32, 40), stoneDark);
  rim.position.y = 1.15;
  rim.castShadow = true;
  g.add(rim);

  const water = new THREE.Mesh(new THREE.CircleGeometry(5.9, 40), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 1.02;
  g.add(water);

  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.1, 1.2, 28), stone);
  tier1.position.y = 1.7;
  tier1.castShadow = true;
  g.add(tier1);
  const basin1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 0.42, 28), stoneDark);
  basin1.position.y = 2.42;
  basin1.castShadow = true;
  g.add(basin1);
  const water1 = new THREE.Mesh(new THREE.CircleGeometry(2.9, 28), waterMat);
  water1.rotation.x = -Math.PI / 2;
  water1.position.y = 2.62;
  g.add(water1);

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 1.1, 20), stone);
  tier2.position.y = 3.1;
  tier2.castShadow = true;
  g.add(tier2);
  const basin2 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.2, 0.34, 20), stoneDark);
  basin2.position.y = 3.7;
  g.add(basin2);
  const water2 = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), waterMat);
  water2.rotation.x = -Math.PI / 2;
  water2.position.y = 3.86;
  g.add(water2);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.5, 12), stone);
  finial.position.y = 4.4;
  g.add(finial);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), glazing(assets, { color: '#e8d6a8', roughness: 0.2, metalness: 0.6 }));
  crown.position.y = 5.2;
  g.add(crown);

  // Jets : fins, lumineux, animés.
  const jetMat = new THREE.MeshBasicMaterial({ color: '#dff2ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const jets = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.02, 1.5, 5), jetMat);
    jet.position.set(Math.cos(a) * 4.2, 1.9, Math.sin(a) * 4.2);
    g.add(jet);
    jets.push(jet);
  }
  const centre = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.03, 2.4, 6), jetMat);
  centre.position.y = 5.6;
  g.add(centre);
  jets.push(centre);

  const halo = glowSprite('#bfe4ff', 14, 0.22);
  halo.position.y = 1.2;
  g.add(halo);

  return {
    group: g,
    update(dt, t) {
      jets.forEach((j, i) => {
        const k = 0.75 + Math.sin(t * 3 + i * 0.9) * 0.22;
        j.scale.y = k;
        j.position.y = (i === jets.length - 1 ? 4.6 : 1.9) + k * 0.3;
      });
      halo.material.opacity = 0.16 + Math.sin(t * 1.6) * 0.05;
    },
  };
}