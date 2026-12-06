import * as THREE from 'three';
import { createAvatar } from './avatar.js';
import { floorCast } from './floors/plans.js';

// Vie des étages : hôtesse, collègues qui marchent, travaillent assis, boivent
// un café ou discutent. Ils saluent le joueur quand il s'approche.
const LOOKS = {
  nadia: { skin: '#8d5a34', hair: '#241a14', outfit: '#b8446a', pants: '#2a3046', female: true, lh: 'chignon' },
  ama: { skin: '#6f4426', hair: '#1c1410', outfit: '#2f7a4a', pants: '#2a3046', female: true, lh: 'tresses' },
  sam: { skin: '#c98c5c', hair: '#3a2416', outfit: '#2a5bd7', pants: '#232838', female: false, lh: 'court' },
  ines: { skin: '#e0b088', hair: '#6b3a1e', outfit: '#c96a2e', pants: '#2a3046', female: true, lh: 'long' },
  leo: { skin: '#a86b42', hair: '#241a14', outfit: '#3f7fa8', pants: '#2a3046', female: false, lh: 'fade' },
  fatou: { skin: '#7a4a28', hair: '#1c1410', outfit: '#6a4bb8', pants: '#2a3046', female: true, lh: 'carre' },
  jo: { skin: '#8d5a34', hair: '#241a14', outfit: '#c9a24a', pants: '#2a3046', female: false, lh: 'afro' },
  koffi: { skin: '#6f4426', hair: '#1c1410', outfit: '#d98a3a', pants: '#2a3046', female: false, lh: 'locks' },
  mireille: { skin: '#a86b42', hair: '#2a1a12', outfit: '#8a3a5a', pants: '#2a3046', female: true, lh: 'queue' },
};

const CAST = {
  ground: [
    {
      name: 'Nadia', look: LOOKS.nadia, at: [-8.5, 8.7], face: Math.PI, role: 'Hôtesse d’accueil',
      lines: [
        'Bienvenue chez EpikurIA. Ton badge est prêt.',
        'L’ascenseur est au centre, tous les étages y mènent.',
        'Un dossier t’attend : commence par les missions courtes.',
      ],
    },
    {
      name: 'Koffi', look: LOOKS.koffi, at: [11, -2], route: [[11, -2], [11, 5], [4, 5]], speed: 1.5, role: 'Consultant',
      lines: ['Je monte au 5, on s’y retrouve ?', 'La vue est meilleure en haut, mais le café est ici.'],
    },
    {
      name: 'Mireille', look: LOOKS.mireille, at: [-12, 0], seat: 'desk', role: 'Directrice de programme',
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
    { name: 'Sam', look: LOOKS.sam, at: [-4, 4], seat: 'desk', role: 'Consultant data', lines: ['Je finis ce tableau et je suis à toi.', 'Les données racontent toujours quelque chose.'] },
    { name: 'Inès', look: LOOKS.ines, at: [8, 2], route: [[8, 2], [8, 8], [1, 8]], desk: 0, seat: 'read', speed: 1.4, role: 'Cheffe de projet', lines: ['Le client veut une réponse avant vendredi.', 'On cadre le périmètre, sinon on ne livre jamais.'] },
    { name: 'Fatou', look: LOOKS.fatou, at: [-8.4, -5.25], face: Math.PI, seat: 'read', chair: false, role: 'Analyste', lines: ['Je compare trois scénarios, celui du milieu tient la route.', 'Un chiffre sans source ne vaut rien.'] },
    { name: 'Léo', look: LOOKS.leo, at: [-12, 6], route: [[-12, 6], [-6, 6], [-6, 0]], speed: 1.7, role: 'Stagiaire', lines: ['On m’a dit de tout noter. Je note tout.', 'Tu sais où sont les salles de réunion ?'] },
  ],
  cafeteria: [
    { name: 'Jo', look: LOOKS.jo, at: [14, 0], face: -Math.PI / 2, role: 'Barista', lines: ['Café serré ou allongé ?', 'La maison offre le deuxième avant un comité.', 'Les meilleures idées arrivent après la pause.'] },
    { name: 'Fatou', look: LOOKS.fatou, at: [-7, 7.75], face: Math.PI, seat: 'chat', chair: false, role: 'Analyste', lines: ['Je relis mes notes ici, c’est plus calme qu’en open space.', 'Tu veux qu’on prépare le comité ensemble ?'] },
    { name: 'Sam', look: LOOKS.sam, at: [4, -7.05], face: Math.PI, seat: 'chat', chair: false, role: 'Consultant data', lines: ['Je décompresse cinq minutes.', 'Le réseau est bon ici, je pousse mes commits.'] },
    { name: 'Mireille', look: LOOKS.mireille, at: [8, 6.5], route: [[8, 6.5], [10, 6.5], [10, 2]], speed: 1.2, role: 'Directrice de programme', lines: ['On débriefe du comité à 15 h.', 'La bibliothèque vaut le détour.'] },
  ],
  construction: [
    { name: 'Koffi', look: LOOKS.koffi, at: [-4, 0], route: [[-4, 0], [4, 0], [4, 3], [-4, 3]], speed: 1.3, role: 'Chef de chantier', lines: ['Cet étage ouvre bientôt, les livraisons arrivent.', 'Attention aux caisses, elles ne bougent pas toutes seules.'] },
    { name: 'Léo', look: LOOKS.leo, at: [-9, -2], face: 0.6, role: 'Stagiaire', lines: ['Je compte les cartons. Il y en a beaucoup.', 'On monte au 2 pour la pause ?'] },
    { name: 'Inès', look: LOOKS.ines, at: [9, -2], face: -0.6, seat: 'read', role: 'Cheffe de projet', lines: ['Le planning est serré mais tenable.', 'Reviens quand l’étage sera livré.'] },
  ],
};

const rand = (a, b) => a + Math.random() * (b - a);

// Chaise de bureau ou tabouret de café : l'assise est à 0,44 m, exactement la
// hauteur à laquelle la pose assise place les hanches.
function buildChair(kind) {
  const group = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: kind === 'cafe' ? '#7a5a3a' : '#2b2b38', roughness: 0.72 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#4a4a58', roughness: 0.42, metalness: 0.45 });
  const add = (geo, mat, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  };
  add(new THREE.BoxGeometry(0.46, 0.06, 0.44), seatMat, 0.44, 0);
  if (kind !== 'stool') add(new THREE.BoxGeometry(0.44, 0.5, 0.06), seatMat, 0.7, -0.2);
  add(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 8), frameMat, 0.22, 0);
  add(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), frameMat, 0.02, 0);
  return { group, materials: [seatMat, frameMat] };
}

