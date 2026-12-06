import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';
import transplant from '@/tower/characters/transplant.js';
import createFootwear from '@/tower/characters/footwear.js';
import { buildHair, buildBeard, buildHeadCap } from '@/tower/characters/headgear.js';
import headSurface from '@/tower/characters/headSurface.js';

// Personnages GLB du pack « Ultimate Modular Men » (Quaternius, CC0).
// Chaque modèle est chargé une seule fois puis cloné (SkeletonUtils) pour le
// joueur, les autres joueurs et les PNJ.

export const MODELS = [
  { id: 'suit', name: 'Costume', url: '/assets/characters/Suit.gltf', hair: 'Hair' },
  { id: 'worker', name: 'Combinaison', url: '/assets/characters/Worker.gltf', hair: 'Worker_Yellow' },
  { id: 'casual2', name: 'Chemise', url: '/assets/characters/Casual_2.gltf', hair: 'Hair' },
  { id: 'hoodie', name: 'Sweat', url: '/assets/characters/Casual_Hoodie.gltf', hair: 'Hair' },
  // Silhouettes féminines du même pack : elles vont au catalogue des femmes.
  { id: 'suit1', name: 'Tailleur', url: '/assets/characters/Suit1.gltf', hair: 'Hair_Blond', female: true },
  { id: 'formal', name: 'Gala', url: '/assets/characters/Formal.gltf', hair: 'Red', female: true },
  { id: 'casual', name: 'Décontracté', url: '/assets/characters/Casual.gltf', hair: 'Hair_Blond', female: true },
  { id: 'worker1', name: 'Chantier', url: '/assets/characters/Worker1.gltf', hair: 'DarkBrown', female: true },
  // Pack « Ultimate Modular Women » (FBX convertis en GLB), mêmes animations.
  { id: 'fdress', name: 'Robe', url: '/assets/characters/Female_Dress.glb', female: true },
  { id: 'ftank', name: 'Débardeur', url: '/assets/characters/Female_TankTop.glb', female: true },
  { id: 'fcasual', name: 'Décontractée', url: '/assets/characters/Female_Casual.glb', female: true },
  { id: 'falt', name: 'Veste', url: '/assets/characters/Female_Alternative.glb', female: true },
];

export const MODEL_IDS = MODELS.map((m) => m.id);

// Styles de tenue proposés à la création : un modèle du pack + sa palette.
// Chaque genre a ses propres styles, pour des silhouettes vraiment différentes.
export const STYLES = [
  // Hommes
  { id: 'costume-nuit', name: 'Costume nuit', model: 'suit', outfit: '#1f2a44', outfit2: '#efe7d6', male: true },
  { id: 'chemise', name: 'Style relâché', model: 'casual2', outfit: '#dfe4ee', outfit2: '#2a5bd7', male: true },
  { id: 'sweat', name: 'Sweat créatif', model: 'hoodie', outfit: '#4a3d7a', outfit2: '#e9c37a', male: true },
  { id: 'terrain', name: 'Combinaison terrain', model: 'worker', outfit: '#d8a63a', outfit2: '#3a4152', male: true },
  // Femmes
  { id: 'robe-soiree', name: 'Robe de soirée', model: 'fdress', outfit: '#5a2a4a', outfit2: '#e9c37a', female: true },
  { id: 'robe-claire', name: 'Robe claire', model: 'fdress', outfit: '#efe7d6', outfit2: '#b85c7a', female: true },
  { id: 'debardeur-pro', name: 'Débardeur pro', model: 'ftank', outfit: '#2a5bd7', outfit2: '#2a3046', female: true },
  { id: 'debardeur-sable', name: 'Débardeur sable', model: 'ftank', outfit: '#d8c3a5', outfit2: '#4a3f35', female: true },
  { id: 'casual-ville', name: 'Casual ville', model: 'fcasual', outfit: '#8fa06a', outfit2: '#2f3b45', female: true },
  { id: 'casual-urbain', name: 'Casual urbain', model: 'fcasual', outfit: '#3a3a4a', outfit2: '#d95f7a', female: true },
  { id: 'blazer', name: 'Blazer structuré', model: 'falt', outfit: '#262233', outfit2: '#efe7d6', female: true },
  { id: 'veste-coloree', name: 'Veste colorée', model: 'falt', outfit: '#a8452f', outfit2: '#f0d9a8', female: true },
  { id: 'costume-cintre', name: 'Tailleur', model: 'suit1', outfit: '#22232b', outfit2: '#f2efe6', female: true },
  { id: 'smoking', name: 'Smoking de gala', model: 'formal', outfit: '#15131f', outfit2: '#e9c37a', female: true },
  { id: 'decontracte', name: 'Décontracté', model: 'casual', outfit: '#f2efe6', outfit2: '#c96a3c', female: true },
  { id: 'chantier', name: 'Tenue de chantier', model: 'worker1', outfit: '#e0901f', outfit2: '#2f6f5e', female: true },
];

