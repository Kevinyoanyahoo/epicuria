import * as THREE from 'three';
import { canvas2d, toTexture, skyTexture, glowTexture, facadeTexture } from '../tower/textures.js';

// Tour vue de l'extérieur au coucher du soleil, avec skyline et lagune.
// Aucun fichier externe : tout est dessiné en canvas ou en volumes.
function lagoonTexture() {
  const [c, g] = canvas2d(256, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#f7b06a');
  gr.addColorStop(0.18, '#c9705f');
  gr.addColorStop(0.5, '#5b3a63');
  gr.addColorStop(1, '#241b3a');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 220; i++) {
    const y = 20 + Math.random() * 230;
    const w = 6 + Math.random() * 40;
    g.fillStyle = `rgba(255,220,170,${0.05 + Math.random() * 0.16})`;
    g.fillRect(Math.random() * 256, y, w, 1.4);
  }
  return toTexture(c);
}

export function createBackdrop(container, { quality = 'medium' } = {}) {
  const low = quality === 'low';
  const canvas = document.createElement('canvas');
  canvas.className = 'epSkyCanvas';
  container.appendChild(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
  } catch (e) {
    canvas.remove();
    return { start() {}, stop() {}, still() {}, dispose() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(new THREE.Color('#3d2748'), 150, 620);

  const camera = new THREE.PerspectiveCamera(55, 1, 1, 2200);

  scene.add(new THREE.HemisphereLight(0xffb27a, 0x2b1f3d, 1.15));
  scene.add(new THREE.AmbientLight(0xffd9b8, 0.42));
  const sun = new THREE.DirectionalLight(0xffa565, 2.1);
  sun.position.set(120, 70, -180);
  scene.add(sun);

  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sunGlow.scale.set(190, 190, 1);
  sunGlow.position.set(150, 46, -330);
  scene.add(sunGlow);

  /* ---------- sol et lagune ---------- */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshStandardMaterial({ color: '#2a2138', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.6;
  scene.add(ground);

  const lagoon = new THREE.Mesh(new THREE.PlaneGeometry(1500, 900), new THREE.MeshBasicMaterial({ map: lagoonTexture() }));
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.set(0, -0.35, 430);
  scene.add(lagoon);

  /* ---------- la tour ---------- */
  const tower = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#4a3f60', roughness: 0.8, metalness: 0.12 });
  const stoneLight = new THREE.MeshStandardMaterial({ color: '#6b5c80', roughness: 0.7, metalness: 0.15 });
  const glass = new THREE.MeshBasicMaterial({ map: facadeTexture(), color: '#ffe6c0' });
  const goldTrim = new THREE.MeshBasicMaterial({ color: '#f6cf8a' });

  const sections = [
    { w: 30, d: 30, h: 42, y: 21, mat: stone },
    { w: 25, d: 25, h: 34, y: 59, mat: stoneLight },
    { w: 19, d: 19, h: 28, y: 90, mat: stone },
    { w: 12, d: 12, h: 17, y: 112, mat: stoneLight },
  ];
  sections.forEach((s) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), s.mat);
    body.position.y = s.y;
    tower.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.5, 1.1, s.d + 0.5), glass);
    band.position.y = s.y + s.h / 2 - 2.2;
    tower.add(band);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(s.w + 1.1, 0.5, s.d + 1.1), goldTrim);
    ring.position.y = s.y + s.h / 2;
    tower.add(ring);
  });

  // Hublots lumineux sur les faces.
  const winGeo = new THREE.PlaneGeometry(1.5, 2.2);
  const winMat = new THREE.MeshBasicMaterial({ color: '#ffdca6' });
  const count = low ? 90 : 190;
  const wins = new THREE.InstancedMesh(winGeo, winMat, count);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < count; i++) {
    const face = i % 4;
    const sec = sections[i % sections.length];
    const row = Math.floor(Math.random() * 7);
    const col = Math.random();
    const y = sec.y - sec.h / 2 + 5 + row * ((sec.h - 8) / 7);
    const off = (col - 0.5) * (sec.w - 5);
    let x = 0;
    let z = 0;
    let ry = 0;
    if (face === 0) { x = off; z = sec.d / 2 + 0.06; }
    else if (face === 1) { x = off; z = -sec.d / 2 - 0.06; ry = Math.PI; }
    else if (face === 2) { x = sec.w / 2 + 0.06; z = off; ry = Math.PI / 2; }
    else { x = -sec.w / 2 - 0.06; z = off; ry = -Math.PI / 2; }
    q.setFromEuler(new THREE.Euler(0, ry, 0));
    m4.compose(new THREE.Vector3(x, y, z), q, one);
    wins.setMatrixAt(i, m4);
  }
  wins.instanceMatrix.needsUpdate = true;
  tower.add(wins);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 20, 6), goldTrim);
  mast.position.y = 130;
  tower.add(mast);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff6a6a' }));
  beacon.position.y = 141;
  tower.add(beacon);

  // Parvis et jardins.
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 1.2, 40), new THREE.MeshStandardMaterial({ color: '#5a4d6d', roughness: 0.9 }));
  plaza.position.y = 0.2;
  tower.add(plaza);
  scene.add(tower);

  /* ---------- skyline ---------- */
  const city = new THREE.Group();
  const cityMat = new THREE.MeshStandardMaterial({ color: '#2f2745', roughness: 0.95 });
  const litMat = new THREE.MeshBasicMaterial({ map: facadeTexture(), color: '#d9a06a' });
  const total = low ? 42 : 90;
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const dark = new THREE.InstancedMesh(boxGeo, cityMat, total);
  const litCount = Math.round(total * 0.32);
  const lit = new THREE.InstancedMesh(boxGeo, litMat, litCount);
  let li = 0;
  for (let i = 0; i < total; i++) {
    const ang = (i / total) * Math.PI * 2 + Math.random() * 0.16;
    const radius = 78 + Math.random() * 250;
    const h = 16 + Math.random() * (radius > 200 ? 78 : 46);
    const w = 9 + Math.random() * 15;
    const x = Math.cos(ang) * radius;
    const z = Math.sin(ang) * radius - 40;
    if (Math.abs(x) < 44 && Math.abs(z) < 44) continue;
    q.setFromEuler(new THREE.Euler(0, Math.random() * 0.6, 0));
    m4.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(w, h, w));
    if (li < litCount && radius < 190 && Math.random() > 0.4) lit.setMatrixAt(li++, m4);
    else dark.setMatrixAt(i, m4);
  }
  lit.count = li;
  lit.instanceMatrix.needsUpdate = true;
  dark.instanceMatrix.needsUpdate = true;
  city.add(dark, lit);
  scene.add(city);

  // Palmiers en silhouette au premier plan.
  const palmMat = new THREE.MeshStandardMaterial({ color: '#241c33', roughness: 1 });
  const palmCount = low ? 5 : 11;
  for (let i = 0; i < palmCount; i++) {
    const ang = -0.5 + (i / palmCount) * 1.1 + Math.random() * 0.06;
    const radius = 62 + Math.random() * 16;
    const palm = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 12, 5), palmMat);
    trunk.position.y = 6;
    palm.add(trunk);
    for (let k = 0; k < 5; k++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(1.5, 7, 4), palmMat);
      leaf.position.set(Math.cos(k * 1.25) * 2.2, 12.4, Math.sin(k * 1.25) * 2.2);
      leaf.rotation.z = Math.cos(k * 1.25) * 0.9;
      leaf.rotation.x = Math.sin(k * 1.25) * 0.9;
      palm.add(leaf);
    }
    palm.position.set(Math.cos(ang) * radius, 0, Math.sin(ang) * radius + 20);
    scene.add(palm);
  }

  /* ---------- cadrage ---------- */
  let width = 1;
  let height = 1;
  const resize = () => {
    width = container.clientWidth || window.innerWidth;
    height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    // Sur téléphone on recule un peu pour garder la tour entière dans le cadre.
    camera.fov = camera.aspect < 0.85 ? 66 : 55;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  window.addEventListener('resize', resize);

  let raf = 0;
  let running = false;
  let angle = 0.55;
  let last = 0;

  function placeCamera() {
    const radius = camera.aspect < 0.85 ? 205 : 168;
    camera.position.set(Math.sin(angle) * radius, 74, Math.cos(angle) * radius);
    camera.lookAt(0, 62, 0);
  }

  function frame(t) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    angle += dt * 0.035;
    placeCamera();
    beacon.material.color.setHex(Math.sin(t / 420) > 0 ? '#ff6a6a' : '#5a2a2a');
    sunGlow.material.opacity = 0.9;
    renderer.render(scene, camera);
  }

  placeCamera();

  return {
    start() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    // Rendu unique : utilisé comme image fixe sur les petits appareils.
    still() {
      placeCamera();
      renderer.render(scene, camera);
    },
    dispose() {
      this.stop();
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      scene.traverse((o) => {
        if (o.isMesh && o.geometry && !o.geometry.__shared) o.geometry.dispose();
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}