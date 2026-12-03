import * as THREE from 'three';
import { createAvatar } from '../../tower/avatar.js';
import { createControls } from '../../tower/controls.js';
import { glowSprite } from '../../tower/lux.js';
import { detectQuality } from '../../tower/quality.js';
import { sunsetSky, pavingTexture } from '../../tower/cityArt.js';
import { buildEmployerTower, buildProp, buildMarker } from './towers.js';
import { buildStreet } from './street.js';
import { createOverlay } from './overlay.js';
import { playerName, level, look, toast } from '../../tower/game.js';
import { career } from '../state.js';
import { EMPLOYERS } from '../data.js';
import { startCity, stopCity, setMusicLevel, uiClick } from '../../tower/audio.js';

// Le quartier des affaires joué à pied : esplanade, quatre tours, marqueurs au sol.
// Toute la logique (offres, stage, entretien) reste celle du jeu de carrière.
const TOWER_POS = {
  'cabinet-intl': [0, -34],
  panafricain: [34, 0],
  scaleup: [0, 34],
  institution: [-34, 0],
};

const EXTRAS = [
  { id: 'kiosk', label: 'Offres d’emploi', kind: 'kiosk', x: 13, z: 15, action: 'map', color: '#e9c37a' },
  { id: 'formation', label: 'Centre de formation', kind: 'formation', x: -14, z: 15, action: 'trainings', color: '#a8e6c0' },
  { id: 'cafe', label: 'Café réseau', kind: 'cafe', x: 17, z: -15, action: 'cafe', color: '#ffb066' },
];

let active = null;

export function districtActive() {
  return !!active;
}

export function enterDistrict(handlers) {
  if (active) {
    active.focus();
    return true;
  }
  try {
    active = createDistrict(handlers || {});
    return true;
  } catch (e) {
    console.error('[quartier 3D]', e);
    // Repli propre : on retire la toile et l'habillage, la tour reprend la main.
    const cv = document.getElementById('epDistCanvas');
    if (cv) cv.remove();
    const hudEl = document.getElementById('epDistHud');
    if (hudEl) hudEl.remove();
    delete window.__epDistrict;
    const towerHud = document.getElementById('twHud');
    if (towerHud) towerHud.style.display = '';
    active = null;
    return false;
  }
}

export function teleportTo(id) {
  return active ? active.teleport(id) : false;
}

export function leaveDistrict() {
  if (!active) return;
  active.dispose();
  active = null;
}

