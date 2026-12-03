import * as THREE from 'three';
import { ROOM } from './config.js';
import { box, at, mat, chair, deskParts, chairParts, instanced, sofa, plant, bookshelf, roundTable, wallSign, floatingLabel, coffeeBar } from './props.js';
import { waxRug, wallArt } from './decor.js';
import { canvas2d, toTexture } from './textures.js';
import { glowSprite } from './lux.js';
import { openPanel, toast } from './game.js';
import { career } from '../career/state.js';
import { employerOf } from '../career/data.js';

// Étages de bureau : de vrais espaces aménagés, avec l'identité visuelle de
// l'employeur du joueur (matières, teintes, mobilier, lumière). Aucune règle
// de jeu ici : on n'ajoute que du décor et des points d'interaction existants.

const STYLES = {
  'cabinet-intl': { carpet: ['#2b3140', '#232936'], wall: '#2a3242', accent: '#c9b189', trim: '#e6dcc4', desk: '#efe8db', light: '#ffe6bb' },
  panafricain: { carpet: ['#4a3524', '#3d2b1d'], wall: '#6a4a30', accent: '#e0a95a', trim: '#e8cfa8', desk: '#f0e2c8', light: '#ffcf8a' },
  scaleup: { carpet: ['#1d2a3a', '#182432'], wall: '#24384e', accent: '#54d6c2', trim: '#bfe9e2', desk: '#e9eef0', light: '#bfefff' },
  institution: { carpet: ['#33362f', '#2b2e28'], wall: '#cfc3a8', accent: '#d8cfa8', trim: '#f0e9d4', desk: '#f4efe0', light: '#ffe9c0' },
};

const DEFAULT_STYLE = { carpet: ['#3a3152', '#332b48'], wall: '#3d3358', accent: '#e9c37a', trim: '#efe2c6', desk: '#efe2c6', light: '#ffe0a8' };

const carpetCache = new Map();
function carpetTexture(a, b) {
  const key = `${a}|${b}`;
  if (carpetCache.has(key)) return carpetCache.get(key);
  const [c, g] = canvas2d(128, 128);
  g.fillStyle = a;
  g.fillRect(0, 0, 128, 128);
  // Trame tissée : deux tons proches, jamais un aplat.
  for (let y = 0; y < 128; y += 4) {
    g.fillStyle = y % 8 === 0 ? b : a;
    g.fillRect(0, y, 128, 2);
  }
  for (let i = 0; i < 520; i++) {
    g.fillStyle = `rgba(255,246,226,${0.012 + (i % 5) * 0.008})`;
    g.fillRect((i * 37) % 128, (i * 61) % 128, 2, 1);
  }
  const t = toTexture(c, 7, 5);
  carpetCache.set(key, t);
  return t;
}