export function stylesFor(female) {
  return STYLES.filter((s) => (female ? s.female : s.male));
}

// Modèles disponibles pour un genre. Tant que le pack féminin n'est pas fourni,
// les modèles du pack servent aussi aux femmes ; dès qu'un modèle porte
// `female: true`, il prend le relais pour elles.
const SHARE_MEN = false;

export function modelsFor(female) {
  if (female) {
    const women = MODELS.filter((m) => m.female);
    return women.length ? women : SHARE_MEN ? MODELS.filter((m) => !m.female) : [];
  }
  return MODELS.filter((m) => !m.female);
}

// Matériaux « cheveux » de chaque tête : le reste de la tête est le visage.
// Toutes les têtes du pack partagent le même squelette de 62 os, donc un visage
// et une coupe peuvent être greffés sur n'importe quel corps.
const HAIR_MATS = {
  suit: ['Hair'],
  worker: ['Brown', 'Brown2', 'Moustache'],
  casual2: ['Hair'],
  hoodie: ['Hair'],
  suit1: ['Hair_Brown', 'Hair_Blond'],
  formal: ['Red'],
  casual: ['Hair_Brown', 'Hair_Blond'],
  worker1: ['DarkBrown', 'Brown', 'Brown_02', 'Brown2'],
  fdress: ['Hair', 'HairBase'],
  ftank: ['Hair', 'HairBase'],
  fcasual: ['Hair', 'HairBase'],
  falt: ['Hair', 'HairBase'],
};

// Coiffures dessinées (voir headgear.js) : chaque genre a les siennes.
// Les couvre-chefs (casque, casquette) sont des accessoires, la couleur est un réglage.
export const HAIRS = [
  { id: 'auto', name: 'D’origine', gender: 'u' },
  { id: 'court', name: 'Coupe courte', gender: 'h' },
  { id: 'fade', name: 'Dégradé', gender: 'h' },
  { id: 'ras', name: 'Rasé', gender: 'h' },
  { id: 'afro', name: 'Afro', gender: 'u' },
  { id: 'locks', name: 'Locks', gender: 'u' },
  { id: 'tresses', name: 'Tresses', gender: 'f' },
  { id: 'chignon', name: 'Chignon', gender: 'f' },
  { id: 'carre', name: 'Carré', gender: 'f' },
  { id: 'long', name: 'Cheveux longs', gender: 'f' },
  { id: 'queue', name: 'Queue de cheval', gender: 'f' },
  { id: 'foulard', name: 'Foulard noué', gender: 'f' },
];

// Barbes : dessinées sur la tête du modèle (hommes uniquement).
export const BEARDS = [
  { id: 'none', name: 'Sans barbe' },
  { id: 'moustache', name: 'Moustache' },
  { id: 'bouc', name: 'Bouc' },
];
const HEIGHT = 1.78;

