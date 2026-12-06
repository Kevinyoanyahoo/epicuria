import * as THREE from 'three';
import { createAvatar } from '../../tower/avatar.js';
import { lookFrom } from '../../tower/stage/look.js';
import { createControls } from '../../tower/controls.js';
import { detectQuality } from '../../tower/quality.js';
import { loadAssets, surface, loadModel } from '../../tower/assets.js';
import { sunsetSky } from '../../tower/cityArt.js';
import { glowSprite } from '../../tower/lux.js';
import { buildEmployerTower, buildProp, buildMarker } from './towers.js';
import { buildStreet } from './street.js';
import { buildFountain } from './fountain.js';
import { buildFurniture } from './furniture.js';
import { createDistrictPeers } from './peers.js';
import { buildCityRing } from './cityring.js';
import { createRankBoard } from './rankboard.js';
import { openTowerEvent, eventState } from '../events.js';
import { createOverlay } from './overlay.js';
import { createPostFX } from './postfx.js';
import { playerName, level, look, toast } from '../../tower/game.js';
import { career } from '../state.js';
import { EMPLOYERS } from '../data.js';
import { city } from '../state.js';
import { cityInfo, cityEmployers } from '../cities.js';
import { openCity } from '../cityFeed.js';
import { startCity, stopCity, setMusicLevel, uiClick } from '../../tower/audio.js';
import { showLoading } from '../../landing/loading.js';
import { guardContext, showFatal } from '../../tower/gpu.js';
import { preloadCharacters, charactersReady, characterReady } from '../../tower/characters/gltf.js';
import { selectionAssets } from '@/tower/characters/options.js';
import { companyTower, openCompanyHall } from '../startup/index.js';
import { startup } from '../startup/company.js';
import { signTexture } from '../startup/logos.js';

// Le quartier des affaires joué à pied, en extérieur : caméra à l'épaule,
// textures PBR, soleil rasant, ombres longues, post-traitement.
const TOWER_POS = {
  'cabinet-intl': [0, -34],
  panafricain: [34, 0],
  scaleup: [0, 34],
  institution: [-34, 0],
};

const EXTRAS = [
  { id: 'kiosk', label: 'Offres d’emploi', kind: 'kiosk', x: 13, z: 15, action: 'jobs', color: '#e9c37a' },
  { id: 'formation', label: 'Centre de formation', kind: 'formation', x: -14, z: 15, action: 'trainings', color: '#a8e6c0' },
  { id: 'cafe', label: 'Café réseau', kind: 'cafe', x: 17, z: -15, action: 'cafe', color: '#ffb066' },
];

let active = null;
let lastHandlers = null;

export function districtActive() {
  return !!active;
}

