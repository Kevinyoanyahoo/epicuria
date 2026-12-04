import * as THREE from 'three';
import { ROOM } from '../config.js';
import { at, mat, instanced, deskParts, chairParts, plant, sofa, roundTable, wallSign, bookshelf, rug, counter } from '../props.js';
import { glowSprite } from '../lux.js';
import { canvas2d, toTexture } from '../textures.js';
import { openPanel, toast } from '../game.js';
import { hasTraining } from '../../career/state.js';
import { missionBoard, openVip } from '../../career/generated.js';
import { floorPlan } from './plans.js';
import * as D from './decor.js';

// Étages 3 à 16 : chacun a son décor, ses zones et ses objets interactifs.
// Le mobilier répété passe par les modèles instanciés pour rester fluide.

const STYLES = [
  { carpet: ['#2a3340', '#232b36'], wall: '#2b3442', trim: '#cfd8e2', desk: '#e8e2d4', light: '#cfe0f0' },
  { carpet: ['#33323a', '#2a2932'], wall: '#343440', trim: '#e2dccb', desk: '#efe7d6', light: '#ffe0b8' },
  { carpet: ['#3a2f26', '#2f261f'], wall: '#3d3128', trim: '#d8c9a8', desk: '#f0e6d0', light: '#ffcf8a' },
  { carpet: ['#2f2a2a', '#282424'], wall: '#33302c', trim: '#e6dcc4', desk: '#efe4cc', light: '#ffe3b0' },
  { carpet: ['#2b2a2f', '#242329'], wall: '#2e2d34', trim: '#efe6cf', desk: '#f4ecd8', light: '#ffeecb' },
];

const cache = new Map();
function carpet(a, b) {
  const k = `${a}|${b}`;
  if (cache.has(k)) return cache.get(k);
  const [c, g] = canvas2d(128, 128);
  g.fillStyle = a;
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    g.fillStyle = y % 8 === 0 ? b : a;
    g.fillRect(0, y, 128, 2);
  }
  const t = toTexture(c, 8, 6);
  cache.set(k, t);
  return t;
}

// Rangée de postes de travail : un seul appel de dessin pour tout l'îlot.
function desks(c, cx, cz, cols, rows, gapX = 2.1, gapZ = 2.3) {
  const places = [];
  const chairs = [];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = cx + (i - (cols - 1) / 2) * gapX;
      const z = cz + (j - (rows - 1) / 2) * gapZ;
      const ry = j === 0 ? Math.PI : 0;
      places.push({ x, z, ry });
      chairs.push({ x, z: z + (j === 0 ? 0.86 : -0.86), ry });
    }
  }
  c.group.add(instanced(deskParts(), places));
  c.group.add(instanced(chairParts(), chairs));
  c.collider(cx, cz, cols * gapX + 0.9, rows * gapZ + 0.6);
}

