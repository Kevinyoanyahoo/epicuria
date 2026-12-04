import * as THREE from 'three';
import { billboardTexture, riverTexture } from '../../tower/cityArt.js';
import { glowSprite, glowTexture } from '../../tower/lux.js';
import { surface } from '../../tower/assets.js';

// Kinshasa vivante autour de l'esplanade : boulevard, circulation, passants,
// vendeurs de rue, palmiers et manguiers, lampadaires, panneaux fictifs, fleuve.
// Palme : lame courbée qui s'affine vers la pointe et retombe, pivot à la base.
function frondMesh(len, width, droop, material) {
  const g = new THREE.PlaneGeometry(len, width, 10, 1);
  g.translate(len / 2, 0, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) / len;
    pos.setY(i, pos.getY(i) * (1 - t * 0.8));
    pos.setZ(i, -droop * t * t * len * 0.62);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.castShadow = true;
  return m;
}

const CAR_COLORS = ['#ffd23f', '#ffd23f', '#e8eef2', '#2b3440', '#b23b3b', '#3a6ea5', '#8f9aa6', '#c98a3c'];
const SHIRTS = ['#e05a4a', '#3f8fb5', '#e0b64a', '#7a5ea8', '#4a9c72', '#d98a4a', '#c94a7a', '#5a6bb0'];

