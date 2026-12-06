import * as THREE from 'three';
import { buildRoom, floorKindOf } from './room3d.js';
import { ROOM } from '../config.js';
import { createEnvironment, FOG_DAY, FOG_NIGHT } from '../environment.js';
import { preset } from '../quality.js';
import { tierFor, envMap } from '../lux.js';
import { createAvatar } from '../avatar.js';
import { lookFrom } from './look.js';
import { canvas2d, toTexture } from '../textures.js';
import { T } from './props3d.js';
import { playerName, level, look as playerLook, toast } from '../game.js';
import createRoomCamera from '@/tower/stage/roomCamera.js';
import { validate, uiClick } from '../audio.js';
import { createStageInput } from './input.js';

// Scènes 3D des salles de mission, de comité, d'appel d'offres et de bureau.
// La salle est construite depuis la description du jeu classique (G.R) ; toute la
// logique de jeu (missions, décisions, jauges, comités) reste celle du jeu existant.
const readG = () => {
  try {
    return (0, eval)('G');
  } catch (e) {
    return null;
  }
};
const readDlg = () => {
  try {
    return (0, eval)('dlg');
  } catch (e) {
    return null;
  }
};
const readBusy = () => {
  try {
    return !!(0, eval)('busy');
  } catch (e) {
    return false;
  }
};
const setBusy = (v) => {
  try {
    (0, eval)(`busy=${v ? 'true' : 'false'}`);
  } catch (e) {}
};

// `allDone` est déclaré avec `const` : il n'est pas sur window, on le lit dans la portée du jeu.
const callAllDone = () => {
  try {
    const fn = (0, eval)('allDone');
    return typeof fn === 'function' ? !!fn() : false;
  } catch (e) {
    return false;
  }
};

// Entrée directe dans le comité : on ne dépend ni du chemin 2D ni de la distance.
function doorDirect(g, w) {
  if (!g || !w || w.to !== 'comite') return false;
  if (g.running === false) return false;
  if (!callAllDone()) return false;
  const fn = window.startDuel;
  if (typeof fn !== 'function') return false;
  try {
    fn();
    return true;
  } catch (e) {
    console.error('[scène 3D] comité', e);
    return false;
  }
}