// Rôle de chaque matériau du modèle : teint, cheveux, tenue, secondaire.
const ROLES = {
  suit: { skin: ['Skin', 'Skin_Darker'], hair: ['Hair', 'Eyebrows'], main: ['Suit'], accent: ['Tie'], light: ['White'] },
  worker: { skin: ['Skin'], hair: ['Eyebrows', 'Moustache', 'Brown', 'Brown2'], main: ['Worker_Yellow'], accent: ['Worker_Vest'], light: ['LightBrown'] },
  casual2: { skin: ['Skin', 'Skin_Darker'], hair: ['Hair', 'Eyebrows'], main: ['Red_Dark'], accent: ['LightBlue'], light: ['White'] },
  hoodie: { skin: ['Skin'], hair: ['Hair', 'Eyebrows'], main: ['Purple'], accent: ['LightBlue'], light: ['White'] },
  suit1: { skin: ['Skin'], hair: ['Hair_Brown', 'Brown', 'Hair_Blond'], main: ['Black'], accent: ['White'], light: ['White'] },
  formal: { skin: ['Skin'], hair: ['Brown'], main: ['LimeGreen'], accent: ['Gold'], light: ['Gold'] },
  casual: { skin: ['Skin'], hair: ['Hair_Blond', 'Hair_Brown', 'Brown'], main: ['White'], accent: ['Orange'], light: ['Grey'] },
  worker1: { skin: ['Skin'], hair: ['DarkBrown', 'Brown', 'Brown_02', 'Brown2'], main: ['Worker_Yellow'], accent: ['Worker_Vest'], light: ['White'] },
  fdress: { skin: ['Skin'], hair: ['Hair', 'HairBase'], main: ['Dress'], accent: ['Shoes'], light: [] },
  ftank: { skin: ['Skin'], hair: ['Hair', 'HairBase'], main: ['Shirt'], accent: ['Pants'], light: ['Socks'] },
  fcasual: { skin: ['Skin'], hair: ['Hair', 'HairBase'], main: ['Shirt'], accent: ['Pants'], light: ['Socks'] },
  falt: { skin: ['Skin'], hair: ['Hair', 'HairBase', 'Eyebrows'], main: ['Shirt', 'Jacket'], accent: ['Pants'], light: ['LightJacket', 'Socks'] },
};

// Animations du pack, renommées comme les attend l'avatar.
const CLIPS = {
  idle: ['Idle_Neutral', 'Idle', /_idle$/i, /_standing$/i],
  walk: ['Walk', /_walk$/i],
  run: ['Run', /_run$/i],
  talk: ['Interact', /_clapping$/i, /_idle$/i],
  wave: ['Wave', /_clapping$/i],
  nod: ['Interact', /_idle$/i],
  disagree: ['Interact', /_standing$/i],
  watch: ['Interact', /_idle$/i],
};

// Accessoires modulaires posés sur les os du modèle (repère du modèle : +Z devant).
// `at` : point visé dans le repère du modèle (avant mise à l'échelle), mesuré sur
// la géométrie. L'accessoire suit ensuite l'os qui le porte.
const ACC = {
  // `rel` : posé sur le crâne, donc toujours sur les yeux et aux oreilles.
  glasses: { rel: [0, -0.032, 0.086], mat: 'dark', boxes: [[0.048, 0.026, 0.008, -0.036, 0, 0], [0.048, 0.026, 0.008, 0.036, 0, 0], [0.028, 0.006, 0.006, 0, 0.003, 0]] },
  earrings: { rel: [0, -0.048, 0], mat: 'gold', boxes: [[0.014, 0.026, 0.014, -0.084, 0, 0], [0.014, 0.026, 0.014, 0.084, 0, 0]] },
  tie: { bone: ['Chest', 'Torso'], at: [0, 1.44, 0.18], mat: 'dark', boxes: [[0.042, 0.18, 0.012, 0, -0.09, 0], [0.03, 0.03, 0.016, 0, 0.015, 0]] },
  bowtie: { bone: ['Chest', 'Torso'], at: [0, 1.47, 0.18], mat: 'dark', boxes: [[0.05, 0.03, 0.014, -0.028, 0, 0], [0.05, 0.03, 0.014, 0.028, 0, 0], [0.016, 0.016, 0.018, 0, 0, 0]] },
  // L'écharpe se porte devant : un col autour du cou et un pan qui retombe sur la poitrine.
  scarf: { bone: 'Neck', at: null, mat: 'cloth', boxes: [[0.2, 0.062, 0.18, 0, 0.012, 0], [0.09, 0.3, 0.03, 0.02, -0.16, 0.088]] },
  watch: { bone: ['WristL', 'PalmL'], at: null, mat: 'gold', boxes: [[0.055, 0.022, 0.055, 0, 0, 0]] },
  necklace: { bone: 'Neck', at: [0, 1.45, 0.17], mat: 'gold', boxes: [[0.09, 0.006, 0.006, 0, 0, 0], [0.022, 0.022, 0.012, 0, -0.02, 0]] },
  jewel: { bone: ['Chest', 'Torso'], at: [0, 1.43, 0.18], mat: 'gold', boxes: [[0.07, 0.008, 0.008, 0, 0, 0], [0.026, 0.026, 0.014, 0, -0.022, 0]] },
  bag: { bone: 'Hips', at: [0.19, 0.8, 0.02], mat: 'dark', boxes: [[0.13, 0.16, 0.06, 0, -0.06, 0]] },
};

