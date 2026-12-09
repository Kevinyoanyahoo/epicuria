import * as THREE from 'three';
import { detectQuality } from './quality.js';
import { ROOM, floorById, roomSlug, floorUnlocked, floorLockReason } from './config.js';
import { createEnvironment, FOG_DAY, FOG_NIGHT } from './environment.js';
import { buildShell } from './floorShell.js';
import { buildContent } from './floorContent.js';
import { createAvatar } from './avatar.js';
import { createControls } from './controls.js';
import { createElevator } from './elevator.js';
import { createLiftCabin } from './liftCabin.js';
import { createHud } from './ui.js';
import { createMenu } from './menu.js';
import { createNet } from './net.js';
import { buildNpcs } from './npcs.js';
import { ding } from './sound.js';
import { createRig, tierFor } from './lux.js';
import { startMusic, stopMusic, elevator as liftSound, levelUp } from './audio.js';
import { level, credits, playerName, city, look, toast, xp } from './game.js';
import { createStage } from './stage/stage.js';
import { preloadCharacters, MODEL_IDS, modelsFor } from './characters/gltf.js';
import { createRenderer, guardContext, showFatal } from './gpu.js';
import { openCity } from '../career/cityFeed.js';
import { missionBoard } from '../career/generated.js';
import { lookFrom } from './stage/look.js';
import { selectionAssets } from '@/tower/characters/options.js';
import { installFloorChat } from './floorChat.js';
import { career, track } from '../career/state.js';
import { cityName as cityLabelOf } from '../career/cities.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hexColor = (v, d) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);
const HAIRS = ['short', 'afro', 'long', 'bun', 'locks', 'bald', 'bob', 'braids', 'wrap', 'fade', 'ponytail'];
const TOPS = ['suit', 'blazer', 'shirt', 'turtleneck', 'dress', 'evening', 'blouse', 'boubou', 'polo', 'trench', 'vest', 'smoking'];
// Barbes du catalogue actuel ; les anciennes valeurs restent lisibles.
const FACIALS = ['none', 'moustache', 'bouc'];
const LEGACY_FACIAL = { stache: 'moustache', goatee: 'bouc', beard: 'bouc' };
const ACCS = ['glasses', 'tie', 'bowtie', 'scarf', 'watch', 'jewel', 'bag', 'earrings', 'necklace', 'casquette', 'casque'];
const oneOf = (arr, v, fb) => (arr.indexOf(v) >= 0 ? v : fb);
const idx = (v, n) => Math.max(0, Math.min(n - 1, Math.round(Number(v) || 0)));
const safeLook = (lk) => ({
  skin: hexColor(lk && lk.skin, '#c98c5c'),
  hair: hexColor(lk && lk.hair, '#1c1410'),
  outfit: hexColor(lk && lk.outfit, '#2a5bd7'),
  outfit2: hexColor(lk && lk.outfit2, '#efe7d6'),
  pants: hexColor(lk && lk.pants, '#2a3046'),
  skirt: !!(lk && lk.skirt),
  female: !!(lk && lk.female),
  model: oneOf(MODEL_IDS, lk && lk.model, 'suit'),
  hairShape: typeof (lk && lk.hairShape) === 'string' ? lk.hairShape : 'auto',
  faceSrc: oneOf(MODEL_IDS, lk && lk.faceSrc, 'auto'),
  style: oneOf(HAIRS, lk && lk.style, 'short'),
  top: oneOf(TOPS, lk && lk.top, 'suit'),
  shoes: idx(lk && lk.shoes, 5),
  face: idx(lk && lk.face, 3),
  eyes: idx(lk && lk.eyes, 3),
  brows: idx(lk && lk.brows, 3),
  facial: oneOf(FACIALS, LEGACY_FACIAL[lk && lk.facial] || (lk && lk.facial), 'none'),
  freckles: !!(lk && lk.freckles),
  accs: Array.isArray(lk && lk.accs) ? lk.accs.filter((a) => ACCS.indexOf(a) >= 0).slice(0, 6) : [],
  tag: typeof (lk && lk.tag) === 'string' ? lk.tag.slice(0, 2) : '',
});
function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export async function mountTower() {
  const quality = detectQuality();
  const player = { x: 0, z: 6.2, rot: Math.PI };
  const peers = new Map();
  // Tous les joueurs de la ville, y compris ceux qui sont dans un bâtiment où
  // l'on n'a pas accès : on les voit en ligne et on peut leur parler.
  const cityPeers = new Map();
  let firstPeers = true;
  const cityName = city();
  let current = 0;
  let currentRoom = roomSlug(cityName.id, 0);
  let shell = null;
  let content = null;
  let npcs = null;
  let colliders = [];
  let interactables = [];
  let near = null;
  let moving = false;
  let disposed = false;
  let suspended = false;
  let room = null;
  let uid = null;

  const hud = createHud({
    onMenu: () => menu.open(),
    onMission: () => startFloorMission(),
    onElevator: () => openLift(),
    onCity: () => openCity(),
    onTop: () => toggleTop(),
    onFull: () => toggleFull(),
    onExit: () => quitToHome(),
    onInteract: () => doInteract(),
    onEmote: (text) => emote(text),
  });
  hud.closeDoors();
  const canvas = hud.canvas;

  let renderer;
  let glFallback = false;
  try {
    const made = createRenderer(canvas, quality);
    renderer = made.renderer;
    glFallback = made.fallback;
  } catch (e) {
    hud.dispose();
    document.body.style.overflow = '';
    // Jamais d'écran noir : on explique ce qui bloque et on propose de réessayer.
    showFatal({
      title: 'La 3D n’a pas pu démarrer',
      text: 'Ton navigateur n’a pas ouvert l’affichage 3D. Ferme les autres onglets, vérifie que l’accélération graphique est active, puis réessaie.',
      action: 'Réessayer',
      onAction: () => window.location.reload(),
    });
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, glFallback ? 1 : quality.dpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.38;
  // Ombres réelles dès le profil « moyen », coupées sur les appareils les plus faibles.
  const shadows = quality.level !== 'low';
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Mémoire graphique libérée par le navigateur (fréquent sur téléphone) :
  // message clair et relance en qualité basse au lieu d'un écran noir.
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

  // Scènes de mission, de comité, d'appel d'offres et de bureau : rendues dans la même toile.
  const stage = createStage({ quality: quality.level, renderer });
  window.__twTower = true;
  // L'écran de chargement attend cette première image (voir entry.js).
  window.__epFirstFrame = false;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG_DAY.clone(), 75, quality.fogFar);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1600);

  // Lumière de fin d'après-midi, plafonniers chauds et ombres douces (voir lux.js).
  const rig = createRig(scene, quality, renderer);
  const sunLight = rig.sun;
  sunLight.castShadow = shadows;
  sunLight.shadow.mapSize.set(quality.level === 'high' ? 2048 : 1024, quality.level === 'high' ? 2048 : 1024);
  sunLight.shadow.camera.left = -26;
  sunLight.shadow.camera.right = 26;
  sunLight.shadow.camera.top = 24;
  sunLight.shadow.camera.bottom = -24;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 160;
  sunLight.shadow.bias = -0.0012;
  sunLight.shadow.normalBias = 0.03;
  sunLight.shadow.camera.updateProjectionMatrix();
  // Plafonniers et halos lumineux : gérés par le rig (lux.js).

  const env = createEnvironment(quality);
  scene.add(env.group);

  // Le jeu classique est mis en pause : plus de rendu 2D ni de présence concurrente.
  const sGame = document.getElementById('sGame');
  if (sGame) sGame.classList.remove('on');
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const controls = createControls(canvas, {
    // Le quartier des affaires a ses propres commandes : la tour ne répond plus.
    onInteract: () => { if (!stage.active && !window.__epDistrict) doInteract(); },
    onElevator: () => { if (!stage.active && !window.__epDistrict) openLift(); },
  });
  // Caméra plus éloignée et un peu plus haute : personnage entier et bonne partie de la pièce.
  controls.state.dist = 8.8;
  controls.state.pitch = 0.26;
  // La base tactile est unique et reste attachée à l’écran.
  canvas.tabIndex = 0;

  // Déplacement au clic ou au toucher : un appui bref sur le sol pose une cible.
  const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const pickRay = new THREE.Raycaster();
  const pickNdc = new THREE.Vector2();
  const pickHit = new THREE.Vector3();
  let moveTarget = null;
  let tap = null;
  const onTapDown = (e) => {
    tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const onTapUp = (e) => {
    if (!tap || tap.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - tap.x, e.clientY - tap.y);
    const quick = performance.now() - tap.t < 380;
    tap = null;
    if (moved > 8 || !quick || stage.active || sheetOpen()) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    pickNdc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pickNdc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    pickRay.setFromCamera(pickNdc, camera);
    if (pickRay.ray.intersectPlane(GROUND, pickHit)) {
      moveTarget = { x: pickHit.x, z: pickHit.z, until: performance.now() + 9000 };
    }
  };
  canvas.addEventListener('pointerdown', onTapDown);
  canvas.addEventListener('pointerup', onTapUp);

  // Seuls les modèles utiles au premier écran sont attendus, le reste du pack
  // arrive en arrière-plan : moins de mémoire au lancement sur téléphone.
  const startLook = look();
  const otherPool = modelsFor(!startLook.female);
  await preloadCharacters([...selectionAssets(startLook), otherPool[0]?.id].filter(Boolean));
  // Badge : Ambassadeur de sa ville, ou Boss international en visite.
  const myTag = () => {
    const s = window.S || null;
    if (s && s.visit && (!s.visit.until || s.visit.until > Date.now())) return '🌍';
    if (window.__epClubTag) return window.__epClubTag;
    return window.__epMeAmb ? '🏅' : '';
  };
  const myLook = () => Object.assign({}, look(), { tag: myTag() });
  let me = createAvatar({ name: playerName(), level: level(), look: myLook(), isSelf: true });
  scene.add(me.group);
  if (shadows) me.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // Changement de tenue depuis la garde-robe : l'avatar est reconstruit sur place.
  let dressRevision = 0;
  window.__epDress = async () => {
    const revision = ++dressRevision;
    await preloadCharacters(selectionAssets(myLook()));
    if (disposed || revision !== dressRevision) return;
    const px = me.group.position.x;
    const pz = me.group.position.z;
    const rot = me.group.rotation.y;
    scene.remove(me.group);
    me.dispose();
    me = createAvatar({ name: playerName(), level: level(), look: myLook(), isSelf: true });
    me.group.position.set(px, 0, pz);
    me.group.rotation.y = rot;
    scene.add(me.group);
    if (shadows) me.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  };

  // Titre d'Ambassadeur calculé par « Ma ville » : le badge se met à jour.
  window.__epRefreshTag = () => {
    if (typeof window.__epDress === 'function') window.__epDress();
  };

  // Flèche dorée du fil rouge : désigne l'endroit où aller dans la tour.
  const arrowGeo = new THREE.ConeGeometry(0.2, 0.55, 4);
  arrowGeo.rotateX(Math.PI / 2);
  const arrow = new THREE.Mesh(
    arrowGeo,
    new THREE.MeshStandardMaterial({ color: '#f9e6ba', emissive: '#b78d43', emissiveIntensity: 0.55, roughness: 0.45, metalness: 0.2 })
  );
  arrow.visible = false;
  scene.add(arrow);

  const lift = createElevator({ onGo: (id) => goTo(id) });
  // La cabine occupe l'écran pendant la montée (voir goTo et frame).
  const cabin = createLiftCabin();

  /* ---------- réglages ---------- */
  const QUALITY_STEPS = ['auto', 'low', 'medium', 'high'];
  const QUALITY_LABEL = { auto: 'Auto', low: 'Basse', medium: 'Moyenne', high: 'Haute' };
  let qualityPref = localStorage.getItem('epicuria.quality') || 'auto';
  function applyQuality() {
    const ratios = { auto: quality.dpr, low: 1.5, medium: 1.7, high: 2 };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratios[qualityPref] || quality.dpr));
    resize();
  }

  const menu = createMenu({
    qualityLabel: () =>
      qualityPref === 'auto' ? `Auto · ${QUALITY_LABEL[quality.level] || 'Moyenne'}` : QUALITY_LABEL[qualityPref] || 'Auto',
    cameraLabel: () => (controls.state.dist < 9 ? 'Proche' : 'Loin'),
    onQuality: () => {
      qualityPref = QUALITY_STEPS[(QUALITY_STEPS.indexOf(qualityPref) + 1) % QUALITY_STEPS.length];
      localStorage.setItem('epicuria.quality', qualityPref);
      applyQuality();
      toast(`Qualité graphique : ${QUALITY_LABEL[qualityPref]}`);
    },
    onCamera: () => {
      controls.state.dist = controls.state.dist < 9 ? 12.5 : 7.4;
      toast(controls.state.dist < 9 ? 'Caméra rapprochée' : 'Caméra éloignée');
    },
    onFull: () => toggleFull(),
  });
  window.__twLevel = () => level();
  // Joueurs de la ville présents (réseau social local : « Ma ville »).
  window.__epCityOnline = () => {
    const list = [{ uid, nm: playerName(), lv: level(), city: cityName.id, loc: myLoc(), me: true }];
    cityPeers.forEach((e) => {
      if (e && e.nm) list.push({ uid: e.uid, nm: e.nm, lv: e.lv || 1, city: e.ci || cityName.id, loc: e.loc || '' });
    });
    return list;
  };
  // Joueurs présents dans le quartier : rendus par la scène de l'esplanade.
  // Ceux d'une autre ville restent joignables par le chat, mais on ne les croise pas.
  window.__epCityPeers = () =>
    [...cityPeers.values()]
      .filter((e) => e.rm === 'district' && (!e.ci || e.ci === cityName.id))
      .map((e) => ({ uid: e.uid, nm: e.nm, lv: e.lv, lk: e.lk, x: e.x, z: e.z, rot: e.rot }));
  // Après une embauche : entrer directement dans le bureau du joueur (étage du poste).
  window.__epEnterOffice = (id) => goTo(Math.max(0, Math.min(18, Math.round(Number(id) || 0))), true);

  const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  /* ---------- scènes de mission : rendues en 3D par `stage` (voir frame) ---------- */

  /* ---------- étages ---------- */
  function buildFloor(id) {
    if (shell) scene.remove(shell.group);
    if (content) scene.remove(content.group);
    if (npcs) {
      scene.remove(npcs.group);
      npcs.dispose();
      npcs = null;
    }
    const floor = floorById(id);
    rig.setTier(tierFor(id));
    rig.clearGlows();
    rig.addGlow(scene, 0, ROOM.h - 0.45, 0, 8);
    rig.addGlow(scene, 9.5, ROOM.h - 0.45, -6, 6);
    rig.addGlow(scene, -9.5, ROOM.h - 0.45, 6, 6);
    shell = buildShell(quality);
    content = buildContent(floor, quality);
    // Les meubles de l'étage bloquent aussi les collègues qui marchent.
    colliders = shell.colliders.concat(content.colliders);
    npcs = buildNpcs(floor, { shadows, colliders, bounds: shell.bounds });
    scene.add(shell.group, content.group, npcs.group);
    if (shadows) {
      [shell.group, content.group].forEach((g) =>
        g.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = !(o.material && o.material.transparent);
          o.receiveShadow = true;
        })
      );
    }
    interactables = content.interactables.concat(npcs.talkables, [
      { x: 0, z: ROOM.core / 2 + 1.5, r: 2.7, label: 'Ascenseur · 22 étages', action: () => openLift() },
    ]);
    player.x = content.spawn.x;
    player.z = content.spawn.z;
    player.rot = content.spawn.rot;
    controls.state.yaw = 0;
    controls.state.pitch = 0.2;
    current = id;
    currentRoom = roomSlug(cityName.id, id);
    // Les scènes de mission reprennent la lumière de l'étage où elles se jouent.
    stage.setFloor(id);
    team.setRoom(currentRoom, `${floor.id === 0 ? 'RDC' : `Étage ${floor.short}`} · ${floor.label}`);
    const ceiling = shell.group.getObjectByName('ceiling');
    if (ceiling) ceiling.visible = !controls.state.topdown;
    me.group.position.set(player.x, 0, player.z);
    me.group.rotation.y = player.rot;
    peers.forEach((e) => {
      scene.remove(e.av.group);
      e.av.dispose();
    });
    peers.clear();
    hud.setStats({ floor, lv: level(), cr: credits(), room: currentRoom, xpPct: xp().pct });
    menu.setFloor(`${floor.id === 0 ? 'RDC' : 'Étage ' + floor.short} · ${floor.label}`);
  }

  const RIDE = 1200;

  async function goTo(id, force) {
    if (moving || id === current) return;
    const floor = floorById(id);
    if (!force && !floorUnlocked(floor, level())) {
      toast(floorLockReason(floor, level()));
      return;
    }
    moving = true;
    liftSound(false);
    hud.closeDoors();
    await wait(420);
    // On se voit dans la cabine pendant la montée, jamais sur un écran vide.
    cabin.enter({
      look: myLook(),
      name: playerName(),
      level: level(),
      from: current,
      to: floor.id,
      label: floor.label,
      rideMs: RIDE,
    });
    hud.openDoors();
    await wait(460);
    buildFloor(id);
    net.tick(true);
    await wait(RIDE);
    cabin.openDoors();
    await wait(560);
    hud.closeDoors();
    await wait(440);
    cabin.leave();
    hud.openDoors();
    liftSound(true);
    moving = false;
  }

  function openLift() {
    lift.open(current, level());
  }

  // Chaque étage lance directement la mission qui correspond au niveau du joueur,
  // en plus de l'accès par le menu.
  function startFloorMission() {
    if (stage.active || moving || window.__epDistrict) return;
    missionBoard(current > 0 ? current : 3);
  }

  function toggleTop() {
    controls.state.topdown = !controls.state.topdown;
    hud.setTop(controls.state.topdown);
    const ceiling = shell && shell.group.getObjectByName('ceiling');
    if (ceiling) ceiling.visible = !controls.state.topdown;
  }

  function toggleFull() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch (e) {}
  }

  // Là où je me trouve, en clair, pour que les autres sachent où je suis.
  function myLoc() {
    if (window.__epDistrict) return 'Quartier des affaires';
    const f = floorById(current);
    return f.id === 0 ? 'RDC · Hall d’accueil' : `Étage ${f.short} · ${f.label}`;
  }

  /* ---------- réseau (actor Room, un seul salon par ville) ---------- */
  function onPeers(list) {
    if (disposed) return;
    const now = performance.now();
    const present = new Set();
    const here = new Set();
    list.forEach((p) => {
      if (!p || p.isMe || !p.presence) return;
      const pr = p.presence;
      if (!pr.nm || typeof pr.tx !== 'number' || typeof pr.tz !== 'number') return;
      present.add(p.peer);
      const known = cityPeers.has(p.peer);
      cityPeers.set(p.peer, {
        peer: p.peer,
        uid: pr.uid || p.peer,
        nm: String(pr.nm).slice(0, 14),
        lv: Math.max(1, Math.round(pr.lv || 1)),
        lk: pr.lk || null,
        rm: pr.rm || '',
        loc: pr.loc || '',
        ci: pr.ci || '',
        x: pr.tx,
        z: pr.tz,
        rot: typeof pr.tr === 'number' ? pr.tr : 0,
        seen: now,
      });
      // Quelqu'un arrive : on le signale avec l'endroit où il se trouve. S'il est
      // dans une autre ville, on précise qu'on ne peut l'atteindre que par le chat.
      if (!known && !firstPeers) {
        const nm = String(pr.nm).slice(0, 14);
        if (pr.ci && pr.ci !== cityName.id) toast(`${nm} est en ligne à ${cityLabelOf(pr.ci)} · joignable par le chat`);
        else toast(`${nm} est en ligne · ${pr.loc || 'dans la ville'}`);
      }
      if (pr.rm !== currentRoom) return;
      here.add(p.peer);
      let e = peers.get(p.peer);
      if (!e) {
        const peerLook = safeLook(lookFrom(pr.lk));
        peerLook.tag = String(pr.tag || '').slice(0, 2);
        const av = createAvatar({ name: String(pr.nm).slice(0, 14), level: Math.max(1, Math.round(pr.lv || 1)), look: peerLook, isSelf: false });
        av.group.position.set(pr.tx, 0, pr.tz);
        scene.add(av.group);
        e = { av, tx: pr.tx, tz: pr.tz, trot: pr.tr || 0, x: pr.tx, z: pr.tz, rot: pr.tr || 0, seen: now, nm: String(pr.nm).slice(0, 14), lv: Math.max(1, Math.round(pr.lv || 1)), uid: pr.uid || null };
        peers.set(p.peer, e);
      }
      e.tx = pr.tx;
      e.tz = pr.tz;
      e.trot = typeof pr.tr === 'number' ? pr.tr : 0;
      e.seen = now;
    });
    peers.forEach((e, k) => {
      if (!here.has(k)) {
        scene.remove(e.av.group);
        e.av.dispose();
        peers.delete(k);
      }
    });
    cityPeers.forEach((e, k) => {
      if (!present.has(k)) cityPeers.delete(k);
    });
    firstPeers = false;
    team.setPresence(here.size + 1);
  }

  // Le chat est celui de la ville : on échange même depuis deux bâtiments
  // différents, et la bulle ne s'affiche que si le joueur est dans la pièce.
  function onChat(m) {
    if (disposed || !m) return;
    const peer = peers.get(m.peer);
    if (m.isMe) me.setBubble(m.text, playerName());
    else if (peer) peer.av.setBubble(m.text, '');
    // Un message venu d'une autre ville est signalé par le nom de la ville :
    // on ne peut y répondre que par le chat, sauf à voyager.
    const otherCity = !m.isMe && m.city && m.city !== cityName.id ? cityLabelOf(m.city) : '';
    const away = m.isMe ? '' : otherCity ? ` · ${otherCity}` : m.rm && m.rm !== currentRoom && m.loc ? ` · ${m.loc}` : '';
    team.pushPlayer(m.isMe ? 'Toi' : (m.name || 'Joueur') + away, m.text, m.isMe, m.ts);
  }

  try {
    const claude = window.claude;
    if (claude && typeof claude.use === 'function') {
      room = await claude.use('room');
      const user = await claude.use('user');
      if (user) uid = await user.id();
    }
  } catch (e) {
    room = null;
  }

  const net = createNet({
    self: () => {
      // Dans le quartier, la position est celle de l'esplanade.
      const d = window.__epDistrict && typeof window.__epDistrictPos === 'function' ? window.__epDistrictPos() : null;
      return {
        city: cityName.id,
        rm: window.__epDistrict ? 'district' : currentRoom,
        loc: myLoc(),
        nm: playerName(),
        lv: level(),
        lk: look(),
        uid,
        tag: myTag(),
        x: d ? d.x : player.x,
        z: d ? d.z : player.z,
        rot: d ? d.rot : player.rot,
        floor: current,
      };
    },
    onPeers,
    onChat,
    onStatus: (status) => team.setStatus(status),
  });

  /* ---------- chat d'étage : les collègues répondent, les joueurs écrivent ---------- */
  function teamContext() {
    const c = career() || {};
    const floor = floorById(current);
    return {
      city: cityName.name,
      track: (track() && track().name) || '',
      level: level(),
      employer: c.employer || '',
      poste: c.poste || '',
      floor: `${floor.id === 0 ? 'RDC' : `Étage ${floor.short}`} · ${floor.label}`,
      rel: c.rel || {},
      faults: Number(c.faults) || 0,
      trainings: (c.trainings || []).length,
      mission: stage.active ? window.__epMissionTitle || 'mission en cours' : '',
    };
  }

  // Installé avant le réseau : il ne parle au salon qu'au moment de l'envoi.
  let team = installFloorChat({
    getContext: teamContext,
    getUid: () => uid,
    inMission: () => stage.active,
    onSend: (text) => net.sendChat(text),
  });

  /* ---------- chat : on réutilise la barre de chat du jeu ---------- */
  const bar = document.getElementById('chatbar');
  const barParent = bar ? bar.parentNode : null;
  const barNext = bar ? bar.nextSibling : null;
  const chatInput = bar ? bar.querySelector('#chatIn') : null;
  const chatBtn = bar ? bar.querySelector('#cbSend') : null;
  const prevPlaceholder = chatInput ? chatInput.placeholder : '';
  const prevSendChat = window.sendChat;
  const prevOnclick = chatBtn ? chatBtn.onclick : null;

  function towerSend() {
    if (!chatInput) return;
    const text = chatInput.value.trim().slice(0, 120);
    if (!text) return;
    if (net.sendChat(text)) {
      chatInput.value = '';
      // Le champ rend le clavier : on se déplace de nouveau aux flèches.
      chatInput.blur();
    } else toast('Le chat est en connexion ou vient d’envoyer un message. Réessaie dans un instant.');
  }

  if (bar) {
    hud.chatHost.appendChild(bar);
    bar.style.display = 'flex';
    if (chatInput) chatInput.placeholder = 'Écris un message à l’étage…';
    window.sendChat = towerSend;
    if (chatBtn) chatBtn.onclick = towerSend;
  }

  const prevPresence = window.netSendPresence;
  window.netSendPresence = () => net.tick();

  /* ---------- collisions et caméra ---------- */
  // Écartement doux : deux personnages ne se traversent jamais.
  function pushOut(body, min) {
    const dx = player.x - body.x;
    const dz = player.z - body.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.0001 && d < min) {
      player.x = body.x + (dx / d) * min;
      player.z = body.z + (dz / d) * min;
    }
  }

  function resolveCollisions() {
    const r = 0.5;
    // PNJ de l'étage et autres joueurs : le joueur est repoussé, il ne les traverse pas.
    if (npcs && typeof npcs.bodies === 'function') {
      const bodies = npcs.bodies();
      for (let i = 0; i < bodies.length; i++) pushOut(bodies[i], 0.66);
    }
    peers.forEach((e) => pushOut(e, 0.72));
    const b = shell.bounds;
    player.x = Math.min(b.maxX - r, Math.max(b.minX + r, player.x));
    player.z = Math.min(b.maxZ - r, Math.max(b.minZ + r, player.z));
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const hw = c.w / 2 + r;
      const hd = c.d / 2 + r;
      const dx = player.x - c.x;
      const dz = player.z - c.z;
      if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
        const ox = hw - Math.abs(dx);
        const oz = hd - Math.abs(dz);
        if (ox < oz) player.x = c.x + Math.sign(dx || 1) * hw;
        else player.z = c.z + Math.sign(dz || 1) * hd;
      }
    }
  }

  function segBox(px, pz, cx, cz, box) {
    const dx = cx - px;
    const dz = cz - pz;
    let tmin = 0;
    let tmax = 1;
    const axes = [[px, dx, box.x - box.w / 2, box.x + box.w / 2], [pz, dz, box.z - box.d / 2, box.z + box.d / 2]];
    for (let i = 0; i < 2; i++) {
      const p = axes[i][0];
      const d = axes[i][1];
      const lo = axes[i][2];
      const hi = axes[i][3];
      if (Math.abs(d) < 1e-6) {
        if (p < lo || p > hi) return 0;
        continue;
      }
      let t1 = (lo - p) / d;
      let t2 = (hi - p) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return 0;
    }
    return tmin > 0 ? tmin : 0;
  }

  function clipCam(px, pz, cx, cz) {
    const b = shell.bounds;
    let t = 1;
    const dx = cx - px;
    const dz = cz - pz;
    if (dx > 1e-6 && cx > b.maxX) t = Math.min(t, (b.maxX - px) / dx);
    if (dx < -1e-6 && cx < b.minX) t = Math.min(t, (b.minX - px) / dx);
    if (dz > 1e-6 && cz > b.maxZ) t = Math.min(t, (b.maxZ - pz) / dz);
    if (dz < -1e-6 && cz < b.minZ) t = Math.min(t, (b.minZ - pz) / dz);
    const entry = segBox(px, pz, cx, cz, { x: 0, z: 0, w: ROOM.core + 1.1, d: ROOM.core + 1.1 });
    if (entry > 0 && entry < t) t = Math.max(0.12, entry - 0.04);
    t = Math.max(0.12, Math.min(1, t));
    return { x: px + dx * t, z: pz + dz * t };
  }

  const camGoal = new THREE.Vector3();
  const focus = new THREE.Vector3();
  function updateCamera(dt) {
    const st = controls.state;
    const px = player.x;
    const pz = player.z;
    if (st.topdown) {
      camGoal.set(px, 17, pz + 6.5);
      camera.position.lerp(camGoal, 1 - Math.exp(-dt * 7));
      focus.set(px, 0, pz);
      camera.lookAt(focus);
      return;
    }
    const cosP = Math.cos(st.pitch);
    const cx = px + Math.sin(st.yaw) * st.dist * cosP;
    const cz = pz + Math.cos(st.yaw) * st.dist * cosP;
    const cy = 1.15 + Math.sin(st.pitch) * st.dist + 0.55;
    const clipped = clipCam(px, pz, cx, cz);
    camGoal.set(clipped.x, Math.max(0.9, Math.min(ROOM.h - 0.25, cy)), clipped.z);
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 10));
    focus.set(px, 1.18, pz);
    camera.lookAt(focus);
  }

  function sheetOpen() {
    const s = document.getElementById('sheet');
    return !!(s && s.style.display === 'flex');
  }

  function updatePlayer(dt) {
    const m = controls.move;
    if (m.active && !sheetOpen()) {
      moveTarget = null;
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
      const speed = m.run ? 6.4 : 4.1;
      player.x += dx * speed * dt;
      player.z += dz * speed * dt;
      player.rot = lerpAngle(player.rot, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12));
      me.update(dt, true, m.run ? 1.5 : 1);
    } else if (moveTarget && !sheetOpen() && performance.now() < moveTarget.until) {
      const tx = moveTarget.x - player.x;
      const tz = moveTarget.z - player.z;
      const dist = Math.hypot(tx, tz);
      if (dist < 0.3) {
        moveTarget = null;
        me.update(dt, false, 1);
      } else {
        const step = Math.min(dist, 4.1 * dt);
        player.x += (tx / dist) * step;
        player.z += (tz / dist) * step;
        player.rot = lerpAngle(player.rot, Math.atan2(tx, tz), 1 - Math.exp(-dt * 12));
        me.update(dt, true, 1);
      }
    } else {
      me.update(dt, false, 1);
    }
    resolveCollisions();
    me.group.position.set(player.x, 0, player.z);
    me.group.rotation.y = player.rot;
  }

  function updatePeers(dt) {
    peers.forEach((e) => {
      const k = 1 - Math.exp(-dt * 9);
      e.x += (e.tx - e.x) * k;
      e.z += (e.tz - e.z) * k;
      e.rot = lerpAngle(e.rot, e.trot, k);
      const moving = Math.hypot(e.tx - e.x, e.tz - e.z) > 0.06;
      e.av.group.position.set(e.x, 0, e.z);
      e.av.group.rotation.y = e.rot;
      e.av.update(dt, moving, 1);
    });
  }

  function updateNear() {
    if (moving || sheetOpen()) {
      if (near) {
        near = null;
        hud.setHint(null);
      }
      return;
    }
    let best = Infinity;
    let found = null;
    for (let i = 0; i < interactables.length; i++) {
      const it = interactables[i];
      const d = Math.hypot(it.x - player.x, it.z - player.z);
      if (d < it.r && d < best) {
        best = d;
        found = it;
      }
    }
    if (found !== near) {
      near = found;
      hud.setHint(found ? found.label : null, isTouch);
    }
  }

  function doInteract() {
    if (!near || moving) return;
    near.action();
  }

  function emote(text) {
    const msg = String(text || '').slice(0, 40);
    if (!msg) return;
    me.setBubble(msg, playerName());
    net.sendChat(msg);
  }
  // Message envoyé depuis le réseau social de la ville.
  window.__epSay = (text) => {
    const msg = String(text || '').slice(0, 120);
    if (!msg) return;
    me.setBubble(msg, playerName());
    net.sendChat(msg);
  };

  /* ---------- boucle ---------- */
  const resize = () => {
    const w = hud.root.clientWidth || window.innerWidth;
    const h = hud.root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);

  let raf = 0;
  let last = 0;
  let lastStats = 0;
  let lastLevel = level();
  let wasStaging = false;

  function frame(t) {
    if (disposed || suspended) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    // Ascenseur : la cabine remplace la scène le temps de la course.
    if (cabin.active) {
      controls.setEnabled(false);
      cabin.render(renderer, dt);
      if (!window.__epFirstFrame) window.__epFirstFrame = true;
      return;
    }
    // Le quartier des affaires occupe l'écran : la tour se met en veille.
    const staging = !window.__epDistrict && stage.sync();
    // Entrée en mission : un collègue peut intervenir de lui-même, une seule fois.
    if (staging && !wasStaging && team) team.notifyMission();
    wasStaging = staging;
    controls.setEnabled(!window.__epDistrict && !staging);
    net.setActive(!staging);
    // Dans le quartier, on continue d'annoncer sa présence et de voir les autres.
    if (window.__epDistrict) {
      net.tick();
      return;
    }
    if (staging) {
      stage.update(dt);
      stage.render(renderer);
      return;
    }
    const sky = env.update(dt);
    rig.tick(sky);
    if (shell) {
      const glow = 0.55 + (1 - sky.light) * 0.45;
      shell.lampMat.color.setRGB(glow, glow * 0.92, glow * 0.74);
      shell.glassMat.opacity = 0.13 + sky.warm * 0.13;
    }
    scene.fog.color.copy(FOG_NIGHT).lerp(FOG_DAY, sky.light);
    if (!document.hidden) {
      updatePlayer(dt);
      updateCamera(dt);
      updatePeers(dt);
      if (npcs) npcs.update(dt, player.x, player.z);
      updateNear();
      const threadTarget = current === 0 && typeof window.__epArrow === 'function' ? window.__epArrow() : null;
      if (threadTarget) {
        const dx = threadTarget.x - player.x;
        const dz = threadTarget.z - player.z;
        const len = Math.hypot(dx, dz) || 1;
        arrow.visible = len > 1.8;
        arrow.position.set(player.x + (dx / len) * 1.3, 2.35 + Math.sin(t / 280) * 0.09, player.z + (dz / len) * 1.3);
        arrow.lookAt(threadTarget.x, 2.35, threadTarget.z);
      } else {
        arrow.visible = false;
      }
      net.tick();
      if (t - lastStats > 1000) {
        lastStats = t;
        hud.setStats({ floor: floorById(current), lv: level(), cr: credits(), room: currentRoom, xpPct: xp().pct });
        const lv = level();
        if (lv !== lastLevel) {
          lastLevel = lv;
          me.setLabel(playerName(), lv);
          levelUp();
        }
      }
      renderer.render(scene, camera);
      if (!window.__epFirstFrame) window.__epFirstFrame = true;
    }
  }

  /* ---------- démarrage ---------- */
  buildFloor(0);
  // Arrivée en hélicoptère : on se pose sur le toit de la tour de destination.
  if (window.__epArriveRoof) {
    buildFloor(21);
    hud.openDoors();
  }
  resize();
  updateCamera(0.6);
  startMusic();
  hud.hideLoading();
  raf = requestAnimationFrame(frame);
  ding(true);
  await wait(160);
  hud.openDoors();

  // Sortie vers l'accueil : la tour est suspendue, jamais détruite. La toile et
  // son contexte 3D restent vivants, donc revenir en partie ne reconstruit rien
  // (c'est la reconstruction qui laissait un écran noir au retour).
  function quitToHome() {
    if (disposed || suspended) return;
    suspended = true;
    cancelAnimationFrame(raf);
    if (document.fullscreenElement) {
      try {
        document.exitFullscreen();
      } catch (e) {}
    }
    stopMusic();
    // Détachée du document mais pas détruite : le contexte WebGL survit.
    hud.root.remove();
    window.__twPaused = true;
    document.body.style.overflow = prevOverflow;
    if (typeof window.show === 'function') window.show('#sTitle');
  }

  function resumeGame() {
    if (disposed || !suspended) return;
    suspended = false;
    window.__twPaused = false;
    document.body.appendChild(hud.root);
    document.body.style.overflow = 'hidden';
    resize();
    last = 0;
    startMusic();
    raf = requestAnimationFrame(frame);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    // Le quartier a son propre rendu : il se ferme avec la tour, sinon il garde
    // l'écran et l'écran noir revient au lancement suivant.
    import('../career/district/scene.js').then((m) => m.leaveDistrict()).catch(() => {});
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointerdown', onTapDown);
    canvas.removeEventListener('pointerup', onTapUp);
    if (document.fullscreenElement) {
      try {
        document.exitFullscreen();
      } catch (e) {}
    }
    unguard();
    const fatal = document.getElementById('epFatal');
    if (fatal) fatal.remove();
    if (prevSendChat) window.sendChat = prevSendChat;
    if (chatBtn) chatBtn.onclick = prevOnclick;
    if (chatInput) chatInput.placeholder = prevPlaceholder;
    if (bar && barParent) {
      bar.style.display = '';
      barParent.insertBefore(bar, barNext);
    }
    if (typeof prevPresence === 'function') window.netSendPresence = prevPresence;
    delete window.__twLevel;
    delete window.__epEnterOffice;
    delete window.__epDress;
    delete window.__epCityOnline;
    delete window.__epCityPeers;
    delete window.__epSay;
    stopMusic();
    controls.dispose();
    net.dispose();
    if (team) team.dispose();
    lift.dispose();
    cabin.dispose();
    peers.forEach((e) => {
      scene.remove(e.av.group);
      e.av.dispose();
    });
    peers.clear();
    me.dispose();
    if (shell) scene.remove(shell.group);
    if (content) scene.remove(content.group);
    if (npcs) {
      scene.remove(npcs.group);
      npcs.dispose();
    }
    stage.dispose();
    delete window.__twTower;
    delete window.__twPaused;
    window.__epFirstFrame = false;
    renderer.dispose();
    menu.dispose();
    hud.dispose();
    document.body.style.overflow = prevOverflow;
    // La tour est le jeu : on signale sa fermeture pour qu'elle puisse être rouverte.
    if (typeof window.__twOnDispose === 'function') window.__twOnDispose();
    // Refonte : « Quitter » ramène au menu d'accueil, jamais à la vue 2D.
    if (typeof window.show === 'function') window.show('#sTitle');
  }

  return { dispose, suspend: quitToHome, resume: resumeGame, isPaused: () => suspended };
}