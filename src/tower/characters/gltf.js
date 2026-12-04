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
];

export const MODEL_IDS = MODELS.map((m) => m.id);

// Modèles disponibles pour un genre. Tant que le pack féminin n'est pas fourni,
// les modèles du pack servent aussi aux femmes ; dès qu'un modèle porte
// `female: true`, il prend le relais pour elles.
const SHARE_MEN = true;

export function modelsFor(female) {
  if (female) {
    const women = MODELS.filter((m) => m.female);
    return women.length ? women : SHARE_MEN ? MODELS.filter((m) => !m.female) : [];
  }
  return MODELS.filter((m) => !m.female);
}

// Coiffures : chaque coupe est empruntée à un modèle du pack, puis greffée sur
// le crâne du personnage choisi (même squelette de 62 os dans tout le pack).
export const HAIRS = [
  { id: 'auto', name: 'D’origine' },
  { id: 'court', name: 'Court', from: 'suit' },
  { id: 'volume', name: 'Volume', from: 'casual2' },
  { id: 'degrade', name: 'Dégradé', from: 'hoodie' },
  { id: 'long', name: 'Mi-long', from: 'casual' },
  { id: 'boucle', name: 'Bouclé', from: 'formal' },
  { id: 'court2', name: 'Coupe courte', from: 'worker1' },
  { id: 'casque', name: 'Casque de chantier', from: 'worker' },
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
};

// Animations du pack, renommées comme les attend l'avatar.
const CLIPS = {
  idle: ['Idle_Neutral', 'Idle'],
  walk: ['Walk'],
  run: ['Run'],
  talk: ['Interact'],
  wave: ['Wave'],
  nod: ['Interact'],
  disagree: ['Interact'],
  watch: ['Interact'],
};

// Accessoires modulaires posés sur les os du modèle (repère du modèle : +Z devant).
// `at` : point visé dans le repère du modèle (avant mise à l'échelle), mesuré sur
// la géométrie. L'accessoire suit ensuite l'os qui le porte.
const ACC = {
  glasses: { bone: 'Head', at: [0, 1.695, 0.175], mat: 'dark', boxes: [[0.05, 0.028, 0.008, -0.037, 0, 0], [0.05, 0.028, 0.008, 0.037, 0, 0], [0.03, 0.006, 0.006, 0, 0.004, 0]] },
  earrings: { bone: 'Head', at: [0, 1.66, 0], mat: 'gold', boxes: [[0.012, 0.022, 0.012, -0.088, 0, 0], [0.012, 0.022, 0.012, 0.088, 0, 0]] },
  tie: { bone: 'Chest', at: [0, 1.44, 0.18], mat: 'dark', boxes: [[0.042, 0.18, 0.012, 0, -0.09, 0], [0.03, 0.03, 0.016, 0, 0.015, 0]] },
  bowtie: { bone: 'Chest', at: [0, 1.47, 0.18], mat: 'dark', boxes: [[0.05, 0.03, 0.014, -0.028, 0, 0], [0.05, 0.03, 0.014, 0.028, 0, 0], [0.016, 0.016, 0.018, 0, 0, 0]] },
  scarf: { bone: 'Neck', at: [0, 1.47, 0], mat: 'cloth', boxes: [[0.15, 0.055, 0.15, 0, 0, 0]] },
  watch: { bone: 'WristL', at: null, mat: 'gold', boxes: [[0.055, 0.022, 0.055, 0, 0, 0]] },
  necklace: { bone: 'Neck', at: [0, 1.45, 0.17], mat: 'gold', boxes: [[0.09, 0.006, 0.006, 0, 0, 0], [0.022, 0.022, 0.012, 0, -0.02, 0]] },
  jewel: { bone: 'Chest', at: [0, 1.43, 0.18], mat: 'gold', boxes: [[0.07, 0.008, 0.008, 0, 0, 0], [0.026, 0.026, 0.014, 0, -0.022, 0]] },
  bag: { bone: 'Hips', at: [0.19, 0.8, 0.02], mat: 'dark', boxes: [[0.13, 0.16, 0.06, 0, -0.06, 0]] },
};

const bases = new Map();
let loading = null;

function prepare(id, gltf) {
  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const s = size.y > 0.2 ? HEIGHT / size.y : 1;
  root.scale.setScalar(s);
  root.position.y = -box.min.y * s;
  // Maillage de cheveux du modèle : sert de source pour les autres coiffures.
  const conf = MODELS.find((m) => m.id === id);
  let hair = null;
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    const nm = Array.isArray(o.material) ? o.material[0] && o.material[0].name : o.material && o.material.name;
    if (!hair && conf && nm === conf.hair && /head/i.test((o.parent && o.parent.name) || '')) hair = o;
  });
  const byName = {};
  (gltf.animations || []).forEach((a) => {
    byName[a.name] = a;
  });
  const clips = [];
  Object.keys(CLIPS).forEach((name) => {
    const src = CLIPS[name].map((n) => byName[n]).find(Boolean);
    if (!src) return;
    const c = src.clone();
    c.name = name;
    clips.push(c);
  });
  bases.set(id, { id, root, clips, hair });
}

export function preloadCharacters() {
  if (loading) return loading;
  const loader = new GLTFLoader();
  loading = Promise.all(
    MODELS.map(
      (m) =>
        new Promise((resolve) => {
          loader.load(
            m.url,
            (g) => {
              try {
                prepare(m.id, g);
              } catch (e) {}
              resolve();
            },
            undefined,
            () => resolve()
          );
        })
    )
  ).then(() => bases.size > 0);
  return loading;
}

