import * as THREE from 'three';
import { ROOM } from '../config.js';
import { at, mat, plant, sofa, roundTable, counter, wallSign, rug, chair } from '../props.js';
import { glowSprite } from '../lux.js';
import { canvas2d, toTexture } from '../textures.js';
import { openPanel, toast } from '../game.js';
import * as D from './decor.js';
import { openComex } from '../../career/boss.js';
import { openResidences } from '../../career/residences.js';
import { missionBoard, openVip } from '../../career/generated.js';
import { openHeliport } from '../../career/travel.js';

// Sommet de la tour : COMEX (17), conseil d'administration (18), agence et
// résidences (19-20), toit-terrasse (21). Même moteur, même déplacement.

const cache = new Map();
function skyline() {
  if (cache.has('sky')) return cache.get('sky');
  const [c, g] = canvas2d(1024, 512);
  const sky = g.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#241b45');
  sky.addColorStop(0.55, '#7e4468');
  sky.addColorStop(1, '#ffb877');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = 'rgba(255,214,150,.8)';
  g.beginPath();
  g.arc(742, 336, 44, 0, Math.PI * 2);
  g.fill();
  let seed = 91;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  let x = -10;
  while (x < 1034) {
    const w = 38 + rnd() * 76;
    const h = 80 + rnd() * 250;
    g.fillStyle = `rgba(22,15,36,${0.72 + rnd() * 0.24})`;
    g.fillRect(x, 512 - h, w, h);
    g.fillStyle = 'rgba(255,214,150,.45)';
    for (let wy = 512 - h + 14; wy < 498; wy += 17) for (let wx = x + 7; wx < x + w - 9; wx += 13) if (rnd() > 0.56) g.fillRect(wx, wy, 4, 7);
    x += w + 6;
  }
  g.fillStyle = 'rgba(255,178,120,.4)';
  g.fillRect(0, 494, 1024, 18);
  const t = toTexture(c);
  cache.set('sky', t);
  return t;
}

function helipad() {
  if (cache.has('helo')) return cache.get('helo');
  const [c, g] = canvas2d(256, 256);
  g.fillStyle = '#2a2536';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#f9e6ba';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 108, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#f9e6ba';
  g.font = 'bold 120px Outfit, Arial';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('H', 128, 132);
  const t = toTexture(c);
  cache.set('helo', t);
  return t;
}

function base(accent, opts = {}) {
  const group = new THREE.Group();
  const colliders = [];
  const interactables = [];
  const c = {
    group,
    accent,
    add(obj, x, z, ry = 0, collider) {
      at(obj, x, 0, z, ry);
      group.add(obj);
      if (collider) colliders.push({ x, z, w: collider[0], d: collider[1] });
      return obj;
    },
    collider(x, z, w, d) {
      colliders.push({ x, z, w, d });
    },
    interact(x, z, label, action, r = 2.6) {
      interactables.push({ x, z, r, label, action });
    },
  };
  const floorColor = opts.floor || '#2a2433';
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), mat(floorColor, { roughness: 0.72, metalness: 0.12 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.01;
  group.add(ground);
  return { group, colliders, interactables, c };
}

function panorama(c, y = 2.4) {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w - 2, 7), new THREE.MeshBasicMaterial({ map: skyline(), fog: false }));
  sky.position.set(0, y, -ROOM.d / 2 + 0.1);
  c.group.add(sky);
  for (let i = -4; i <= 4; i++) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 7, 0.16), mat('#3a3548', { metalness: 0.6, roughness: 0.4 }));
    mullion.position.set(i * 3.6, y, -ROOM.d / 2 + 0.2);
    c.group.add(mullion);
  }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w - 1.6, 0.16, 0.5), mat('#cfc4a8', { metalness: 0.5, roughness: 0.4 }));
  sill.position.set(0, 0.9, -ROOM.d / 2 + 0.3);
  c.group.add(sill);
}

function boardTable(c, w, d, color) {
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), mat(color, { roughness: 0.28, metalness: 0.35 }));
  top.position.set(0, 0.76, -3);
  c.group.add(top);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(w * 0.35, 0.72, d * 0.45), mat('#2b2536', { roughness: 0.6 }));
  foot.position.set(0, 0.36, -3);
  c.group.add(foot);
  const n = Math.max(4, Math.round(w / 1.5));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.9 + (i * (w - 1.8)) / Math.max(1, n - 1);
    c.add(chair('#3a3348'), x, -3 + d / 2 + 0.75, Math.PI);
    c.add(chair('#3a3348'), x, -3 - d / 2 - 0.75, 0);
  }
  c.collider(0, -3, w + 0.4, d + 1.4);
}