const DECOR = {
  3: (c) => {
    desks(c, -9, -4, 2, 2);
    desks(c, 9, -4, 2, 2);
    c.add(D.wallScreens('chart', c.accent, { w: 8, n: 4 }), 0, -ROOM.d / 2 + 0.22);
    c.interact(0, -ROOM.d / 2 + 2, 'Écrans d’analyse · missions', () => missionBoard(c.floor.id), 3);
    c.add(D.screen(2.6, 1.6, D.chartTexture(c.accent)), 15, -3, -Math.PI / 2);
    c.interact(14, -3, 'Tableau des analyses', () => openPanel('panelSavoirs'), 2.6);
    c.add(D.plantRow(3, 2.4), -12, -11);
  },
  4: (c) => {
    c.add(D.serverRacks(6, c.accent), -12, -6);
    c.collider(-12, -6, 6.4, 1);
    c.add(D.wallScreens('code', c.accent, { w: 7.5, n: 3 }), 0, -ROOM.d / 2 + 0.22);
    c.interact(0, -ROOM.d / 2 + 2, 'Écrans de code · missions IA', () => missionBoard(c.floor.id), 3);
    const lab = D.glassRoom(4.8, 3.6, c.accent);
    c.add(lab, 10.5, 5);
    c.collider(10.5, 5, 4.9, 3.7);
    c.add(D.screen(1.8, 1.2, D.codeTexture()), 10.5, 5, 0);
    c.interact(10.5, 7.4, 'Terminal du lab · formations IA', () => openPanel('panelSavoirs'), 2.4);
    c.add(D.plantRow(2, 2.2), -6, 9);
  },
  5: (c) => {
    desks(c, -9, -4, 2, 2);
    desks(c, 9, -4, 2, 2);
    desks(c, -9, 2, 2, 1);
    c.add(D.glassRoom(4.6, 3.4, c.accent), 11.5, 5);
    c.collider(11.5, 5, 4.7, 3.5);
    c.interact(11.5, 7.3, 'Salle de réunion vitrée', () => openPanel('panelOnline'), 2.4);
    c.add(D.wallScreens('chart', c.accent, { w: 6.5, n: 3 }), 0, -ROOM.d / 2 + 0.22);
    c.interact(0, -ROOM.d / 2 + 2, 'Missions Desk', () => missionBoard(c.floor.id), 3);
    c.add(plant(1.3), 15.5, -9);
  },
  6: (c) => {
    c.add(D.wallScreens('ticker', c.accent, { w: 9, n: 4 }), 0, -ROOM.d / 2 + 0.22);
    desks(c, 0, -8.4, 4, 1);
    desks(c, 0, -5.4, 4, 1);
    c.interact(0, -7, 'Pupitres · appels d’offres', () => openPanel('panelTenders'), 2.6);
    c.interact(0, -ROOM.d / 2 + 2.2, 'Écran de score · marchés', () => openPanel('panelTenders'), 2.8);
    c.add(D.amphi(2, 8, c.accent), -12, -2, Math.PI / 2);
    c.collider(-12, -2, 3.6, 8.4);
    c.add(plant(1.2), 15.5, -9);
  },
  7: (c) => {
    c.add(D.loungeSet(c.accent, 6), -8, -7);
    c.collider(-8, -7, 6.2, 4.6);
    c.add(D.loungeSet(c.accent, 6), 9, -8);
    c.collider(9, -8, 6.2, 4.6);
    c.interact(9, -5.2, 'Rendez-vous client', () => openPanel('panelTenders'), 2.6);
    c.add(counter(5), 7, 9.5, 0);
    c.collider(7, 9.5, 5.4, 1.4);
    c.interact(7, 8.1, 'Accueil clients', () => missionBoard(c.floor.id), 2.4);
    c.add(D.plantRow(2, 2.4), 0, -11);
  },
  8: (c) => {
    c.add(D.africaMap(c.accent, 6.4), 0, -8.2);
    c.interact(0, -4.3, 'Carte de l’Afrique · enjeux', () => openPanel('panelAfrique'), 3.2);
    c.interact(0, -11.2, 'Missions par enjeu', () => missionBoard(c.floor.id), 2.4);
    c.add(D.wallScreens('chart', c.accent, { w: 7, n: 3 }), 12, 0, -Math.PI / 2);
    c.add(plant(1.3), -15.5, -10);
    c.add(plant(1.3), 15.5, 10);
  },
  9: (c) => {
    [-1, 1].forEach((s) => {
      const room = D.glassRoom(4.4, 3.2, c.accent);
      c.add(room, s * 11.5, -6);
      c.collider(s * 11.5, -6, 4.5, 3.3);
    });
    desks(c, 0, -9.4, 4, 1);
    c.interact(0, -7.6, 'Table d’équipe · blueprints', () => missionBoard(c.floor.id), 2.6);
    c.add(D.stickyWall(5, 1.6, c.accent), 0, -ROOM.d / 2 + 0.18);
    c.add(roundTable(c.style.desk), 8, 6);
    c.collider(8, 6, 2.2, 2.2);
    c.interact(8, 7.8, 'Point d’équipe', () => openPanel('panelOnline'), 2.4);
  },
  10: (c) => {
    c.add(D.stickyWall(9, 2, c.accent), 0, -ROOM.d / 2 + 0.18);
    c.interact(0, -ROOM.d / 2 + 2, 'Mur de planification', () => openPanel('panelDM'), 3);
    desks(c, -9, -5, 2, 2);
    desks(c, 9, -5, 2, 2);
    c.add(roundTable(c.style.desk), 0, 5);
    c.collider(0, 5, 2.4, 2.4);
    c.interact(0, 6.8, 'Pilotage de programme', () => missionBoard(c.floor.id), 2.6);
    c.add(D.plantRow(3, 2.6), -4, 10);
  },
  11: (c) => {
    c.add(D.wallScreens('alert', c.accent, { w: 9, n: 4 }), 0, -ROOM.d / 2 + 0.22);
    c.interact(0, -ROOM.d / 2 + 2, 'Écrans d’alerte · crise en cours', () => missionBoard(c.floor.id), 3);
    c.add(D.stickyWall(4.5, 1.4, c.accent), 12, -8, -Math.PI / 2);
    c.interact(10.8, -8, 'Cellule de crise · situation du jour', () => openPanel('panelDaily'), 2.6);
    desks(c, -9, -4, 3, 1);
    const halo = glowSprite('#ff6a5a', 12, 0.14);
    halo.position.set(0, 2.6, -2);
    c.group.add(halo);
  },
  12: (c) => {
    c.add(counter(6), 0, -9.6, 0);
    c.collider(0, -9.6, 6.4, 1.4);
    c.interact(0, -8, 'Bureau de recrutement · candidatures', () => openPanel('panelOffers'), 2.6);
    c.add(D.stickyWall(5, 1.4, c.accent), -12, -6, Math.PI / 2);
    c.interact(-10.6, -6, 'Classement des talents', () => openPanel('panelRank'), 2.4);
    desks(c, 9, 0, 2, 2);
    c.add(D.loungeSet(c.accent, 4.6), -6, 6.5);
    c.collider(-6, 6.5, 4.8, 4.2);
    c.interact(-6, 9, 'Espace entretien', () => openPanel('panelOffers'), 2.4);
  },
  13: (c) => {
    [-1, 1].forEach((s) => {
      c.add(rug(6, 4.4, '#3a2a1e'), s * 10.5, -6);
      c.add(roundTable('#3a2a1e'), s * 10.5, -6);
      c.collider(s * 10.5, -6, 2.6, 2.6);
      c.add(sofa(c.accent), s * 10.5, -9);
    });
    c.add(D.wallScreens('chart', c.accent, { w: 7, n: 3 }), 0, -ROOM.d / 2 + 0.22);
    c.interact(0, -ROOM.d / 2 + 2, 'Vue sur Kinshasa · ton bureau', () => openPanel('panelDecor'), 3);
    c.interact(-10.5, -4, 'Dossier de direction · ton profil', () => openPanel('panelProfile'), 2.6);
    c.add(D.plantRow(2, 2.4), 5, -11);
  },
  14: (c) => {
    c.add(D.wallScreens('ticker', c.accent, { w: 9, n: 4 }), 0, -ROOM.d / 2 + 0.22);
    const gate = () => {
      if (hasTraining('analyse-financiere')) openPanel('panelMissions');
      else toast('Formation « Analyse financière » requise pour les missions de marché');
    };
    c.interact(0, -ROOM.d / 2 + 2, 'Salle des marchés · missions', gate, 3);
    desks(c, -9, -4, 3, 1);
    desks(c, 9, -4, 3, 1);
    c.add(D.screen(2.4, 1.5, D.chartTexture(c.accent)), 14.6, 4, -Math.PI / 2);
    c.interact(13.6, 4, 'Formation Analyse financière', () => openPanel('panelSavoirs'), 2.6);
    c.add(D.plantRow(2, 2.2), 6, 9);
  },
  15: (c) => {
    c.add(D.loungeSet(c.accent, 7), 8, -6);
    c.collider(8, -6, 7.2, 4.8);
    c.interact(8, -3.6, 'Missions Partners', () => missionBoard(c.floor.id), 2.6);
    c.interact(8, -8.4, 'Missions VIP du jour', () => openVip(15), 2.6);
    c.add(counter(6), -13, 2.5, Math.PI / 2);
    c.collider(-13, 2.5, 1.4, 6.4);
    c.interact(-11.4, 2.5, 'Bar du lounge', () => openPanel('panelVip'), 2.4);
    c.add(rug(6, 4, '#3a2a1e'), 8, 6);
    c.add(bookshelf(), -15.5, -8);
    c.add(bookshelf(), -15.5, -5);
    c.add(D.plantRow(2, 2.2), 5, 9);
  },
  16: (c) => {
    c.add(counter(8), 0, -7, 0);
    c.collider(0, -7, 8.4, 1.4);
    c.interact(0, -5.4, 'Table du conseil · décisions stratégiques', () => missionBoard(c.floor.id), 2.8);
    c.add(D.wallScreens('chart', c.accent, { w: 8, n: 3 }), 12, 2, -Math.PI / 2);
    c.interact(10.6, 2, 'Conseil d’administration · classement', () => openPanel('panelRank'), 2.6);
    c.add(rug(8, 5, '#3a2a1e'), 6, 7);
    c.add(bookshelf(), -15.5, -6);
    c.add(bookshelf(), -15.5, -3);
    c.add(plant(1.4), 15.5, -10);
  },
};

