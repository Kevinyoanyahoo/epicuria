import * as THREE from 'three';

// Caméra des missions : exactement celle de la tour (même distance, même
// hauteur, même inclinaison, même suivi du personnage). Seuls les murs de la
// salle peuvent la rapprocher, comme les cloisons d'un étage.
const goal = new THREE.Vector3();
const focus = new THREE.Vector3();

export default function createRoomCamera(camera, state, tileSize) {
  let previousRoom;
  return (game, dt) => {
    const room = game.R;
    if (!room || !game.p) return;
    const canvas = document.getElementById('twCanvas');
    const aspect = Math.max(0.3, (canvas?.clientWidth || innerWidth) / Math.max(1, canvas?.clientHeight || innerHeight));
    const px = (game.p.ci - room.w / 2) * tileSize;
    const pz = (game.p.cj - room.h / 2) * tileSize;
    const cosP = Math.cos(state.pitch);
    const dx = Math.sin(state.yaw) * state.dist * cosP;
    const dz = Math.cos(state.yaw) * state.dist * cosP;
    const cy = 1.15 + Math.sin(state.pitch) * state.dist + 0.55;
    // Murs nord et ouest : la caméra ne les traverse pas.
    const limX = -(room.w * tileSize) / 2 + 0.4;
    const limZ = -(room.h * tileSize) / 2 + 0.4;
    let t = 1;
    if (dx < -1e-6 && px + dx < limX) t = Math.min(t, (limX - px) / dx);
    if (dz < -1e-6 && pz + dz < limZ) t = Math.min(t, (limZ - pz) / dz);
    t = Math.max(0.2, Math.min(1, t));
    goal.set(px + dx * t, cy, pz + dz * t);
    const snap = previousRoom !== room;
    previousRoom = room;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.position.lerp(goal, snap ? 1 : 1 - Math.exp(-dt * 10));
    focus.set(px, 1.18, pz);
    camera.lookAt(focus);
  };
}