const bases = new Map();
const pending = new Map();
let loading = null;
const loader = new GLTFLoader();

function prepare(id, gltf) {
  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const s = size.y > 0.2 ? HEIGHT / size.y : 1;
  // Certains packs (modèles féminins) portent un squelette dans un autre repère :
  // l'os de la tête n'est alors pas au-dessus du corps. On le vérifie une fois.
  let headBone = null;
  root.traverse((o) => {
    if (!headBone && o.isBone && /^head$/i.test(o.name || '')) headBone = o;
  });
  let boneSpaceOk = false;
  if (headBone) {
    const hp = new THREE.Vector3();
    headBone.getWorldPosition(hp);
    boneSpaceOk = hp.y > box.min.y - 0.05 && hp.y < box.max.y + 0.05 && Math.abs(hp.x) < 1.2 && Math.abs(hp.z) < 1.2;
  }
  root.scale.setScalar(s);
  root.position.y = -box.min.y * s;
  // Tête (modèles masculins) et chevelure séparée (modèles féminins).
  let head = null;
  let hairMesh = null;
  root.traverse((o) => {
    if (!hairMesh && !o.isBone && /^hair$/i.test(o.name || '')) hairMesh = o;
    if (!head && !o.isBone && /(?:^|_)head$/i.test(o.name || '')) head = o;
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;

  });
  const byName = {};
  (gltf.animations || []).forEach((a) => {
    byName[a.name] = a;
  });
  const pickClip = (wanted) => {
    for (let i = 0; i < wanted.length; i++) {
      const w = wanted[i];
      if (typeof w === 'string') {
        if (byName[w]) return byName[w];
      } else {
        const key = Object.keys(byName).find((n) => w.test(n));
        if (key) return byName[key];
      }
    }
    return null;
  };
  const clips = [];
  Object.keys(CLIPS).forEach((name) => {
    const src = pickClip(CLIPS[name]);
    if (!src) return;
    const c = src.clone();
    c.name = name;
    clips.push(c);
  });
  // Le crâne est mesuré sur la peau du modèle, hommes et femmes : coiffures,
  // lunettes et barbes se posent sur le vrai visage au lieu d'être devinés.
  let headFrame = null;
  let hairFrame = null;
  const isFemaleModel = !!(MODELS.find((item) => item.id === id) || {}).female;
  try {
    headFrame = headSurface(root, s);
  } catch (e) {}
  // Chez les femmes, la chevelure du pack forme le haut du crâne : la coiffure
  // dessinée est moulée sur cette chevelure pour que la tête reste entière.
  if (isFemaleModel) {
    try {
      hairFrame = headSurface(root, s, true);
    } catch (e) {}
  }
  bases.set(id, { id, root, clips, head, hairMesh, headBone, boneSpaceOk, headFrame, hairFrame, scale: s, hairMats: HAIR_MATS[id] || [] });
}

// Un fichier qui ne répond pas ne doit jamais bloquer le démarrage : on abandonne
// après 12 s et le personnage garde le modèle généré par le code.
const failed = new Set();

