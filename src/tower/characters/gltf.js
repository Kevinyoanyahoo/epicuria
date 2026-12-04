import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';

// Personnages GLB du pack « Ultimate Modular Men » (Quaternius, CC0).
// Chaque modèle est chargé une seule fois puis cloné (SkeletonUtils) pour le
// joueur, les autres joueurs et les PNJ.

export const MODELS = [
  { id: 'suit', name: 'Costume', url: '/assets/characters/Suit.gltf', hair: 'Hair' },
  { id: 'worker', name: 'Combinaison', url: '/assets/characters/Worker.gltf', hair: 'Worker_Yellow' },
  { id: 'casual2', name: 'Chemise', url: '/assets/characters/Casual_2.gltf', hair: 'Hair' },
  { id: 'hoodie', name: 'Sweat', url: '/assets/characters/Casual_Hoodie.gltf', hair: 'Hair' },
  { id: 'suit1', name: 'Costume cintré', url: '/assets/characters/Suit1.gltf', hair: 'Hair_Blond' },
  { id: 'formal', name: 'Gala', url: '/assets/characters/Formal.gltf', hair: 'Red' },
  { id: 'casual', name: 'Décontracté', url: '/assets/characters/Casual.gltf', hair: 'Hair_Blond' },
  { id: 'worker1', name: 'Chantier', url: '/assets/characters/Worker1.gltf', hair: 'DarkBrown' },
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
  { id: 'costume-cintre', name: 'Costume cintré', model: 'suit1', outfit: '#22232b', outfit2: '#f2efe6', male: true },
  { id: 'smoking', name: 'Smoking de gala', model: 'formal', outfit: '#15131f', outfit2: '#e9c37a', male: true },
  { id: 'chemise', name: 'Chemise d’affaires', model: 'casual2', outfit: '#dfe4ee', outfit2: '#2a5bd7', male: true },
  { id: 'sweat', name: 'Sweat créatif', model: 'hoodie', outfit: '#4a3d7a', outfit2: '#e9c37a', male: true },
  { id: 'decontracte', name: 'Décontracté', model: 'casual', outfit: '#f2efe6', outfit2: '#c96a3c', male: true },
  { id: 'terrain', name: 'Combinaison terrain', model: 'worker', outfit: '#d8a63a', outfit2: '#3a4152', male: true },
  { id: 'chantier', name: 'Tenue de chantier', model: 'worker1', outfit: '#e0901f', outfit2: '#2f6f5e', male: true },
  // Femmes
  { id: 'robe-soiree', name: 'Robe de soirée', model: 'fdress', outfit: '#5a2a4a', outfit2: '#e9c37a', female: true },
  { id: 'robe-claire', name: 'Robe claire', model: 'fdress', outfit: '#efe7d6', outfit2: '#b85c7a', female: true },
  { id: 'debardeur-pro', name: 'Débardeur pro', model: 'ftank', outfit: '#2a5bd7', outfit2: '#2a3046', female: true },
  { id: 'debardeur-sable', name: 'Débardeur sable', model: 'ftank', outfit: '#d8c3a5', outfit2: '#4a3f35', female: true },
  { id: 'casual-ville', name: 'Casual ville', model: 'fcasual', outfit: '#8fa06a', outfit2: '#2f3b45', female: true },
  { id: 'casual-urbain', name: 'Casual urbain', model: 'fcasual', outfit: '#3a3a4a', outfit2: '#d95f7a', female: true },
  { id: 'blazer', name: 'Blazer structuré', model: 'falt', outfit: '#262233', outfit2: '#efe7d6', female: true },
  { id: 'veste-coloree', name: 'Veste colorée', model: 'falt', outfit: '#a8452f', outfit2: '#f0d9a8', female: true },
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
  worker: ['Worker_Yellow'],
  casual2: ['Hair'],
  hoodie: ['Hair'],
  suit1: ['Hair_Brown', 'Hair_Blond'],
  formal: ['Red'],
  casual: ['Hair_Brown', 'Hair_Blond'],
  worker1: ['DarkBrown', 'Worker_Yellow'],
  fdress: ['Hair', 'HairBase'],
  ftank: ['Hair', 'HairBase'],
  fcasual: ['Hair', 'HairBase'],
  falt: ['Hair', 'HairBase'],
};