export function buildNpcs(floor, { shadows = false, colliders = [], bounds = null } = {}) {
  // Un personnage ne traverse jamais un meuble, une cloison ni un mur.
  const RADIUS = 0.42;
  function blocked(x, z) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (Math.abs(x - c.x) < c.w / 2 + RADIUS && Math.abs(z - c.z) < c.d / 2 + RADIUS) return true;
    }
    if (bounds) {
      if (x < bounds.minX + RADIUS || x > bounds.maxX - RADIUS) return true;
      if (z < bounds.minZ + RADIUS || z > bounds.maxZ - RADIUS) return true;
    }
    return false;
  }
  const group = new THREE.Group();
  const cast = floorCast(floor.id) || CAST[floor.kind] || CAST.construction;
  const npcs = [];
  const chairs = [];
  const seatKind = floor.kind === 'cafeteria' ? 'cafe' : 'desk';

  cast.forEach((def, index) => {
    const av = createAvatar({ name: def.name, level: 0, look: def.look, isSelf: false });
    const [x, z] = def.at;
    av.group.position.set(x, 0, z);
    av.group.rotation.y = def.face || 0;
    if (shadows) av.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    group.add(av.group);
    // Un collègue qui marche ne s'assoit pas : pas de chaise, pas de va-et-vient.
    // Un collègue par étage travaille assis même quand l'étage n'a pas de plan.
    const seat = def.route ? null : def.seat || (index === 0 ? 'desk' : null);
    if (seat) {
      // Certains décors dessinent déjà la chaise : on ne la double pas.
      if (def.chair !== false) {
        const chair = buildChair(seatKind);
        chair.group.position.set(x, 0, z);
        // Le dossier est derrière le personnage, jamais devant son visage.
        chair.group.rotation.y = def.face || 0;
        group.add(chair.group);
        chairs.push(chair);
      }
      av.sit(seat);
    }
    npcs.push({
      def,
      av,
      x,
      z,
      rot: def.face || 0,
      route: def.route || null,
      seat,
      seated: !!seat,
      leg: 0,
      wait: rand(0.5, 2.5),
      greetAt: 0,
      gestureAt: rand(6, 18),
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
              } else if (!blocked(nx, nz)) {
                n.x = nx;
                n.z = nz;
                n.rot = Math.atan2(dx, dz);
                moving = true;
              } else if (!blocked(nx, n.z)) {
                // Il longe l'obstacle au lieu de le traverser.
                n.x = nx;
                n.rot = Math.atan2(dx, dz);
                moving = true;
              } else if (!blocked(n.x, nz)) {
                n.z = nz;
                n.rot = Math.atan2(dx, dz);
                moving = true;
              } else {
                n.wait = Math.max(n.wait, 0.8);
              }
            }
          }
        }
        // Un collègue à son poste s'assoit une fois et y reste : plus de
        // va-et-vient assis/debout toutes les quelques secondes.
        const wantSeat = !!n.seat && !moving;
        if (wantSeat !== n.seated) {
          n.seated = wantSeat;
          if (wantSeat) n.av.sit(n.seat);
          else n.av.stand();
        }
        const d = Math.hypot(n.x - px, n.z - pz);
        if (d < 2.7 && time - n.greetAt > 14) {
          n.greetAt = time;
          n.av.wave();
          n.av.setBubble(n.def.lines[Math.floor(Math.random() * n.def.lines.length)], n.def.name);
          n.rot = Math.atan2(px - n.x, pz - n.z);
          n.wait = Math.max(n.wait, 1.6);
        } else if (!n.seated && !moving && time > n.gestureAt) {
          // Gestes de la vie de bureau : téléphone, café.
          n.gestureAt = time + rand(10, 24);
          n.av.gesture(Math.random() < 0.5 ? 'phone' : 'coffee');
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
      chairs.forEach((c) => c.materials.forEach((m) => m.dispose()));
    },
  };
}