export function buildStreet({ quality, assets, models }) {
  const level = (quality && quality.level) || 'medium';
  const dens = level === 'low' ? 0.34 : level === 'medium' ? 0.68 : 1;
  const carCount = Math.max(8, Math.round(34 * dens));
  const pedCount = Math.max(10, Math.round(48 * dens));
  const treeCount = Math.max(9, Math.round(21 * dens));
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

  /* ---------- voitures instanciées : carrosserie, vitres, roues, phares ---------- */
  const cars = [];
  for (let i = 0; i < carCount; i++) {
    const lane = i % 4;
    const dir = lane % 2 === 0 ? 1 : -1;
    const speed = 7.5 + rnd() * 7;
    cars.push({
      x: -150 + rnd() * 300,
      z: -58.5 - lane * 3.4,
      dir,
      speed,
      target: speed,
      color: CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)],
      tall: rnd() > 0.74,
      wheel: rnd() * 6.28,
      bob: rnd() * 6.28,
    });
  }
  const paintMat = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.5, envMapIntensity: 0.95 });
  const glassCarMat = new THREE.MeshStandardMaterial({ color: '#1b2531', roughness: 0.09, metalness: 0.5, envMapIntensity: 1.15 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: '#14151a', roughness: 0.95 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#b9bcc2', roughness: 0.35, metalness: 0.85 });
  const headMat = new THREE.MeshBasicMaterial({ color: '#fff3c4' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ff5a4a' });
  const chassisGeo = new THREE.BoxGeometry(4.5, 0.62, 1.98);
  const cabinGeo = new THREE.BoxGeometry(2.35, 0.66, 1.8);
  const roofGeo = new THREE.BoxGeometry(2.15, 0.14, 1.72);
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.26, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const lampGeo = new THREE.BoxGeometry(0.16, 0.22, 0.42);
  const chassis = new THREE.InstancedMesh(chassisGeo, paintMat, cars.length);
  const cabins = new THREE.InstancedMesh(cabinGeo, glassCarMat, cars.length);
  const roofs = new THREE.InstancedMesh(roofGeo, paintMat, cars.length);
  const wheels = new THREE.InstancedMesh(wheelGeo, tyreMat, cars.length * 4);
  const rims = new THREE.InstancedMesh(rimGeo, rimMat, cars.length * 4);
  const heads = new THREE.InstancedMesh(lampGeo, headMat, cars.length * 2);
  const tails = new THREE.InstancedMesh(lampGeo, tailMat, cars.length * 2);
  const col = new THREE.Color();
  cars.forEach((c, i) => {
    chassis.setColorAt(i, col.set(c.color));
    roofs.setColorAt(i, col.set(c.color));
  });
  [chassis, cabins, roofs, wheels, rims, heads, tails].forEach((m) => {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    group.add(m);
  });
  chassis.castShadow = true;
  roofs.castShadow = true;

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
  leafMats.forEach((m) => {
    m.side = THREE.DoubleSide;
  });
  for (let i = 0; i < treeCount; i++) {
    const palm = i % 2 === 0;
    let x;
    let z;
    if (i % 3 === 0) {
      // Rangée de palmiers le long du boulevard : la rue a une colonne vertébrale.
      const side = i % 6 === 0 ? -50.6 : -77.4;
      x = -120 + Math.floor(i / 3) * 42 + (rnd() - 0.5) * 5;
      z = side;
    } else {
      const ang = (i / treeCount) * Math.PI * 2 + 0.5;
      const rad = 31 + rnd() * 9;
      x = Math.cos(ang) * rad;
      z = Math.sin(ang) * rad;
    }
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
    const crown = new THREE.Group();
    if (palm) {
      // Stipe : segments qui s'inclinent, puis palmes courbées (aucun cône).
      let lean = 0;
      for (let s = 0; s < 5; s++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.23 - s * 0.018, 0.36 - s * 0.026, 2.35, 7), trunkMat);
        lean += 0.1;
        seg.position.set(lean * 0.9, 1.15 + s * 2.3, 0);
        seg.rotation.z = -0.05;
        seg.castShadow = true;
        tree.add(seg);
      }
      crown.position.set(lean + 0.3, 11.35, 0);
      for (let k = 0; k < 11; k++) {
        const len = 4.2 + (k % 4) * 0.8;
        const frond = frondMesh(len, 0.86 + (k % 3) * 0.14, 0.5 + (k % 3) * 0.18, leafMats[k % 2]);
        frond.rotation.y = -(k / 11) * Math.PI * 2;
        frond.rotation.z = 0.16 + (k % 3) * 0.08;
        crown.add(frond);
      }
      for (let n = 0; n < 4; n++) {
        const nut = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), leafMats[0]);
        const a = (n / 4) * Math.PI * 2;
        nut.position.set(Math.cos(a) * 0.52, -0.32, Math.sin(a) * 0.52);
        crown.add(nut);
      }
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 4.6, 7), trunkMat);
      trunk.position.y = 2.3;
      trunk.castShadow = true;
      tree.add(trunk);
      crown.position.y = 4.4;
      [
        [0, 1.2, 0, 2.7],
        [1.5, 0.2, 0.7, 2.1],
        [-1.4, 0.1, -0.6, 2],
        [0.4, 0.4, -1.6, 1.9],
        [-0.7, 0.3, 1.5, 1.8],
        [0.1, 2, 0.2, 1.8],
      ].forEach(([ox, oy, oz, rad], k) => {
        const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), leafMats[k % 2]);
        blob.position.set(ox, oy, oz);
        blob.castShadow = true;
        crown.add(blob);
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
    new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#ffd9a0', transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  shimmer.rotation.x = -Math.PI / 2;
  shimmer.position.set(-40, 0.12, -215);
  group.add(shimmer);

  /* ---------- les pâtés d'immeubles sont construits par cityring.js ---------- */

  /* ---------- voitures garées le long des trottoirs ---------- */
  const parkCount = level === 'low' ? 3 : level === 'medium' ? 6 : 9;
  const parkedCars = [];
  for (let i = 0; i < parkCount; i++) {
    parkedCars.push({
      x: -112 + i * 27 + (rnd() - 0.5) * 9,
      z: i % 2 === 0 ? -52.6 : -75.4,
      dir: i % 2 === 0 ? 1 : -1,
      color: CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)],
      tall: rnd() > 0.82,
    });
  }
  const parkChassis = new THREE.InstancedMesh(chassisGeo, paintMat, parkedCars.length);
  const parkCabins = new THREE.InstancedMesh(cabinGeo, glassCarMat, parkedCars.length);
  const parkRoofs = new THREE.InstancedMesh(roofGeo, paintMat, parkedCars.length);
  const parkWheels = new THREE.InstancedMesh(wheelGeo, tyreMat, parkedCars.length * 4);
  const pm = new THREE.Matrix4();
  const pq = new THREE.Quaternion();
  const pe = new THREE.Euler();
  const pv = new THREE.Vector3();
  const ps = new THREE.Vector3();
  parkedCars.forEach((c, i) => {
    const yaw = c.dir > 0 ? 0 : Math.PI;
    const tall = c.tall ? 1.28 : 1;
    pq.setFromEuler(pe.set(0, yaw, 0));
    parkChassis.setMatrixAt(i, pm.compose(pv.set(c.x, 0.72, c.z), pq, ps.set(1, tall, 1)));
    parkCabins.setMatrixAt(i, pm.compose(pv.set(c.x - c.dir * 0.18, 0.72 + 0.62 * tall, c.z), pq, ps.set(1, c.tall ? 1.35 : 1, 1)));
    parkRoofs.setMatrixAt(i, pm.compose(pv.set(c.x - c.dir * 0.2, 0.72 + (c.tall ? 1.32 : 1), c.z), pq, ps.set(1, 1, 1)));
    parkChassis.setColorAt(i, col.set(c.color));
    parkRoofs.setColorAt(i, col.set(c.color));
    [
      [1.45, 0.92],
      [1.45, -0.92],
      [-1.45, 0.92],
      [-1.45, -0.92],
    ].forEach(([ox, oz], k) => {
      parkWheels.setMatrixAt(i * 4 + k, pm.compose(pv.set(c.x + ox * c.dir, 0.36, c.z + oz), pq, ps.set(1, 1, 1)));
    });
  });
  [parkChassis, parkCabins, parkRoofs, parkWheels].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = level !== 'low';
    group.add(m);
  });

  /* ---------- passage piéton et feux : le carrefour vit ---------- */
  const zebra = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.05, 0.55), new THREE.MeshBasicMaterial({ color: '#f2e6c8' }), 11);
  for (let i = 0; i < 11; i++) zebra.setMatrixAt(i, dm.makeTranslation(0, 0.07, -55.6 - i * 1.7));
  zebra.instanceMatrix.needsUpdate = true;
  zebra.frustumCulled = false;
  group.add(zebra);
  [
    [-46, -52.4, '#ff5a4a'],
    [46, -75.6, '#5ce08a'],
  ].forEach(([x, z, c]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.2, 5), metalMat);
    post.position.set(x, 2.1, z);
    group.add(post);
    const boxHead = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 0.36), metalMat);
    boxHead.position.set(x, 4.4, z);
    group.add(boxHead);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ color: c }));
    lamp.position.set(x, 4.72, z + 0.2);
    group.add(lamp);
    const halo = glowSprite(c, 2.2, 0.35);
    halo.position.set(x, 4.72, z + 0.24);
    group.add(halo);
  });

  /* ---------- animation ---------- */
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const spinQ = new THREE.Quaternion();
  const axisX = new THREE.Vector3(1, 0, 0);
  const eul = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const scl = new THREE.Vector3(1, 1, 1);
  const pos = new THREE.Vector3();

  function update(dt, t) {
    cars.forEach((c, i) => {
      // Accélérations et freinages doux : la circulation respire au lieu de glisser.
      c.speed += (c.target - c.speed) * Math.min(1, dt * 1.4);
      if (Math.abs(c.speed - c.target) < 0.3 && Math.random() < 0.006) c.target = 6 + Math.random() * 9;
      c.x += c.dir * c.speed * dt;
      if (c.x > 158) c.x = -158;
      if (c.x < -158) c.x = 158;
      const yaw = c.dir > 0 ? 0 : Math.PI;
      const h = c.tall ? 1.28 : 1;
      const bob = Math.sin(t * 5.5 + c.bob) * 0.012;
      // Roulis de caisse : la voiture plonge au freinage et s'assoit en accélération.
      const roll = Math.max(-0.05, Math.min(0.05, (c.target - c.speed) * 0.018 + Math.sin(t * 2.6 + c.bob) * 0.007));
      q.setFromEuler(eul.set(0, yaw, roll));
      pos.set(c.x, 0.72 + bob, c.z);
      m4.compose(pos, q, scl.set(1, h, 1));
      chassis.setMatrixAt(i, m4);
      pos.set(c.x - c.dir * 0.18, 0.72 + bob + 0.62 * h, c.z);
      m4.compose(pos, q, scl.set(1, c.tall ? 1.35 : 1, 1));
      cabins.setMatrixAt(i, m4);
      pos.set(c.x - c.dir * 0.2, 0.72 + bob + (c.tall ? 1.32 : 1), c.z);
      m4.compose(pos, q, scl.set(1, 1, 1));
      roofs.setMatrixAt(i, m4);
      // Roues qui tournent vraiment, plus vite quand la voiture accélère.
      c.wheel += c.speed * dt * 2.8;
      spinQ.setFromAxisAngle(axisX, c.wheel);
      q.multiply(spinQ);
      [
        [1.45, 0.92],
        [1.45, -0.92],
        [-1.45, 0.92],
        [-1.45, -0.92],
      ].forEach(([ox, oz], k) => {
        pos.set(c.x + ox * c.dir, 0.36, c.z + oz);
        m4.compose(pos, q, one);
        wheels.setMatrixAt(i * 4 + k, m4);
        rims.setMatrixAt(i * 4 + k, m4);
      });
      q.setFromEuler(eul.set(0, yaw, 0));
      [-0.6, 0.6].forEach((off, k) => {
        pos.set(c.x + c.dir * 2.26, 0.8, c.z + off);
        m4.compose(pos, q, one);
        heads.setMatrixAt(i * 2 + k, m4);
        pos.set(c.x - c.dir * 2.26, 0.8, c.z + off);
        m4.compose(pos, q, one);
        tails.setMatrixAt(i * 2 + k, m4);
      });
    });
    chassis.instanceMatrix.needsUpdate = true;
    cabins.instanceMatrix.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    wheels.instanceMatrix.needsUpdate = true;
    rims.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    tails.instanceMatrix.needsUpdate = true;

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
    shimmer.material.opacity = 0.05 + Math.sin(t * 1.7) * 0.025;
  }

  return { group, update };
}