export function enterDistrict(handlers) {
  if (active) {
    active.focus();
    return true;
  }
  lastHandlers = handlers || {};
  try {
    active = createDistrict(handlers || {});
    return true;
  } catch (e) {
    console.error('[quartier 3D]', e);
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

// Le quartier est reconstruit quand une entreprise vient d'ouvrir son siège.
export function rebuildDistrict() {
  if (!active || !lastHandlers) return false;
  const h = lastHandlers;
  leaveDistrict();
  return enterDistrict(h);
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
  // Ombres coupées sur les profils bas : c'est le premier poste de coût sur téléphone.
  const shadows = quality.level !== 'low';
  const level3d = quality.level;
  const cityId = city().id;

  const canvas = document.createElement('canvas');
  canvas.id = 'epDistCanvas';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:18;display:block;touch-action:none';
  document.body.appendChild(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: level3d !== 'low', powerPreference: 'high-performance' });
  } catch (e) {
    canvas.remove();
    throw e;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Math.max(1.6, quality.dpr)));
  // Mémoire graphique libérée par le navigateur : message clair plutôt qu'un écran noir.
  const unguard = guardContext(canvas, () => {
    try {
      localStorage.setItem('epicuria.quality', 'low');
    } catch (e) {}
    showFatal({
      title: 'Affichage 3D interrompu',
      text: 'Le navigateur a libéré la mémoire graphique. Recharge le jeu : la qualité basse sera appliquée pour cette partie.',
      action: 'Recharger le jeu',
      onAction: () => window.location.reload(),
    });
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = level3d === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  // Ambiance propre à la ville : brouillard, soleil et ciel.
  const ambience = cityInfo(cityId);
  scene.fog = new THREE.Fog(new THREE.Color(ambience.fog), 92, 470);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 1600);

  /* ---------- lumière : soleil bas, ombres longues ---------- */
  const hemi = new THREE.HemisphereLight(new THREE.Color(ambience.hemi).getHex(), 0x5a4636, 0.55);
  const amb = new THREE.AmbientLight(new THREE.Color(ambience.hemi).getHex(), 0.16);
  const dir = new THREE.DirectionalLight(new THREE.Color(ambience.sun).getHex(), 2.9);
  dir.castShadow = shadows;
  const shadowSize = level3d === 'high' ? 2048 : 1024;
  dir.shadow.mapSize.set(shadowSize, shadowSize);
  dir.shadow.camera.left = -36;
  dir.shadow.camera.right = 36;
  dir.shadow.camera.top = 36;
  dir.shadow.camera.bottom = -36;
  dir.shadow.camera.near = 1;
  dir.shadow.camera.far = 200;
  dir.shadow.bias = -0.0006;
  dir.shadow.normalBias = 0.028;
  dir.shadow.camera.updateProjectionMatrix();
  scene.add(dir, dir.target, hemi, amb);

  // Soleil bas : ombres longues et nettes sur les pavés.
  const sunDir = new THREE.Vector3(-0.62, 0.19, -0.74).normalize();
  const sunPos = sunDir.clone().multiplyScalar(260);

  /* ---------- joueur et commandes ---------- */
  const player = { x: 0, z: 12, rot: Math.PI };
  const glbAtStart = charactersReady();
  // Les pavés de l'esplanade sont posés à 3 cm : on marche dessus, pas dedans.
  const FOOT = 0.055;
  let me = createAvatar({ name: playerName(), level: level(), look: look(), isSelf: true });
  me.group.position.set(player.x, FOOT, player.z);
  me.group.rotation.y = player.rot;
  scene.add(me.group);
  me.group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  // Les autres joueurs présents dans le quartier.
  const districtPeers = createDistrictPeers(scene, FOOT);

  const controls = createControls(canvas, {
    minDist: 2.4,
    maxDist: 8,
    joyBottom: 148,
    onInteract: () => {
      const near = nearestSpot();
      if (near) fire(near);
    },
  });
  controls.state.dist = window.innerWidth < 760 ? 4.3 : 4.9;
  controls.state.pitch = 0.1;

  const hud = document.getElementById('twHud');
  const prevHud = hud ? hud.style.display : null;
  if (hud) hud.style.display = 'none';
  window.__epDistrict = true;
  // Position publiée aux autres joueurs de la ville (présence temps réel).
  window.__epDistrictPos = () => ({ x: player.x, z: player.z, rot: player.rot });
  startCity();
  setMusicLevel(0.32);

  const overlay = createOverlay({
    title: `Quartier des affaires · ${cityLabel()}`,
    onMap: () => handlers.map && handlers.map(),
    onCareer: () => handlers.career && handlers.career(),
    onCity: () => openCity(),
    onExit: () => leaveDistrict(),
  });
  // Commandes tactiles partagées avec la tour et les missions.

  function cityLabel() {
    try {
      return city().name;
    } catch (e) {
      return 'Kinshasa';
    }
  }

  const sheetOpen = () => {
    const s = document.getElementById('sheet');
    return !!(s && s.style.display === 'flex');
  };

  /* ---------- état du monde ---------- */
  const colliders = [{ x: 0, z: 0, r: 6.6 }];
  const spots = [];
  let street = null;
  let fountain = null;
  let postfx = null;
  let rankBoard = null;
  const towerTicks = [];
  let moveTarget = null;
  let disposed = false;
  let worldBuilt = false;

  function nearestSpot() {
    let best = null;
    let bd = 2.8;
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
    else if (spot.action === 'jobs' && handlers.jobs) handlers.jobs();
    else if (spot.action === 'company') {
      const co = startup();
      if (co) openCompanyHall(co);
      else if (handlers.company) handlers.company();
    } else if (spot.action === 'event') openTowerEvent();
  }

  function nextObjective() {
    const c = career();
    if (c && c.employer) return c.employer;
    return 'kiosk';
  }

  /* ---------- construction du monde (après chargement des assets) ---------- */
  function buildWorld(assets, models) {
    // Le HDRI de coucher de soleil est le ciel visible, l'éclairage d'ambiance
    // et la source des reflets sur le verre, l'eau et les carrosseries.
    if (assets.env) {
      assets.env.mapping = THREE.EquirectangularReflectionMapping;
      scene.background = assets.env;
      scene.backgroundBlurriness = 0;
      scene.backgroundIntensity = 0.88;
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        scene.environment = pmrem.fromEquirectangular(assets.env).texture;
        pmrem.dispose();
      } catch (e) {
        scene.environment = null;
      }
    } else {
      // Secours : dégradé peint, jamais un fond uni.
      const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(900, 32, 18),
        new THREE.MeshBasicMaterial({ map: sunsetSky(), side: THREE.BackSide, fog: false, depthWrite: false })
      );
      scene.add(skyDome);
    }
    const sunDisc = glowSprite('#fff0cc', 130, 0.16);
    sunDisc.position.copy(sunPos);
    scene.add(sunDisc);

    // Sol : herbe autour, pavés sur l'esplanade.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(640, 640), surface(assets, 'grass', { repeat: [110, 110], color: '#8fa06a', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const plaza = new THREE.Mesh(new THREE.CircleGeometry(30, 64), surface(assets, 'paving', { repeat: [18, 18], color: '#cfc6b8', roughness: 0.85 }));
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.03;
    plaza.receiveShadow = true;
    scene.add(plaza);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(29.4, 30.4, 64),
      surface(assets, 'concrete', { repeat: [40, 1], color: '#ded3bd', roughness: 0.8 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    ring.receiveShadow = true;
    scene.add(ring);

    // Fontaine 3D au centre (remplace le grand disque beige).
    fountain = buildFountain(assets);
    scene.add(fountain.group);

    // Mobilier urbain, bornes, touffes d'herbe.
    const furniture = buildFurniture(assets, quality);
    scene.add(furniture.group);

    // Les quatre tours, nommées pour la ville.
    cityEmployers(cityId).forEach((emp) => {
      const pos = TOWER_POS[emp.id] || [0, -34];
      const built = buildEmployerTower(emp, assets);
      built.group.position.set(pos[0], 0, pos[1]);
      built.group.rotation.y = Math.atan2(-pos[0], -pos[1]);
      scene.add(built.group);
      if (built.tick) towerTicks.push(built.tick);
      colliders.push({ x: pos[0], z: pos[1], r: built.radius });

      const len = Math.hypot(pos[0], pos[1]) || 1;
      const mx = pos[0] - (pos[0] / len) * built.marker;
      const mz = pos[1] - (pos[1] / len) * built.marker;
      const marker = buildMarker(emp.palette.accent);
      marker.group.position.set(mx, 0, mz);
      scene.add(marker.group);
      spots.push({ id: emp.id, empId: emp.id, label: emp.name, kind: 'tower', x: mx, z: mz, action: 'employer', color: emp.palette.accent, marker, armed: true });
    });

    // Kiosque, centre de formation, café réseau.
    EXTRAS.forEach((ex) => {
      const prop = buildProp(ex.kind, assets);
      prop.group.position.set(ex.x, 0, ex.z);
      prop.group.rotation.y = Math.atan2(-ex.x, -ex.z);
      scene.add(prop.group);
      colliders.push({ x: ex.x, z: ex.z, r: prop.radius });
      const len = Math.hypot(ex.x, ex.z) || 1;
      const mx = ex.x - (ex.x / len) * (prop.radius + 2.2);
      const mz = ex.z - (ex.z / len) * (prop.radius + 2.2);
      const marker = buildMarker(ex.color);
      marker.group.position.set(mx, 0, mz);
      scene.add(marker.group);
      spots.push({ id: ex.id, label: ex.label, kind: 'place', x: mx, z: mz, action: ex.action, color: ex.color, marker, armed: true });
    });

    // Siège de l'entreprise du joueur : tour de bureaux, enseigne et logo en façade.
    const mine = companyTower();
    if (mine) {
      const pos = [24, -24];
      const built = buildEmployerTower(
        { id: 'siege', name: mine.name, kind: 'Siège social', desc: '', palette: { accent: mine.color, wall: '#2a2438', floor: '#1a1526' } },
        assets
      );
      built.group.position.set(pos[0], 0, pos[1]);
      built.group.rotation.y = Math.atan2(-pos[0], -pos[1]);
      scene.add(built.group);
      if (built.tick) towerTicks.push(built.tick);
      colliders.push({ x: pos[0], z: pos[1], r: built.radius });
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(9, 2.25),
        new THREE.MeshBasicMaterial({ map: signTexture(mine.name, mine.logo, mine.color), transparent: true })
      );
      sign.position.set(0, 13, 8.32);
      built.group.add(sign);
      const len = Math.hypot(pos[0], pos[1]) || 1;
      const mx = pos[0] - (pos[0] / len) * built.marker;
      const mz = pos[1] - (pos[1] / len) * built.marker;
      const marker = buildMarker(mine.color);
      marker.group.position.set(mx, 0, mz);
      scene.add(marker.group);
      spots.push({ id: 'siege', label: mine.name, kind: 'tower', x: mx, z: mz, action: 'company', color: mine.color, marker, armed: true });
    }

    street = buildStreet({ quality, assets, models });
    scene.add(street.group);

    // La ville autour de l'esplanade : boulevard circulaire, pâtés d'immeubles.
    const city = buildCityRing({ quality, assets });
    scene.add(city.group);

    // Classement des employeurs de la ville et borne de l'événement du jour.
    rankBoard = createRankBoard();
    rankBoard.group.position.set(12.5, 0, -12);
    rankBoard.group.rotation.y = Math.atan2(-12.5, 24);
    scene.add(rankBoard.group);
    colliders.push({ x: 12.5, z: -12, r: 2.4 });
    const evMarker = buildMarker('#ff9a3c');
    evMarker.group.position.set(12.5, 0, -8.6);
    scene.add(evMarker.group);
    spots.push({ id: 'event', label: 'Événement de la tour', kind: 'place', x: 12.5, z: -8.6, action: 'event', color: '#ff9a3c', marker: evMarker, armed: true });
    eventState()
      .then((st) => {
        if (rankBoard) rankBoard.set(st, cityLabel());
      })
      .catch(() => {});

    postfx = createPostFX({ renderer, scene, camera, quality });
    worldBuilt = true;
  }

  /* ---------- caméra à l'épaule ---------- */
  function clipCamera(px, pz, cx, cz) {
    let t = 1;
    const dx = cx - px;
    const dz = cz - pz;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const r = c.r + 0.5;
      const fx = px - c.x;
      const fz = pz - c.z;
      const a = dx * dx + dz * dz;
      if (a < 1e-6) continue;
      const b = 2 * (fx * dx + fz * dz);
      const cc = fx * fx + fz * fz - r * r;
      const disc = b * b - 4 * a * cc;
      if (disc <= 0) continue;
      const sq = Math.sqrt(disc);
      const t1 = (-b - sq) / (2 * a);
      if (t1 > 0 && t1 < t) t = t1;
    }
    const rr = Math.hypot(cx, cz);
    if (rr > 60) t = Math.min(t, (60 - Math.hypot(px, pz)) / Math.max(0.001, rr - Math.hypot(px, pz)));
    return Math.max(0.22, Math.min(1, t));
  }

  const camGoal = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  function updateCamera(dt) {
    const st = controls.state;
    const cosP = Math.cos(st.pitch);
    // Décalage à l'épaule : le joueur reste légèrement à gauche du cadre.
    const shoulderX = Math.cos(st.yaw) * 0.45;
    const shoulderZ = -Math.sin(st.yaw) * 0.45;
    const cx = player.x + shoulderX + Math.sin(st.yaw) * st.dist * cosP;
    const cz = player.z + shoulderZ + Math.cos(st.yaw) * st.dist * cosP;
    const cy = 1.5 + Math.sin(st.pitch) * st.dist;
    const t = clipCamera(player.x, player.z, cx, cz);
    camGoal.set(player.x + (cx - player.x) * t, Math.max(0.75, cy), player.z + (cz - player.z) * t);
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 11));
    const rightX = Math.cos(st.yaw);
    const rightZ = -Math.sin(st.yaw);
    lookAt.set(player.x + rightX * 0.4, 1.5, player.z + rightZ * 0.4);
    tmp.copy(lookAt).sub(camera.position).normalize();
    lookAt.addScaledVector(tmp, 6);
    camera.lookAt(lookAt);
  }

  /* ---------- déplacement ---------- */
  const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();

  function moveTo(cx, cy) {
    if (!worldBuilt || sheetOpen()) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ndc.x = ((cx - r.left) / r.width) * 2 - 1;
    ndc.y = -((cy - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(GROUND, hit)) {
      const d = Math.hypot(hit.x, hit.z);
      if (d < 44) moveTarget = { x: hit.x, z: hit.z };
    }
  }

  let tap = null;
  const onDown = (e) => {
    if (e.target && e.target.closest && e.target.closest('#epDistHud,#sheet,#twStageAct')) return;
    tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType === 'touch' };
  };
  const onUp = (e) => {
    if (!tap || tap.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - tap.x, e.clientY - tap.y);
    const quick = performance.now() - tap.t < 420;
    const leftSide = e.clientX < window.innerWidth * 0.45;
    const isTap = moved < 9 && quick && (!tap.touch || !leftSide);
    tap = null;
    if (isTap) moveTo(e.clientX, e.clientY);
  };
  canvas.addEventListener('pointerdown', onDown, true);
  canvas.addEventListener('pointerup', onUp, true);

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
      const min = c.r + 0.6;
      if (dist < min && dist > 0.001) {
        player.x = c.x + (dx / dist) * min;
        player.z = c.z + (dz / dist) * min;
      }
    });
  }

  let appearanceKey = JSON.stringify(look());
  function updatePlayer(dt) {
    const selected = look();
    const key = JSON.stringify(selected);
    if (key !== appearanceKey) {
      appearanceKey = key;
      const assets = selectionAssets(selected);
      preloadCharacters(assets).then(() => {
        if (disposed || key !== appearanceKey || !assets.every(characterReady)) return;
        const previous = me;
        me = createAvatar({ name: playerName(), level: level(), look: selected, isSelf: true });
        me.group.position.copy(previous.group.position);
        me.group.rotation.copy(previous.group.rotation);
        scene.remove(previous.group);
        previous.dispose();
        scene.add(me.group);
      });
    }
    const m = controls.move;
    let dx = 0;
    let dz = 0;
    let running = false;
    if (m.active && !sheetOpen()) {
      moveTarget = null;
      const st = controls.state;
      const fwdX = -Math.sin(st.yaw);
      const fwdZ = -Math.cos(st.yaw);
      const rightX = Math.cos(st.yaw);
      const rightZ = -Math.sin(st.yaw);
      dx = fwdX * -m.z + rightX * m.x;
      dz = fwdZ * -m.z + rightZ * m.x;
      running = m.run;
    } else if (moveTarget && !sheetOpen()) {
      const tx = moveTarget.x - player.x;
      const tz = moveTarget.z - player.z;
      const d = Math.hypot(tx, tz);
      if (d < 0.4) moveTarget = null;
      else {
        dx = tx / d;
        dz = tz / d;
      }
    }
    const len = Math.hypot(dx, dz);
    if (len > 0.01) {
      dx /= len;
      dz /= len;
      const speed = running ? 6.4 : 3.6;
      player.x += dx * speed * dt;
      player.z += dz * speed * dt;
      player.rot = lerpAngle(player.rot, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12));
      me.update(dt, true, running ? 1.5 : 1);
    } else {
      me.update(dt, false, 1);
    }
    resolveCollisions();
    me.group.position.set(player.x, FOOT, player.z);
    me.group.rotation.y = player.rot;
  }

  /* ---------- marqueurs, enseigne de proximité ---------- */
  function updateSpots(t) {
    let near = null;
    spots.forEach((s) => {
      const d = Math.hypot(s.x - player.x, s.z - player.z);
      const pulse = 1 + Math.sin(t * 2.2) * 0.08;
      s.marker.ring.scale.setScalar(pulse);
      s.marker.disc.material.opacity = 0.1 + Math.sin(t * 2.2) * 0.04;
      s.marker.ring.material.opacity = d < 5 ? 0.95 : 0.7;
      if (s.marker.halo) s.marker.halo.material.opacity = 0.2 + Math.sin(t * 2.2) * 0.08;
      if (d > 3.6) s.armed = true;
      if (d < 2.6 && s.armed && !sheetOpen()) {
        s.armed = false;
        fire(s);
      }
      if (d < 11 && (!near || d < near.d)) near = { spot: s, d };
    });
    overlay.setHint(near ? near.spot.label : '');
  }

  /* ---------- boucle ---------- */
  let raf = 0;
  let last = 0;
  let elapsed = 0;
  let mapTick = 0;
  let boardTick = 0;
  let ducked = false;
  let drawn = false;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    if (postfx) postfx.setSize(w, h);
  }
  window.addEventListener('resize', resize);
  resize();

  function frame(t) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    elapsed += dt;
    if (!worldBuilt) return;
    const open = sheetOpen();
    if (open !== ducked) {
      ducked = open;
      setMusicLevel(open ? 0.1 : 0.32);
    }
    updatePlayer(dt);
    updateCamera(dt);
    districtPeers.sync();
    districtPeers.update(dt);

    // Ombres longues recalculées autour du joueur.
    dir.target.position.set(player.x, 0, player.z);
    dir.position.set(player.x + sunDir.x * 90, sunDir.y * 90, player.z + sunDir.z * 90);
    dir.target.updateMatrixWorld();

    updateSpots(elapsed);
    if (fountain) fountain.update(dt, elapsed);
    if (street) street.update(dt, elapsed);
    for (let i = 0; i < towerTicks.length; i++) towerTicks[i](dt, elapsed);
    if (t - boardTick > 45000) {
      boardTick = t;
      eventState()
        .then((st) => {
          if (rankBoard) rankBoard.set(st, cityLabel());
        })
        .catch(() => {});
    }
    if (t - mapTick > 110) {
      mapTick = t;
      overlay.draw({ px: player.x, pz: player.z, rot: player.rot, spots, next: nextObjective(), t });
    }
    if (postfx) postfx.render();
    else renderer.render(scene, camera);
    // L'écran de chargement se retire sur la première image du quartier.
    if (!drawn) {
      drawn = true;
      loader.set(100);
      loader.finish();
      toast('Esplanade du quartier · marche jusqu’aux tours');
    }
  }

  /* ---------- chargement des ressources ---------- */
  const loader = showLoading();
  loader.set(6);
  loadAssets(quality, (p) => loader.set(6 + p * 86))
    .then(async (assets) => {
      if (disposed) return;
      // Modèles GLB optionnels (voir public/assets/models/README.md).
      const models = {};
      try {
        const [palm, mango] = await Promise.all([loadModel('palm'), loadModel('mango')]);
        if (palm && palm.scene) models.palm = palm.scene;
        if (mango && mango.scene) models.mango = mango.scene;
      } catch (e) {}
      if (disposed) return;
      // Seuls les modèles du joueur sont attendus : le reste du pack arrive en
      // arrière-plan, pour ne pas retarder l'ouverture du quartier.
      await preloadCharacters(selectionAssets(look()));
      if (disposed) return;
      // Le joueur a été créé avant l'arrivée des modèles : on le reconstruit
      // pour que son apparence soit identique à celle de la tour.
      if (!glbAtStart || !selectionAssets(look()).every(characterReady)) {
        const px = me.group.position.x;
        const pz = me.group.position.z;
        const rot = me.group.rotation.y;
        scene.remove(me.group);
        me.dispose();
        me = createAvatar({ name: playerName(), level: level(), look: look(), isSelf: true });
        me.group.position.set(px, FOOT, pz);
        me.group.rotation.y = rot;
        me.group.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        scene.add(me.group);
      }
      loader.note('Construction du quartier…');
      buildWorld(assets, models);
      resize();
      camera.position.set(0, 1.9, 15.6);
      updateCamera(1);
      overlay.draw({ px: player.x, pz: player.z, rot: player.rot, spots, next: nextObjective(), t: 0 });
      raf = requestAnimationFrame(frame);
    })
    .catch((e) => {
      console.error('[quartier 3D] ressources', e);
      try {
        loader.fail();
      } catch (err) {}
      leaveDistrict();
      if (handlers.map) handlers.map();
    });

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointerdown', onDown, true);
    canvas.removeEventListener('pointerup', onUp, true);
    unguard();
    controls.dispose();
    overlay.dispose();
    if (postfx) postfx.dispose();
    if (rankBoard) rankBoard.dispose();
    stopCity();
    setMusicLevel(0.34);
    districtPeers.dispose();
    delete window.__epDistrictPos;
    delete window.__epDistrict;
    if (hud) hud.style.display = prevHud || '';
    // Les textures PBR restent en cache pour la prochaine visite.
    renderer.dispose();
    if (renderer.forceContextLoss) renderer.forceContextLoss();
    canvas.remove();
  }

  return {
    focus() {},
    teleport(id) {
      const spot = spots.find((s) => s.id === id || s.empId === id);
      if (!spot) return false;
      player.x = spot.x;
      player.z = spot.z + 0.4;
      player.rot = Math.PI;
      moveTarget = null;
      spot.armed = false;
      if (handlers.closeSheet) handlers.closeSheet();
      setTimeout(() => {
        if (!disposed) fire(spot);
      }, 340);
      return true;
    },
    dispose,
  };
}