// Coupes : chacune emprunte les cheveux d'une tête du pack.
export const HAIRS = [
  { id: 'auto', name: 'D’origine' },
  { id: 'court', name: 'Court', from: 'suit' },
  { id: 'volume', name: 'Volume', from: 'casual2' },
  { id: 'degrade', name: 'Dégradé', from: 'hoodie' },
  { id: 'long', name: 'Mi-long', from: 'casual' },
  { id: 'boucle', name: 'Bouclé', from: 'formal' },
  { id: 'blond', name: 'Blond', from: 'suit1' },
  { id: 'court2', name: 'Coupe courte', from: 'worker1', mats: ['DarkBrown'] },
  { id: 'casque', name: 'Casque de chantier', from: 'worker' },
  { id: 'casquette', name: 'Casquette', from: 'worker1', mats: ['Worker_Yellow'] },
  { id: 'fa', name: 'Coupe A', from: 'fdress' },
  { id: 'fb', name: 'Coupe B', from: 'ftank' },
  { id: 'fc', name: 'Coupe C', from: 'fcasual' },
  { id: 'fd', name: 'Coupe D', from: 'falt' },
  { id: 'ras', name: 'Rasé' },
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
  glasses: { bone: 'Head', at: [0, 1.695, 0.175], mat: 'dark', boxes: [[0.05, 0.028, 0.008, -0.037, 0, 0], [0.05, 0.028, 0.008, 0.037, 0, 0], [0.03, 0.006, 0.006, 0, 0.004, 0]] },
  earrings: { bone: 'Head', at: [0, 1.66, 0], mat: 'gold', boxes: [[0.012, 0.022, 0.012, -0.088, 0, 0], [0.012, 0.022, 0.012, 0.088, 0, 0]] },
  tie: { bone: ['Chest', 'Torso'], at: [0, 1.44, 0.18], mat: 'dark', boxes: [[0.042, 0.18, 0.012, 0, -0.09, 0], [0.03, 0.03, 0.016, 0, 0.015, 0]] },
  bowtie: { bone: ['Chest', 'Torso'], at: [0, 1.47, 0.18], mat: 'dark', boxes: [[0.05, 0.03, 0.014, -0.028, 0, 0], [0.05, 0.03, 0.014, 0.028, 0, 0], [0.016, 0.016, 0.018, 0, 0, 0]] },
  scarf: { bone: 'Neck', at: [0, 1.47, 0], mat: 'cloth', boxes: [[0.15, 0.055, 0.15, 0, 0, 0]] },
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
  root.scale.setScalar(s);
  root.position.y = -box.min.y * s;
  // Tête (modèles masculins) et chevelure séparée (modèles féminins).
  let head = null;
  let hairMesh = null;
  root.traverse((o) => {
    if (!hairMesh && /^hair$/i.test(o.name || '')) hairMesh = o;
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    if (!head && /head/i.test(o.name || '')) head = o;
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
  bases.set(id, { id, root, clips, head, hairMesh, scale: s, hairMats: HAIR_MATS[id] || [] });
}

function loadOne(m) {
  if (bases.has(m.id)) return Promise.resolve(true);
  if (pending.has(m.id)) return pending.get(m.id);
  const p = new Promise((resolve) => {
    loader.load(
      m.url,
      (g) => {
        try {
          prepare(m.id, g);
        } catch (e) {}
        resolve(true);
      },
      undefined,
      () => resolve(false)
    );
  }).then((ok) => {
    pending.delete(m.id);
    return ok;
  });
  pending.set(m.id, p);
  return p;
}

// Sans argument : tout le pack. Avec une liste d'identifiants : seuls ceux-là
// sont attendus au démarrage, le reste du pack arrive ensuite en arrière-plan
// (mémoire graphique limitée sur téléphone).
export function preloadCharacters(ids) {
  if (ids && ids.length) {
    const first = MODELS.filter((m) => ids.indexOf(m.id) >= 0);
    const ready = Promise.all(first.map(loadOne));
    ready.then(() => preloadCharacters());
    return ready.then(() => bases.size > 0);
  }
  if (loading) return loading;
  loading = Promise.all(MODELS.map(loadOne)).then(() => bases.size > 0);
  return loading;
}

export function charactersReady() {
  return bases.size > 0;
}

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

  // --- tête : le visage et la coupe se choisissent séparément du corps ---
  const poolIds = pool.map((m) => m.id);
  const faceId = look.faceSrc && poolIds.indexOf(look.faceSrc) >= 0 ? look.faceSrc : base.id;
  const cut = HAIRS.find((h) => h.id === look.hairShape) || HAIRS[0];
  const cutBase = cut.from && poolIds.indexOf(cut.from) >= 0 ? bases.get(cut.from) : null;
  const ownHead = meshes.find((m) => /head/i.test(m.name || '')) || null;
  const ownHair = model.getObjectByName('Hair') || null;
  const skinned = meshes.find((m) => m.isSkinnedMesh) || null;

  // Clone d'une tête du pack : soit le visage (cheveux masqués), soit la coupe
  // seule (tout le reste masqué). Le squelette est commun à tous les modèles.
  function headClone(srcBase, onlyHair, matNames) {
    const src = srcBase && srcBase.head;
    if (!src || !ownHead) return null;
    const list = Array.isArray(src.material) ? src.material : [src.material];
    const names = matNames || srcBase.hairMats || [];
    const cloned = list.map((m) => {
      const c = m.clone();
      const name = c.name || '';
      const isHair = names.indexOf(name) >= 0;
      if (onlyHair) {
        c.visible = isHair;
        if (isHair && c.color) c.color.copy(hair);
      } else if (isHair) {
        c.visible = false;
      } else if (c.color) {
        if (name === 'Skin_Darker') c.color.copy(skin).multiplyScalar(0.88);
        else if (/skin/i.test(name)) c.color.copy(skin);
        else if (/eyebrow|moustache|beard|hair|brown|blond|red/i.test(name)) c.color.copy(hair);
      }
      c.roughness = Math.min(1, (c.roughness == null ? 0.75 : c.roughness) + 0.1);
      extraMats.push(c);
      return c;
    });
    const mesh = new THREE.SkinnedMesh(src.geometry, cloned);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.sharedGeo = true;
    mesh.bind(ownHead.skeleton, src.bindMatrix.clone());
    ownHead.parent.add(mesh);
    return mesh;
  }

  // Chevelure d'un modèle féminin greffée sur un autre (maillage à part).
  function hairClone(srcRoot, dstRoot) {
    if (!srcRoot || !dstRoot || !skinned) return null;
    const group = new THREE.Group();
    group.position.copy(srcRoot.position);
    group.quaternion.copy(srcRoot.quaternion);
    group.scale.copy(srcRoot.scale);
    srcRoot.traverse((o) => {
      if (!o.isMesh) return;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = list.map((m) => {
        const c = m.clone();
        if (c.color) c.color.copy(hair);
        c.roughness = Math.min(1, (c.roughness == null ? 0.75 : c.roughness) + 0.1);
        extraMats.push(c);
        return c;
      });
      const mesh = new THREE.SkinnedMesh(o.geometry, cloned);
      mesh.position.copy(o.position);
      mesh.quaternion.copy(o.quaternion);
      mesh.scale.copy(o.scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.userData.sharedGeo = true;
      mesh.bind(skinned.skeleton, o.bindMatrix.clone());
      group.add(mesh);
    });
    dstRoot.parent.add(group);
    return group;
  }

  const customHair = !!cutBase;
  if (ownHead && (faceId !== base.id || customHair || look.hairShape === 'ras')) {
    ownHead.visible = false;
    const face = headClone(bases.get(faceId) || base, false);
    if (face) extra.push(face);
    if (look.hairShape !== 'ras') {
      const h = headClone(customHair ? cutBase : base, true, customHair && cut.mats ? cut.mats : null);
      if (h) extra.push(h);
    }
  } else if (ownHair) {
    // Modèles féminins : la chevelure est un maillage séparé.
    if (look.hairShape === 'ras') ownHair.visible = false;
    else if (customHair && cutBase.hairMesh) {
      const h = hairClone(cutBase.hairMesh, ownHair);
      if (h) {
        ownHair.visible = false;
        extra.push(h);
      }
    }
  }

  const tracked = [];
  (look.accs || []).forEach((accId) => {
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
      // Décalage calculé une fois : l'accessoire vise le point mesuré puis suit l'os.
      if (!it.delta) {
        it.delta = it.at ? [it.at[0] * unit - tmp.x, it.at[1] * unit - tmp.y, it.at[2] * unit - tmp.z] : [0, 0, 0];
      }
      it.obj.position.set(tmp.x + it.delta[0], tmp.y + it.delta[1], tmp.z + it.delta[2]);
    }
  }
  model.updateMatrixWorld(true);
  updateAccessories();

  function dispose() {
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
    dispose,
  };
}