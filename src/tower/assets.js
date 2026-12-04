import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

// Ressources CC0 stockées dans public/game-assets :
//  - textures PBR 1K (ambientCG) : color / normal / roughness
//  - ciel HDRI de coucher de soleil (Poly Haven) pour l'éclairage et les reflets
//  - modèles GLB optionnels (Quaternius / Kenney) : voir public/assets/models/README.md
export const ASSET_SETS = ['paving', 'asphalt', 'brick', 'stucco', 'concrete', 'wood', 'metal', 'grass'];
const BASE = '/game-assets';

let cache = null;
const tiled = new Map();

function tile(tex, rx, ry, aniso) {
  if (!tex) return null;
  const key = `${tex.uuid}|${rx}|${ry}|${aniso}`;
  if (tiled.has(key)) return tiled.get(key);
  const t = tex.clone();
  t.needsUpdate = true;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = aniso;
  tiled.set(key, t);
  return t;
}

// Charge tout une fois ; Basse qualité = couleurs seules (mémoire réduite).
export async function loadAssets(quality, onProgress) {
  if (cache) return cache;
  const level = (quality && quality.level) || 'medium';
  const withNormal = level !== 'low';
  const withRough = level === 'high';
  const aniso = level === 'low' ? 1 : 4;
  const loader = new THREE.TextureLoader();
  const total = ASSET_SETS.length * (1 + (withNormal ? 1 : 0) + (withRough ? 1 : 0)) + 1;
  let done = 0;
  const tick = () => {
    done += 1;
    if (onProgress) onProgress(Math.min(1, done / total));
  };
  // Délai maximal par fichier : une texture lente ne fige plus le chargement.
  const load = (url, srgb) =>
    new Promise((resolve) => {
      let done = false;
      const finish = (value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        tick();
        resolve(value);
      };
      const timer = setTimeout(() => finish(null), 9000);
      loader.load(
        url,
        (t) => {
          t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = aniso;
          finish(t);
        },
        undefined,
        () => finish(null)
      );
    });

  const tex = {};
  for (let i = 0; i < ASSET_SETS.length; i++) {
    const s = ASSET_SETS[i];
    const color = await load(`${BASE}/tex/${s}/color.jpg`, true);
    const normalMap = withNormal ? await load(`${BASE}/tex/${s}/normal.jpg`, false) : null;
    const roughnessMap = withRough ? await load(`${BASE}/tex/${s}/rough.jpg`, false) : null;
    tex[s] = { color, normalMap, roughnessMap };
  }

  const env = await new Promise((resolve) => {
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      tick();
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 15000);
    new RGBELoader().load(
      `${BASE}/hdri/sunset_1k.hdr`,
      (t) => {
        t.mapping = THREE.EquirectangularReflectionMapping;
        finish(t);
      },
      undefined,
      () => finish(null)
    );
  });

  cache = { tex, env, level, aniso };
  return cache;
}

// Matériau PBR depuis un jeu de textures.
export function surface(assets, set, opts = {}) {
  const s = (assets && assets.tex && assets.tex[set]) || {};
  const [rx, ry] = opts.repeat || [1, 1];
  const aniso = (assets && assets.aniso) || 4;
  return new THREE.MeshStandardMaterial({
    map: tile(s.color, rx, ry, aniso),
    normalMap: tile(s.normalMap, rx, ry, aniso),
    roughnessMap: tile(s.roughnessMap, rx, ry, aniso),
    color: opts.color || '#ffffff',
    roughness: opts.roughness == null ? 0.92 : opts.roughness,
    metalness: opts.metalness == null ? 0.02 : opts.metalness,
    normalScale: new THREE.Vector2(opts.normalScale || 1, opts.normalScale || 1),
    envMapIntensity: opts.envMapIntensity == null ? 0.8 : opts.envMapIntensity,
    emissive: new THREE.Color(opts.emissive || '#000000'),
    emissiveIntensity: opts.emissiveIntensity == null ? 1 : opts.emissiveIntensity,
  });
}

// Vitrage : reflets du ciel, légèrement teinté.
export function glazing(assets, { color = '#8fa8b8', roughness = 0.08, metalness = 0.55 } = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 1.5 });
}

// Modèle GLB optionnel : renvoie null si le fichier n'est pas présent.
export function loadModel(name) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 15000);
    new GLTFLoader().load(
      `${BASE}/models/${name}.glb`,
      (gltf) => finish(gltf),
      undefined,
      () => finish(null)
    );
  });
}

export function releaseAssets() {
  tiled.forEach((t) => t.dispose());
  tiled.clear();
}