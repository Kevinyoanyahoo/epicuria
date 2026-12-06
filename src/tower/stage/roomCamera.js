import * as THREE from 'three';

// La caméra des missions est celle de la tour : même distance, même inclinaison,
// même suivi du personnage. Une seule navigation 3D dans tout le jeu.
const goal = new THREE.Vector3();
const focus = new THREE.Vector3();

export default function createRoomCamera(camera, state, tileSize) {
  let previousRoom;
  return (game, dt) => {
    const room = game.R;
    if (!room || !game.p) return;
    const canvas = document.getElementById('twCanvas');
    const aspect = Math.max(0.3, (canvas?.clientWidth || innerWidth) / Math.max(1, canvas?.clientHeight || innerHeight));
    // Position du personnage dans la salle, en unités du monde.
    const px = (game.p.ci - room.w / 2) * tileSize;
    const pz = (game.p.cj - room.h / 2) * tileSize;
    const cosP = Math.cos(state.pitch);
    goal.set(
      px + Math.sin(state.yaw) * state.dist * cosP,
      1.15 + Math.sin(state.pitch) * state.dist + 0.55,
      pz + Math.cos(state.yaw) * state.dist * cosP
    );
    // La caméra reste dans la pièce : aucun mur ne se glisse devant le personnage.
    const maxX = Math.max(0.6, (room.w * tileSize) / 2 - 0.45);
    const maxZ = Math.max(0.6, (room.h * tileSize) / 2 - 0.45);
    goal.x = Math.max(-maxX, Math.min(maxX, goal.x));
    goal.z = Math.max(-maxZ, Math.min(maxZ, goal.z));
    const snap = previousRoom !== room;
    previousRoom = room;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.position.lerp(goal, snap ? 1 : 1 - Math.exp(-dt * 10));
    focus.set(px, 1.18, pz);
    camera.lookAt(focus);
  };
}