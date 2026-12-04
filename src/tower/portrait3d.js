// Vignettes et portraits : buste 3D du personnage, rendu une seule fois puis
// mis en cache. Remplace les anciennes vignettes en pixel art dans toute
// l'interface (dialogues, fiches, équipe, profil) avec l'ambiance du jeu.
import * as THREE from 'three';
import { instantiate } from './characters/model.js';
import { preloadCharacters } from './characters/gltf.js';
import { lookFrom } from './stage/look.js';

const SIZE = 288;
const cache = new Map();
let renderer = null;
let scene = null;
let camera = null;
let broken = false;

function setup() {
  if (renderer || broken) return !!renderer;
  try {
    const canvas = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(SIZE, SIZE, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    scene = new THREE.Scene();
    // Même lumière que la tour : clé chaude, contre-jour doré, remplissage violet.
    const key = new THREE.DirectionalLight('#ffe6c2', 2.5);
    key.position.set(1.3, 2.4, 2.1);
    const rim = new THREE.DirectionalLight('#e9c37a', 2.1);
    rim.position.set(-1.5, 1.9, -1.2);
    const fill = new THREE.HemisphereLight('#9a86d8', '#241a33', 1.15);
    scene.add(key, rim, fill);
    camera = new THREE.PerspectiveCamera(38, 1, 0.05, 8);
    camera.position.set(0.3, 1.63, 0.84);
    camera.lookAt(0, 1.56, 0);
  } catch (e) {
    broken = true;
    renderer = null;
  }
  return !!renderer;
}

function bust(look) {
  if (!setup()) return '';
  const inst = instantiate(look);
  const model = inst.model;
  scene.add(model);
  try {
    const clips = inst.clips || [];
    const idle = clips.find((c) => /idle/i.test(c.name)) || clips[0];
    if (idle) {
      const mixer = new THREE.AnimationMixer(model);
      const action = mixer.clipAction(idle);
      action.play();
      mixer.update(0.45);
    }
  } catch (e) {}
  // Cadrage calculé sur le modèle : tête et épaules, jamais le buste entier.
  const box = new THREE.Box3().setFromObject(model);
  const h = Math.max(0.5, box.max.y - box.min.y);
  const target = box.max.y - 0.15 * h;
  const visible = 0.36 * h;
  const dist = visible / 2 / Math.tan(((camera.fov * Math.PI) / 180) / 2);
  camera.position.set(dist * 0.34, target + 0.04, dist * 0.94);
  camera.lookAt(0, target, 0);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  scene.remove(model);
  if (inst.texture) inst.texture.dispose();
  if (inst.material) inst.material.dispose();
  return url;
}

function keyOf(look) {
  return [
    look.female ? 'f' : 'm',
    look.model,
    look.style,
    look.hairShape,
    look.faceSrc,
    look.top,
    look.skin,
    look.hair,
    look.outfit,
    look.outfit2,
    look.pants,
    look.face,
    look.eyes,
    look.brows,
    look.facial,
    look.freckles ? 1 : 0,
    (look.accs || []).join('+'),
  ].join('|');
}

export function portraitFor(legacyLook) {
  const look = lookFrom(legacyLook || {});
  const key = keyOf(look);
  if (cache.has(key)) return Promise.resolve(cache.get(key));
  return preloadCharacters()
    .then(() => {
      if (!cache.has(key)) {
        const url = bust(look);
        if (url) {
          if (cache.size > 80) cache.delete(cache.keys().next().value);
          cache.set(key, url);
        }
      }
      return cache.get(key) || '';
    })
    .catch(() => '');
}

// Buste peint, dessiné tout de suite : la vignette n'est jamais vide pendant
// que le rendu 3D se prépare (et reste correcte si le WebGL est indisponible).
function paintFallback(g, w, h, look) {
  const bg = g.createRadialGradient(w * 0.5, h * 0.26, w * 0.05, w * 0.5, h * 0.62, w * 0.86);
  bg.addColorStop(0, '#3d2f56');
  bg.addColorStop(1, '#171122');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = look.outfit;
  g.beginPath();
  g.ellipse(w * 0.5, h * 1.04, w * 0.46, h * 0.36, 0, Math.PI, Math.PI * 2);
  g.fill();
  g.fillStyle = look.skin;
  g.fillRect(w * 0.435, h * 0.6, w * 0.13, h * 0.22);
  g.beginPath();
  g.ellipse(w * 0.5, h * 0.46, w * 0.19, h * 0.22, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = look.hair;
  g.beginPath();
  g.ellipse(w * 0.5, h * 0.37, w * 0.215, h * 0.155, 0, Math.PI, Math.PI * 2);
  g.fill();
}

const CSS = `
.por{background:radial-gradient(120% 100% at 50% 0%,#3a2c52,#140f20)!important;border-color:rgba(233,195,122,.42)!important;box-shadow:inset 0 0 20px rgba(0,0,0,.55)}
.por canvas{display:block;width:100%;height:100%}
.nameplate{background:linear-gradient(180deg,#2a2140,#1b1428)!important;color:#f9e6ba!important;clip-path:none!important;border:1px solid rgba(233,195,122,.38)!important;border-radius:6px!important}
#role{color:#a89ab8!important}
#coachCard{background:linear-gradient(180deg,#241b36,#140f20)!important;border-color:rgba(233,195,122,.32)!important}
#coachCard .por{border-color:rgba(233,195,122,.32)!important}
#coachCard .k{color:#e9c37a!important}
#coachCard .v{color:#f6f1e6}
#hxTR canvas{border-radius:12px;background:radial-gradient(120% 100% at 50% 0%,#3a2c52,#140f20)}
`;

export function installPortraits() {
  if (window.__epPortraits) return;
  window.__epPortraits = true;

  const style = document.createElement('style');
  style.id = 'epPortraitCss';
  style.textContent = CSS;
  document.head.appendChild(style);

  // Toutes les vignettes du jeu passent par drawPortrait : on remplace le
  // dessin en pixel art par le buste 3D, sans toucher aux écrans appelants.
  window.drawPortrait = function (cv, legacyLook) {
    if (!cv || typeof cv.getContext !== 'function') return;
    const g = cv.getContext('2d');
    const w = cv.width || 96;
    const h = cv.height || 96;
    paintFallback(g, w, h, lookFrom(legacyLook || {}));
    portraitFor(legacyLook).then((url) => {
      if (!url) return;
      const img = new Image();
      img.onload = () => {
        g.clearRect(0, 0, w, h);
        g.drawImage(img, 0, 0, w, h);
      };
      img.src = url;
    });
  };
}