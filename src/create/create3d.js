import * as THREE from 'three';
import { createAvatar } from '../tower/avatar.js';
import { lookFrom } from '../tower/stage/look.js';
import { preloadCharacters, characterReady } from '@/tower/characters/gltf.js';
import { selectionAssets } from '@/tower/characters/options.js';

// Aperçu 3D de la création de personnage : le même modèle que dans la tour.
export function createPreview(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 60);

  const hemi = new THREE.HemisphereLight(0xffe3c4, 0x4a3c52, 1.5);
  const key = new THREE.DirectionalLight(0xffd9b0, 2.1);
  key.position.set(2.4, 4.2, 3.4);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 0.9);
  rim.position.set(-3, 2.4, -2.6);
  scene.add(hemi, key, rim);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 32),
    new THREE.MeshBasicMaterial({ color: 0x2a2138, transparent: true, opacity: 0.5 })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.002;
  scene.add(disc);

  const pivot = new THREE.Group();
  scene.add(pivot);

  let av = null;
  let framing = 'full';
  let spin = 0;
  let dragYaw = 0;
  let spinPause = 0;
  let drag = null;
  let raf = 0;
  let last = 0;

  const camGoal = new THREE.Vector3(0, 1.15, 4.5);
  const focusGoal = new THREE.Vector3(0, 1.0, 0);
  const focus = focusGoal.clone();
  camera.position.copy(camGoal);
  camera.lookAt(focus);

  function framingGoal() {
    // Tête et épaules : marge au-dessus du crâne, sinon la coiffure sort du cadre.
    if (framing === 'face') return { pos: new THREE.Vector3(0, 1.56, 1.75), look: new THREE.Vector3(0, 1.52, 0) };
    return { pos: new THREE.Vector3(0, 1.15, 4.4), look: new THREE.Vector3(0, 1.02, 0) };
  }

  let revision = 0;
  const status = document.createElement('span');
  status.style.cssText = 'position:absolute;bottom:10px;left:12px;color:var(--ep-text);font-size:13px';
  status.setAttribute('role', 'status');
  host.appendChild(status);
  async function refresh(look) {
    const current = ++revision;
    const selected = lookFrom(look);
    const assets = selectionAssets(selected);
    const submit = document.getElementById('bStart');
    if (submit) submit.disabled = true;
    status.textContent = 'Chargement de ton apparence…';
    await preloadCharacters(assets);
    if (current !== revision) return;
    const ready = assets.every(characterReady);
    status.textContent = ready ? '' : 'Cette apparence n’a pas pu être chargée. Sélectionne à nouveau une option pour réessayer.';
    if (submit) submit.disabled = !ready;
    if (!ready) return;
    if (av) {
      pivot.remove(av.group);
      av.dispose();
    }
    av = createAvatar({ name: '', level: 0, look: selected, isSelf: true });
    const plate = av.group.children.find((c) => c.isSprite);
    if (plate) plate.visible = false;
    pivot.add(av.group);
  }

  const onDown = (e) => {
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    spinPause = performance.now() + 2600;
    renderer.domElement.style.cursor = 'grabbing';
    try {
      renderer.domElement.setPointerCapture(e.pointerId);
    } catch (err) {}
  };
  const onMove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    drag.x = e.clientX;
    drag.y = e.clientY;
    dragYaw = Math.max(-0.9, Math.min(0.9, dragYaw + dx * 0.008));
    spinPause = performance.now() + 2600;
  };
  const onUp = () => {
    drag = null;
    renderer.domElement.style.cursor = 'grab';
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointercancel', onUp);

  function resize() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(host);
  window.addEventListener('resize', resize);

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    const screen = document.getElementById('sCreate');
    if (!screen || !screen.classList.contains('on')) return;
    // Trois quarts face : on oscille doucement autour de l'angle de présentation,
    // jamais de profil ni de dos, et l'animation d'attente tourne en continu.
    if (!drag && performance.now() > spinPause) spin += dt * 0.5;
    pivot.rotation.y = -0.45 + Math.sin(spin) * 0.32 + dragYaw;
    const g = framingGoal();
    const k = 1 - Math.exp(-dt * 6);
    camera.position.lerp(g.pos, k);
    focus.lerp(g.look, k);
    camera.lookAt(focus);
    if (av) av.update(dt, false, 1);
    renderer.render(scene, camera);
  }

  resize();
  raf = requestAnimationFrame(frame);

  return {
    refresh,
    setFraming(next) {
      framing = next;
    },
    dispose() {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      if (av) av.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}