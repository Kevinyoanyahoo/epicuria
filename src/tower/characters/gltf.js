import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';

// Personnages GLB du pack « Ultimate Modular Men » (Quaternius, CC0).
// Chaque modèle est chargé une seule fois puis cloné (SkeletonUtils) pour le
// joueur, les autres joueurs et les PNJ.

export const MODELS = [
  { id: 'suit', name: 'Costume', url: '/assets/characters/Suit.gltf' },
  { id: 'worker', name: 'Combinaison', url: '/assets/characters/Worker.gltf' },
  { id: 'casual2', name: 'Décontracté', url: '/assets/characters/Casual_2.gltf' },
  { id: 'hoodie', name: 'Sweat', url: '/assets/characters/Casual_Hoodie.gltf' },
];

export const MODEL_IDS = MODELS.map((m) => m.id);
const HEIGHT = 1.78;

// Rôle de chaque matériau du modèle : teint, cheveux, tenue, secondaire.
const ROLES = {
  suit: { skin: ['Skin', 'Skin_Darker'], hair: ['Hair', 'Eyebrows'], main: ['Suit'], accent: ['Tie'], light: ['White'] },
  worker: { skin: ['Skin'], hair: ['Eyebrows', 'Moustache', 'Brown', 'Brown2'], main: ['Worker_Yellow'], accent: ['Worker_Vest'], light: ['LightBrown'] },
  casual2: { skin: ['Skin', 'Skin_Darker'], hair: ['Hair', 'Eyebrows'], main: ['Red_Dark'], accent: ['LightBlue'], light: ['White'] },
  hoodie: { skin: ['Skin'], hair: ['Hair', 'Eyebrows'], main: ['Purple'], accent: ['LightBlue'], light: ['White'] },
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
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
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
  bases.set(id, { id, root, clips });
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

// Un personnage : clone du modèle, matériaux recolorés, accessoires posés sur les os.
export function instantiateGltf(look) {
  const id = ROLES[look.model] ? look.model : 'suit';
  const base = bases.get(id) || bases.get('suit') || bases.values().next().value;
  if (!base) return null;
  const roles = ROLES[base.id] || ROLES.suit;
  const model = cloneRig(base.root);

  const skin = new THREE.Color(look.skin || '#c98c5c');
  const hair = new THREE.Color(look.hair || '#1c1410');
  const main = new THREE.Color(look.outfit || '#2a5bd7');
  const accent = new THREE.Color(look.outfit2 || '#efe7d6');

  const mats = new Map();
  const bones = {};
  const meshes = [];
  const moustaches = [];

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