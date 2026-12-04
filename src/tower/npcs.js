import * as THREE from 'three';
import { createAvatar } from './avatar.js';
import { floorCast } from './floors/plans.js';

// Vie des étages : hôtesse, collègues qui marchent ou travaillent, coach, barista.
// Ils saluent le joueur quand il s'approche et répondent quand on leur parle.
const LOOKS = {
  nadia: { skin: '#8d5a34', hair: '#241a14', outfit: '#b8446a', pants: '#2a3046', female: true },
  ama: { skin: '#6f4426', hair: '#1c1410', outfit: '#2f7a4a', pants: '#2a3046', female: true },
  sam: { skin: '#c98c5c', hair: '#3a2416', outfit: '#2a5bd7', pants: '#232838', female: false },
  ines: { skin: '#e0b088', hair: '#6b3a1e', outfit: '#c96a2e', pants: '#2a3046', female: true, skirt: true },
  leo: { skin: '#a86b42', hair: '#241a14', outfit: '#3f7fa8', pants: '#2a3046', female: false },
  fatou: { skin: '#7a4a28', hair: '#1c1410', outfit: '#6a4bb8', pants: '#2a3046', female: true },
  jo: { skin: '#8d5a34', hair: '#241a14', outfit: '#c9a24a', pants: '#2a3046', female: false },
  koffi: { skin: '#6f4426', hair: '#1c1410', outfit: '#d98a3a', pants: '#2a3046', female: false },
  mireille: { skin: '#a86b42', hair: '#2a1a12', outfit: '#8a3a5a', pants: '#2a3046', female: true },
};

const CAST = {
  ground: [
    {
      name: 'Nadia', look: LOOKS.nadia, at: [-8.5, 8.7], face: Math.PI, role: 'Hôtesse d’accueil',
      lines: [
        'Bienvenue chez EpicurIA. Ton badge est prêt.',
        'L’ascenseur est au centre, tous les étages y mènent.',
        'Un dossier t’attend : commence par les missions courtes.',
      ],
    },
    {
      name: 'Koffi', look: LOOKS.koffi, at: [11, -2], route: [[11, -2], [11, 5], [4, 5]], speed: 1.5, role: 'Consultant',
      lines: ['Je monte au 5, on s’y retrouve ?', 'La vue est meilleure en haut, mais le café est ici.'],
    },
    {
      name: 'Mireille', look: LOOKS.mireille, at: [-12, 0], route: [[-12, 0], [-12, -8], [-6, -8]], speed: 1.3, role: 'Directrice de programme',
      lines: ['Un bon dossier tient en une page.', 'Les appels d’offres se jouent sur la preuve, pas sur l’adjectif.'],
    },
  ],
  juniors: [
    {
      name: 'Coach Ama', look: LOOKS.ama, at: [11.5, -8.4], face: -0.8, role: 'Coach carrière',
      lines: [
        'Commence par les missions courtes, puis négocie un appui plus long.',
        'Ton classement monte avec les dossiers validés, pas avec le temps passé.',
        'Avant un comité, relis le contexte deux fois.',
      ],
    },
    { name: 'Sam', look: LOOKS.sam, at: [-4, 4], route: [[-4, 4], [4, 4], [4, -4], [-4, -4]], speed: 1.6, role: 'Consultant data', lines: ['Je finis ce tableau et je suis à toi.', 'Les données racontent toujours quelque chose.'] },
    { name: 'Inès', look: LOOKS.ines, at: [8, 2], route: [[8, 2], [8, 8], [1, 8]], speed: 1.4, role: 'Cheffe de projet', lines: ['Le client veut une réponse avant vendredi.', 'On cadre le périmètre, sinon on ne livre jamais.'] },
    { name: 'Fatou', look: LOOKS.fatou, at: [-9.5, -7], face: 0, role: 'Analyste', lines: ['Je compare trois scénarios, celui du milieu tient la route.', 'Un chiffre sans source ne vaut rien.'] },
    { name: 'Léo', look: LOOKS.leo, at: [-12, 6], route: [[-12, 6], [-6, 6], [-6, 0]], speed: 1.7, role: 'Stagiaire', lines: ['On m’a dit de tout noter. Je note tout.', 'Tu sais où sont les salles de réunion ?'] },
  ],
  cafeteria: [
    { name: 'Jo', look: LOOKS.jo, at: [14, 0], face: -Math.PI / 2, role: 'Barista', lines: ['Café serré ou allongé ?', 'La maison offre le deuxième avant un comité.', 'Les meilleures idées arrivent après la pause.'] },
    { name: 'Fatou', look: LOOKS.fatou, at: [-7, 6.4], face: Math.PI, role: 'Analyste', lines: ['Je relis mes notes ici, c’est plus calme qu’en open space.', 'Tu veux qu’on prépare le comité ensemble ?'] },
    { name: 'Sam', look: LOOKS.sam, at: [4, -8.4], face: 0, role: 'Consultant data', lines: ['Je décompresse cinq minutes.', 'Le réseau est bon ici, je pousse mes commits.'] },
    { name: 'Mireille', look: LOOKS.mireille, at: [8, 6.5], route: [[8, 6.5], [10, 6.5], [10, 2]], speed: 1.2, role: 'Directrice de programme', lines: ['On débriefe du comité à 15 h.', 'La bibliothèque vaut le détour.'] },
  ],
  construction: [
    { name: 'Koffi', look: LOOKS.koffi, at: [-4, 0], route: [[-4, 0], [4, 0], [4, 3], [-4, 3]], speed: 1.3, role: 'Chef de chantier', lines: ['Cet étage ouvre bientôt, les livraisons arrivent.', 'Attention aux caisses, elles ne bougent pas toutes seules.'] },
    { name: 'Léo', look: LOOKS.leo, at: [-9, -2], face: 0.6, role: 'Stagiaire', lines: ['Je compte les cartons. Il y en a beaucoup.', 'On monte au 2 pour la pause ?'] },
    { name: 'Inès', look: LOOKS.ines, at: [9, -2], face: -0.6, role: 'Cheffe de projet', lines: ['Le planning est serré mais tenable.', 'Reviens quand l’étage sera livré.'] },
  ],
};

