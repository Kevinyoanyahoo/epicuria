import * as THREE from 'three';
import { glowTexture } from './textures.js';
import { sunsetSky, buildSkyline } from './cityArt.js';

// Ciel, soleil, fleuve et skyline : décor lointain, jamais détruit.
// Direction artistique « jeu de ville des années 2000 » : ciel saturé, soleil bas,
// façades peintes variées, brume de chaleur et brouillard coloré.
export function createEnvironment(quality) {
  const group = new THREE.Group();
  group.name = 'environment';

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(700, quality.skySegments, 12),
    new THREE.MeshBasicMaterial({ map: sunsetSky(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  group.add(sky);

  const sun = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  sun.scale.set(250, 250, 1);
  group.add(sun);

  const lagoon = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 1400),
    new THREE.MeshBasicMaterial({ color: '#6d3f56', fog: false })
  );
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.set(0, -30, -520);
  group.add(lagoon);

  const shimmer = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 940),
    new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  shimmer.rotation.x = -Math.PI / 2;
  shimmer.position.set(-60, -29.4, -430);
  group.add(shimmer);

  // Skyline peinte : trois familles de façades, toits, réservoirs et antennes.
  const skyline = buildSkyline({ count: quality.buildings, span: quality.citySpan, baseY: -30, seed: 4 });
  group.add(skyline.group);

  // Palmiers sur une bande côtière basse.
  const trunkGeo = new THREE.CylinderGeometry(0.5, 0.9, 26, 6);
  const leafGeo = new THREE.ConeGeometry(7, 9, 5);
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#3a2a20', fog: false });
  const leafMat = new THREE.MeshLambertMaterial({ color: '#2a5a38', fog: false });
  const palms = new THREE.InstancedMesh(trunkGeo, trunkMat, quality.palms);
  const fronds = new THREE.InstancedMesh(leafGeo, leafMat, quality.palms);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const span = quality.citySpan;
  for (let i = 0; i < quality.palms; i++) {
    const angle = (i / quality.palms) * Math.PI * 2 + 0.6;
    const radius = span * 0.34;
    pos.set(Math.cos(angle) * radius, -17, Math.sin(angle) * radius);
    m.compose(pos, q, new THREE.Vector3(1, 1, 1));
    palms.setMatrixAt(i, m);
    pos.y = -5;
    m.compose(pos, q, new THREE.Vector3(1, 1, 1));
    fronds.setMatrixAt(i, m);
  }
  palms.instanceMatrix.needsUpdate = true;
  fronds.instanceMatrix.needsUpdate = true;
  palms.frustumCulled = false;
  fronds.frustumCulled = false;
  group.add(palms, fronds);

  const mats = skyline.materials;
  const night = new THREE.Color('#4a3a72');
  const day = new THREE.Color('#fff2dc');
  let phase = 0.42; // départ : fin d'après-midi

  return {
    group,
    cityMaterial: mats[0],
    cityMaterials: mats,
    get phase() {
      return phase;
    },
    set phase(v) {
      phase = v % 1;
    },
    // p = 0 aube, 0.25 midi, 0.5 crépuscule, 0.75 nuit
    update(dt, speed = 1 / 300) {
      phase = (phase + dt * speed) % 1;
      const elevation = Math.sin(phase * Math.PI * 2);
      const light = Math.max(0, Math.min(1, elevation * 1.5 + 0.22));
      const angle = phase * Math.PI * 2;
      sun.position.set(Math.cos(angle) * 480, elevation * 300 + 14, Math.sin(angle) * 480);
      sun.material.opacity = Math.max(0.3, Math.min(1, elevation * 2 + 0.7));
      sky.material.color.copy(night).lerp(day, light);
      shimmer.material.opacity = 0.18 + light * 0.4;
      mats.forEach((mt) => {
        mt.emissiveIntensity = 0.14 + (1 - light) * 1.2;
      });
      return { light, warm: 1 - Math.min(1, Math.max(0, elevation * 2)), sunX: sun.position.x, sunZ: sun.position.z };
    },
  };
}

export const FOG_DAY = new THREE.Color('#ffa878');
export const FOG_NIGHT = new THREE.Color('#2a1c3d');