import * as THREE from 'three';
import { createAvatar } from './avatar.js';

// Cabine d'ascenseur : pendant la montée, on voit son personnage dans la
// cabine (miroir, laiton, afficheur d'étage) au lieu d'un écran de chargement.
export function createLiftCabin() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a0710');
  const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 40);
  camera.position.set(1.7, 1.72, 1.95);
  camera.lookAt(0, 1.02, -0.35);

  scene.add(new THREE.AmbientLight(new THREE.Color('#ffd9b0'), 0.74));
  const lamp = new THREE.PointLight(new THREE.Color('#ffe6c0'), 1.5, 9, 1.4);
  lamp.position.set(0, 2.55, 0.5);
  const hall = new THREE.PointLight(new THREE.Color('#fff3dd'), 0.9, 6, 1.6);
  hall.position.set(0, 1.5, -3.1);
  scene.add(lamp, hall);

  const mat = (color, rough, metal) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const box = (w, h, d, color, rough, metal) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough ?? 0.62, metal ?? 0.18));
  const brass = mat('#c9a06a', 0.32, 0.85);

  // Sol, plafond, murs.
  const floor = box(4.6, 0.1, 4.6, '#191222', 0.4, 0.28);
  floor.position.y = -0.05;
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.36, 48), brass);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.006;
  const ceiling = box(4.6, 0.1, 4.6, '#241b33', 0.9, 0.05);
  ceiling.position.y = 3.05;
  const lightPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.5),
    new THREE.MeshStandardMaterial({ color: '#fff4e2', emissive: '#ffeccd', emissiveIntensity: 1, roughness: 1 })
  );
  lightPanel.rotation.x = Math.PI / 2;
  lightPanel.position.y = 2.99;
  const back = box(4.6, 3.0, 0.12, '#2a2038');
  back.position.set(0, 1.5, 2.3);
  const left = box(0.12, 3.0, 4.6, '#251c34');
  left.position.set(-2.3, 1.5, 0);
  const right = box(0.12, 3.0, 4.6, '#251c34');
  right.position.set(2.3, 1.5, 0);
  scene.add(floor, ring, ceiling, lightPanel, back, left, right);

  // Miroir du fond, cadre et main courante.
  const mirror = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 1.5),
    new THREE.MeshStandardMaterial({ color: '#3b3350', emissive: '#151122', emissiveIntensity: 0.7, roughness: 0.08, metalness: 0.95 })
  );
  mirror.position.set(0, 1.62, 2.235);
  mirror.rotation.y = Math.PI;
  const frame = box(2.0, 0.05, 0.05, '#c9a06a', 0.3, 0.85);
  frame.position.set(0, 2.4, 2.24);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.1, 12), brass);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 1.04, 2.16);
  scene.add(mirror, frame, rail);

  // Paroi avant : encadrement doré, portes coulissantes, hall lumineux derrière.
  const sideL = box(1.35, 3.0, 0.12, '#2a2038');
  sideL.position.set(-1.62, 1.5, -2.3);
  const sideR = box(1.35, 3.0, 0.12, '#2a2038');
  sideR.position.set(1.62, 1.5, -2.3);
  const lintel = box(1.95, 0.78, 0.12, '#2a2038');
  lintel.position.set(0, 2.61, -2.3);
  const jambL = box(0.07, 2.26, 0.14, '#c9a06a', 0.3, 0.85);
  jambL.position.set(-0.97, 1.13, -2.29);
  const jambR = box(0.07, 2.26, 0.14, '#c9a06a', 0.3, 0.85);
  jambR.position.set(0.97, 1.13, -2.29);
  const sill = box(1.95, 0.06, 0.14, '#c9a06a', 0.3, 0.85);
  sill.position.set(0, 0.02, -2.29);
  const corridor = new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 2.3),
    new THREE.MeshStandardMaterial({ color: '#f7ecd8', emissive: '#fff3dd', emissiveIntensity: 0.55, roughness: 1 })
  );
  corridor.position.set(0, 1.16, -2.44);
  scene.add(sideL, sideR, lintel, jambL, jambR, sill, corridor);

  const doorL = box(0.94, 2.22, 0.07, '#3a2f4d', 0.36, 0.55);
  doorL.position.set(-0.47, 1.12, -2.26);
  const doorR = box(0.94, 2.22, 0.07, '#3a2f4d', 0.36, 0.55);
  doorR.position.set(0.47, 1.12, -2.26);
  const stripeL = box(0.03, 2.0, 0.02, '#c9a06a', 0.3, 0.8);
  stripeL.position.set(0.02, 0, 0.045);
  const stripeR = box(0.03, 2.0, 0.02, '#c9a06a', 0.3, 0.8);
  stripeR.position.set(-0.02, 0, 0.045);
  doorL.add(stripeL);
  doorR.add(stripeR);
  scene.add(doorL, doorR);

  // Afficheur d'étage au-dessus des portes.
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.355), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 2.61, -2.235);
  scene.add(screen);

  function drawScreen(big, small) {
    ctx.fillStyle = '#0d0a12';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = 'rgba(233,195,122,.55)';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.fillStyle = '#e9c37a';
    ctx.font = 'bold 56px Outfit, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(big, 26, 66);
    ctx.fillStyle = '#f4efe4';
    ctx.font = '500 30px Outfit, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(small, 486, 68);
    tex.needsUpdate = true;
  }

  let avatar = null;
  let on = false;
  let doors = 0;
  let doorTarget = 0;
  let started = 0;
  let rideMs = 1200;
  let fromFloor = 0;
  let toFloor = 0;
  let label = '';
  let shown = '';

  function floorText(id) {
    const n = Math.max(0, Math.round(id));
    return n === 0 ? 'RDC' : String(n);
  }

  function enter(info) {
    const data = info || {};
    if (avatar) {
      scene.remove(avatar.group);
      avatar.dispose();
      avatar = null;
    }
    avatar = createAvatar({ name: data.name || '', level: data.level || 1, look: data.look, isSelf: true });
    avatar.group.position.set(0, 0, 0.1);
    // Tourné de trois quarts : on voit son personnage de face dans la cabine.
    avatar.group.rotation.y = Math.PI * 0.62;
    scene.add(avatar.group);
    doors = 0;
    doorTarget = 0;
    doorL.position.x = -0.47;
    doorR.position.x = 0.47;
    fromFloor = Number(data.from) || 0;
    toFloor = Number(data.to) || 0;
    rideMs = Math.max(600, Number(data.rideMs) || 1200);
    label = String(data.label || '');
    started = performance.now();
    shown = '';
    on = true;
  }

  function render(renderer, dt) {
    const w = renderer.domElement.clientWidth || 1;
    const h = renderer.domElement.clientHeight || 1;
    if (Math.abs(camera.aspect - w / h) > 0.001) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const t = performance.now() - started;
    // Compteur d'étage : la cabine défile pendant la montée.
    const p = Math.max(0, Math.min(1, (t - 420) / rideMs));
    const current = Math.round(fromFloor + (toFloor - fromFloor) * p);
    const arrow = toFloor > fromFloor ? '▲' : toFloor < fromFloor ? '▼' : '•';
    const blink = p < 1 ? (Math.floor(t / 420) % 2 ? ' ' : '') : '';
    const next = `${arrow} ${floorText(current)}${blink}`;
    if (next !== shown) {
      shown = next;
      drawScreen(next, label);
    }
    // Portes coulissantes.
    const step = Math.max(0.02, dt * 3.4);
    if (doors < doorTarget) doors = Math.min(doorTarget, doors + step);
    else if (doors > doorTarget) doors = Math.max(doorTarget, doors - step);
    doorL.position.x = -0.47 - doors * 0.92;
    doorR.position.x = 0.47 + doors * 0.92;
    // Léger flottement de la cabine pendant la course.
    const shake = p > 0 && p < 1 ? Math.sin(t / 90) * 0.006 : 0;
    camera.position.y = 1.72 + shake;
    if (avatar) avatar.update(dt, false, 1);
    renderer.render(scene, camera);
  }

  return {
    get active() {
      return on;
    },
    enter,
    openDoors() {
      doorTarget = 1;
    },
    closeDoors() {
      doorTarget = 0;
    },
    leave() {
      on = false;
    },
    render,
    dispose() {
      if (avatar) {
        scene.remove(avatar.group);
        avatar.dispose();
        avatar = null;
      }
      tex.dispose();
      scene.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry?.dispose();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material?.dispose();
      });
      on = false;
    },
  };
}