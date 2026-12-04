import * as THREE from 'three';

// Les primitives d’une tête et les indices d’os diffèrent entre les modèles.
// On conserve toutes les primitives et on relie les os par nom, jamais par index.
export default function transplant(source, sourceRoot, target, bones, names, hairOnly, skin, hair, materials) {
  if (!source) return null;
  const group = new THREE.Group();
  const clean = (name) => name.replace(/[.:/\[\]\s]/g, '');
  sourceRoot.updateMatrixWorld(true);
  const inverse = sourceRoot.matrixWorld.clone().invert();
  source.traverse((part) => {
    if (!part.isMesh) return;
    const list = [].concat(part.material).map((material) => {
      const copy = material.clone();
      const isHair = names.includes(copy.name);
      copy.visible = hairOnly ? isHair : !isHair;
      if (copy.color) {
        if (isHair || /eyebrow|moustache|beard|brown|blond/i.test(copy.name)) copy.color.copy(hair);
        else if (/skin/i.test(copy.name)) copy.color.copy(skin).multiplyScalar(copy.name === 'Skin_Darker' ? 0.88 : 1);
      }
      materials.push(copy);
      return copy;
    });
    const mesh = part.isSkinnedMesh ? new THREE.SkinnedMesh(part.geometry, list) : new THREE.Mesh(part.geometry, list);
    mesh.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, part.matrixWorld));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.sharedGeo = true;
    if (part.isSkinnedMesh) {
      const mapped = part.skeleton.bones.map((bone) => bones[bone.name] || bones[clean(bone.name)]);
      if (mapped.some((bone) => !bone)) return;
      const skeleton = new THREE.Skeleton(mapped, part.skeleton.boneInverses.map((matrix) => matrix.clone()));
      mesh.bind(skeleton, part.bindMatrix.clone());
      mesh.userData.customSkeleton = true;
    }
    group.add(mesh);
  });
  target.add(group);
  return group;
}