const markerCache = new Map();
function markerTexture(glyph, col) {
  if (markerCache.has(glyph)) return markerCache.get(glyph);
  const [c, g] = canvas2d(96, 96);
  g.fillStyle = col;
  g.strokeStyle = 'rgba(12,8,20,.92)';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(48, 42, 32, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(34, 68);
  g.lineTo(62, 68);
  g.lineTo(48, 92);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#151022';
  g.font = '700 50px Outfit, Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(glyph, 48, 44);
  const t = toTexture(c);
  markerCache.set(glyph, t);
  return t;
}

const CSS = `
#twStageAct{position:fixed;right:22px;bottom:calc(26px + env(safe-area-inset-bottom));z-index:42;display:none;font-family:var(--ep-font,'Outfit',sans-serif)}
#twStageAct.on{display:block;animation:twActIn .18s ease}
@keyframes twActIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
#twStageAct button{display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:16px;cursor:pointer;
  border:1px solid rgba(233,195,122,.55);background:linear-gradient(180deg,rgba(41,31,58,.97),rgba(22,16,34,.97));
  color:#f7f2e6;box-shadow:0 14px 34px rgba(0,0,0,.5);font-family:inherit}
#twStageAct b{font-size:15px;font-weight:700;letter-spacing:.02em}
#twStageAct span{font-size:12.5px;color:#c9bcd9;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#twStageAct em{font-style:normal;font-size:11px;font-weight:800;color:#1b1226;background:linear-gradient(180deg,#f9e6ba,#e9c37a);border-radius:7px;padding:2px 7px}
#twStageAct.ask button{border-color:rgba(255,201,40,.8);animation:twAsk 1.6s ease-in-out infinite}
@keyframes twAsk{50%{box-shadow:0 0 0 3px rgba(255,201,40,.22),0 14px 34px rgba(0,0,0,.5)}}
#twStageTuto{position:fixed;inset:0;z-index:44;display:none;align-items:center;justify-content:center;background:rgba(8,5,15,.72);padding:18px;font-family:var(--ep-font,'Outfit',sans-serif)}
#twStageTuto.on{display:flex}
#twStageTuto .bx{width:min(430px,100%);border-radius:18px;padding:20px 20px 16px;color:#f4efe4;
  background:linear-gradient(180deg,rgba(41,31,58,.99),rgba(18,13,29,.99));border:1px solid rgba(233,195,122,.3);box-shadow:0 26px 70px rgba(0,0,0,.6)}
#twStageTuto h3{margin:0 0 10px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#e9c37a}
#twStageTuto p{margin:0 0 12px;font-size:14.5px;line-height:1.5;color:#ded5ea}
#twStageTuto kbd{font-family:inherit;font-size:12px;font-weight:800;background:rgba(233,195,122,.16);border:1px solid rgba(233,195,122,.4);
  color:#f9e6ba;border-radius:6px;padding:1px 6px;margin:0 1px}
#twStageTuto button{width:100%;margin-top:6px;padding:12px;border-radius:13px;border:0;cursor:pointer;font-family:inherit;font-weight:800;
  background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226}
@media (max-width:760px){#twStageAct{right:12px;bottom:calc(150px + env(safe-area-inset-bottom))}#twStageAct button{padding:14px 16px}}
`;

export function createStage({ quality = 'medium', renderer = null } = {}) {
  const shadows = quality !== 'low';
  if (!document.getElementById('twStageCss')) {
    const s = document.createElement('style');
    s.id = 'twStageCss';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1226');
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1600);

  // Même ville, même ciel et même lumière que la tour : les missions, le comité
  // et les appels d'offres se déroulent dans le même monde, derrière les baies.
  const qp = preset(quality);
  const env = createEnvironment(qp);
  scene.add(env.group);
  scene.fog = new THREE.Fog(FOG_DAY.clone(), 75, qp.fogFar);
  // Mêmes reflets que dans la tour (marbre, laiton, tissus).
  if (renderer) {
    const reflections = envMap(renderer);
    if (reflections) scene.environment = reflections;
  }

  let tier = tierFor(0);
  let floorId = 0;

  const hemi = new THREE.HemisphereLight(0xffd2a6, 0x8a7154, 1.05);
  const amb = new THREE.AmbientLight(0xffe7cc, 1.0);
  const sun = new THREE.DirectionalLight(0xffd3a4, 1.45);
  sun.position.set(24, 26, 34);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
  sun.shadow.camera.left = -26;
  sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 160;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 3;
  sun.shadow.camera.updateProjectionMatrix();
  const lamps = [0, 1, 2].map(() => {
    const l = new THREE.PointLight(0xffdcaa, 0.95, 60, 2);
    scene.add(l);
    return l;
  });
  scene.add(hemi, amb, sun);

  // Interaction : bouton « Parler » et tutoriel des contrôles.
  const act = document.createElement('div');
  act.id = 'twStageAct';
  act.innerHTML = '<button type="button"><b>Parler</b><span></span><em>E</em></button>';
  document.body.appendChild(act);
  const actBtn = act.firstElementChild;
  const actLabel = actBtn.querySelector('b');
  const actWho = actBtn.querySelector('span');
  actBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    activate(target);
  });

  const tuto = document.createElement('div');
  tuto.id = 'twStageTuto';
  tuto.innerHTML = `<div class="bx"><h3>Se déplacer dans la salle</h3>
    <p><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> ou <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> pour marcher, <kbd>Maj</kbd> pour courir.<br>
    Glisse la souris pour tourner la caméra, molette pour zoomer.<br>
    Approche-toi d'une personne marquée <b style="color:#ffc928">!</b> puis <kbd>E</kbd> pour lui parler.</p>
    <p style="font-size:13px;color:#a89ab8">Sur téléphone : joystick en bas à gauche, glisse à droite pour la caméra, pince pour zoomer, bouton « Parler » en bas à droite.</p>
    <button type="button" id="twStageTutoOk">Compris</button></div>`;
  document.body.appendChild(tuto);
  const tutoOk = tuto.querySelector('#twStageTutoOk');
  const tutoClose = () => {
    tuto.classList.remove('on');
    try {
      localStorage.setItem('epicuria.ctrl3d', '1');
    } catch (e) {}
  };
  tutoOk.addEventListener('click', tutoClose);

  const ray = new THREE.Raycaster();
  const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const focus = new THREE.Vector3();
  const focusGoal = new THREE.Vector3();
  const camGoal = new THREE.Vector3();
  const size = new THREE.Vector2();
  const avs = new Map();
  const mOn = markerTexture('!', '#ffc928');
  const mDone = markerTexture('✓', '#7dffa8');
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });

  let room = null;
  let roomRef = null;
  let roomSig = '';
  let floorMesh = null;
  let canvas = null;
  let on = false;
  let savedRender = null;
  let cur = null;
  let lastLog = -1;
  let target = null;
  let walking = false;
  let lastMove = { x: 0, z: 0 };
  let spots = [];

  const inp = createStageInput({ onInteract: () => activate(target) });

  const sheetOpen = () => {
    const s = document.getElementById('sheet');
    return !!(s && s.style.display === 'flex');
  };
  const introOpen = () => {
    const i = document.getElementById('intro');
    return !!(i && i.style.display === 'flex');
  };
  const dialogOpen = () => {
    const d = readDlg();
    return !!(d && d.active);
  };

  function want() {
    const s = document.getElementById('sGame');
    if (!s || !s.classList.contains('on')) return false;
    const g = readG();
    if (!g || !g.R) return false;
    if (g.mode === 'plaza' && (g.rid === 'hall' || !g.rid)) return false;
    return true;
  }

  function clearRoom() {
    avs.forEach((a) => {
      scene.remove(a.av.group);
      a.av.dispose();
    });
    avs.clear();
    if (room) {
      scene.remove(room.group);
      room.dispose();
    }
    room = null;
    roomRef = null;
    roomSig = '';
    floorMesh = null;
    lastLog = -1;
    target = null;
  }

  function enter() {
    inp.setEnabled(true);
    const s = document.getElementById('sGame');
    if (s) s.classList.add('stage3d');
    const hud = document.getElementById('twHud');
    if (hud) hud.style.display = 'none';
    canvas = document.getElementById('twCanvas');
    savedRender = window.render;
    window.render = () => {};
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('pointerup', onUp, true);
    document.addEventListener('pointercancel', onUp, true);
    inp.state.yaw = 0;
    // Même inclinaison que le hall et les étages.
    inp.state.pitch = 0.2;
    // Même cadrage que la tour : le personnage est suivi de la même distance.
    inp.state.dist = 8.8;
    let seen = false;
    try {
      seen = localStorage.getItem('epicuria.ctrl3d') === '1';
    } catch (e) {}
    if (!seen) tuto.classList.add('on');
  }

  function leave() {
    inp.setEnabled(false);
    const s = document.getElementById('sGame');
    if (s) s.classList.remove('stage3d');
    const hud = document.getElementById('twHud');
    if (hud) hud.style.display = '';
    canvas = null;
    if (savedRender) window.render = savedRender;
    savedRender = null;
    document.removeEventListener('pointerdown', onDown, true);
    document.removeEventListener('pointerup', onUp, true);
    document.removeEventListener('pointercancel', onUp, true);
    act.classList.remove('on');
    tuto.classList.remove('on');
    clearRoom();
    cur = null;
  }

  const furniSig = (R) => (R.furni || []).map((f) => `${f.t}${f.i},${f.j},${f.w || 0},${f.d || 0}`).join(';');

  function build(R) {
    clearRoom();
    roomSig = furniSig(R);
    room = buildRoom(R, { kind: floorKindOf(R), quality });
    scene.add(room.group);
    floorMesh = room.floor;
    roomRef = R;
    buildSpots(R);
    if (shadows) {
      room.group.traverse((o) => {
        if (o.isMesh && o.material && o.material.opacity !== 0) {
          o.castShadow = !o.material.transparent;
          o.receiveShadow = true;
        }
      });
    }
    // Même palier de lumière que l'étage où se joue la scène.
    const W = R.w * T;
    const D = R.h * T;
    tier = tierFor(floorId);
    sun.color.set(tier.sun);
    hemi.color.set(tier.hemiSky);
    hemi.groundColor.set(tier.hemiGround);
    lamps.forEach((l, i) => {
      l.color.set(tier.lamp);
      l.distance = Math.max(W, D) * 1.2;
      if (i === 0) l.position.set(0, ROOM.h - 0.6, 0);
      else if (i === 1) l.position.set(-W * 0.26, ROOM.h - 0.6, -D * 0.26);
      else l.position.set(W * 0.26, ROOM.h - 0.6, D * 0.26);
    });
    env.phase = R.light === 'night' ? 0.72 : 0.42;
  }

  function syncAvatars(g, dt) {
    const R = g.R;
    const list = Array.isArray(g.ents) ? g.ents : [];
    const seen = new Set();
    list.forEach((e) => {
      if (!e || !e.look || typeof e.ci !== 'number' || typeof e.cj !== 'number') return;
      seen.add(e);
      const isMe = e === g.p;
      const appearance = isMe ? playerLook() : lookFrom(e.look);
      const appearanceKey = JSON.stringify(appearance);
      let a = avs.get(e);
      if (a && a.appearanceKey !== appearanceKey) {
        scene.remove(a.av.group);
        if (a.marker) a.marker.material.dispose();
        a.av.dispose();
        avs.delete(e);
        a = null;
      }
      if (!a) {
        const av = createAvatar({
          name: String(isMe ? playerName() : e.nm || '').slice(0, 14),
          level: Math.max(1, Math.round(isMe ? level() : e.lv || 1)),
          look: appearance,
          isSelf: isMe,
        });
        av.group.userData.ent = e;
        // Zone de clic large : viser un personnage reste facile, même de loin.
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 2.1, 8), hitMat);
        cap.position.y = 1.02;
        av.group.add(cap);
        if (shadows) av.group.traverse((o) => { if (o.isMesh && o.material !== hitMat) o.castShadow = true; });
        scene.add(av.group);
        a = { av, marker: null, kind: null, appearanceKey };
        avs.set(e, a);
      }
      a.av.group.position.set((e.ci - R.w / 2) * T, 0, (e.cj - R.h / 2) * T);
      const dir = Math.max(0, Math.min(3, typeof e.dir === 'number' ? e.dir : 1));
      a.av.group.rotation.y = [Math.PI / 2, 0, Math.PI, -Math.PI / 2][dir];
      const speed = isMe ? (walking ? (inp.state.run ? 1.7 : 1) : 0) : e.moving ? 1.2 : 0;
      a.av.update(dt, speed > 0, speed || 1);

      let kind = null;
      if (g.mode === 'explore' && e.id) {
        if (g.done && g.done[e.id]) kind = 'done';
        else if (e.id === 'coach' || (Array.isArray(g.todo) && g.todo.indexOf(e.id) >= 0)) kind = '!';
      }
      if (kind !== a.kind) {
        if (a.marker) {
          a.av.group.remove(a.marker);
          a.marker.material.dispose();
          a.marker = null;
        }
        if (kind) {
          a.marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: kind === 'done' ? mDone : mOn, transparent: true, depthWrite: false }));
          a.marker.scale.set(0.62, 0.62, 1);
          a.marker.position.y = 2.24;
          a.av.group.add(a.marker);
        }
        a.kind = kind;
      }
    });
    avs.forEach((a, e) => {
      if (seen.has(e)) return;
      scene.remove(a.av.group);
      a.av.dispose();
      avs.delete(e);
    });
  }

  /* ---------- collisions ---------- */
  const freeTile = (R, i, j) => {
    if (typeof window.free === 'function') return window.free(R, i, j);
    return i >= 0 && j >= 0 && i < R.w && j < R.h && !(R.block && R.block[i] && R.block[i][j]);
  };

  function canStand(g, ci, cj, self) {
    const R = g.R;
    const r = 0.26;
    const pts = [[ci, cj], [ci - r, cj - r], [ci + r, cj - r], [ci - r, cj + r], [ci + r, cj + r]];
    for (let i = 0; i < pts.length; i++) {
      if (!freeTile(R, Math.floor(pts[i][0]), Math.floor(pts[i][1]))) return false;
    }
    const ents = g.ents || [];
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (e === self) continue;
      if (Math.hypot(e.ci - ci, e.cj - cj) < 0.62) return false;
    }
    return true;
  }

  function faceEach(other, g) {
    const p = g.p;
    if (!p || !other) return;
    const dx = other.ci - p.ci;
    const dz = other.cj - p.cj;
    p.dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 3) : dz > 0 ? 1 : 2;
    other.dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 3 : 0) : dz > 0 ? 2 : 1;
  }

  /* ---------- déplacement direct ---------- */
  function movePlayer(g, dt) {
    const p = g.p;
    if (!p || typeof p.ci !== 'number') {
      walking = false;
      return;
    }
    const blocked = dialogOpen() || sheetOpen() || introOpen();
    const canWalk = g.mode === 'explore' || g.mode === 'plaza';
    const mv = inp.move;
    if (blocked || !canWalk || !mv.active) {
      walking = false;
      p.moving = false;
      return;
    }
    const yaw = inp.state.yaw;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    let dx = fx * mv.z - fz * mv.x;
    let dz = fz * mv.z + fx * mv.x;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    lastMove = { x: dx, z: dz };
    const speed = mv.run ? 3.5 : 2.15; // tuiles par seconde
    const nx = p.ci + dx * speed * dt;
    const nz = p.cj + dz * speed * dt;
    if (canStand(g, nx, p.cj, p)) p.ci = nx;
    if (canStand(g, p.ci, nz, p)) p.cj = nz;
    p.dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 3) : dz > 0 ? 1 : 2;
    p.moving = true;
    walking = true;
  }

  // Vue de salle stable, sans rapprochement automatique lors des dialogues.
  const updateRoomCamera = createRoomCamera(camera, inp.state, T);
  function updateCamera(g, dt) { updateRoomCamera(g, dt); }

  /* ---------- interaction ---------- */
  const talkable = (g, e) => !!e && e !== g.p && (g.mode === 'explore' ? !!e.id : !!(e.bot || e.peer));

  const FURNI_LABEL = {
    missions: 'Tableau de missions',
    savoirs: 'Bibliothèque',
    shop: 'Boutique',
    rank: 'Classement',
    offers: 'Offres',
    vip: 'Salon VIP',
    decor: 'Décoration',
  };

  // Portes et mobilier interactif : mêmes actions que dans le jeu classique.
  function buildSpots(R) {
    spots = [];
    const done = callAllDone();
    (R.wall || []).forEach((w) => {
      if (w.type !== 'door') return;
      const m = w.p + (w.n || 1) / 2;
      const x = w.side === 'R' ? (R.w / 2) * T : w.side === 'L' ? -(R.w / 2) * T : (m - R.w / 2) * T;
      const z = w.side === 'R' || w.side === 'L' ? (m - R.h / 2) * T : w.side === 'B' ? (R.h / 2) * T : -(R.h / 2) * T;
      const comite = w.to === 'comite';
      spots.push({
        kind: 'door',
        ref: w,
        x,
        z,
        r: 2.4,
        act: comite ? (done ? 'Entrer' : 'Comité') : 'Entrer',
        name: comite ? 'Comité final' : w.label || RN_NAME(w.to),
        ask: comite && done,
      });
    });
    (R.furni || []).forEach((f) => {
      if (!f.act) return;
      const x = (f.i + (f.w || 1) / 2 - R.w / 2) * T;
      const z = (f.j + (f.d || 1) / 2 - R.h / 2) * T;
      spots.push({
        kind: 'furni',
        ref: f,
        x,
        z,
        r: 1.9 + ((f.w || 1) + (f.d || 1)) * 0.25,
        act: 'Utiliser',
        name: FURNI_LABEL[f.act] || 'Objet',
      });
    });
  }

  function RN_NAME(to) {
    const map = { comite: 'Comité', hall: 'Hall', savoirs: 'Bibliothèque', bureau: 'Bureau', vip: 'Salon VIP' };
    return map[to] || 'Porte';
  }

  function activate(t) {
    if (!t) return;
    uiClick();
    if (t.kind === 'ent') {
      talkTo(t.ref);
      return;
    }
    if (dialogOpen() || sheetOpen() || introOpen()) return;
    if (readBusy()) setBusy(false);
    if (t.kind === 'door' && doorDirect(cur, t.ref)) return;
    const fn = t.kind === 'door' ? window.useDoor : window.useFurni;
    if (typeof fn !== 'function') return;
    try {
      fn(t.ref);
    } catch (err) {
      console.error('[scène 3D] action', err);
    }
    flushArrive();
  }

  // En 3D le joueur est déjà devant la porte ou l'objet : l'ancien « marche puis agis »
  // n'a plus de déplacement à jouer, on déclenche donc l'arrivée tout de suite.
  function flushArrive() {
    const g = cur;
    if (!g || !g.p) return;
    if (Array.isArray(g.p.path)) g.p.path.length = 0;
    if (typeof g.p.onArrive === 'function') {
      const f = g.p.onArrive;
      g.p.onArrive = null;
      try {
        f();
      } catch (err) {
        console.error('[scène 3D] arrivée', err);
      }
    }
  }

  function talkTo(e) {
    const g = cur;
    if (!g || !e || !talkable(g, e)) return;
    if (dialogOpen()) return;
    if (sheetOpen()) return;
    faceEach(e, g);
    if (g.mode === 'plaza') {
      const open = window.openPlayer;
      if (typeof open === 'function') {
        try {
          if (e.bot) open({ bot: e.bot });
          else if (e.peer) open({ peer: e.peer });
        } catch (err) {
          console.error('[scène 3D] fiche joueur', err);
        }
      }
      return;
    }
    const fn = window.talk;
    if (typeof fn !== 'function') {
      console.error('[scène 3D] fonction de dialogue indisponible');
      return;
    }
    const wasBusy = readBusy();
    try {
      fn(e);
    } catch (err) {
      console.error('[scène 3D] dialogue', err);
    }
    // Verrou de conversation resté fermé : on le libère et on réessaie une fois.
    if (wasBusy) {
      setTimeout(() => {
        if (!dialogOpen() && cur === g) {
          setBusy(false);
          try {
            fn(e);
          } catch (err) {
            console.error('[scène 3D] dialogue', err);
          }
        }
      }, 280);
    }
  }

  function updateTarget(g) {
    const hide = () => {
      if (target) {
        target = null;
        act.classList.remove('on');
      }
    };
    if (dialogOpen() || sheetOpen() || introOpen() || !g.p) {
      hide();
      return;
    }
    const px = (g.p.ci - g.R.w / 2) * T;
    const pz = (g.p.cj - g.R.h / 2) * T;
    let best = null;
    let bd = 1e9;
    (g.ents || []).forEach((e) => {
      if (!talkable(g, e)) return;
      const d = Math.hypot(e.ci - g.p.ci, e.cj - g.p.cj) * T;
      if (d <= 2 && d < bd) {
        bd = d;
        best = {
          kind: 'ent',
          ref: e,
          label: g.mode === 'plaza' ? 'Voir' : 'Parler',
          name: e.nm || e.name || '',
          ask: g.mode === 'explore' && e.id && !(g.done && g.done[e.id]),
        };
      }
    });
    spots.forEach((s) => {
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d <= s.r && d < bd) {
        bd = d;
        best = { kind: s.kind, ref: s.ref, label: s.act, name: s.name, ask: !!s.ask };
      }
    });
    // Fin de mission : la porte du comité reste accessible où que soit le joueur.
    if (!best && g.mode === 'explore' && callAllDone()) {
      const door = spots.find((s) => s.kind === 'door' && s.ref && s.ref.to === 'comite');
      if (door) best = { kind: 'door', ref: door.ref, label: 'Entrer', name: 'Comité final', ask: true };
    }
    const same = target && best && target.kind === best.kind && target.ref === best.ref && target.label === best.label;
    if (same) return;
    target = best;
    if (target) {
      actWho.textContent = target.name || '';
      actLabel.textContent = target.label || 'Ouvrir';
      act.classList.add('on');
      act.classList.toggle('ask', !!target.ask);
    } else {
      act.classList.remove('on');
    }
  }

  let tap = null;

  function onDown(ev) {
    if (!on) return;
    if (ev.target && ev.target.closest && ev.target.closest('#twStageAct,#epJoystick,#panel,#topbar,#hud,#twStageTuto,#sheet,#intro,#modal,#twMenu')) return;
    tap = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
  }

  function onUp(ev) {
    if (!tap || tap.id !== ev.pointerId) return;
    const moved = Math.hypot(ev.clientX - tap.x, ev.clientY - tap.y);
    tap = null;
    if (moved > 9) return;
    pick(ev.clientX, ev.clientY);
  }

  // Toucher un personnage ouvre directement le dialogue du jeu.
  function pick(cx, cy) {
    const g = cur;
    if (!on || !g || !g.R || !canvas) return;
    if (dialogOpen() || sheetOpen() || introOpen()) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ndc.x = ((cx - r.left) / r.width) * 2 - 1;
    ndc.y = -((cy - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(scene.children, true);
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o && !o.userData.ent) o = o.parent;
      if (o && o.userData.ent) {
        const e = o.userData.ent;
        if (talkable(g, e)) {
          talkTo(e);
          return;
        }
      }
    }
    const pt = new THREE.Vector3();
    if (ray.ray.intersectPlane(FLOOR_PLANE, pt)) {
      let nearSpot = null;
      let nd = 1.7;
      spots.forEach((s) => {
        const d = Math.hypot(s.x - pt.x, s.z - pt.z);
        if (d < nd) {
          nd = d;
          nearSpot = s;
        }
      });
      if (nearSpot) activate({ kind: nearSpot.kind, ref: nearSpot.ref });
    }
  }

  function sync() {
    const yes = want();
    if (yes !== on) {
      on = yes;
      if (on) enter();
      else leave();
    }
    return on;
  }

  function update(dt) {
    const g = readG();
    if (!g || !g.R) return;
    cur = g;
    if (g.R !== roomRef || furniSig(g.R) !== roomSig) build(g.R);
    const d = Math.min(0.05, dt || 0.016);
    const sky = env.update(d);
    sun.intensity = (0.85 + sky.light * 0.85) * tier.sunGain;
    sun.position.set(24 + sky.warm * 10, 26 + sky.light * 18, 34 + sky.warm * 8);
    amb.intensity = 0.86 + sky.light * 0.24;
    hemi.intensity = 0.8 + sky.light * 0.3;
    lamps.forEach((l, i) => {
      l.intensity = (0.75 + (1 - sky.light) * 0.55) * (1 - i * 0.08);
    });
    scene.fog.color.copy(FOG_NIGHT).lerp(FOG_DAY, sky.light);
    if (room) {
      if (room.lampMat) {
        const glow = 0.55 + (1 - sky.light) * 0.45;
        room.lampMat.color.setRGB(glow, glow * 0.92, glow * 0.74);
      }
      if (room.glassMat) room.glassMat.opacity = 0.13 + sky.warm * 0.13;
    }
    movePlayer(g, d);
    syncAvatars(g, d);
    updateCamera(g, d);
    updateTarget(g);
    const log = Array.isArray(g.log) ? g.log.length : 0;
    if (lastLog >= 0 && log > lastLog) {
      buildSpots(g.R);
      validate();
    }
    if (lastLog >= 0 && log > lastLog && g.speaker && g.speaker.look) {
      const a = avs.get(g.speaker);
      if (a) a.av.wave();
    }
    lastLog = log;
  }

  function render(renderer) {
    if (!canvas) canvas = renderer.domElement;
    renderer.getSize(size);
    const aspect = size.x / Math.max(1, size.y);
    if (Math.abs(camera.aspect - aspect) > 0.001) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
  }

  // Le retour au hall passe par la tour : plus aucun écran isométrique.
  const prevStartWorld = window.startWorld;
  if (typeof prevStartWorld === 'function' && !window.__twStageHook) {
    window.__twStageHook = true;
    window.startWorld = function (rid) {
      if (rid === 'hall' && window.__twTower) {
        if (on) {
          on = false;
          leave();
        }
        // Retour à l'office : on referme le débrief et les panneaux ouverts,
        // la tour reprend la main avec son personnage et sa caméra.
        document.querySelectorAll('.screen.on').forEach((el) => el.classList.remove('on'));
        const sheet = document.getElementById('sheet');
        if (sheet) sheet.style.display = 'none';
        const hud = document.getElementById('twHud');
        if (hud) hud.style.display = '';
        try {
          if (typeof window.processPayouts === 'function') window.processPayouts();
        } catch (e) {}
        return;
      }
      return prevStartWorld.apply(this, arguments);
    };
  }

  return {
    sync,
    update,
    render,
    // L'étage courant : la scène prend la même lumière que l'étage de la tour.
    setFloor(id) {
      floorId = Number(id) || 0;
    },
    get active() {
      return on;
    },
    dispose() {
      if (on) leave();
      clearRoom();
      inp.dispose();
      act.remove();
      tuto.remove();
      window.__twStageHook = false;
    },
  };
}