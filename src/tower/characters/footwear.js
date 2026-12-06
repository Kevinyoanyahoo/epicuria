import * as THREE from 'three';

// Chaussures : une semelle au sol et une tige posée dessus.
// Dans ce pack, l'os du pied porte une rotation très différente à gauche et à
// droite : une chaussure posée dessus part de travers. On prend donc seulement
// la position du pied (os fois matrice de liaison inverse) et on garde les
// chaussures dans l'axe du personnage : les deux pieds restent droits,
// parallèles et à plat sur le sol.

const boxes = new WeakMap();

// Boîte englobante des pieds du modèle, séparée gauche et droite, dans le
// repère du maillage.
function footBoxes(geometry) {
  const known = boxes.get(geometry);
  if (known) return known;
  const pos = geometry.getAttribute('position');
  const empty = () => ({
    min: new THREE.Vector3(Infinity, Infinity, Infinity),
    max: new THREE.Vector3(-Infinity, -Infinity, -Infinity),
  });
  const out = { L: empty(), R: empty() };
  if (pos) {
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const side = v.x >= 0 ? out.L : out.R;
      side.min.min(v);
      side.max.max(v);
    }
  }
  boxes.set(geometry, out);
  return out;
}

function feetMesh(model) {
  let found = null;
  model.traverse((part) => {
    if (found || !part.isMesh || !part.skeleton) return;
    for (let node = part; node && node !== model; node = node.parent) {
      if (/feet/i.test(node.name || '')) {
        found = part;
        return;
      }
    }
  });
  return found;
}

export default function createFootwear(model, bones, selected, scale) {
  const skin = feetMesh(model);
  if (!skin || !skin.geometry) return { update() {}, dispose() {} };

  const size = scale || 1;
  const unit = 1 / size;
  const frames = footBoxes(skin.geometry);
  const materials = [];
  const geometry = [];
  const hidden = [];
  const pairs = [];

  // La chaussure remplace le pied du pack ; la peau de la cheville reste.
  model.traverse((part) => {
    if (!part.isMesh) return;
    let onFeet = false;
    for (let node = part; node && node !== model; node = node.parent) onFeet = onFeet || /feet/i.test(node.name || '');
    const hide = (material) => {
      const name = (material && material.name) || '';
      if (!/^shoes$/i.test(name) && !(onFeet && !/skin/i.test(name))) return material;
      const copy = material.clone();
      copy.visible = false;
      hidden.push(copy);
      return copy;
    };
    part.material = Array.isArray(part.material) ? part.material.map(hide) : hide(part.material);
  });

  const sneaker = selected === 1;
  const heel = selected === 2;
  const boot = selected === 3 || selected === 4;
  const upper = new THREE.MeshStandardMaterial({
    color: sneaker ? '#efe9df' : '#26212c',
    roughness: sneaker ? 0.8 : 0.42,
    metalness: sneaker ? 0.02 : 0.18,
  });
  const sole = new THREE.MeshStandardMaterial({ color: sneaker ? '#f7f4ee' : '#1a1620', roughness: 0.75 });
  materials.push(upper, sole);

  for (const side of ['L', 'R']) {
    const bone = bones[`Foot${side}`] || bones[`Foot.${side}`];
    const frame = frames[side];
    if (!bone || !frame || !isFinite(frame.min.x)) continue;
    const index = skin.skeleton.bones.indexOf(bone);
    const bindInverse = index >= 0 ? skin.skeleton.boneInverses[index] : null;
    if (!bindInverse) continue;

    // Dimensions du pied du modèle, en mètres.
    const wid = Math.max(0.06, (frame.max.x - frame.min.x) * size);
    const len = Math.max(0.12, (frame.max.z - frame.min.z) * size);

    const group = new THREE.Group();
    const add = (w, h, d, y, z, material) => {
      const shape = new THREE.BoxGeometry(w, h, d);
      geometry.push(shape);
      const mesh = new THREE.Mesh(shape, material);
      mesh.position.set(0, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    };
    // Semelle au sol, tige dessus, col à l'arrière : rien ne flotte.
    add(wid * 0.94, 0.022, len * 0.9, 0.011, 0, sole);
    add(wid * 0.86, 0.058, len * 0.84, 0.05, 0, upper);
    add(wid * 0.78, 0.034, len * 0.34, 0.07, -len * 0.1, upper);
    if (heel) {
      // Talon posé sur le sol : même bas que la semelle, jamais sous le plancher.
      add(wid * 0.5, 0.05, len * 0.16, 0.03, -len * 0.34, upper);
      add(wid * 0.56, 0.018, len * 0.17, 0.009, -len * 0.34, sole);
    }
    if (boot) add(wid * 0.9, 0.13, len * 0.42, 0.12, -len * 0.2, upper);
    if (sneaker) {
      add(wid * 0.8, 0.014, 0.014, 0.083, 0, sole);
      add(wid * 0.72, 0.012, 0.012, 0.093, len * 0.18, sole);
    }
    model.add(group);
    pairs.push({
      bone,
      group,
      inverse: bindInverse,
      center: new THREE.Vector3((frame.min.x + frame.max.x) / 2, frame.min.y, (frame.min.z + frame.max.z) / 2),
    });
  }

  if (!pairs.length) return { update() {}, dispose() {} };

  const invModel = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const at = new THREE.Vector3();
  // Chaque image : la semelle suit le pied, sans hériter de sa rotation.
  function update() {
    for (let i = 0; i < pairs.length; i++) {
      const it = pairs[i];
      it.bone.updateWorldMatrix(true, false);
      if (i === 0) invModel.copy(model.matrixWorld).invert();
      local.multiplyMatrices(invModel, it.bone.matrixWorld).multiply(it.inverse);
      at.copy(it.center).applyMatrix4(local);
      it.group.position.copy(at);
      it.group.scale.setScalar(unit);
    }
  }
  update();

  return {
    update,
    dispose() {
      pairs.forEach((it) => it.group.parent && it.group.parent.remove(it.group));
      [...materials, ...hidden].forEach((m) => m.dispose());
      geometry.forEach((g) => g.dispose());
    },
  };
}