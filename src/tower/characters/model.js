import * as THREE from 'three';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ATLAS, paintAtlas, faceCanvas, blitFace } from './atlas.js';
import { buildBody, makeSkeleton, buildHair, buildSkirt, buildAccessory, accessoryBone } from './geom.js';
import { makeClips } from './anim.js';
import { instantiateGltf, charactersReady } from './gltf.js';

// Un seul modèle de base est construit (maillage + squelette + animations),
// puis cloné pour chaque personnage : joueur, autres joueurs et PNJ.

const DRESSES = ['dress', 'evening'];
let base = null;

function getBase() {
  if (base) return base;
  const { bones, index } = makeSkeleton();
  const geometry = buildBody(index);
  const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.66, metalness: 0.05 });
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.add(bones[0]);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const root = new THREE.Group();
  root.add(mesh);
  base = { root, index, clips: makeClips() };
  return base;
}

function hashOf(look) {
  const s = `${look.hairStyle}|${look.outfit}|${look.skin}|${look.top}`;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function morph(look) {
  const fem = !!look.female;
  const builds = ['slim', 'average', 'strong'];
  const build = builds.indexOf(look.build) >= 0 ? look.build : builds[hashOf(look) % 3];
  const wide = build === 'strong' ? 1.08 : build === 'slim' ? 0.94 : 1;
  const thin = build === 'strong' ? 1.06 : build === 'slim' ? 0.9 : 1;
  return {
    height: (fem ? 0.955 : 1) * (build === 'slim' ? 1.01 : build === 'strong' ? 1.03 : 1),
    hipX: (fem ? 1.12 : 1) * wide,
    hipZ: (fem ? 1.08 : 1) * wide,
    chestX: (fem ? 0.9 : 1) * wide,
    chestZ: (fem ? 1.1 : 1) * wide,
    arm: thin,
    leg: thin * (fem ? 1.04 : 1),
  };
}

export function instantiate(look) {
  // Modèles GLB du pack (Quaternius) pour le genre demandé. Tant que le pack
  // féminin n'est pas fourni, les personnages féminins gardent le modèle actuel.
  if (charactersReady()) {
    const glb = instantiateGltf(look);
    if (glb) return glb;
  }
  const b = getBase();
  const model = cloneRig(b.root);
  const mesh = model.children[0];

  const canvas = document.createElement('canvas');
  canvas.width = ATLAS;
  canvas.height = ATLAS;
  paintAtlas(canvas, look);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  const material = new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.66, metalness: 0.05 });
  mesh.material = material;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const bone = {};
  mesh.skeleton.bones.forEach((bo) => {
    bone[bo.name] = bo;
  });

  // Morphologie : épaules, hanches, taille et membres, par mise à l'échelle des os.
  const m = morph(look);
  if (bone.hips) bone.hips.scale.set(m.hipX, 1, m.hipZ);
  if (bone.chest) bone.chest.scale.set(m.chestX, 1, m.chestZ);
  if (bone.neck) bone.neck.scale.setScalar(1 / m.chestX);
  ['L', 'R'].forEach((s) => {
    if (bone['thigh' + s]) bone['thigh' + s].scale.set(m.leg, 1, m.leg);
    if (bone['upperArm' + s]) bone['upperArm' + s].scale.set(m.arm, 1, m.arm);
  });
  model.scale.setScalar(m.height);

  const extra = [];
  const addTo = (boneName, geo) => {
    if (!geo || !bone[boneName]) return;
    const mesh2 = new THREE.Mesh(geo, material);
    mesh2.castShadow = true;
    mesh2.receiveShadow = true;
    bone[boneName].add(mesh2);
    extra.push(mesh2);
  };

  addTo('head', buildHair(look.hairStyle || 'short', b.index));
  (look.accs || []).forEach((id) => {
    const host = accessoryBone(id);
    if (host) addTo(host, buildAccessory(id, b.index));
  });

  // Jupe ou robe : un second maillage qui partage le squelette et suit les jambes.
  if (look.skirt) {
    const sm = new THREE.SkinnedMesh(buildSkirt(DRESSES.indexOf(look.top) >= 0, b.index), material);
    sm.bind(mesh.skeleton, mesh.bindMatrix.clone());
    sm.castShadow = true;
    sm.receiveShadow = true;
    sm.frustumCulled = false;
    model.add(sm);
    extra.push(sm);
  }

  const faces = {
    neutral: faceCanvas(look, 'neutral'),
    smile: faceCanvas(look, 'smile'),
    serious: faceCanvas(look, 'serious'),
  };
  let expression = 'neutral';
  function setExpression(name) {
    if (!faces[name] || expression === name) return;
    expression = name;
    blitFace(canvas, faces[name]);
    texture.needsUpdate = true;
  }

  return { model, mesh, bone, texture, material, clips: b.clips, setExpression, height: 1.8 * m.height, extra };
}