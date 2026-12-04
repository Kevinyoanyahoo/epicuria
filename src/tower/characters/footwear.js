import * as THREE from 'three';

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
      const copy = material.clone(); copy.visible = false; hidden.push(copy); return copy;
    };
    part.material = Array.isArray(part.material) ? part.material.map(hide) : hide(part.material);
  });
  const sneaker = selected === 1;
  const boot = selected === 3 || selected === 4;
  const heel = selected === 2;
  const leather = new THREE.MeshStandardMaterial({ color: sneaker ? '#eee9df' : '#26212c', roughness: sneaker ? 0.85 : 0.4 });
  const sole = new THREE.MeshStandardMaterial({ color: sneaker ? '#ffffff' : '#14121a', roughness: 0.85 });
  materials.push(leather, sole);
  for (const side of ['L', 'R']) {
    const bone = bones[`Foot${side}`];
    if (!bone) continue;
    const group = new THREE.Group();
    const add = (w, h, d, y, z, material) => {
      const shape = new THREE.BoxGeometry(w, h, d); geometry.push(shape);
      const mesh = new THREE.Mesh(shape, material); mesh.position.set(0, y, z); mesh.castShadow = true; group.add(mesh);
    };
    add(heel ? 0.115 : 0.15, 0.065, heel ? 0.22 : 0.27, 0, 0.06, leather);
    add(heel ? 0.115 : 0.16, sneaker ? 0.045 : 0.025, heel ? 0.16 : 0.28, -0.04, heel ? 0.09 : 0.06, sole);
    if (heel) add(0.04, 0.07, 0.045, -0.065, -0.02, sole);
    if (boot) add(0.14, 0.16, 0.15, 0.09, -0.01, leather);
    if (sneaker) for (const z of [0.02, 0.065, 0.11]) add(0.11, 0.012, 0.012, 0.04, z, sole);
    model.add(group); bone.getWorldPosition(group.position); model.worldToLocal(group.position);
    group.position.y -= 0.035 * unit; group.scale.setScalar(unit);
    model.updateMatrixWorld(true); bone.attach(group);
  }
  return () => { [...materials, ...hidden].forEach((m) => m.dispose()); geometry.forEach((g) => g.dispose()); };
}