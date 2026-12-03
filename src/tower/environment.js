import * as THREE from 'three';
import { skyTexture, glowTexture, facadeTexture } from './textures.js';

// Ciel, soleil, lagune et skyline africaine : décor lointain, jamais détruit.
export function createEnvironment(quality) {
  const group = new THREE.Group();
  group.name = 'environment';

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(700, quality.skySegments, 12),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  group.add(sky);

  const sun = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  sun.scale.set(180, 180, 1);
  group.add(sun);

  const lagoon = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 1400),
    new THREE.MeshBasicMaterial({ color: '#12314a', fog: false })
  );
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.set(0, -30, -520);
  group.add(lagoon);

  const shimmer = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 900),
    new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  shimmer.rotation.x = -Math.PI / 2;
  shimmer.position.set(0, -29.4, -430);
  group.add(shimmer);

  // Skyline : tours instanciées sur deux couronnes.
  const count = quality.buildings;
  const facade = facadeTexture();
  const cityMat = new THREE.MeshLambertMaterial({
    color: '#2a2148',
    map: facade,
    emissive: new THREE.Color('#ffc47a'),
    emissiveMap: facade,
    emissiveIntensity: 0.1,
    fog: false,
  });
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, count);
  city.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const span = quality.citySpan;
  for (let i = 0; i < count; i++) {
    const ring = i % 3 === 0 ? 1 : 0;
    const angle = (i / count) * Math.PI * 2 + (ring ? 0.35 : 0);
    const radius = ring ? span * 0.55 + Math.random() * span * 0.3 : span * 0.42 + Math.random() * span * 0.16;
    const w = 12 + Math.random() * 22;
    const d = 12 + Math.random() * 22;
    const h = 40 + Math.random() * (ring ? 120 : 190);
    pos.set(Math.cos(angle) * radius, -30 + h / 2, Math.sin(angle) * radius);
    scale.set(w, h, d);
    m.compose(pos, q, scale);
    city.setMatrixAt(i, m);
  }
  city.instanceMatrix.needsUpdate = true;
  city.frustumCulled = false;
  group.add(city);

  // Palmiers sur une bande côtière basse.
  const trunkGeo = new THREE.CylinderGeometry(0.5, 0.9, 26, 6);
  const leafGeo = new THREE.ConeGeometry(7, 9, 5);
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#3a2a20', fog: false });
  const leafMat = new THREE.MeshLambertMaterial({ color: '#1f4a34', fog: false });
  const palms = new THREE.InstancedMesh(trunkGeo, trunkMat, quality.palms);
  const fronds = new THREE.InstancedMesh(leafGeo, leafMat, quality.palms);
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

  const night = new THREE.Color('#5d4f8f');
  const day = new THREE.Color('#ffffff');
  const horizonNight = new THREE.Color('#241a3d');
  const horizonDay = new THREE.Color('#ffd0a0');
  let phase = 0.42; // départ : fin d'après-midi

  return {
    group,
    cityMaterial: cityMat,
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
      sun.position.set(Math.cos(angle) * 480, elevation * 330 + 18, Math.sin(angle) * 480);
      sun.material.opacity = Math.max(0.15, Math.min(1, elevation * 2 + 0.55));
      sky.material.color.copy(night).lerp(day, light);
      shimmer.material.opacity = 0.12 + light * 0.4;
      cityMat.emissiveIntensity = 0.08 + (1 - light) * 1.15;
      return { light, warm: 1 - Math.min(1, Math.max(0, elevation * 2)), sunX: sun.position.x, sunZ: sun.position.z };
    },
  };
}

export const FOG_DAY = new THREE.Color('#ffb98a');
export const FOG_NIGHT = new THREE.Color('#241a3d');