function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function createDistrict(handlers) {
  const quality = detectQuality();
  const shadows = quality.level !== 'low';

  const canvas = document.createElement('canvas');
  canvas.id = 'epDistCanvas';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:18;display:block;touch-action:none';
  document.body.appendChild(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.level !== 'low', powerPreference: 'high-performance' });
  } catch (e) {
    canvas.remove();
    throw e;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.dpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color('#e08a63'), 80, 430);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 1400);

  /* ---------- ciel saturé et soleil bas ---------- */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(620, quality.skySegments || 20, 14),
    new THREE.MeshBasicMaterial({ map: sunsetSky(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(sky);
  const sun = glowSprite('#ffd6a0', 160, 0.95);
  sun.position.set(-120, 46, -270);
  scene.add(sun);
  const sunCore = new THREE.Mesh(new THREE.CircleGeometry(16, 24), new THREE.MeshBasicMaterial({ color: '#fff3d0' }));
  sunCore.position.set(-120, 44, -300);
  sunCore.lookAt(0, 10, 0);
  scene.add(sunCore);

  /* ---------- lumière chaude et contrastée ---------- */
  const hemi = new THREE.HemisphereLight(0xffd2a6, 0x6b4a33, 0.95);
  const amb = new THREE.AmbientLight(0xffd9b8, 0.34);
  const dir = new THREE.DirectionalLight(0xffb877, 1.7);
  dir.position.set(-70, 34, -120);
  if (shadows) {
    dir.castShadow = true;
    const size = quality.level === 'high' ? 2048 : 1024;
    dir.shadow.mapSize.set(size, size);
    dir.shadow.camera.left = -70;
    dir.shadow.camera.right = 70;
    dir.shadow.camera.top = 70;
    dir.shadow.camera.bottom = -70;
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 260;
    dir.shadow.bias = -0.0012;
    dir.shadow.normalBias = 0.04;
    dir.shadow.camera.updateProjectionMatrix();
  }
  scene.add(hemi, amb, dir);

  /* ---------- sol de l'esplanade ---------- */
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(620, 620),
    new THREE.MeshStandardMaterial({ map: pavingTexture('grass'), roughness: 1 })
  );
  const grassTex = grass.material.map.clone();
  grassTex.needsUpdate = true;
  grassTex.repeat.set(90, 90);
  grass.material.map = grassTex;
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass);

  const plaza = new THREE.Mesh(new THREE.CircleGeometry(30, 56), new THREE.MeshStandardMaterial({ map: pavingTexture('plaza'), roughness: 0.88 }));
  const plazaTex = plaza.material.map.clone();
  plazaTex.needsUpdate = true;
  plazaTex.repeat.set(7, 7);
  plaza.material.map = plazaTex;
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.03;
  plaza.receiveShadow = true;
  scene.add(plaza);

  const fountain = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.8, 0.7, 28),
    new THREE.MeshStandardMaterial({ color: '#cbbfa6', roughness: 0.7 })
  );
  fountain.position.y = 0.35;
  fountain.castShadow = true;
  scene.add(fountain);
  const water = new THREE.Mesh(new THREE.CircleGeometry(4, 28), new THREE.MeshStandardMaterial({ color: '#6f9ab0', roughness: 0.2, metalness: 0.4 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.62;
  scene.add(water);

  /* ---------- tours, lieux et marqueurs ---------- */
  const colliders = [{ x: 0, z: 0, r: 4.8 }];
  const spots = [];

  EMPLOYERS.forEach((emp) => {
    const pos = TOWER_POS[emp.id] || [0, -34];
    const built = buildEmployerTower(emp);
    built.group.position.set(pos[0], 0, pos[1]);
    built.group.rotation.y = Math.atan2(-pos[0], -pos[1]);
    scene.add(built.group);
    colliders.push({ x: pos[0], z: pos[1], r: built.radius });

    const len = Math.hypot(pos[0], pos[1]) || 1;
    const mx = pos[0] - (pos[0] / len) * built.marker;
    const mz = pos[1] - (pos[1] / len) * built.marker;
    const marker = buildMarker(emp.name, emp.palette.accent);
    marker.group.position.set(mx, 0, mz);
    scene.add(marker.group);
    spots.push({
      id: emp.id,
      empId: emp.id,
      label: emp.name,
      kind: 'tower',
      x: mx,
      z: mz,
      action: 'employer',
      color: emp.palette.accent,
      marker,
      armed: true,
    });
  });

  EXTRAS.forEach((ex) => {
    const prop = buildProp(ex.kind);
    prop.group.position.set(ex.x, 0, ex.z);
    prop.group.rotation.y = Math.atan2(-ex.x, -ex.z);
    scene.add(prop.group);
    colliders.push({ x: ex.x, z: ex.z, r: prop.radius });
    const marker = buildMarker(ex.label, ex.color);
    const len = Math.hypot(ex.x, ex.z) || 1;
    const mx = ex.x - (ex.x / len) * (prop.radius + 2.6);
    const mz = ex.z - (ex.z / len) * (prop.radius + 2.6);
    marker.group.position.set(mx, 0, mz);
    scene.add(marker.group);
    spots.push({ id: ex.id, label: ex.label, kind: 'place', x: mx, z: mz, action: ex.action, color: ex.color, marker, armed: true });
  });

  const street = buildStreet({ quality });
  scene.add(street.group);

  /* ---------- joueur ---------- */
  const player = { x: 0, z: 12, rot: Math.PI };
  const me = createAvatar({ name: playerName(), level: level(), look: look(), isSelf: true });
  me.group.position.set(player.x, 0, player.z);
  me.group.rotation.y = player.rot;
  scene.add(me.group);
  if (shadows) me.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  const controls = createControls(canvas, {
    onInteract: () => {
      const near = nearestSpot();
      if (near) fire(near);
    },
  });
  const smallScreen = window.innerWidth < 760;
  controls.state.dist = smallScreen ? 13 : 15.5;
  controls.state.pitch = 0.52;

  const hud = document.getElementById('twHud');
  const prevHud = hud ? hud.style.display : null;
  if (hud) hud.style.display = 'none';
  window.__epDistrict = true;
  startCity();
  setMusicLevel(0.32);

  const overlay = createOverlay({
    title: `Quartier des affaires · ${cityLabel()}`,
    onMap: () => handlers.map && handlers.map(),
    onCareer: () => handlers.career && handlers.career(),
    onExit: () => leaveDistrict(),
  });
  overlay.root.appendChild(controls.joyEl);

  function cityLabel() {
    try {
      const s = (0, eval)('S');
      const map = { kinshasa: 'Kinshasa', abidjan: 'Abidjan', dakar: 'Dakar', nairobi: 'Nairobi', johannesburg: 'Johannesburg', casablanca: 'Casablanca' };
      return map[s && s.city] || 'Kinshasa';
    } catch (e) {
      return 'Kinshasa';
    }
  }

  const sheetOpen = () => {
    const s = document.getElementById('sheet');
    return !!(s && s.style.display === 'flex');
  };

  function nearestSpot() {
    let best = null;
    let bd = 3.6;
    spots.forEach((s) => {
      const d = Math.hypot(s.x - player.x, s.z - player.z);
      if (d < bd) {
        bd = d;
        best = s;
      }
    });
    return best;
  }

  function fire(spot) {
    if (!spot) return;
    uiClick();
    if (spot.action === 'employer' && handlers.employer) handlers.employer(spot.empId);
    else if (spot.action === 'trainings' && handlers.trainings) handlers.trainings();
    else if (spot.action === 'cafe' && handlers.cafe) handlers.cafe();
    else if (spot.action === 'map' && handlers.map) handlers.map();
  }

  function nextObjective() {
    const c = career();
    if (c && c.employer) return c.employer;
    return 'kiosk';
  }

  /* ---------- boucle ---------- */
  let raf = 0;
  let last = 0;
  let elapsed = 0;
  let mapTick = 0;
  let ducked = false;
  let disposed = false;

  function resolveCollisions() {
    const R = 40;
    const d = Math.hypot(player.x, player.z);
    if (d > R) {
      player.x = (player.x / d) * R;
      player.z = (player.z / d) * R;
    }
    colliders.forEach((c) => {
      const dx = player.x - c.x;
      const dz = player.z - c.z;
      const dist = Math.hypot(dx, dz);
      const min = c.r + 0.7;
      if (dist < min && dist > 0.001) {
        player.x = c.x + (dx / dist) * min;
        player.z = c.z + (dz / dist) * min;
      }
    });
  }

  const camGoal = new THREE.Vector3();
  const focus = new THREE.Vector3();
  function updateCamera(dt) {
    const st = controls.state;
    const cp = Math.cos(st.pitch);
    camGoal.set(
      player.x + Math.sin(st.yaw) * st.dist * cp,
      1.4 + Math.sin(st.pitch) * st.dist,
      player.z + Math.cos(st.yaw) * st.dist * cp
    );
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 9));
    focus.set(player.x, 1.25, player.z);
    camera.lookAt(focus);
  }

  function updatePlayer(dt) {
    const m = controls.move;
    if (m.active && !sheetOpen()) {
      const st = controls.state;
      const fwdX = -Math.sin(st.yaw);
      const fwdZ = -Math.cos(st.yaw);
      const rightX = Math.cos(st.yaw);
      const rightZ = -Math.sin(st.yaw);
      let dx = fwdX * -m.z + rightX * m.x;
      let dz = fwdZ * -m.z + rightZ * m.x;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      const speed = m.run ? 7.2 : 4.6;
      player.x += dx * speed * dt;
      player.z += dz * speed * dt;
      player.rot = lerpAngle(player.rot, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12));
      me.update(dt, true, m.run ? 1.5 : 1);
    } else {
      me.update(dt, false, 1);
    }
    resolveCollisions();
    me.group.position.set(player.x, 0, player.z);
    me.group.rotation.y = player.rot;
  }

  function updateSpots(t) {
    let near = null;
    spots.forEach((s) => {
      const d = Math.hypot(s.x - player.x, s.z - player.z);
      const pulse = 1 + Math.sin(t * 2.4) * 0.07;
      s.marker.ring.scale.setScalar(pulse);
      s.marker.disc.material.opacity = 0.13 + Math.sin(t * 2.4) * 0.05;
      s.marker.ring.material.opacity = d < 4 ? 0.95 : 0.7;
      if (d > 4.6) s.armed = true;
      if (d < 3.4 && s.armed && !sheetOpen()) {
        s.armed = false;
        fire(s);
      }
      if (d < 9 && (!near || d < near.d)) near = { spot: s, d };
    });
    overlay.setHint(near ? near.spot.label : '');
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function frame(t) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    elapsed += dt;
    const open = sheetOpen();
    if (open !== ducked) {
      ducked = open;
      setMusicLevel(open ? 0.1 : 0.32);
    }
    updatePlayer(dt);
    updateCamera(dt);
    updateSpots(elapsed);
    street.update(dt, elapsed);
    if (t - mapTick > 110) {
      mapTick = t;
      overlay.draw({ px: player.x, pz: player.z, rot: player.rot, spots, next: nextObjective(), t });
    }
    renderer.render(scene, camera);
  }

  // Première image : on cadre avant de lancer la boucle.
  camera.position.set(0, 9, 26);
  updateCamera(1);
  overlay.draw({ px: player.x, pz: player.z, rot: player.rot, spots, next: nextObjective(), t: 0 });
  raf = requestAnimationFrame(frame);
  toast('Esplanade du quartier · marche jusqu’aux tours');

  return {
    focus() {},
    teleport(id) {
      const spot = spots.find((s) => s.id === id || s.empId === id);
      if (!spot) return false;
      player.x = spot.x;
      player.z = spot.z + 0.4;
      player.rot = Math.PI;
      spot.armed = false;
      if (handlers.closeSheet) handlers.closeSheet();
      setTimeout(() => {
        if (!disposed) fire(spot);
      }, 340);
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      controls.dispose();
      overlay.dispose();
      stopCity();
      setMusicLevel(0.34);
      delete window.__epDistrict;
      if (hud) hud.style.display = prevHud || '';
      // Les textures et géométries partagées restent en cache pour la prochaine visite.
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      canvas.remove();
    },
  };
}