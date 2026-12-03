import * as THREE from 'three';
import { paintedFacade, logoTexture, billboardTexture } from '../../tower/cityArt.js';
import { glowSprite } from '../../tower/lux.js';
import { labelTexture } from '../../tower/textures.js';

// Les quatre tours d'employeurs : architecture, couleurs et logo propres.
const geoCache = new Map();
const boxGeo = (w, h, d) => {
  const k = `${w}|${h}|${d}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(k);
};

function facadeMats(tex, roof, rx = 1, ry = 1) {
  const t = tex.clone();
  t.needsUpdate = true;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  const side = new THREE.MeshStandardMaterial({
    map: t,
    roughness: 0.8,
    metalness: 0.06,
    emissive: new THREE.Color('#ffb877'),
    emissiveMap: t,
    emissiveIntensity: 0.2,
  });
  const top = new THREE.MeshStandardMaterial({ color: roof, roughness: 0.92 });
  return [side, side, top, top, side, side];
}

function addBox(g, w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(boxGeo(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

function addSign(g, emp, y, z, w = 9) {
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(w, w * 0.25),
    new THREE.MeshBasicMaterial({ map: logoTexture(emp.name, emp.palette.accent), transparent: true })
  );
  sign.position.set(0, y, z);
  g.add(sign);
  const glow = glowSprite(emp.palette.accent, w * 1.5, 0.35);
  glow.position.set(0, y, z + 0.6);
  g.add(glow);
  return sign;
}

function addEntrance(g, z, w = 7) {
  const door = new THREE.Mesh(new THREE.PlaneGeometry(w, 4.6), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }));
  door.position.set(0, 2.4, z);
  g.add(door);
  const canopy = new THREE.Mesh(boxGeo(w + 2.4, 0.35, 2.6), new THREE.MeshStandardMaterial({ color: '#2a2233', roughness: 0.7 }));
  canopy.position.set(0, 5.1, z + 0.9);
  g.add(canopy);
}

/* Sterling & Partners : verre et acier */
function sterling(emp) {
  const g = new THREE.Group();
  const mats = facadeMats(paintedFacade({ seed: 21, style: 'tower', base: '#48505f', lit: '#ffe6bb' }), '#2b3038', 2, 3);
  [
    [18, 36, 18, 18],
    [15, 26, 15, 49],
    [11, 16, 11, 70],
  ].forEach(([w, h, d, y]) => addBox(g, w, h, d, 0, y, 0, mats));
  const steel = new THREE.MeshStandardMaterial({ color: '#c9d2dc', roughness: 0.32, metalness: 0.72 });
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => {
      const m = new THREE.Mesh(boxGeo(0.7, 78, 0.7), steel);
      m.position.set(sx * 9.2, 39, sz * 9.2);
      m.castShadow = true;
      g.add(m);
    })
  );
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 14, 6), steel);
  mast.position.y = 85;
  g.add(mast);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5a5a' }));
  beacon.position.y = 92.5;
  g.add(beacon);
  addSign(g, emp, 59, 7.8, 9);
  addEntrance(g, 9.1, 8);
  return { group: g, radius: 12.5, marker: 15.5 };
}

/* Baobab Advisory : ocre et bois */
function baobab(emp) {
  const g = new THREE.Group();
  const mats = facadeMats(paintedFacade({ seed: 22, style: 'residential', base: '#8a6a3f', lit: '#ffcf8a' }), '#5b4028', 2, 2);
  [
    [20, 17, 20, 8.5],
    [16, 13, 16, 23.5],
    [12, 10, 12, 35],
  ].forEach(([w, h, d, y]) => addBox(g, w, h, d, 0, y, 0, mats));
  const wood = new THREE.MeshStandardMaterial({ color: '#a9733c', roughness: 0.85 });
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(boxGeo(20.4, 0.45, 0.5), wood);
    slat.position.set(0, 3 + i * 3.2, 10.1);
    g.add(slat);
  }
  const green = new THREE.MeshStandardMaterial({ color: '#2f6b3c', roughness: 0.9 });
  [-7, 0, 7].forEach((x) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.8, 1.5, 7), new THREE.MeshStandardMaterial({ color: '#a1502f', roughness: 0.9 }));
    pot.position.set(x, 0.75, 11.4);
    g.add(pot);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), green);
    bush.position.set(x, 2.4, 11.4);
    g.add(bush);
  });
  addSign(g, emp, 26, 8.3, 9.5);
  addEntrance(g, 10.1, 7);
  return { group: g, radius: 13, marker: 16.5 };
}

/* Kora Labs : verre bleu et néons */
function kora(emp) {
  const g = new THREE.Group();
  const mats = facadeMats(paintedFacade({ seed: 23, style: 'office', base: '#1f3550', lit: '#bfefff' }), '#16263a', 2, 4);
  addBox(g, 16, 58, 16, 0, 29, 0, mats);
  const neon = new THREE.MeshBasicMaterial({ color: '#54f0e0' });
  for (let i = 0; i < 6; i++) {
    const y = 9 + i * 8;
    const strip = new THREE.Mesh(boxGeo(16.4, 0.35, 0.35), neon);
    strip.position.set(0, y, 8.1);
    g.add(strip);
    const side = new THREE.Mesh(boxGeo(0.35, 0.35, 16.4), neon);
    side.position.set(8.1, y, 0);
    g.add(side);
    if (i % 2 === 0) {
      const glow = glowSprite('#54f0e0', 6, 0.3);
      glow.position.set(0, y, 8.6);
      g.add(glow);
    }
  }
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.6, 8), new THREE.MeshStandardMaterial({ color: '#1b2f45', roughness: 0.6 }));
  roof.position.y = 58.8;
  g.add(roof);
  addSign(g, emp, 50, 8.3, 8);
  addEntrance(g, 8.1, 6);
  return { group: g, radius: 11.5, marker: 14.5 };
}

/* Banque du Fleuve : pierre claire et colonnes */
function banque(emp) {
  const g = new THREE.Group();
  const mats = facadeMats(paintedFacade({ seed: 24, style: 'residential', base: '#cfc2a6', lit: '#ffe9c0' }), '#8e8778', 2, 2);
  addBox(g, 22, 32, 16, 0, 16, 0, mats);
  const stone = new THREE.MeshStandardMaterial({ color: '#e2d7bd', roughness: 0.75 });
  addBox(g, 24, 2.6, 18, 0, 33.2, 0, stone);
  addBox(g, 23, 1.2, 17, 0, 34.9, 0, stone);
  for (let i = 0; i < 6; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 9, 10), stone);
    col.position.set(-8.5 + i * 3.4, 4.5, 9.4);
    col.castShadow = true;
    g.add(col);
  }
  addBox(g, 23, 0.8, 6, 0, 9.4, 9.4, stone);
  for (let i = 0; i < 3; i++) addBox(g, 24 - i * 1.4, 0.5, 4 + i * 1.6, 0, 0.25 + i * 0.5, 11 + i * 1.4, stone);
  addSign(g, emp, 29, 8.3, 9);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ color: '#ffe3ae' }));
  door.position.set(0, 3, 9.6);
  g.add(door);
  return { group: g, radius: 14, marker: 17 };
}

export function buildEmployerTower(emp) {
  const built =
    emp.id === 'panafricain' ? baobab(emp) : emp.id === 'scaleup' ? kora(emp) : emp.id === 'institution' ? banque(emp) : sterling(emp);
  built.group.name = emp.id;
  return built;
}

/* ---------- kiosque, centre de formation, café ---------- */
export function buildProp(kind) {
  const g = new THREE.Group();
  if (kind === 'kiosk') {
    const body = new THREE.Mesh(boxGeo(3.4, 2.6, 2.6), new THREE.MeshStandardMaterial({ color: '#2b3f5e', roughness: 0.7 }));
    body.position.y = 1.3;
    body.castShadow = true;
    g.add(body);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ color: '#ffe6b8' }));
    glass.position.set(0, 1.6, 1.32);
    g.add(glass);
    const awning = new THREE.Mesh(boxGeo(4.2, 0.24, 1.6), new THREE.MeshStandardMaterial({ color: '#e9c37a', roughness: 0.8 }));
    awning.position.set(0, 2.85, 1.1);
    g.add(awning);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), new THREE.MeshBasicMaterial({ map: billboardTexture('OFFRES', 'emploi', '#1d2b45', '#e9c37a'), transparent: true }));
    sign.position.set(0, 3.5, 0.9);
    g.add(sign);
    return { group: g, radius: 2.6 };
  }
  if (kind === 'formation') {
    const body = new THREE.Mesh(boxGeo(9, 4.6, 6), new THREE.MeshStandardMaterial({ color: '#4a3a5e', roughness: 0.8 }));
    body.position.y = 2.3;
    body.castShadow = true;
    g.add(body);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 2.6), new THREE.MeshBasicMaterial({ color: '#ffdfae' }));
    glass.position.set(0, 2.5, 3.02);
    g.add(glass);
    const roof = new THREE.Mesh(boxGeo(10, 0.5, 7), new THREE.MeshStandardMaterial({ color: '#2b2233', roughness: 0.9 }));
    roof.position.y = 4.85;
    g.add(roof);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.3), new THREE.MeshBasicMaterial({ map: logoTexture('Formation', '#a8e6c0', 'rgba(16,26,22,.9)'), transparent: true }));
    sign.position.set(0, 5.9, 1.2);
    g.add(sign);
    return { group: g, radius: 5.5 };
  }
  // café réseau : comptoir et parasols
  const body = new THREE.Mesh(boxGeo(6, 3, 4), new THREE.MeshStandardMaterial({ color: '#5c3a2e', roughness: 0.85 }));
  body.position.y = 1.5;
  body.castShadow = true;
  g.add(body);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: billboardTexture('CAFÉ', 'réseau', '#3a1f2e', '#ffb066'), transparent: true }));
  sign.position.set(0, 3.9, 1.1);
  g.add(sign);
  const canvasMat = new THREE.MeshStandardMaterial({ color: '#e8d6b6', roughness: 0.95, side: THREE.DoubleSide });
  [-3.4, 0, 3.4].forEach((x) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 5), new THREE.MeshStandardMaterial({ color: '#3a2b22' }));
    pole.position.set(x, 1.3, 4.6);
    g.add(pole);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.7, 8), canvasMat);
    top.position.set(x, 2.7, 4.6);
    g.add(top);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 10), canvasMat);
    table.position.set(x, 0.95, 4.6);
    g.add(table);
  });
  return { group: g, radius: 5.5 };
}

/* ---------- marqueur au sol ---------- */
export function buildMarker(label, accent = '#e9c37a') {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3, 3.9, 40),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(3, 32),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  g.add(disc);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.2, 5, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.y = 2.5;
  g.add(beam);
  const label3d = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(label, '#fff2d4'), transparent: true, depthWrite: false }));
  label3d.scale.set(7.4, 1.85, 1);
  label3d.position.y = 5.6;
  g.add(label3d);
  return { group: g, ring, disc, beam };
}