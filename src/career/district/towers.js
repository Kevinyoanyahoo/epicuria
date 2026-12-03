import * as THREE from 'three';
import { surface, glazing } from '../../tower/assets.js';
import { logoTexture, billboardTexture } from '../../tower/cityArt.js';
import { glowSprite } from '../../tower/lux.js';
import { tiledBox, addWindowGrid, contactShadow } from './geo.js';

// Les quatre tours d'employeurs, en matériaux PBR (relief, reflets, salissures).
const geoCache = new Map();
const boxGeo = (w, h, d) => {
  const k = `${w}|${h}|${d}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(k);
};

function rng(seed) {
  let s = Math.max(1, Math.floor(seed) || 1) % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Paroi texturée : les UV suivent les mètres, la texture n'est jamais étirée.
function slab(g, w, h, d, x, y, z, mat, shadow = true, tile = 4) {
  const m = new THREE.Mesh(tiledBox(w, h, d, tile), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

// Fenêtres vitrées avec cadres, sur les quatre faces (voir geo.js).
function addWindows(g, { w, d, y0, y1, cols, rows, seed = 1, lit = 0.42 }) {
  addWindowGrid(g, { w, d, y0, y1, cols, rows, seed, lit });
}

// Corniche, salissure en pied, climatiseurs, balcons.
function addDetails(g, { w, d, y, seed = 3, ac = 4, balconies = 0, trim }) {
  const r = rng(seed);
  if (trim) {
    slab(g, w + 0.9, 0.5, d + 0.9, 0, y, 0, trim);
    slab(g, w + 0.4, 0.22, d + 0.4, 0, y - 0.4, 0, trim, false);
  }
  const acMat = new THREE.MeshStandardMaterial({ color: '#b9b6ae', roughness: 0.7, metalness: 0.25 });
  for (let i = 0; i < ac; i++) {
    const face = Math.floor(r() * 4);
    const along = (r() - 0.5) * (face % 2 === 0 ? w : d) * 0.8;
    const yy = 2.4 + r() * Math.max(1, y - 4);
    const box = new THREE.Mesh(boxGeo(0.7, 0.5, 0.36), acMat);
    if (face === 0) box.position.set(along, yy, d / 2 + 0.24);
    else if (face === 1) box.position.set(along, yy, -d / 2 - 0.24);
    else if (face === 2) box.position.set(w / 2 + 0.24, yy, along);
    else box.position.set(-w / 2 - 0.24, yy, along);
    if (face === 1) box.rotation.y = Math.PI;
    if (face === 2) box.rotation.y = Math.PI / 2;
    if (face === 3) box.rotation.y = -Math.PI / 2;
    g.add(box);
  }
  const railMat = new THREE.MeshStandardMaterial({ color: '#2f2f38', roughness: 0.5, metalness: 0.6 });
  for (let i = 0; i < balconies; i++) {
    const yy = 8 + i * 5.4;
    const bw = Math.min(w * 0.62, 9);
    slab(g, bw, 0.18, 1.5, 0, yy, d / 2 + 0.75, railMat);
    const rail = new THREE.Mesh(boxGeo(bw, 0.06, 0.06), railMat);
    rail.position.set(0, yy + 0.95, d / 2 + 1.48);
    g.add(rail);
    for (let k = -1; k <= 1; k++) {
      const post = new THREE.Mesh(boxGeo(0.06, 0.95, 0.06), railMat);
      post.position.set((bw / 2 - 0.2) * k, yy + 0.48, d / 2 + 1.48);
      g.add(post);
    }
  }
}

function addRoof(g, { w, d, y, seed = 5, tank = true, accent = '#e9c37a' }) {
  const r = rng(seed);
  const parapet = new THREE.Mesh(boxGeo(w + 0.4, 0.7, d + 0.4), new THREE.MeshStandardMaterial({ color: '#8d8478', roughness: 0.9 }));
  parapet.position.y = y + 0.35;
  parapet.castShadow = true;
  g.add(parapet);
  const metal = new THREE.MeshStandardMaterial({ color: '#4a4a52', roughness: 0.5, metalness: 0.7 });

  // Drapeau de l'entreprise : il flotte en haut de la tour.
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.4, 5), metal);
  mast.position.set(-w * 0.26, y + 2.9, d * 0.26);
  g.add(mast);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1.4, 8, 3),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.8, side: THREE.DoubleSide })
  );
  flag.position.set(-w * 0.26 + 1.25, y + 4.9, d * 0.26);
  g.add(flag);
  g.userData.anim = g.userData.anim || [];
  g.userData.anim.push({ kind: 'flag', mesh: flag, phase: (seed % 10) * 0.6 });

  if (!tank) return;
  for (let i = 0; i < 2; i++) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.6, 10), metal);
    t.position.set((r() - 0.5) * w * 0.4, y + 1.9, (r() - 0.5) * d * 0.4);
    t.castShadow = true;
    g.add(t);
    const leg = new THREE.Mesh(boxGeo(0.16, 1.2, 0.16), metal);
    leg.position.set(t.position.x, y + 0.6, t.position.z);
    g.add(leg);
  }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 4), metal);
  ant.position.set(w * 0.3, y + 3.6, -d * 0.28);
  g.add(ant);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5a5a', transparent: true }));
  beacon.position.set(w * 0.3, y + 6.7, -d * 0.28);
  g.add(beacon);
  const glow = glowSprite('#ff6a5a', 3.4, 0.35);
  glow.position.copy(beacon.position);
  g.add(glow);
  g.userData.anim.push({ kind: 'beacon', mat: beacon.material, phase: (seed % 7) * 0.9 });
}

// Salissure en pied de façade : les murs portent la trace de la rue.
function addGrime(g, w, d) {
  const band = new THREE.Mesh(
    boxGeo(w + 0.18, 1.5, d + 0.18),
    new THREE.MeshStandardMaterial({ color: '#2e2822', roughness: 1, transparent: true, opacity: 0.4, depthWrite: false })
  );
  band.position.y = 0.75;
  g.add(band);
}

// Animation des bâtiments : drapeaux qui flottent, balises de toit qui clignotent.
function towerTick(group) {
  const anim = group.userData.anim || [];
  return (dt, t) => {
    for (let i = 0; i < anim.length; i++) {
      const a = anim[i];
      if (a.kind === 'flag') {
        a.mesh.rotation.y = Math.sin(t * 1.7 + a.phase) * 0.3;
        a.mesh.scale.x = 1 + Math.sin(t * 2.6 + a.phase) * 0.06;
      } else if (a.kind === 'beacon') {
        a.mat.opacity = 0.3 + (Math.sin(t * 3 + a.phase) * 0.5 + 0.5) * 0.7;
      }
    }
  };
}

// Petite enseigne lumineuse au-dessus de l'entrée.
function addSign(g, emp, y, z, width = 4.2) {
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width * 0.26),
    new THREE.MeshBasicMaterial({ map: logoTexture(emp.name, emp.palette.accent), transparent: true })
  );
  sign.position.set(0, y, z);
  g.add(sign);
  const glow = glowSprite(emp.palette.accent, width * 1.6, 0.3);
  glow.position.set(0, y, z + 0.5);
  g.add(glow);
}

// Entrée : marches, portes vitrées éclairées, encadrement, auvent et enseigne.
function addEntrance(g, assets, z, w = 6.5) {
  const frameMat = surface(assets, 'metal', { repeat: [1, 1], color: '#3a3a44', roughness: 0.42, metalness: 0.66 });
  const stone = surface(assets, 'concrete', { repeat: [1, 1], color: '#d8cdb8', roughness: 0.86 });

  // Perron : trois marches qui descendent vers l'esplanade.
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(tiledBox(w + 2.6 - i * 0.7, 0.22, 1.3 - i * 0.24, 2), stone);
    step.position.set(0, 0.11 + i * 0.22, z + 0.7 + (2 - i) * 0.42);
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }

  // Baie vitrée : deux vantaux, un meneau central et un encadrement.
  const glass = glazing(assets, { color: '#ffe2b4', roughness: 0.07, metalness: 0.35 });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w / 2 - 0.24, 4), glass);
  pane.position.set(-w / 4, 2.2, z + 0.04);
  g.add(pane);
  const pane2 = pane.clone();
  pane2.position.x = w / 4;
  g.add(pane2);

  // Intérieur chaud visible derrière le vitrage.
  const warm = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.4, 3.7),
    new THREE.MeshBasicMaterial({ color: '#ffcf8f', transparent: true, opacity: 0.62 })
  );
  warm.position.set(0, 2.15, z - 0.18);
  g.add(warm);

  const mullion = new THREE.Mesh(tiledBox(0.16, 4.2, 0.3, 1), frameMat);
  mullion.position.set(0, 2.1, z + 0.06);
  g.add(mullion);
  [w / 2, -w / 2].forEach((x) => {
    const post = new THREE.Mesh(tiledBox(0.26, 4.4, 0.34, 1), frameMat);
    post.position.set(x, 2.2, z + 0.06);
    post.castShadow = true;
    g.add(post);
  });
  const lintel = new THREE.Mesh(tiledBox(w + 0.4, 0.3, 0.34, 1), frameMat);
  lintel.position.set(0, 4.4, z + 0.06);
  g.add(lintel);

  // Auvent : dalle en porte-à-faux, dessous éclairé.
  const canopy = new THREE.Mesh(tiledBox(w + 3, 0.32, 3.2, 2), frameMat);
  canopy.position.set(0, 5.2, z + 1.2);
  canopy.castShadow = true;
  g.add(canopy);
  const soffit = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 2.6, 3),
    new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.34 })
  );
  soffit.rotation.x = Math.PI / 2;
  soffit.position.set(0, 5.03, z + 1.2);
  g.add(soffit);

  const light = glowSprite('#ffd9a0', 7.5, 0.4);
  light.position.set(0, 3.2, z + 1.6);
  g.add(light);

  const ao = contactShadow(w + 2, 3, 0.5);
  ao.position.set(0, 0.05, z + 1.1);
  g.add(ao);
}

/* Sterling & Partners : verre et acier */
function sterling(emp, assets) {
  const g = new THREE.Group();
  const steel = surface(assets, 'metal', { repeat: [2, 5], color: '#6a7480', roughness: 0.38, metalness: 0.7 });
  const concrete = surface(assets, 'concrete', { repeat: [2, 2], color: '#9aa3ad', roughness: 0.8 });
  const trim = surface(assets, 'metal', { repeat: [1, 1], color: '#c3ccd6', roughness: 0.3, metalness: 0.8 });
  const sections = [
    [18, 36, 18, 18],
    [15, 26, 15, 49],
    [11, 16, 11, 70],
  ];
  sections.forEach(([w, h, d, y]) => {
    slab(g, w, h, d, 0, y, 0, y > 40 ? steel : concrete);
    if (y - h / 2 < 0.6) addGrime(g, w, d);
    addWindows(g, { w, d, y0: y - h / 2 + 1.6, y1: y + h / 2 - 1.4, cols: 7, rows: Math.max(3, Math.round(h / 4)), seed: 21 + y, lit: 0.34, warm: '#ffe6bb' });
    addDetails(g, { w, d, y: y + h / 2, seed: 31 + y, ac: 3, trim });
  });
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => {
      const m = new THREE.Mesh(boxGeo(0.55, 78, 0.55), trim);
      m.position.set(sx * 9.1, 39, sz * 9.1);
      m.castShadow = true;
      g.add(m);
    })
  );
  addRoof(g, { w: 11, d: 11, y: 78, seed: 41, accent: emp.palette.accent });
  addSign(g, emp, 59, 7.7, 5);
  addEntrance(g, assets, 9.1, 7.5);
  return { group: g, radius: 12.5, marker: 15.5 };
}

/* Baobab Advisory : ocre et bois */
function baobab(emp, assets) {
  const g = new THREE.Group();
  const wall = surface(assets, 'stucco', { repeat: [2, 3], color: '#c99a63', roughness: 0.95, normalScale: 1.2 });
  const wood = surface(assets, 'wood', { repeat: [3, 1], color: '#a9733c', roughness: 0.85 });
  const trim = surface(assets, 'concrete', { repeat: [1, 1], color: '#b9a184', roughness: 0.9 });
  const sections = [
    [20, 17, 20, 8.5],
    [16, 13, 16, 23.5],
    [12, 10, 12, 35],
  ];
  sections.forEach(([w, h, d, y]) => {
    slab(g, w, h, d, 0, y, 0, wall);
    if (y - h / 2 < 0.6) addGrime(g, w, d);
    addWindows(g, { w, d, y0: y - h / 2 + 1.4, y1: y + h / 2 - 1.2, cols: 4, rows: Math.max(2, Math.round(h / 3.6)), seed: 61 + y, lit: 0.5, warm: '#ffcf8a' });
    addDetails(g, { w, d, y: y + h / 2, seed: 71 + y, ac: 2, balconies: y > 30 ? 0 : 2, trim });
  });
  for (let i = 0; i < 5; i++) slab(g, 20.6, 0.4, 0.5, 0, 3 + i * 3.2, 10.2, wood, false);
  [-7, 0, 7].forEach((x) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.8, 1.4, 8), surface(assets, 'stucco', { repeat: [1, 1], color: '#a1502f', roughness: 0.9 }));
    pot.position.set(x, 0.7, 11.4);
    pot.castShadow = true;
    g.add(pot);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(1.5, 9, 7), surface(assets, 'grass', { repeat: [1, 1], color: '#3f6b3c', roughness: 1 }));
    bush.position.set(x, 2.3, 11.4);
    g.add(bush);
  });
  addRoof(g, { w: 12, d: 12, y: 40, seed: 81, accent: emp.palette.accent });
  addSign(g, emp, 26, 8.2, 4.6);
  addEntrance(g, assets, 10.1, 6.5);
  return { group: g, radius: 13, marker: 16.5 };
}

/* Kora Labs : verre bleu et néons */
function kora(emp, assets) {
  const g = new THREE.Group();
  const wall = surface(assets, 'concrete', { repeat: [2, 6], color: '#4a6480', roughness: 0.7 });
  const steel = surface(assets, 'metal', { repeat: [1, 4], color: '#24384e', roughness: 0.4, metalness: 0.7 });
  slab(g, 16, 58, 16, 0, 29, 0, wall);
  addGrime(g, 16, 16);
  addWindows(g, { w: 16, d: 16, y0: 3, y1: 56, cols: 6, rows: 14, seed: 91, lit: 0.55, warm: '#bfefff' });
  addDetails(g, { w: 16, d: 16, y: 58, seed: 95, ac: 2, trim: steel });
  // Ailerons de façade : du relief et de l'ombre, aucune barre lumineuse flottante.
  const fin = surface(assets, 'metal', { repeat: [1, 1], color: '#2c3e50', roughness: 0.42, metalness: 0.62 });
  [-1, 1].forEach((s) => {
    const spine = new THREE.Mesh(tiledBox(0.7, 56, 0.9, 3), fin);
    spine.position.set(s * 8.2, 28, 0);
    spine.castShadow = true;
    g.add(spine);
  });
  addRoof(g, { w: 16, d: 16, y: 58, seed: 97, accent: emp.palette.accent });
  addSign(g, emp, 50, 8.2, 4.6);
  addEntrance(g, assets, 8.1, 6);
  return { group: g, radius: 11.5, marker: 14.5 };
}

/* Banque du Fleuve : pierre claire et colonnes */
function banque(emp, assets) {
  const g = new THREE.Group();
  const stone = surface(assets, 'concrete', { repeat: [2, 3], color: '#ded3bd', roughness: 0.85, normalScale: 1.15 });
  const pale = surface(assets, 'concrete', { repeat: [1, 1], color: '#e6dcc6', roughness: 0.8 });
  slab(g, 22, 32, 16, 0, 16, 0, stone);
  addGrime(g, 22, 16);
  addWindows(g, { w: 22, d: 16, y0: 3.5, y1: 30, cols: 6, rows: 7, seed: 101, lit: 0.45, warm: '#ffe9c0' });
  addDetails(g, { w: 22, d: 16, y: 32, seed: 105, ac: 2, balconies: 2, trim: pale });
  slab(g, 24, 2.4, 18, 0, 33.2, 0, pale);
  slab(g, 23, 1.1, 17, 0, 34.8, 0, pale);
  for (let i = 0; i < 6; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 9, 12), pale);
    col.position.set(-8.5 + i * 3.4, 4.5, 9.6);
    col.castShadow = true;
    g.add(col);
  }
  slab(g, 23, 0.7, 6, 0, 9.3, 9.6, pale);
  for (let i = 0; i < 3; i++) slab(g, 24 - i * 1.4, 0.45, 4 + i * 1.6, 0, 0.22 + i * 0.45, 11.2 + i * 1.4, pale);
  addRoof(g, { w: 22, d: 16, y: 35.4, seed: 109, tank: false, accent: emp.palette.accent });
  addSign(g, emp, 30, 8.2, 4.8);
  addEntrance(g, assets, 9.7, 6);
  return { group: g, radius: 14, marker: 17 };
}

export function buildEmployerTower(emp, assets) {
  const built =
    emp.id === 'panafricain' ? baobab(emp, assets) : emp.id === 'scaleup' ? kora(emp, assets) : emp.id === 'institution' ? banque(emp, assets) : sterling(emp, assets);
  built.group.name = emp.id;
  built.tick = towerTick(built.group);
  return built;
}

/* ---------- kiosque, centre de formation, café ---------- */
export function buildProp(kind, assets) {
  const g = new THREE.Group();
  const wood = surface(assets, 'wood', { repeat: [2, 1], color: '#8a6a45', roughness: 0.85 });
  const metal = surface(assets, 'metal', { repeat: [1, 1], color: '#3b3b45', roughness: 0.45, metalness: 0.7 });
  const stone = surface(assets, 'concrete', { repeat: [1, 1], color: '#cfc4ad', roughness: 0.85 });
  const glassMat = glazing(assets, { color: '#ffe0b2', roughness: 0.08, metalness: 0.32 });
  if (kind === 'kiosk') {
    // Petit bâtiment : soubassement, comptoir vitré, auvent et enseigne sur le toit.
    slab(g, 4.4, 0.35, 3.2, 0, 0.17, 0, stone, true, 2);
    slab(g, 4, 2.6, 2.8, 0, 1.65, 0, wood, true, 2.2);
    glassMat.emissive = new THREE.Color('#ffcf92');
    glassMat.emissiveIntensity = 0.3;
    const counter = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.5), glassMat);
    counter.position.set(0, 1.85, 1.42);
    g.add(counter);
    const frame = new THREE.Mesh(tiledBox(3.3, 0.16, 0.26, 1), metal);
    frame.position.set(0, 1.02, 1.44);
    g.add(frame);
    const sill = new THREE.Mesh(tiledBox(3.4, 0.18, 0.5, 1), stone);
    sill.position.set(0, 2.98, 1.5);
    g.add(sill);
    const roof = new THREE.Mesh(tiledBox(4.8, 0.24, 3.6, 2), metal);
    roof.position.set(0, 3.12, 0);
    roof.castShadow = true;
    g.add(roof);
    const awning = new THREE.Mesh(tiledBox(4.4, 0.14, 1.5, 1), wood);
    awning.position.set(0, 3.34, 1.7);
    awning.rotation.x = -0.18;
    awning.castShadow = true;
    g.add(awning);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.8),
      new THREE.MeshBasicMaterial({ map: billboardTexture('OFFRES', 'emploi', '#1d2b45', '#e9c37a'), transparent: true })
    );
    sign.position.set(0, 3.95, 0.9);
    g.add(sign);
    [-1.4, 1.4].forEach((x) => {
      const post = new THREE.Mesh(tiledBox(0.12, 1.1, 0.12, 1), metal);
      post.position.set(x, 3.45, 0.9);
      g.add(post);
    });
    g.add(contactShadow(4.4, 3.2, 0.6));
    return { group: g, radius: 2.9 };
  }
  if (kind === 'formation') {
    // Centre de formation : vitrine sur deux niveaux, porte, marches, auvent.
    slab(g, 11, 0.4, 7.4, 0, 0.2, 0, stone, true, 2);
    slab(g, 10.4, 6.4, 6.6, 0, 3.4, 0, stone, true, 4);
    const front = 3.02;
    const bay = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.4), glassMat);
    bay.position.set(0, 3.1, front + 0.03);
    g.add(bay);
    // Meneaux verticaux de la verrière.
    [-3.6, -1.2, 1.2, 3.6].forEach((x) => {
      const mull = new THREE.Mesh(tiledBox(0.18, 3.2, 0.26, 1), metal);
      mull.position.set(x, 3.1, front + 0.08);
      g.add(mull);
    });
    const beam = new THREE.Mesh(tiledBox(7.6, 0.22, 0.3, 1), metal);
    beam.position.set(0, 4.7, front + 0.08);
    g.add(beam);
    // Porte et perron.
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.7), glassMat);
    door.position.set(0, 1.5, front + 0.06);
    g.add(door);
    for (let i = 0; i < 2; i++) {
      const step = new THREE.Mesh(tiledBox(3.2 - i * 0.5, 0.2, 1 - i * 0.2, 2), stone);
      step.position.set(0, 0.1 + i * 0.2, front + 0.6 + (1 - i) * 0.36);
      step.receiveShadow = true;
      g.add(step);
    }
    const canopy = new THREE.Mesh(tiledBox(4.4, 0.26, 2, 2), metal);
    canopy.position.set(0, 3.3, front + 1);
    canopy.castShadow = true;
    g.add(canopy);
    const roof = new THREE.Mesh(tiledBox(10.4, 0.42, 7.4, 3), metal);
    roof.position.set(0, 5.2, 0);
    roof.castShadow = true;
    g.add(roof);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 1.15),
      new THREE.MeshBasicMaterial({ map: logoTexture('Formation', '#a8e6c0', 'rgba(16,26,22,.92)'), transparent: true })
    );
    sign.position.set(0, 6, 0.9);
    g.add(sign);
    const glow = glowSprite('#a8e6c0', 6, 0.26);
    glow.position.set(0, 6, 1.2);
    g.add(glow);
    g.add(contactShadow(10.4, 7.4, 0.6));
    return { group: g, radius: 6 };
  }
  slab(g, 6, 3, 4, 0, 1.5, 0, wood);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: billboardTexture('CAFÉ', 'réseau', '#3a1f2e', '#ffb066'), transparent: true }));
  sign.position.set(0, 3.85, 1.1);
  g.add(sign);
  [-3.4, 0, 3.4].forEach((x) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 5), metal);
    pole.position.set(x, 1.3, 4.6);
    g.add(pole);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.7, 10), new THREE.MeshStandardMaterial({ color: '#e8d6b6', roughness: 0.95, side: THREE.DoubleSide }));
    top.position.set(x, 2.7, 4.6);
    top.castShadow = true;
    g.add(top);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 12), wood);
    table.position.set(x, 0.95, 4.6);
    g.add(table);
  });
  return { group: g, radius: 5.5 };
}

/* ---------- marqueur d'entrée : petit cercle doré + faisceau fin ---------- */
export function buildMarker(accent = '#e9c37a') {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.35, 1.85, 40),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.35, 28),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  g.add(disc);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.13, 7, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  beam.position.y = 3.5;
  g.add(beam);
  const halo = glowSprite(accent, 4, 0.3);
  halo.position.y = 0.35;
  g.add(halo);
  return { group: g, ring, disc, beam, halo };
}