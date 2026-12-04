import * as THREE from 'three';
import { createAvatar } from '../../tower/avatar.js';
import { signTexture } from './logos.js';
import { detectQuality } from '../../tower/quality.js';

// Salle de pitch 3D : trois investisseurs derrière une table, l'écran de la
// société au fond, le fondateur face à eux. Le panneau de questions s'affiche
// par-dessus la scène.
const INVESTORS = [
  { name: 'Awa Diallo', look: { female: true, model: 'fdress', skin: '#7a4a2c', hair: '#1b1210', outfit: '#3b2a4e', outfit2: '#e8e2d4', style: 'long' } },
  { name: 'Kwame Mensah', look: { female: false, model: 'suit1', skin: '#5c3520', hair: '#150f0c', outfit: '#22242e', outfit2: '#d9d3c4', style: 'short', facial: 'goatee' } },
  { name: 'Nadia Rahmani', look: { female: true, model: 'falt', skin: '#c98c5c', hair: '#241812', outfit: '#4a3550', outfit2: '#efe7d6', style: 'bun' } },
];

let current = null;

export function pitchActive() {
  return !!current;
}

export function closePitchScene() {
  if (current) {
    current.dispose();
    current = null;
  }
}

export function createPitchScene(company) {
  closePitchScene();
  const quality = detectQuality();
  const canvas = document.createElement('canvas');
  canvas.id = 'epPitchCanvas';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:18;display:block;pointer-events:none';
  document.body.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.level !== 'low', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.dpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#150f22');
  scene.fog = new THREE.Fog(new THREE.Color('#150f22'), 14, 34);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 80);

  const hemi = new THREE.HemisphereLight(0xffe3c4, 0x33263c, 0.9);
  const amb = new THREE.AmbientLight(0xfff0dd, 0.35);
  const key = new THREE.DirectionalLight(0xffd9b0, 1.15);
  key.position.set(4, 7, 6);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 0.55);
  rim.position.set(-5, 4, -6);
  const spot = new THREE.SpotLight(0xffe6bd, 1.5, 26, 0.6, 0.5);
  spot.position.set(0, 6, 2);
  spot.target.position.set(0, 1, -2);
  scene.add(hemi, amb, key, rim, spot, spot.target);

  // Sol et tapis
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshStandardMaterial({ color: '#2a2135', roughness: 0.72, metalness: 0.12 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ color: '#3b2b46', roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.01, -0.8);
  scene.add(rug);

  // Mur du fond et écran de la société
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), new THREE.MeshStandardMaterial({ color: '#221a2e', roughness: 0.9 }));
  wall.position.set(0, 5, -6.5);
  scene.add(wall);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.3),
    new THREE.MeshBasicMaterial({ map: signTexture(company.name, company.logo, company.color) })
  );
  screen.position.set(0, 3.1, -6.35);
  scene.add(screen);
  const glow = new THREE.PointLight(new THREE.Color(company.color || '#e9c37a'), 1.6, 12);
  glow.position.set(0, 2.6, -5.2);
  scene.add(glow);

  // Table basse et chaises
  const wood = new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: 0.45, metalness: 0.18 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 1.5), wood);
  table.position.set(0, 0.74, -1.9);
  scene.add(table);
  const legMat = new THREE.MeshStandardMaterial({ color: '#241a14', roughness: 0.6 });
  [-2.4, 2.4].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.74, 1.2), legMat);
    leg.position.set(x, 0.37, -1.9);
    scene.add(leg);
  });

  const avs = [];
  INVESTORS.forEach((inv, i) => {
    const av = createAvatar({ name: inv.name, level: 0, look: inv.look, isSelf: false });
    av.group.position.set((i - 1) * 1.85, 0, -2.9);
    av.group.rotation.y = 0;
    const plate = av.group.children.find((c) => c.isSprite);
    if (plate) plate.visible = false;
    scene.add(av.group);
    avs.push(av);
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.16), legMat);
    chair.position.set((i - 1) * 1.85, 0.9, -3.5);
    scene.add(chair);
  });

  const me = createAvatar({ name: '', level: 0, look: { female: false, model: 'suit', skin: '#c98c5c', outfit: '#2a5bd7', outfit2: '#efe7d6', style: 'short' }, isSelf: true });
  me.group.position.set(0, 0, 0.9);
  me.group.rotation.y = Math.PI;
  const plate = me.group.children.find((c) => c.isSprite);
  if (plate) plate.visible = false;
  scene.add(me.group);
  avs.push(me);

  let raf = 0;
  let last = 0;
  let t = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    avs.forEach((a) => a.update(dt, false, 1));
    // Léger travelling : la caméra respire sans jamais perdre les visages.
    const sway = Math.sin(t * 0.35) * 0.42;
    camera.position.set(sway, 1.72 + Math.sin(t * 0.5) * 0.05, 5.1);
    camera.lookAt(sway * 0.4, 1.32, -2.1);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  const api = {
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      avs.forEach((a) => a.dispose());
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      canvas.remove();
      if (current === api) current = null;
    },
  };
  current = api;
  return api;
}