import * as THREE from 'three';
import { ROOM } from './config.js';
import { box, at, mat, floorTexture, chair, sofa, plant, fountain, counter, bookshelf, roundTable, coffeeBar, bigScreen, wallSign, rug, floatingLabel, deskParts, chairParts, instanced } from './props.js';
import { waxRug, wallArt, waxCushion } from './decor.js';
import { openPanel, toast } from './game.js';
import { buildOffice } from './floorOffice.js';
import { buildTowerFloor } from './floors/index.js';
import { buildSummitFloor } from './floors/summit.js';
import { openWardrobe } from '../career/wardrobe.js';
import { missionBoard } from '../career/generated.js';
import { openTowerEvent } from '../career/events.js';

// Hall, cafétéria, bureaux aménagés et étages encore en chantier.
export function buildContent(floor, quality) {
  const group = new THREE.Group();
  const colliders = [];
  const interactables = [];
  const kind = floor.kind;

  // Sommet : COMEX, conseil, agence, résidences et toit-terrasse.
  if (floor.id >= 17) return buildSummitFloor(floor, quality);

  // Étages 3 à 16 : un décor propre à chaque étage (src/tower/floors).
  if (floor.id >= 3 && floor.id <= 16) return buildTowerFloor(floor, quality);

  // Étages de travail : bureau 3D aux couleurs de l'employeur du joueur.
  if (kind === 'office') return buildOffice(floor, quality);

  const floorKind = kind === 'ground' ? 'stone' : kind === 'juniors' ? 'carpet' : kind === 'cafeteria' ? 'wood' : 'concrete';
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM.w, ROOM.d),
    mat('#ffffff', { map: floorTexture(floorKind) })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.01;
  group.add(floorMesh);

  const add = (obj, x, z, ry = 0, collider) => {
    at(obj, x, 0, z, ry);
    group.add(obj);
    if (collider) colliders.push({ x, z, w: collider[0], d: collider[1] });
    return obj;
  };
  const interact = (x, z, label, action, r = 2.3) => interactables.push({ x, z, r, label, action });

  if (kind === 'ground') {
    add(counter(7), -8.5, 7.4, 0, [7.4, 1.6]);
    add(sofa('#7a2846'), 9.6, 7.4, Math.PI, [2.6, 1.2]);
    add(sofa('#2f6f7a'), 9.6, 4.4, 0, [2.6, 1.2]);
    add(roundTable('#e6d9bd'), 9.6, 5.9, 0, [1.8, 1.8]);
    add(fountain(), 13, -7.6, 0, [3.8, 3.8]);
    add(plant(1.1), -15.4, -10.4, 0, [0.8, 0.8]);
    add(plant(1.1), 15.4, -10.4, 0, [0.8, 0.8]);
    add(plant(1), -15.4, 10.4, 0, [0.8, 0.8]);
    add(waxRug(9, 6, 1), 0, 6.4, 0);
    add(waxCushion('#7d2a38', 1), 9.6, 7.9, 0);

    const screen = bigScreen('EPICURIA · ACTUALITÉS', [
      'Les appels d’offres du continent sont ouverts',
      'Nouveaux savoirs disponibles à la bibliothèque',
      'La tour recrute à tous les étages',
    ]);
    screen.position.set(0, 2.3, -ROOM.d / 2 + 0.25);
    group.add(screen);

    const welcome = wallSign('EPICURIA', 'Tour du quartier d’affaires', 4.2, 2);
    welcome.position.set(-ROOM.w / 2 + 0.22, 2.6, -4);
    welcome.rotation.y = Math.PI / 2;
    group.add(welcome);

    const art = wallArt(2.4, 1.5, 2);
    art.position.set(ROOM.w / 2 - 0.3, 2.5, -3);
    art.rotation.y = -Math.PI / 2;
    group.add(art);

    const missionKiosk = box(1.9, 1.05, 1, '#2f3a63');
    add(missionKiosk, -6.5, -6.6, 0, [1.9, 1]);
    missionKiosk.position.y = 0.52;
    const missionTag = floatingLabel('Missions');
    missionTag.position.set(-6.5, 2.1, -6.6);
    group.add(missionTag);
    const shopKiosk = box(1.9, 1.05, 1, '#5a2f63');
    add(shopKiosk, 6.5, -6.6, 0, [1.9, 1]);
    shopKiosk.position.y = 0.52;
    const shopTag = floatingLabel('Boutique');
    shopTag.position.set(6.5, 2.1, -6.6);
    group.add(shopTag);

    interact(-6.5, -5.3, 'Bureau des missions', () => missionBoard(3), 2.2);
    interact(0, -6.2, 'Événement de la tour', () => openTowerEvent(), 2.2);
    interact(6.5, -5.3, 'Boutique de la tour', () => openPanel('panelShop'), 2.2);
    interact(3.6, -6.6, 'Garde-robe · tenues et accessoires', () => openWardrobe(), 2);
    interact(-8.5, 5.6, 'Comptoir d’accueil · ton profil', () => openPanel('panelProfile'));
    interact(0, -ROOM.d / 2 + 1.6, 'Écran des actualités', () => openPanel('panelAfrique'), 3);
    interact(9.6, 5.9, 'Joueurs connectés', () => openPanel('panelOnline'));
    interact(13, -5.4, 'Fontaine · souffler un instant', () => toast('Un instant de calme avant le prochain dossier.'), 2);
    return { group, colliders, interactables, spawn: { x: 0, z: 6.2, rot: Math.PI } };
  }

  if (kind === 'juniors') {
    const spots = [[-9.5, -7], [9.5, -7], [-9.5, 7], [9.5, 7]];
    const deskPlaces = [];
    const chairPlaces = [];
    spots.forEach(([cx, cz]) => {
      [-1.1, 1.1].forEach((ox) => {
        [-0.9, 0.9].forEach((oz) => {
          const ry = oz > 0 ? Math.PI : 0;
          deskPlaces.push({ x: cx + ox, z: cz + oz, ry });
          chairPlaces.push({ x: cx + ox, z: cz + oz + (oz > 0 ? 0.85 : -0.85), ry });
        });
      });
      colliders.push({ x: cx, z: cz, w: 4.6, d: 3.8 });
    });
    group.add(instanced(deskParts(), deskPlaces));
    group.add(instanced(chairParts(), chairPlaces));

    const board = wallSign('Missions', 'Tableau d’affectation', 4.6, 2.3);
    board.position.set(-ROOM.w / 2 + 0.24, 2.35, -1.5);
    board.rotation.y = Math.PI / 2;
    group.add(board);

    add(plant(1.2), -15.4, 10.2, 0, [0.8, 0.8]);
    add(plant(1.2), 15.4, 10.2, 0, [0.8, 0.8]);
    add(waxRug(8, 5, 2), 0, 8.6, 0);

    interact(-ROOM.w / 2 + 1.8, -1.5, 'Tableau des missions', () => missionBoard(floor.id), 2.6);
    return { group, colliders, interactables, spawn: { x: 0, z: 6.2, rot: Math.PI } };
  }

  if (kind === 'cafeteria') {
    add(coffeeBar(), 12.6, 0, Math.PI / 2, [1.6, 4.8]);
    // Chaises posées à distance d'assise (1,35 m du centre) et tournées vers la
    // table : le corps ne rentre jamais dans le plateau.
    [[-7, 6.4], [-7, -6.4], [4, -8.4]].forEach(([tx, tz]) => {
      add(roundTable('#efe2c6'), tx, tz, 0, [2, 2]);
      [[tx, tz + 1.35, Math.PI], [tx, tz - 1.35, 0], [tx + 1.35, tz, -Math.PI / 2], [tx - 1.35, tz, Math.PI / 2]].forEach(
        ([x, z, ry]) => add(chair('#8a5a36'), x, z, ry)
      );
    });
    [4, -4].forEach((z) => add(bookshelf(), -ROOM.w / 2 + 0.9, z, 0, [1, 3.6]));
    add(waxRug(9, 7, 3), 6, 6.5, 0);
    add(wallArt(2.2, 1.4, 3), 15.5, -4, -Math.PI / 2);
    add(plant(1.1), 15.4, 10.2, 0, [0.8, 0.8]);
    add(plant(1.1), -15.4, 10.2, 0, [0.8, 0.8]);

    interact(11.2, 0, 'Bar à café', () => openPanel('panelShop'), 2.6);
    interact(-ROOM.w / 2 + 2.4, 4, 'Étagères · savoirs', () => openPanel('panelSavoirs'), 2.8);
    interact(6, 6.5, 'Tables de la cafétéria', () => toast('Pause café : les idées repartent mieux après.'), 2);
    return { group, colliders, interactables, spawn: { x: 0, z: 6.2, rot: Math.PI } };
  }

  // Étages non livrés : coque brute + chantier.
  const sign = wallSign('En construction', 'Livraison prochaine', 7, 3.2);
  sign.position.set(0, 2.5, -ROOM.d / 2 + 0.3);
  group.add(sign);
  for (let i = 0; i < 5; i++) {
    const crate = add(box(1.2, 1, 1.2, '#8a7a5a'), -10 + i * 4.5, -6.5 + (i % 2) * 2.2, 0, [1.2, 1.2]);
    crate.position.y = 0.5;
  }
  [[-9, 0], [9, 0]].forEach(([x, z]) => {
    const post = add(box(0.18, 4, 0.18, '#7a6a4a'), x, z, 0, [0.4, 0.4]);
    post.position.y = 2;
    const beam = add(box(4, 0.16, 0.18, '#7a6a4a'), x + 2, z, 0);
    beam.position.y = 3.4;
  });
  interact(0, -ROOM.d / 2 + 2.4, 'Chantier', () => toast('Cet étage arrive dans un prochain lot.'), 3);
  return { group, colliders, interactables, spawn: { x: 0, z: 6.2, rot: Math.PI } };
}