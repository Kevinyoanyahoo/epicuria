import * as THREE from 'three';

// Chaussures : une semelle au sol et une tige posée dessus, dans le repère de
// l'os du pied (origine à la cheville). Rien ne flotte : la semelle touche le sol.
export default function createFootwear(model, bones, selected, scale) {
  const unit = 1 / scale;
  const materials = [];
  const geometry = [];
  const hidden = [];
  model.traverse((part) => {
    if (!part.isMesh) return;
    let feet = false;
    for (let node = part; node && node !== model; node = node.parent) feet ||= /feet/i.test(node.name);
    const hide = (material) => {
      if (!/^shoes$/i.test(material.name) && !(feet && !/skin/i.test(material.name))) return material;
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
  const upper = new THREE.MeshStandardMaterial({ color: sneaker ? '#efe9df' : '#26212c', roughness: sneaker ? 0.8 : 0.42, metalness: sneaker ? 0.02 : 0.18 });
  const sole = new THREE.MeshStandardMaterial({ color: sneaker ? '#f7f4ee' : '#1a1620', roughness: 0.75 });
  materials.push(upper, sole);

  for (const side of ['L', 'R']) {
    const bone = bones[`Foot${side}`];
    if (!bone) continue;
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
    // Semelle (au sol) puis tige (dessus), sans décalage entre les deux.
    add(0.128, 0.022, heel ? 0.22 : 0.245, -0.079, 0.045, sole);
    add(0.118, 0.058, heel ? 0.2 : 0.228, -0.041, 0.045, upper);
    add(0.104, 0.032, 0.09, -0.022, -0.03, upper);
    if (heel) {
      // Talon posé sur le sol : même bas que la semelle, jamais sous le plancher.
      add(0.05, 0.055, 0.05, -0.0625, -0.045, upper);
      add(0.055, 0.018, 0.055, -0.081, -0.045, sole);
    }
    if (boot) add(0.122, 0.13, 0.13, 0.03, -0.012, upper);
    if (sneaker) {
      add(0.11, 0.014, 0.014, 0.012, 0.0, sole);
      add(0.1, 0.012, 0.012, 0.026, 0.05, sole);
    }
    model.add(group);
    bone.getWorldPosition(group.position);
    model.worldToLocal(group.position);
    group.scale.setScalar(unit);
    model.updateMatrixWorld(true);
    bone.attach(group);
  }
  return () => {
    [...materials, ...hidden].forEach((m) => m.dispose());
    geometry.forEach((g) => g.dispose());
  };
}