const rand = (a, b) => a + Math.random() * (b - a);

export function buildNpcs(floor, { shadows = false } = {}) {
  const group = new THREE.Group();
  const cast = floorCast(floor.id) || CAST[floor.kind] || CAST.construction;
  const npcs = [];

  cast.forEach((def) => {
    const av = createAvatar({ name: def.name, level: 0, look: def.look, isSelf: false });
    const [x, z] = def.at;
    av.group.position.set(x, 0, z);
    av.group.rotation.y = def.face || 0;
    if (shadows) av.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    group.add(av.group);
    npcs.push({
      def,
      av,
      x,
      z,
      rot: def.face || 0,
      route: def.route || null,
      leg: 0,
      wait: rand(0.5, 2.5),
      greetAt: 0,
      say(lines) {
        av.setBubble(lines[Math.floor(Math.random() * lines.length)], def.name);
      },
    });
  });

  const talkables = npcs.map((n) => {
    const talk = {
      x: n.x,
      z: n.z,
      r: 2.1,
      label: `Parler à ${n.def.name} · ${n.def.role}`,
      action: () => {
        n.av.wave();
        n.av.setBubble(n.def.lines[Math.floor(Math.random() * n.def.lines.length)], n.def.name);
        n.wait = Math.max(n.wait, 2);
      },
    };
    n.talk = talk;
    return talk;
  });

  let time = 0;

  return {
    group,
    talkables,
    // Positions des personnages : le joueur ne les traverse pas.
    bodies() {
      return npcs.map((n) => ({ x: n.x, z: n.z }));
    },
    update(dt, px, pz) {
      time += dt;
      npcs.forEach((n) => {
        let moving = false;
        if (n.route) {
          if (n.wait > 0) {
            n.wait -= dt;
          } else {
            const [tx, tz] = n.route[n.leg];
            const dx = tx - n.x;
            const dz = tz - n.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.12) {
              n.leg = (n.leg + 1) % n.route.length;
              n.wait = rand(2.2, 5);
            } else {
              const step = Math.min(dist, (n.def.speed || 1.4) * dt);
              const nx = n.x + (dx / dist) * step;
              const nz = n.z + (dz / dist) * step;
              // Un PNJ ne traverse jamais le joueur : il s'arrête et attend.
              if (Math.hypot(nx - px, nz - pz) < 0.95) {
                n.wait = Math.max(n.wait, 0.6);
              } else {
                n.x = nx;
                n.z = nz;
                n.rot = Math.atan2(dx, dz);
                moving = true;
              }
            }
          }
        }
        const d = Math.hypot(n.x - px, n.z - pz);
        if (d < 2.7 && time - n.greetAt > 14) {
          n.greetAt = time;
          n.av.wave();
          n.av.setBubble(n.def.lines[Math.floor(Math.random() * n.def.lines.length)], n.def.name);
          n.rot = Math.atan2(px - n.x, pz - n.z);
          n.wait = Math.max(n.wait, 1.6);
        }
        const k = 1 - Math.exp(-dt * 7);
        const cur = n.av.group.rotation.y;
        let diff = ((n.rot - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        n.av.group.rotation.y = cur + diff * k;
        n.av.group.position.set(n.x, 0, n.z);
        if (n.talk) {
          n.talk.x = n.x;
          n.talk.z = n.z;
        }
        n.av.update(dt, moving, 1);
      });
    },
    dispose() {
      npcs.forEach((n) => n.av.dispose());
    },
  };
}