function loadOne(m) {
  if (bases.has(m.id)) return Promise.resolve(true);
  if (failed.has(m.id)) return Promise.resolve(false);
  if (pending.has(m.id)) return pending.get(m.id);
  const p = new Promise((resolve) => {
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (!ok) failed.add(m.id);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 12000);
    loader.load(
      m.url,
      (g) => {
        try {
          prepare(m.id, g);
        } catch (e) {}
        finish(true);
      },
      undefined,
      () => finish(false)
    );
  }).then((ok) => {
    pending.delete(m.id);
    return ok;
  });
  pending.set(m.id, p);
  return p;
}

// Le reste du pack arrive en arrière-plan, un modèle à la fois : le réseau et le
// processeur restent disponibles pour la scène que le joueur regarde.
let restQueued = false;
function queueRest() {
  if (restQueued) return;
  restQueued = true;
  const step = () => {
    const next = MODELS.find((m) => !bases.has(m.id) && !pending.has(m.id) && !failed.has(m.id));
    if (!next) return;
    loadOne(next).then(() => setTimeout(step, 800));
  };
  setTimeout(step, 1800);
}

// Sans argument : tout le pack. Avec une liste d'identifiants : seuls ceux-là
// sont attendus au démarrage, le reste du pack arrive ensuite en arrière-plan
// (mémoire graphique limitée sur téléphone).
export function preloadCharacters(ids) {
  if (ids && ids.length) {
    const first = MODELS.filter((m) => ids.indexOf(m.id) >= 0);
    const ready = Promise.all(first.map(loadOne));
    ready.then(() => queueRest());
    return ready.then(() => bases.size > 0);
  }
  if (loading) return loading;
  loading = Promise.all(MODELS.map(loadOne)).then(() => bases.size > 0);
  return loading;
}

export function charactersReady() {
  return bases.size > 0;
}

export function characterReady(id) { return bases.has(id); }

