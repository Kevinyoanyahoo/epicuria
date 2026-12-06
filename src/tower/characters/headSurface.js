import * as THREE from 'three';

// Mesure la peau réellement déformée par le squelette, jamais la taille du corps.
export default function headSurface(root, scale, withHair = false) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const skinTest = withHair ? /^(?:skin|hair)/i : /^skin(?:_|$)/i;
  const triangles = [], point = new THREE.Vector3(), box = new THREE.Box3();
  root.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    mesh.skeleton.update();
    const geometry = mesh.geometry, joints = geometry.attributes.skinIndex, weights = geometry.attributes.skinWeight;
    if (!joints || !weights) return;
    const transform = new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
    const materials = [].concat(mesh.material), cache = new Map();
    const vertex = (index) => {
      if (cache.has(index)) return cache.get(index);
      let weight = 0;
      for (let j = 0; j < 4; j++) if (/^head$/i.test(mesh.skeleton.bones[joints.getComponent(index, j)]?.name || '')) weight += weights.getComponent(index, j);
      const value = weight >= 0.5 ? mesh.getVertexPosition(index, point).applyMatrix4(transform).multiplyScalar(scale).clone() : null;
      cache.set(index, value);
      return value;
    };
    const groups = geometry.groups.length ? geometry.groups : [{ start: 0, count: geometry.index?.count || geometry.attributes.position.count, materialIndex: 0 }];
    groups.forEach((group) => {
      if (!skinTest.test(materials[group.materialIndex]?.name || '')) return;
      for (let i = group.start; i < group.start + group.count; i += 3) {
        const face = [0, 1, 2].map((j) => vertex(geometry.index ? geometry.index.getX(i + j) : i + j));
        if (face.some((value) => !value)) continue;
        face.forEach((value) => { box.expandByPoint(value); triangles.push(value); });
      }
    });
  });
  if (box.isEmpty()) return null;
  const center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles.flatMap((value) => value.clone().sub(center).toArray()), 3));
  geometry.computeVertexNormals();
  return { center, rx: size.x / 2, ry: size.y / 2, rz: size.z / 2, surface: geometry, caps: new Map() };
}