export function buildOffice(floor, quality) {
  const group = new THREE.Group();
  const colliders = [];
  const interactables = [];
  const low = quality === 'low';

  const c = career();
  const emp = c && c.employer ? employerOf(c.employer) : null;
  const st = (emp && STYLES[emp.id]) || DEFAULT_STYLE;
  // Prestige : du poste junior au bureau de direction, le même étage se garnit.
  const prestige = Math.max(0, Math.min(1, (floor.req || 1) / 50));

  const add = (obj, x, z, ry = 0, collider) => {
    at(obj, x, 0, z, ry);
    group.add(obj);
    if (collider) colliders.push({ x, z, w: collider[0], d: collider[1] });
    return obj;
  };
  const interact = (x, z, label, action, r = 2.5) => interactables.push({ x, z, r, label, action });

  /* ---------- sol et cloisons ---------- */
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), mat('#ffffff', { map: carpetTexture(st.carpet[0], st.carpet[1]) }));
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.01;
  group.add(floorMesh);

  // Mur d'accueil au fond : la façade de l'employeur, vue de l'intérieur.
  const backWall = box(ROOM.w - 3.6, 3.4, 0.18, st.wall);
  at(backWall, 0, 1.7, -ROOM.d / 2 + 0.12);
  group.add(backWall);
  [0.16, 3.28].forEach((y) => {
    const strip = box(ROOM.w - 3.6, 0.08, 0.07, st.accent, { emissive: new THREE.Color(st.accent), emissiveIntensity: 0.55 });
    at(strip, 0, y, -ROOM.d / 2 + 0.24);
    group.add(strip);
  });

  const sign = wallSign(emp ? emp.name : 'EpicurIA', emp ? emp.motto : 'Tour du quartier d’affaires', 5.6, 2);
  at(sign, 0, 2.55, -ROOM.d / 2 + 0.26);
  group.add(sign);
  if (!low) {
    const halo = glowSprite(st.accent, 9, 0.24);
    halo.position.set(0, 2.6, -ROOM.d / 2 + 1.2);
    group.add(halo);
  }

  /* ---------- postes de travail ---------- */
  const rows = prestige > 0.66 ? 4 : prestige > 0.3 ? 3 : 2;
  const xs = prestige > 0.5 ? [-12.6, -8.8, 8.8, 12.6] : [-11.8, -8.6, 8.6, 11.8];
  const deskPlaces = [];
  const chairPlaces = [];
  for (let r = 0; r < rows; r++) {
    const z = -5.6 + r * 3.3;
    xs.forEach((x) => {
      // Les postes se font face de part et d'autre du noyau d'ascenseur.
      const ry = x < 0 ? -Math.PI / 2 : Math.PI / 2;
      deskPlaces.push({ x, z, ry });
      chairPlaces.push({ x: x + (x < 0 ? -1.2 : 1.2), z, ry });
    });
    colliders.push({ x: -10.7, z, w: 5.4, d: 2.1 }, { x: 10.7, z, w: 5.4, d: 2.1 });
  }
  group.add(instanced(deskParts(), deskPlaces));
  group.add(instanced(chairParts(), chairPlaces));

  /* ---------- bureau de direction (étages élevés) ---------- */
  const execZ = -8.8;
  if (prestige > 0.5) {
    const rugMesh = waxRug(9, 6, 2);
    rugMesh.position.set(0, 0.04, execZ + 0.6);
    group.add(rugMesh);
    const top = box(2.9, 0.1, 1.35, st.desk);
    at(top, 0, 0.77, execZ);
    group.add(top);
    [-1.3, 1.3].forEach((x) => {
      const side = box(0.12, 0.74, 1.2, st.wall);
      at(side, x, 0.37, execZ);
      group.add(side);
    });
    const back = box(1.5, 0.06, 0.5, '#101726', { emissive: new THREE.Color('#1b3a5c'), emissiveIntensity: 0.5 });
    at(back, -0.5, 0.9, execZ - 0.24);
    group.add(back);
    add(sofa(st.accent), 0, execZ + 3.4, Math.PI, [2.6, 1.2]);
    add(plant(1.25), -6.4, execZ, 0, [0.8, 0.8]);
    add(plant(1.25), 6.4, execZ, 0, [0.8, 0.8]);
    const tag = floatingLabel(c && c.poste ? String(c.poste).slice(0, 22) : 'Direction');
    tag.position.set(0, 2.3, execZ);
    group.add(tag);
    colliders.push({ x: 0, z: execZ, w: 3.2, d: 1.7 });
    [1, -1].forEach((s) => {
      const art = wallArt(1.9, 1.3, s > 0 ? 3 : 4);
      at(art, s * 4.2, 2.3, -ROOM.d / 2 + 0.3);
      group.add(art);
    });
    interact(0, execZ + 1.6, 'Ton bureau', () => toast('Ton bureau : les dossiers du jour t’attendent.'), 2.4);
  } else {
    add(roundTable(st.desk), 0, execZ, 0, [2.2, 2.2]);
    [
      [-1.5, execZ],
      [1.5, execZ],
      [0, execZ + 1.5],
      [0, execZ - 1.5],
    ].forEach(([x, z]) => group.add(at(chair('#2c3142'), x, 0, z, 0)));
    interact(0, execZ + 1.8, 'Table de réunion', () => toast('Table de réunion : les dossiers d’équipe se préparent ici.'), 2.6);
  }

  // Tableau des missions, accessible depuis tous les étages de bureau.
  const board = wallSign('Missions', 'Affectations du jour', 3.6, 1.6);
  at(board, 7.4, 2.3, -ROOM.d / 2 + 0.26);
  group.add(board);
  interact(7.4, -ROOM.d / 2 + 1.8, 'Tableau des missions', () => openPanel('panelMissions'), 2.8);

  /* ---------- accueil, café, salle de réunion ---------- */
  add(coffeeBar(), -13, 8.4, Math.PI / 2, [1.6, 4.8]);
  const accueil = wallSign('Accueil', emp ? emp.name : 'Étage', 2.6, 1.3);
  at(accueil, -13, 2.4, ROOM.d / 2 - 0.24, Math.PI);
  group.add(accueil);
  add(roundTable(st.desk), 12.6, 8.4, 0, [2.2, 2.2]);
  [[11.1, 8.4], [14.1, 8.4], [12.6, 10]].forEach(([x, z]) => group.add(at(chair('#2c3142'), x, 0, z, 0)));
  add(plant(1.2), 16.2, 11.2, 0, [0.8, 0.8]);
  add(plant(1.2), -16.2, 11.2, 0, [0.8, 0.8]);
  add(plant(1.1), 16.2, -11, 0, [0.8, 0.8]);
  add(plant(1.1), -16.2, -11, 0, [0.8, 0.8]);
  if (prestige > 0.4) add(bookshelf(), -ROOM.w / 2 + 0.9, 1.5, 0, [1, 3.6]);

  // Bandeaux lumineux latéraux : la teinte de l'employeur, discrète mais présente.
  if (!low) {
    [-1, 1].forEach((s) => {
      const band = box(0.07, 0.1, 14, st.accent, { emissive: new THREE.Color(st.accent), emissiveIntensity: 1.1 });
      at(band, s * (ROOM.w / 2 - 0.35), 3.3, 0);
      group.add(band);
      const glow = glowSprite(st.light, 7, 0.18);
      glow.position.set(s * (ROOM.w / 2 - 1.1), 3.2, 0);
      group.add(glow);
    });
  }

  interact(-13, 6.6, 'Café de l’étage · équipe', () => openPanel('panelOnline'), 2.6);
  interact(12.6, 6.6, 'Salle de réunion', () => toast('Salle de réunion : les prochains dossiers se préparent ici.'), 2.4);
  interact(-6.6, -ROOM.d / 2 + 1.8, 'Mur de l’employeur · ton profil', () => openPanel('panelProfile'), 3);

  return { group, colliders, interactables, spawn: { x: 0, z: 6.4, rot: Math.PI } };
}