// Un personnage : clone du modèle, matériaux recolorés, accessoires posés sur les os.
export function instantiateGltf(look) {
  const pool = modelsFor(look.female);
  if (!pool.length) return null;
  // Tenue par identifiant ; tolère un index de modèle des anciennes parties.
  const wanted = typeof look.model === 'number' ? (MODELS[Math.round(look.model)] || {}).id : look.model;
  const id = pool.some((m) => m.id === wanted) ? wanted : pool[0].id;
  const base = bases.get(id);
  if (!base) return null;
  const roles = ROLES[base.id] || ROLES.suit;
  const model = cloneRig(base.root);
  // Silhouette féminine : uniquement quand une femme porte un modèle masculin
  // (un vrai modèle féminin garde ses propres proportions). Échelle uniforme :
  // une échelle non uniforme déforme les jambes et les pieds en marchant.
  if (look.female && !(MODELS.find((m) => m.id === id) || {}).female) {
    model.scale.setScalar(model.scale.x * 0.96);
  }
  const skin = new THREE.Color(look.skin || '#c98c5c');
  const hair = new THREE.Color(look.hair || '#1c1410');
  const main = new THREE.Color(look.outfit || '#2a5bd7');
  const accent = new THREE.Color(look.outfit2 || '#efe7d6');

  const mats = new Map();
  const bones = {};
  const meshes = [];

  const cloneMat = (src) => {
    if (!src) return src;
    if (mats.has(src)) return mats.get(src);
    const m = src.clone();
    const name = m.name || '';
    if (m.color) {
      if (name === 'Skin_Darker') m.color.copy(skin).multiplyScalar(0.88);
      else if (roles.skin.indexOf(name) >= 0) m.color.copy(skin);
      else if (roles.hair.indexOf(name) >= 0) m.color.copy(hair);
      else if (roles.main.indexOf(name) >= 0) m.color.copy(main);
      else if (roles.accent.indexOf(name) >= 0) m.color.copy(accent);
      else if (roles.light.indexOf(name) >= 0) m.color.copy(accent).lerp(new THREE.Color('#ffffff'), 0.35);
      else if (name === 'Eye') m.color.set('#f7f4ee');
    }
    m.roughness = Math.min(1, m.roughness == null ? 0.75 : m.roughness + 0.1);
    mats.set(src, m);
    return m;
  };

  model.traverse((o) => {
    if (o.isBone) {
      bones[o.name] = o;
      // three nettoie les noms d'os (Wrist.L -> WristL) : on garde les deux clés.
      bones[o.name.replace(/[.:/[\]\s]/g, '')] = o;
    }
    if (!o.isMesh) return;
    // Cadre professionnel : aucune arme. Le pistolet du pack est un groupe
    // nommé « Pistol » dont les maillages portent un autre nom : on remonte la chaîne.
    let up = o;
    let armed = false;
    while (up && up !== model) {
      if (/pistol|gun|weapon|rifle|knife/i.test(up.name || '')) {
        armed = true;
        break;
      }
      up = up.parent;
    }
    if (armed) {
      o.visible = false;
      return;
    }
    meshes.push(o);
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    if (Array.isArray(o.material)) o.material = o.material.map(cloneMat);
    else o.material = cloneMat(o.material);
  });

  const accGroup = new THREE.Group();
  model.add(accGroup);
  const clothMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.78, metalness: 0.04 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e9c37a', roughness: 0.3, metalness: 0.8 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#221d2c', roughness: 0.5, metalness: 0.25 });
  const extra = [];
  const extraMats = [];

  // --- tête : la coiffure est dessinée autour du centre du crâne ---
  const unitScale = 1 / (base.scale || 1);
  const hairStyle = look.hairShape || 'auto';
  const accList = (look.accs || []).filter((a, i, arr) => !(a === 'tie' && arr.indexOf('bowtie') >= 0));
  const capId = accList.find((a) => a === 'casque' || a === 'casquette');
  const femaleModel = !!(MODELS.find((m) => m.id === id) || {}).female;
  // Chez les femmes, la chevelure du pack forme le haut du crâne : on la garde
  // (recolorée) sous la coiffure dessinée, sinon la tête apparaît coupée.
  const hideBaseHair = !femaleModel && (capId || hairStyle !== 'auto');
  if (hideBaseHair) {
    model.traverse((o) => {
      if (!o.isMesh) return;
      [].concat(o.material).forEach((m) => {
        if (m && base.hairMats.indexOf(m.name) >= 0) m.visible = false;
      });
    });
  }

  // Repère de la tête : le crâne mesuré quand il est disponible, sinon l'os fiable.
  model.updateMatrixWorld(true);
  const localBox = new THREE.Box3().setFromObject(model);
  localBox.applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert());
  const bodyH = Math.max(1.5, (localBox.max.y - localBox.min.y) * (base.scale || 1));
  const frame = base.headFrame;
  const head = frame
    ? { rx: frame.rx, ry: frame.ry, rz: frame.rz, surface: frame.surface, caps: frame.caps }
    : { rx: bodyH * 0.04, ry: bodyH * 0.059, rz: bodyH * 0.053 };
  const headBone = base.boneSpaceOk ? bones.Head || bones['Head'] : null;
  let headAnchor;
  if (frame) {
    // Le centre du crâne mesuré, ramené dans l'unité locale du modèle.
    headAnchor = frame.center.clone().multiplyScalar(unitScale);
  } else if (headBone) {
    const hp = new THREE.Vector3();
    headBone.getWorldPosition(hp);
    model.worldToLocal(hp);
    // L'os est à la mâchoire : le centre du crâne est plus haut.
    headAnchor = hp.setY(hp.y + 0.17 * unitScale);
  } else {
    headAnchor = new THREE.Vector3(0, localBox.max.y - 0.12 * unitScale, 0);
  }
  const holder = new THREE.Group();
  holder.position.copy(headAnchor);
  holder.scale.setScalar(unitScale);
  model.add(holder);
  model.updateMatrixWorld(true);
  if (headBone) headBone.attach(holder);

  if (hairStyle !== 'auto' && hairStyle !== 'ras') {
    // La coiffure est moulée sur la chevelure mesurée (femmes) : la tête reste entière.
    const shell = base.hairFrame || head;
    const built = buildHair(hairStyle, hair, accent, shell);
    if (base.hairFrame && frame) built.group.position.copy(base.hairFrame.center).sub(frame.center).multiplyScalar(unitScale);
    holder.add(built.group);
    extraMats.push(...built.materials);
  }
  if (capId) {
    const built = buildHeadCap(capId, head);
    holder.add(built.group);
    extraMats.push(...built.materials);
  }
  if (!look.female && look.facial && look.facial !== 'none') {
    const built = buildBeard(look.facial, hair, head);
    holder.add(built.group);
    extraMats.push(...built.materials);
  }

  const tracked = [];
  accList.forEach((accId) => {
    const conf = ACC[accId];
    if (!conf) return;
    const mat = conf.mat === 'gold' ? goldMat : conf.mat === 'cloth' ? clothMat : darkMat;
    const g = new THREE.Group();
    conf.boxes.forEach(([w, h, d, x, y, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
      extra.push(m);
    });
    if (conf.rel) {
      // Posé sur le crâne mesuré : lunettes sur les yeux, boucles aux oreilles.
      const k = Math.min(1.35, Math.max(0.8, head.rx / 0.071));
      g.scale.setScalar(k);
      if (accId === 'glasses') g.position.set(0, -head.ry * 0.08, head.rz * 0.98);
      else if (accId === 'earrings') g.position.set(0, -head.ry * 0.42, 0);
      else g.position.set(conf.rel[0], conf.rel[1], conf.rel[2]);
      holder.add(g);
      return;
    }
    accGroup.add(g);
    tracked.push({ obj: g, bone: conf.bone, at: conf.at || null, delta: null });
  });

  const tmp = new THREE.Vector3();
  // Points d'ancrage exprimés en mètres : ramenés dans l'unité locale du modèle.
  const unit = 1 / (base.scale || 1);
  function updateAccessories() {
    for (let i = 0; i < tracked.length; i++) {
      const it = tracked[i];
      const b = [].concat(it.bone).map((n) => bones[n] || bones[String(n).replace(/[.:/[\]\s]/g, '')]).find(Boolean);
      if (!b) {
        it.obj.visible = false;
        continue;
      }
      it.obj.visible = true;
      b.getWorldPosition(tmp);
      model.worldToLocal(tmp);
      if (it.delta) continue;
      it.obj.position.set(it.at ? it.at[0] * unit : tmp.x, it.at ? it.at[1] * unit : tmp.y, it.at ? it.at[2] * unit : tmp.z);
      it.obj.scale.setScalar(unit);
      model.updateMatrixWorld(true);
      b.attach(it.obj);
      it.delta = true;
    }
  }
  model.updateMatrixWorld(true);
  updateAccessories();
  // Sans repère osseux fiable (pack féminin), on garde les chaussures du modèle.
  const shoes = base.boneSpaceOk ? createFootwear(model, bones, look.shoes, base.scale || 1) : null;

  /* ---------- poses dessinées : assis, téléphone, café ---------- */
  // Pose de repos de chaque os : les poses sont appliquées par-dessus, sans
  // dépendre des animations du pack (qui n'en contient pas d'assise).
  const rest = {};
  model.traverse((o) => {
    if (o.isBone && !rest[o.name]) rest[o.name] = { q: o.quaternion.clone(), p: o.position.clone() };
  });
  const AXIS_X = new THREE.Vector3(1, 0, 0);
  const AXIS_Z = new THREE.Vector3(0, 0, 1);
  // Les pieds du pack sont accrochés à la racine du squelette et non au tibia :
  // on retient leur écart au repos pour les reposer au bout de la jambe assise.
  const FEET = [['LowerLegL', 'FootL'], ['LowerLegR', 'FootR']]
    .map(([leg, foot]) => {
      const l = bones[leg];
      const f = bones[foot];
      if (!l || !f) return null;
      model.updateMatrixWorld(true);
      return { leg: l, foot: f, offset: l.worldToLocal(f.getWorldPosition(new THREE.Vector3())) };
    })
    .filter(Boolean);
  function placeFeet() {
    if (!FEET.length) return;
    model.updateMatrixWorld(true);
    FEET.forEach((it) => {
      const target = it.leg.localToWorld(it.offset.clone());
      it.foot.parent.worldToLocal(target);
      it.foot.position.copy(target);
    });
  }
  function resetPose() {
    Object.keys(rest).forEach((n) => {
      const b = bones[n];
      if (!b) return;
      b.quaternion.copy(rest[n].q);
      b.position.copy(rest[n].p);
    });
  }
  function turn(names, axis, angle) {
    [].concat(names).forEach((n) => {
      const b = bones[n];
      if (b) b.rotateOnWorldAxis(axis, angle);
    });
  }
  const baseY = model.position.y;
  let seatKind = null;

  function poseSeat(kind, t) {
    resetPose();
    // Cuisses horizontales, tibias verticaux, pieds reposés au sol.
    turn(['UpperLegL', 'UpperLegR'], AXIS_X, -1.42);
    turn(['LowerLegL', 'LowerLegR'], AXIS_X, 1.45);
    // Bras le long du corps, coudes pliés : les mains reposent sur les cuisses.
    turn('UpperArmL', AXIS_Z, -0.16);
    turn('UpperArmR', AXIS_Z, 0.16);
    turn('Torso', AXIS_X, 0.05);
    if (kind === 'read') {
      turn(['UpperArmL', 'UpperArmR'], AXIS_X, -0.35);
      turn(['LowerArmL', 'LowerArmR'], AXIS_X, -0.95);
      turn('Neck', AXIS_X, 0.16);
      turn('Head', AXIS_X, 0.3);
    } else if (kind === 'chat') {
      turn(['UpperArmL', 'UpperArmR'], AXIS_X, -0.2);
      turn(['LowerArmL', 'LowerArmR'], AXIS_X, -0.55);
      turn('Head', AXIS_X, Math.sin((t || 0) * 0.7) * 0.14);
    } else {
      turn(['UpperArmL', 'UpperArmR'], AXIS_X, -0.25);
      turn(['LowerArmL', 'LowerArmR'], AXIS_X, -0.85);
      turn('LowerArmL', AXIS_X, Math.sin((t || 0) * 7) * 0.05);
      turn('LowerArmR', AXIS_X, Math.sin((t || 0) * 7 + 1.6) * 0.05);
      turn('Head', AXIS_X, 0.1);
    }
    placeFeet();
    if (shoes) shoes.update();
  }

  // Geste bref appliqué par-dessus l'animation en cours (debout).
  function overlay(kind, k) {
    if (!k) return;
    if (kind === 'phone') {
      turn('LowerArmR', AXIS_X, -1.55 * k);
      turn('UpperArmR', AXIS_Z, -0.25 * k);
      turn('Head', AXIS_X, 0.28 * k);
    } else if (kind === 'coffee') {
      turn('LowerArmR', AXIS_X, -1.9 * k);
      turn('Head', AXIS_X, 0.16 * k);
    }
  }

  function seat(kind) {
    seatKind = kind || 'desk';
    // Hanches à hauteur d'assise (0,46 m) : les pieds touchent le sol.
    model.position.y = baseY - 0.4;
    poseSeat(seatKind, 0);
  }
  function unseat() {
    seatKind = null;
    model.position.y = baseY;
    resetPose();
  }

  function dispose() {
    if (shoes) shoes.dispose();
    extra.forEach((group) => group.traverse((mesh) => { if (mesh.userData.customSkeleton) mesh.skeleton.dispose(); }));
    mats.forEach((m) => m.dispose());
    extraMats.forEach((m) => m.dispose());
    clothMat.dispose();
    goldMat.dispose();
    darkMat.dispose();
  }

  return {
    model,
    mesh: meshes[0] || null,
    bone: bones,
    clips: base.clips,
    setExpression() {},
    height: HEIGHT,
    extra,
    updateAccessories,
    updateShoes: shoes ? shoes.update : null,
    seat,
    unseat,
    poseSeat,
    overlay,
    isSeated: () => !!seatKind,
    dispose,
  };
}