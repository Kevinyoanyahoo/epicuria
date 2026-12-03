import * as THREE from 'three';
import { surface } from '../../tower/assets.js';
import { paintedFacade } from '../../tower/cityArt.js';
import { glowSprite } from '../../tower/lux.js';
import { tiledBox, addWindowGrid, contactShadow, rng } from './geo.js';

// La ville autour de l'esplanade : boulevard circulaire, avenues, pâtés
// d'immeubles jusqu'à l'horizon, tours de bureaux lointaines, lampadaires.
// Rien ne flotte : le sol urbain court sous tous les bâtiments.

const BOULEVARD_Z = -64; // le grand boulevard de street.js
const RIVER_Z = -86; // au-delà, c'est le fleuve

export function buildCityRing({ quality, assets, seed = 17 }) {
  const level = (quality && quality.level) || 'medium';
  const g = new THREE.Group();
  const r = rng(seed);
  const shadows = level !== 'low';

  /* ---------- sol urbain : plus aucune pelouse à l'infini ---------- */
  const cityFloor = new THREE.Mesh(
    new THREE.RingGeometry(58, 360, 72, 1),
    surface(assets, 'concrete', { repeat: [26, 26], color: '#6f685e', roughness: 0.94 })
  );
  cityFloor.rotation.x = -Math.PI / 2;
  cityFloor.position.y = 0.012;
  cityFloor.receiveShadow = true;
  g.add(cityFloor);

  /* ---------- boulevard circulaire ---------- */
  const asphalt = surface(assets, 'asphalt', { repeat: [30, 2], color: '#6d6972', roughness: 0.95 });
  const road = new THREE.Mesh(new THREE.RingGeometry(44, 56, 96, 1), asphalt);
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.03;
  road.receiveShadow = true;
  g.add(road);

  const walkMat = surface(assets, 'paving', { repeat: [40, 1], color: '#c6bcab', roughness: 0.9 });
  [
    [38.4, 44],
    [56, 60.6],
  ].forEach(([a, b]) => {
    const walk = new THREE.Mesh(new THREE.RingGeometry(a, b, 96, 1), walkMat);
    walk.rotation.x = -Math.PI / 2;
    walk.position.y = 0.14;
    walk.receiveShadow = true;
    g.add(walk);
    const kerb = new THREE.Mesh(
      new THREE.RingGeometry(a - 0.18, a + 0.18, 96, 1),
      surface(assets, 'concrete', { repeat: [48, 1], color: '#e2d8c6', roughness: 0.8 })
    );
    kerb.rotation.x = -Math.PI / 2;
    kerb.position.y = 0.16;
    g.add(kerb);
  });

  // Pointillés de l'axe médian.
  const dashN = 84;
  const dashes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.8, 0.05, 0.26),
    new THREE.MeshBasicMaterial({ color: '#efe2c4' }),
    dashN
  );
  const dm = new THREE.Matrix4();
  const dq = new THREE.Quaternion();
  const dp = new THREE.Vector3();
  const ds = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < dashN; i++) {
    const a = (i / dashN) * Math.PI * 2;
    dp.set(Math.cos(a) * 50, 0.07, Math.sin(a) * 50);
    dq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2);
    dashes.setMatrixAt(i, dm.compose(dp, dq, ds));
  }
  dashes.instanceMatrix.needsUpdate = true;
  dashes.frustumCulled = false;
  g.add(dashes);

  /* ---------- avenues en diagonale vers le centre ---------- */
  const avenueMat = surface(assets, 'asphalt', { repeat: [3, 8], color: '#6a666f', roughness: 0.95 });
  [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].forEach((a) => {
    const holder = new THREE.Group();
    holder.rotation.y = a;
    const arm = new THREE.Mesh(new THREE.PlaneGeometry(11, 16), avenueMat);
    arm.rotation.x = -Math.PI / 2;
    arm.position.set(0, 0.032, -36.5);
    arm.receiveShadow = true;
    holder.add(arm);
    g.add(holder);
  });

  /* ---------- pâtés d'immeubles ---------- */
  const wallMats = [
    surface(assets, 'stucco', { repeat: [1, 1], color: '#b9a891', roughness: 0.95 }),
    surface(assets, 'concrete', { repeat: [1, 1], color: '#9c968c', roughness: 0.9 }),
    surface(assets, 'brick', { repeat: [1, 1], color: '#a37a63', roughness: 0.94 }),
    surface(assets, 'concrete', { repeat: [1, 1], color: '#7e8a92', roughness: 0.86 }),
  ];
  const roofMat = surface(assets, 'concrete', { repeat: [1, 1], color: '#5d5850', roughness: 0.95 });
  const shopMat = surface(assets, 'wood', { repeat: [1, 1], color: '#6f5138', roughness: 0.85 });

  const bands = [
    { r0: 63, r1: 98, count: level === 'low' ? 8 : 13, h: [12, 34], size: [9, 17], detail: 2 },
    { r0: 101, r1: 148, count: level === 'low' ? 9 : 16, h: [14, 52], size: [11, 22], detail: 1 },
    { r0: 152, r1: 206, count: level === 'low' ? 14 : 26, h: [16, 74], size: [13, 26], detail: 0 },
  ];

  const farVariants = [
    { tex: paintedFacade({ seed: 201, style: 'office', base: '#4c4658', lit: '#ffcf92' }), tint: '#b6aec2' },
    { tex: paintedFacade({ seed: 202, style: 'residential', base: '#5b4636', lit: '#ffc98a' }), tint: '#c2ab93' },
    { tex: paintedFacade({ seed: 203, style: 'tower', base: '#38495e', lit: '#cfe9ff' }), tint: '#9db0c4' },
  ];
  const farLists = farVariants.map(() => []);

  const blocked = (x, z, rad) => {
    // Le grand boulevard et le fleuve restent dégagés.
    if (Math.abs(z - BOULEVARD_Z) < 15 && Math.abs(x) < 165) return true;
    if (z < RIVER_Z + rad) return true;
    return false;
  };

  bands.forEach((band, bi) => {
    for (let i = 0; i < band.count; i++) {
      const a = (i / band.count) * Math.PI * 2 + r() * 0.16 + bi * 0.09;
      const rad = band.r0 + r() * (band.r1 - band.r0);
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      const w = band.size[0] + r() * (band.size[1] - band.size[0]);
      const d = band.size[0] + r() * (band.size[1] - band.size[0]);
      if (blocked(x, z, Math.max(w, d) / 2)) continue;
      const floors = 4 + Math.round(r() * 21);
      const h = Math.min(band.h[1], Math.max(band.h[0], floors * 3.3));
      const yaw = Math.round(r() * 4) * (Math.PI / 2) + (r() > 0.7 ? 0.35 : 0);

      if (band.detail === 0) {
        farLists[i % 3].push({ x, z, w, d, h, yaw });
        continue;
      }
      const block = new THREE.Group();
      const body = new THREE.Mesh(tiledBox(w, h, d, 4.2), wallMats[i % wallMats.length]);
      body.position.y = h / 2;
      body.castShadow = shadows;
      body.receiveShadow = true;
      block.add(body);

      const cap = new THREE.Mesh(tiledBox(w + 0.7, 0.7, d + 0.7, 4.2), roofMat);
      cap.position.y = h + 0.2;
      cap.castShadow = shadows;
      block.add(cap);

      const inner = new THREE.Group();
      addWindowGrid(inner, {
        w: w - 0.05,
        d: d - 0.05,
        y0: band.detail === 2 ? 4.6 : 2.6,
        y1: h - 1.2,
        cols: Math.max(3, Math.round(w / 3.1)),
        rows: Math.max(2, Math.round((h - 6) / 3.4)),
        seed: seed + bi * 31 + i,
        lit: 0.34 + r() * 0.3,
      });
      block.add(inner);

      // Rez-de-chaussée commerçant : vitrine, auvent et enseigne peinte.
      if (band.detail === 2 && level !== 'low') {
        const front = d / 2 + 0.06;
        const vitrine = new THREE.Mesh(
          new THREE.PlaneGeometry(w * 0.72, 2.9),
          new THREE.MeshStandardMaterial({ color: '#ffdfae', roughness: 0.12, metalness: 0.28, emissive: new THREE.Color('#ffcf92'), emissiveIntensity: 0.35 })
        );
        vitrine.position.set(0, 1.9, front);
        block.add(vitrine);
        const awning = new THREE.Mesh(tiledBox(w * 0.8, 0.16, 1.5, 2), shopMat);
        awning.position.set(0, 3.6, front + 0.7);
        awning.castShadow = shadows;
        block.add(awning);
        const shade = new THREE.Mesh(
          new THREE.PlaneGeometry(w * 0.76, 1.4),
          new THREE.MeshStandardMaterial({ color: '#2c2028', roughness: 0.9, side: THREE.DoubleSide })
        );
        shade.position.set(0, 2.9, front + 1.42);
        shade.rotation.x = -0.32;
        block.add(shade);
      }

      if (band.detail === 2) {
        const ao = contactShadow(w, d, 0.62);
        ao.position.y = 0.05;
        block.add(ao);
      }

      block.position.set(x, 0, z);
      block.rotation.y = yaw;
      g.add(block);
    }
  });

  // Rive d'en face : une ligne d'immeubles derrière le fleuve.
  for (let i = 0; i < 16; i++) {
    farLists[i % 3].push({
      x: -330 + i * 44 + (r() - 0.5) * 16,
      z: -320 - r() * 70,
      w: 16 + r() * 22,
      d: 16 + r() * 20,
      h: 22 + r() * 54,
      yaw: (r() - 0.5) * 0.5,
    });
  }

  // Ville lointaine : un seul appel de rendu par variante de façade peinte.
  const farGeo = new THREE.BoxGeometry(1, 1, 1);
  const fm = new THREE.Matrix4();
  const fq = new THREE.Quaternion();
  const fp = new THREE.Vector3();
  const fs = new THREE.Vector3();
  const fe = new THREE.Euler();
  farLists.forEach((list, vi) => {
    if (!list.length) return;
    const v = farVariants[vi];
    const tex = v.tex.clone();
    tex.needsUpdate = true;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshStandardMaterial({ map: tex, color: v.tint, roughness: 0.93, metalness: 0.04 });
    const im = new THREE.InstancedMesh(farGeo, mat, list.length);
    list.forEach((b, i) => {
      fq.setFromEuler(fe.set(0, b.yaw, 0));
      im.setMatrixAt(i, fm.compose(fp.set(b.x, b.h / 2, b.z), fq, fs.set(b.w, b.h, b.d)));
    });
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    im.castShadow = false;
    im.receiveShadow = true;
    g.add(im);
  });

  /* ---------- tours de bureaux à l'horizon ---------- */
  const towerSpots = [
    [150, -120],
    [-165, -104],
    [186, 62],
    [-150, 150],
    [96, 196],
  ];
  towerSpots.forEach(([x, z], i) => {
    const w = 17 + (i % 3) * 5;
    const d = 15 + (i % 2) * 6;
    const h = 62 + i * 9;
    const tower = new THREE.Group();
    const body = new THREE.Mesh(tiledBox(w, h, d, 5), wallMats[3]);
    body.position.y = h / 2;
    tower.add(body);
    const glassBody = new THREE.Mesh(
      tiledBox(w * 0.82, h * 0.9, d * 0.82, 5),
      new THREE.MeshStandardMaterial({ color: '#3d5a70', roughness: 0.08, metalness: 0.65, envMapIntensity: 1.9 })
    );
    glassBody.position.y = h * 0.52;
    tower.add(glassBody);
    const crown = new THREE.Mesh(tiledBox(w + 1.4, 1.2, d + 1.4, 5), roofMat);
    crown.position.y = h + 0.6;
    tower.add(crown);
    const beacon = glowSprite('#ff6a5a', 3.4, 0.3);
    beacon.position.y = h + 2.4;
    tower.add(beacon);
    tower.position.set(x, 0, z);
    tower.rotation.y = (i * 0.7) % Math.PI;
    g.add(tower);
  });

  /* ---------- lampadaires du boulevard circulaire ---------- */
  const poleMat = surface(assets, 'metal', { repeat: [1, 3], color: '#3a3a44', roughness: 0.5, metalness: 0.7 });
  const lampN = level === 'low' ? 8 : 16;
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.17, 7.4, 6), poleMat, lampN);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.36, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe6b0' }), lampN);
  for (let i = 0; i < lampN; i++) {
    const a = (i / lampN) * Math.PI * 2;
    const rad = 59.2;
    fq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a);
    poles.setMatrixAt(i, fm.compose(fp.set(Math.cos(a) * rad, 3.7, Math.sin(a) * rad), fq, fs.set(1, 1, 1)));
    heads.setMatrixAt(i, fm.compose(fp.set(Math.cos(a) * rad, 7.5, Math.sin(a) * rad), fq, fs.set(1, 1, 1)));
    if (level !== 'low' && i % 2 === 0) {
      const halo = glowSprite('#ffd79a', 4.6, 0.34);
      halo.position.set(Math.cos(a) * rad, 7.5, Math.sin(a) * rad);
      g.add(halo);
    }
  }
  poles.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  poles.frustumCulled = false;
  heads.frustumCulled = false;
  g.add(poles, heads);

  return { group: g, update() {} };
}