export function buildTowerFloor(floor, quality) {
  const plan = floorPlan(floor.id);
  const style = STYLES[(plan && plan.lux) || 0];
  const accent = (plan && plan.accent) || '#e9c37a';
  const group = new THREE.Group();
  const colliders = [];
  const interactables = [];

  const c = {
    group,
    accent,
    style,
    floor,
    add(obj, x, z, ry = 0, collider) {
      at(obj, x, 0, z, ry);
      group.add(obj);
      if (collider) colliders.push({ x, z, w: collider[0], d: collider[1] });
      return obj;
    },
    collider(x, z, w, d) {
      colliders.push({ x, z, w, d });
    },
    interact(x, z, label, action, r = 2.4) {
      interactables.push({ x, z, r, label, action });
    },
  };

  // Sol et mur d'identité : la matière s'enrichit à mesure qu'on monte.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), mat('#ffffff', { map: carpet(style.carpet[0], style.carpet[1]) }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.01;
  group.add(ground);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w - 3.6, 3.4, 0.18), mat(style.wall, { roughness: 0.9 }));
  wall.position.set(0, 1.7, -ROOM.d / 2 + 0.12);
  group.add(wall);
  [0.16, 3.3].forEach((y) => {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(ROOM.w - 3.6, 0.07, 0.07),
      mat(style.trim, { emissive: new THREE.Color(accent), emissiveIntensity: 0.35 })
    );
    strip.position.set(0, y, -ROOM.d / 2 + 0.24);
    group.add(strip);
  });

  const sign = wallSign(String(floor.label), `Étage ${floor.short} · ${plan ? plan.cast.length : 0} collègues`, 5.4, 1.9);
  sign.position.set(0, 3.05, -ROOM.d / 2 + 0.26);
  group.add(sign);

  // Bureau personnel : il grandit et se décore à chaque palier.
  const tier = Math.max(0, Math.min(4, Math.round(((floor.id - 3) / 13) * 4)));
  const mine = D.personalOffice(tier, accent);
  at(mine.group, -12.5, 0, 8, 0);
  group.add(mine.group);
  colliders.push({ x: -12.5, z: 8, w: mine.w, d: mine.d });
  interactables.push({
    x: -12.5,
    z: 8 + mine.d / 2 + 0.5,
    r: 2.2,
    label: tier >= 4 ? 'Ton bureau d’angle' : 'Ton bureau',
    action: () => openPanel('panelDecor'),
  });

  const build = DECOR[floor.id];
  if (build) build(c);

  c.add(plant(1.1), -15.5, 10.5);
  c.add(plant(1.1), 15.5, 10.5);

  return { group, colliders, interactables, spawn: { x: 0, z: 6.2, rot: Math.PI } };
}