const BUILD = {
  17: (c) => {
    panorama(c);
    boardTable(c, 9, 3.4, '#4a3f5e');
    c.add(D.wallScreens('chart', c.accent, { w: 6.5, n: 3 }), -11, -ROOM.d / 2 + 0.22);
    c.add(D.screen(2.2, 1.4, D.chartTexture(c.accent)), 15, -3, -Math.PI / 2);
    c.add(glowSprite('#f9e6ba', 7, 0.2), 0, 4.4, 0);
    c.interact(0, 0.2, 'Missions stratégiques du COMEX', () => openComex(), 3.4);
    c.interact(0, -ROOM.d / 2 + 2.2, 'Vue panoramique sur Kinshasa', () => toast('Kinshasa au coucher du soleil, depuis le 17e.'), 3.2);
    c.interact(-11, -ROOM.d / 2 + 2.4, 'Tableau de bord du COMEX', () => openPanel('panelOnline'), 2.6);
    c.interact(-8, 4.2, 'Missions VIP du jour', () => openVip(17), 2.6);
    c.add(D.plantRow(3, 2.4), 12, 9);
  },
  18: (c) => {
    panorama(c, 2.6);
    boardTable(c, 11, 3.8, '#3a2f24');
    [0.16, 3.4].forEach((y) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w - 4, 0.08, 0.08), mat('#f9e6ba', { emissive: new THREE.Color('#b78d43'), emissiveIntensity: 0.5 }));
      strip.position.set(0, y, -ROOM.d / 2 + 0.3);
      c.group.add(strip);
    });
    c.add(wallSign('Conseil d’administration', 'Gouvernance · éthique · risques', 7, 2.4), 0, -ROOM.d / 2 + 0.5);
    [[-13, -6], [13, -6], [-13, 4], [13, 4]].forEach(([x, z]) => {
      const art = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 0.1), mat('#2f2a3a', { roughness: 0.7 }));
      art.position.set(x, 2.3, z);
      c.group.add(art);
    });
    c.add(rug(9, 6, '#3a2f24'), 0, -2.6);
    c.interact(0, 0.4, 'Missions de gouvernance', () => missionBoard(18), 3.4);
    c.interact(-8, 4.2, 'Missions VIP du jour', () => openVip(18), 2.6);
    c.interact(0, -ROOM.d / 2 + 2.4, 'Ordre du jour du conseil', () => openPanel('panelSavoirs'), 3);
    c.add(D.plantRow(2, 2.6), -12, 9);
  },
  19: (c) => {
    c.add(counter(6), 0, 7.4, 0, [6.4, 1.5]);
    c.interact(0, 5.8, 'Agence immobilière · annuaire', () => openResidences('directory'), 3);
    c.interact(-7, 7.4, 'Mes résidences', () => openResidences('mine'), 2.6);
    [[-9, -6], [-4.5, -6], [0, -6]].forEach(([x, z], i) => {
      const model = new THREE.Group();
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 3), mat('#d9cfbb'));
      plinth.position.y = 0.6;
      model.add(plinth);
      const body = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 2.6), mat(['#e8e2d4', '#cbb79a', '#9a8f7c'][i], { roughness: 0.8 }));
      body.position.y = 1.15;
      model.add(body);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 2.8), mat('#5a4a38'));
      roof.position.y = 1.66;
      model.add(roof);
      at(model, x, 0, z, 0);
      c.group.add(model);
      c.collider(x, z, 3.5, 3.1);
    });
    c.interact(-9, -3.6, 'Maquette studio', () => openResidences('buy'), 2.4);
    c.add(D.wallScreens('ticker', c.accent, { w: 8, n: 3 }), 0, -ROOM.d / 2 + 0.22);
    c.add(D.plantRow(3, 2.4), 12, -8);
  },
  20: (c) => {
    c.add(D.loungeSet(c.accent, 6), -8, 4);
    c.collider(-8, 4, 6.2, 4.6);
    c.add(D.screen(3, 2, D.chartTexture(c.accent)), 12, -3, -Math.PI / 2);
    c.add(roundTable('#efe2c6'), 8, 6, 0, [2, 2]);
    c.interact(0, 7.2, 'Mes résidences · tableau de bord', () => openResidences('mine'), 3);
    c.interact(-8, 1.2, 'Décorer mon appartement', () => openResidences('decor'), 2.6);
    c.interact(11, -3, 'Score de prestige', () => openResidences('mine'), 2.6);
    c.add(D.plantRow(2, 2.6), 12, 9);
  },
  21: (c) => {
    panorama(c, 3.2);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 5), new THREE.MeshStandardMaterial({ color: '#2f7d95', roughness: 0.06, metalness: 0.4, envMapIntensity: 1.1 }));
    pool.position.set(-6, 0.16, -4);
    c.group.add(pool);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.1, 5.6), mat('#e8e2d4', { roughness: 0.5 }));
    edge.position.set(-6, 0.06, -4);
    c.group.add(edge);
    c.collider(-6, -4, 12.6, 5.6);
    c.add(sofa('#4a3f5e'), 8, 2, Math.PI, [2.6, 1.2]);
    c.add(roundTable('#efe2c6'), 8, 0, 0, [1.8, 1.8]);
    c.add(counter(4), 11, -8, 0, [4.4, 1.4]);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), new THREE.MeshStandardMaterial({ map: helipad(), roughness: 0.8 }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(-10, 0.03, 7);
    c.group.add(pad);
    c.add(glowSprite('#f9e6ba', 9, 0.18), 0, 4.6, 2);
    c.interact(-6, -1, 'Piscine du toit', () => toast('Vue sur le fleuve, à 21 étages.'), 2.8);
    c.interact(-10, 7, 'Hélicoptère · voyager', () => openHeliport(), 3);
    c.interact(8, 2, 'Lounge VIP', () => openPanel('panelOnline'), 2.6);
    c.interact(11, -6, 'Missions VIP du jour', () => openVip(21), 2.6);
    c.add(D.plantRow(4, 2.4), 12, 9);
  },
};

export function buildSummitFloor(floor) {
  const accent = { 17: '#e9c37a', 18: '#c9a86a', 19: '#a8c0d8', 20: '#c7a8d8', 21: '#f9e6ba' }[floor.id] || '#e9c37a';
  const b = base(accent, { floor: floor.id === 21 ? '#1e1a28' : '#2a2433' });
  const build = BUILD[floor.id];
  if (build) build(b.c);
  b.group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = true;
    }
  });
  return { group: b.group, colliders: b.colliders, interactables: b.interactables, spawn: { x: 0, z: 8.4, rot: Math.PI } };
}