export function charactersReady() {
  return bases.size > 0;
}

// Greffe d'une coupe sur un personnage : la géométrie vient d'un autre modèle
// du pack, les indices d'os sont réécrits pour le squelette d'accueil.
function graftHair(srcMesh, dstMesh, color) {
  if (!srcMesh || !dstMesh || !srcMesh.isSkinnedMesh || !srcMesh.geometry) return null;
  const geo = srcMesh.geometry.clone();
  const idx = geo.attributes.skinIndex;
  if (idx) {
    const src = srcMesh.skeleton.bones;
    const dst = dstMesh.skeleton.bones;
    const map = src.map((b) => dst.findIndex((d) => d.name === b.name));
    const arr = idx.array;
    for (let i = 0; i < arr.length; i++) {
      const k = map[arr[i]];
      arr[i] = k < 0 ? 0 : k;
    }
    idx.needsUpdate = true;
  }
  const mat = new THREE.MeshStandardMaterial({ color: color.clone(), roughness: 0.82, metalness: 0.02 });
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.bind(dstMesh.skeleton, srcMesh.bindMatrix.clone());
  return mesh;
}

// Un personnage : clone du modèle, matériaux recolorés, accessoires posés sur les os.
export function instantiateGltf(look) {
  const pool = modelsFor(look.female);
  if (!pool.length) return null;
  const id = pool.some((m) => m.id === look.model) ? look.model : pool[0].id;
  const base = bases.get(id) || bases.get(pool[0].id);
  if (!base) return null;
  const roles = ROLES[base.id] || ROLES.suit;
  const model = cloneRig(base.root);
  // Silhouette féminine : épaules et hanches plus étroites, taille un peu plus fine.
  if (look.female) model.scale.set(model.scale.x * 0.9, model.scale.y * 0.985, model.scale.z * 0.94);
  const hairName = base.hair
    ? Array.isArray(base.hair.material)
      ? base.hair.material[0] && base.hair.material[0].name
      : base.hair.material && base.hair.material.name
    : null;

  const skin = new THREE.Color(look.skin || '#c98c5c');
  const hair = new THREE.Color(look.hair || '#1c1410');
  const main = new THREE.Color(look.outfit || '#2a5bd7');
  const accent = new THREE.Color(look.outfit2 || '#efe7d6');

  const mats = new Map();
  const bones = {};
  const meshes = [];
  const moustaches = [];
  let ownHair = null;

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
    const nm = Array.isArray(o.material) ? (o.material[0] && o.material[0].name) : o.material && o.material.name;
    if (nm === 'Moustache') moustaches.push(o);
    if (!ownHair && hairName && nm === hairName && /head/i.test((o.parent && o.parent.name) || '')) ownHair = o;
  });

  // Barbe ou moustache : la partie du modèle s'affiche ou se masque.
  const beard = !!look.facial && look.facial !== 'none';
  moustaches.forEach((o) => {
    o.visible = beard;
  });

  const accGroup = new THREE.Group();
  model.add(accGroup);
  const clothMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.78, metalness: 0.04 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e9c37a', roughness: 0.3, metalness: 0.8 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#221d2c', roughness: 0.5, metalness: 0.25 });
  const extra = [];
  const graftMats = [];

  // Coupe de cheveux : matériau propre au maillage de cheveux, puis greffe de
  // la coupe choisie si elle vient d'un autre modèle du pack.
  if (ownHair) {
    const srcMat = Array.isArray(ownHair.material) ? ownHair.material[0] : ownHair.material;
    if (srcMat) {
      const hm = srcMat.clone();
      if (hm.color) hm.color.copy(hair);
      hm.roughness = 0.82;
      ownHair.material = hm;
      graftMats.push(hm);
    }
  }
  const shape = look.hairShape || 'auto';
  if (shape === 'ras') {
    if (ownHair) ownHair.visible = false;
  } else if (shape !== 'auto') {
    const cut = HAIRS.find((h) => h.id === shape && h.from);
    const from = cut ? bases.get(cut.from) : null;
    const skinned = meshes.find((m) => m.isSkinnedMesh);
    if (from && from.hair && skinned && ownHair) {
      const grafted = graftHair(from.hair, skinned, hair);
      if (grafted) {
        ownHair.visible = false;
        ownHair.parent.add(grafted);
        extra.push(grafted);
        graftMats.push(grafted.material);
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
  function updateAccessories() {
    for (let i = 0; i < tracked.length; i++) {
      const it = tracked[i];
      const b = bones[it.bone] || bones[String(it.bone).replace(/[.:/[\]\s]/g, '')];
      if (!b) {
        it.obj.visible = false;
        continue;
      }
      it.obj.visible = true;
      b.getWorldPosition(tmp);
      model.worldToLocal(tmp);
      // Décalage calculé une fois : l'accessoire vise le point mesuré puis suit l'os.
      if (!it.delta) it.delta = it.at ? [it.at[0] - tmp.x, it.at[1] - tmp.y, it.at[2] - tmp.z] : [0, 0, 0];
      it.obj.position.set(tmp.x + it.delta[0], tmp.y + it.delta[1], tmp.z + it.delta[2]);
    }
  }
  model.updateMatrixWorld(true);
  updateAccessories();

  function dispose() {
    mats.forEach((m) => m.dispose());
    graftMats.forEach((m) => m.dispose());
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