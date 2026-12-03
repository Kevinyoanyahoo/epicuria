import * as THREE from 'three';
import { billboardTexture, riverTexture } from '../../tower/cityArt.js';
import { glowSprite, glowTexture } from '../../tower/lux.js';
import { surface } from '../../tower/assets.js';

// Kinshasa vivante autour de l'esplanade : boulevard, circulation, passants,
// vendeurs de rue, palmiers et manguiers, lampadaires, panneaux fictifs, fleuve.
const CAR_COLORS = ['#ffd23f', '#ffd23f', '#e8eef2', '#2b3440', '#b23b3b', '#3a6ea5', '#8f9aa6', '#c98a3c'];
const SHIRTS = ['#e05a4a', '#3f8fb5', '#e0b64a', '#7a5ea8', '#4a9c72', '#d98a4a', '#c94a7a', '#5a6bb0'];

export function buildStreet({ quality, assets, models }) {
  const level = (quality && quality.level) || 'medium';
  const dens = level === 'low' ? 0.34 : level === 'medium' ? 0.68 : 1;
  const carCount = Math.max(4, Math.round(24 * dens));
  const pedCount = Math.max(6, Math.round(36 * dens));
  const treeCount = Math.max(6, Math.round(16 * dens));
  const group = new THREE.Group();
  const rnd = (() => {
    let s = 1337;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  })();

  /* ---------- boulevard ---------- */
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 18),
    surface(assets, 'asphalt', { repeat: [46, 3], color: '#77737a', roughness: 0.96 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, -64);
  road.receiveShadow = true;
  group.add(road);

  const walkMat = surface(assets, 'paving', { repeat: [64, 1], color: '#c3b8aa', roughness: 0.9 });
  const metalMat = surface(assets, 'metal', { repeat: [1, 2], color: '#3a3a44', roughness: 0.5, metalness: 0.7 });
  [-54.5, -73.5].forEach((z) => {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(320, 0.24, 3.4), walkMat);
    walk.position.set(0, 0.12, z);
    walk.receiveShadow = true;
    group.add(walk);
  });

  // Marquage au sol, en un seul appel de rendu.
  const dashMat = new THREE.MeshBasicMaterial({ color: '#f2e6c8' });
  const dashGeo = new THREE.BoxGeometry(3.2, 0.05, 0.28);
  const lanes = [-64, -61, -67];
  const dashes = new THREE.InstancedMesh(dashGeo, dashMat, 93 * lanes.length);
  const dm = new THREE.Matrix4();
  let di = 0;
  for (let i = -46; i <= 46; i++) {
    lanes.forEach((z) => {
      dm.makeTranslation(i * 3.2, 0.06, z);
      dashes.setMatrixAt(di++, dm);
    });
  }
  dashes.instanceMatrix.needsUpdate = true;
  dashes.frustumCulled = false;
  group.add(dashes);

  /* ---------- voitures instanciées ---------- */
  const cars = [];
  for (let i = 0; i < carCount; i++) {
    const lane = i % 4;
    const dir = lane % 2 === 0 ? 1 : -1;
    cars.push({
      x: -150 + rnd() * 300,
      z: -58.5 - lane * 3.4,
      dir,
      speed: 9 + rnd() * 8,
      color: CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)],
      tall: rnd() > 0.72,
    });
  }
  const bodyGeo = new THREE.BoxGeometry(4.4, 1.1, 2);
  const cabinGeo = new THREE.BoxGeometry(2.3, 0.95, 1.85);
  const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.35 });
  const cabinMat = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.2, color: '#26303c' });
  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, cars.length);
  const cabins = new THREE.InstancedMesh(cabinGeo, cabinMat, cars.length);
  const lightMat = new THREE.MeshBasicMaterial({ color: '#fff2c0' });
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.2, 0.5), lightMat, cars.length * 2);
  const col = new THREE.Color();
  cars.forEach((c, i) => {
    bodies.setColorAt(i, col.set(c.color));
  });
  bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cabins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  lights.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bodies.frustumCulled = false;
  cabins.frustumCulled = false;
  lights.frustumCulled = false;
  group.add(bodies, cabins, lights);

  /* ---------- passants instanciés ---------- */
  const peds = [];
  for (let i = 0; i < pedCount; i++) {
    const side = i % 2 === 0 ? -53.5 : -74.5;
    peds.push({
      x: -120 + rnd() * 240,
      z: side + (rnd() - 0.5) * 1.6,
      dir: rnd() > 0.5 ? 1 : -1,
      speed: 0.9 + rnd() * 0.9,
      color: SHIRTS[Math.floor(rnd() * SHIRTS.length)],
      phase: rnd() * 6.28,
    });
  }
  const pedBodyGeo = new THREE.CylinderGeometry(0.2, 0.24, 1.05, 6);
  pedBodyGeo.translate(0, 0.55, 0);
  const pedHeadGeo = new THREE.SphereGeometry(0.17, 7, 5);
  pedHeadGeo.translate(0, 1.3, 0);
  const pedBodies = new THREE.InstancedMesh(pedBodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), peds.length);
  const pedHeads = new THREE.InstancedMesh(pedHeadGeo, new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.9 }), peds.length);
  peds.forEach((p, i) => pedBodies.setColorAt(i, col.set(p.color)));
  pedBodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pedHeads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pedBodies.frustumCulled = false;
  pedHeads.frustumCulled = false;
  group.add(pedBodies, pedHeads);

  /* ---------- arbres ---------- */
  const trees = [];
  const trunkMat = surface(assets, 'wood', { repeat: [1, 3], color: '#7a5a3c', roughness: 0.95 });
  const leafMats = [
    surface(assets, 'grass', { repeat: [2, 2], color: '#3d6b3a', roughness: 0.95 }),
    surface(assets, 'grass', { repeat: [2, 2], color: '#4f7d42', roughness: 0.95 }),
  ];
  for (let i = 0; i < treeCount; i++) {
    const palm = i % 2 === 0;
    const ang = (i / treeCount) * Math.PI * 2 + 0.5;
    const rad = 31 + rnd() * 9;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const tree = new THREE.Group();
    // Modèle GLB (Quaternius) s'il a été déposé dans public/assets/models/.
    const glb = palm ? models && models.palm : models && models.mango;
    if (glb) {
      const clone = glb.clone(true);
      clone.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      tree.add(clone);
      tree.userData.crown = clone;
      tree.userData.phase = rnd() * 6.28;
      tree.position.set(x, 0, z);
      tree.rotation.y = rnd() * 6.28;
      group.add(tree);
      trees.push(tree);
      return;
    }
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, palm ? 9 : 5, 6), trunkMat);
    trunk.position.y = palm ? 4.5 : 2.5;
    trunk.castShadow = true;
    tree.add(trunk);
    const crown = new THREE.Group();
    crown.position.y = palm ? 9 : 5;
    if (palm) {
      for (let k = 0; k < 6; k++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5.4, 4), leafMats[k % 2]);
        const a = (k / 6) * Math.PI * 2;
        leaf.position.set(Math.cos(a) * 1.9, 0.3, Math.sin(a) * 1.9);
        leaf.rotation.z = Math.cos(a) * 1.05;
        leaf.rotation.x = Math.sin(a) * 1.05;
        crown.add(leaf);
      }
    } else {
      [[0, 0.6, 0], [1.1, 0, 0.6], [-1.1, -0.2, -0.4]].forEach(([ox, oy, oz], k) => {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(1.9 - k * 0.25, 8, 6), leafMats[k % 2]);
        ball.position.set(ox, oy, oz);
        crown.add(ball);
      });
    }
    tree.add(crown);
    tree.position.set(x, 0, z);
    tree.rotation.y = rnd() * 6.28;
    tree.userData.crown = crown;
    tree.userData.phase = rnd() * 6.28;
    group.add(tree);
    trees.push(tree);
  }

  /* ---------- lampadaires ---------- */
  if (level !== 'low') {
    const poleMat = metalMat;
    for (let i = -5; i <= 5; i++) {
      [-52.5, -75.5].forEach((z) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7, 5), poleMat);
        pole.position.set(i * 26, 3.5, z);
        group.add(pole);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe6b0' }));
        head.position.set(i * 26, 7.1, z);
        group.add(head);
        const halo = glowSprite('#ffd79a', 4.6, 0.4);
        halo.position.set(i * 26, 7.1, z);
        group.add(halo);
      });
    }
  }

  /* ---------- panneaux publicitaires fictifs ---------- */
  const ADS = [
    ['MOKO', 'boisson locale', '#241a3d', '#ff7a4a'],
    ['KIVU AIR', 'vols du soir', '#1b2f45', '#54d6c2'],
    ['NGAA', 'mobile money', '#3a1f2e', '#ffc928'],
  ];
  ADS.forEach(([t, s, bg, ac], i) => {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 4.5),
      new THREE.MeshBasicMaterial({ map: billboardTexture(t, s, bg, ac), side: THREE.DoubleSide })
    );
    panel.position.set(-84 + i * 84, 8, -83);
    group.add(panel);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 6, 5), metalMat);
    pole.position.set(-84 + i * 84, 3, -83);
    group.add(pole);
    const glow = glowSprite(ac, 12, 0.22);
    glow.position.set(-84 + i * 84, 8, -82.4);
    group.add(glow);
  });

  /* ---------- vendeurs de rue ---------- */
  const vendorMat = surface(assets, 'wood', { repeat: [1, 1], color: '#8a5a3a', roughness: 0.9 });
  [-30, 4, 38].forEach((x, i) => {
    const stall = new THREE.Group();
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.2), vendorMat);
    table.position.y = 0.85;
    stall.add(table);
    [-1, 1].forEach((sx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.1), vendorMat);
      leg.position.set(sx, 0.42, 0);
      stall.add(leg);
    });
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.6, 8), new THREE.MeshStandardMaterial({ color: i % 2 ? '#e05a4a' : '#e9c37a', roughness: 0.95, side: THREE.DoubleSide }));
    umbrella.position.y = 2.5;
    stall.add(umbrella);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 5), vendorMat);
    pole.position.y = 1.25;
    stall.add(pole);
    const person = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.2, 6), new THREE.MeshStandardMaterial({ color: SHIRTS[(i + 3) % SHIRTS.length], roughness: 0.9 }));
    person.position.set(0.1, 0.6, -1.1);
    stall.add(person);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 5), new THREE.MeshStandardMaterial({ color: '#6b4a33' }));
    head.position.set(0.1, 1.42, -1.1);
    stall.add(head);
    stall.position.set(x, 0, -50.5);
    group.add(stall);
  });

  /* ---------- fleuve Congo ---------- */
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 320),
    new THREE.MeshBasicMaterial({ map: riverTexture() })
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.08, -250);
  group.add(river);

  const shimmer = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 280),
    new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#ffd9a0', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  shimmer.rotation.x = -Math.PI / 2;
  shimmer.position.set(-40, 0.12, -215);
  group.add(shimmer);

  /* ---------- animation ---------- */
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const pos = new THREE.Vector3();

  function update(dt, t) {
    cars.forEach((c, i) => {
      c.x += c.dir * c.speed * dt;
      if (c.x > 158) c.x = -158;
      if (c.x < -158) c.x = 158;
      q.setFromEuler(new THREE.Euler(0, c.dir > 0 ? 0 : Math.PI, 0));
      pos.set(c.x, 0.62, c.z);
      m4.compose(pos, q, one);
      bodies.setMatrixAt(i, m4);
      pos.set(c.x - c.dir * 0.2, c.tall ? 1.55 : 1.25, c.z);
      m4.compose(pos, q, new THREE.Vector3(1, c.tall ? 1.35 : 1, 1));
      cabins.setMatrixAt(i, m4);
      [-0.75, 0.75].forEach((off, k) => {
        pos.set(c.x + c.dir * 2.2, 0.62, c.z + off);
        m4.compose(pos, q, one);
        lights.setMatrixAt(i * 2 + k, m4);
      });
    });
    bodies.instanceMatrix.needsUpdate = true;
    cabins.instanceMatrix.needsUpdate = true;
    lights.instanceMatrix.needsUpdate = true;

    peds.forEach((p, i) => {
      p.x += p.dir * p.speed * dt;
      if (p.x > 130) p.x = -130;
      if (p.x < -130) p.x = 130;
      const bob = Math.abs(Math.sin(t * 4 + p.phase)) * 0.07;
      pos.set(p.x, bob, p.z);
      m4.compose(pos, new THREE.Quaternion(), one);
      pedBodies.setMatrixAt(i, m4);
      pedHeads.setMatrixAt(i, m4);
    });
    pedBodies.instanceMatrix.needsUpdate = true;
    pedHeads.instanceMatrix.needsUpdate = true;

    trees.forEach((tree) => {
      const crown = tree.userData.crown;
      crown.rotation.z = Math.sin(t * 1.1 + tree.userData.phase) * 0.06;
      crown.rotation.x = Math.cos(t * 0.9 + tree.userData.phase) * 0.04;
    });
    shimmer.material.opacity = 0.13 + Math.sin(t * 1.7) * 0.05;
  }

  return { group, update };
}