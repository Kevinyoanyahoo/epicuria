import * as THREE from 'three';

// Une enveloppe moulée sur les triangles du crâne, avec une vraie ligne frontale.
export default function fittedScalp(head, theta, volume) {
  const key = `${theta}:${volume}`;
  if (head.caps.has(key)) return head.caps.get(key);
  const geometry = new THREE.SphereGeometry(1, 32, 20);
  const positions = geometry.attributes.position;
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const skin = new THREE.Mesh(head.surface, material);
  const ray = new THREE.Raycaster(), direction = new THREE.Vector3(), point = new THREE.Vector3();
  const radius = Math.max(head.rx, head.ry, head.rz) * 4;
  const thickness = 0.0025 + Math.max(0, volume - 1) * Math.min(head.rx, head.rz);
  for (let row = 0; row <= 20; row++) {
    for (let col = 0; col <= 32; col++) {
      const phi = col / 32 * Math.PI * 2;
      // Front dégagé au-dessus des yeux, couverture continue des tempes et de l'occiput.
      const front = Math.max(0, Math.sin(phi));
      const angle = row / 20 * Math.PI * theta * (1.32 - front * 0.6);
      point.set(-Math.cos(phi) * Math.sin(angle) * head.rx, Math.cos(angle) * head.ry, Math.sin(phi) * Math.sin(angle) * head.rz);
      direction.copy(point).normalize();
      ray.set(direction.clone().multiplyScalar(radius), direction.clone().negate());
      const hit = ray.intersectObject(skin, false)[0];
      if (hit) point.copy(hit.point);
      point.addScaledVector(direction, thickness);
      positions.setXYZ(row * 33 + col, point.x, point.y, point.z);
    }
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  material.dispose();
  head.caps.set(key, geometry);
  return geometry;
}