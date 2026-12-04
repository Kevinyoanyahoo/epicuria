import * as THREE from 'three';

export default function createRoomCamera(camera, state, tileSize) {
  const goal = new THREE.Vector3();
  const focus = new THREE.Vector3();
  let previousRoom;
  return (game, dt) => {
    const room = game.R;
    if (!room || !game.p) return;
    const canvas = document.getElementById('twCanvas');
    const aspect = Math.max(0.3, (canvas?.clientWidth || innerWidth) / Math.max(1, canvas?.clientHeight || innerHeight));
    const halfWidth = room.w * tileSize / 2 + 0.8;
    const halfDepth = room.h * tileSize / 2 + 0.8;
    const yaw = state.yaw;
    const pitch = Math.max(0.48, state.pitch + 0.3);
    const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
    const horizontal = Math.atan(Math.tan(vertical) * aspect);
    let required = 8.8;
    for (const x of [-halfWidth, halfWidth]) for (const z of [-halfDepth, halfDepth]) for (const y of [0, 3.4]) {
      const side = x * Math.cos(yaw) - z * Math.sin(yaw);
      const depth = x * Math.sin(yaw) + z * Math.cos(yaw);
      const up = (y - 1.2) * Math.cos(pitch) - depth * Math.sin(pitch);
      const along = (y - 1.2) * Math.sin(pitch) + depth * Math.cos(pitch);
      required = Math.max(required, along + Math.abs(side) / Math.tan(horizontal), along + Math.abs(up) / Math.tan(vertical));
    }
    const distance = required * 1.12 * Math.max(0.85, state.dist / 12.4);
    goal.set(Math.sin(yaw) * Math.cos(pitch) * distance, 1.2 + Math.sin(pitch) * distance, Math.cos(yaw) * Math.cos(pitch) * distance);
    const snap = previousRoom !== room;
    previousRoom = room;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.position.lerp(goal, snap ? 1 : 1 - Math.exp(-dt * 10));
    focus.set(0, 1.2, 0);
    camera.lookAt(focus);
  };
}