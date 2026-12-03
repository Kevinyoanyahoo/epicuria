import * as THREE from 'three';
import { buildRoom } from './room3d.js';
import { createAvatar } from '../avatar.js';
import { lookFrom } from './look.js';
import { canvas2d, toTexture } from '../textures.js';
import { T } from './props3d.js';
import { playerName, level } from '../game.js';

// Scène 3D des salles de mission, de comité, d'appel d'offres et de bureau.
// Elle lit l'état du jeu classique (G) et ne modifie que l'affichage.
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
const call = (name, ...args) => {
  try {
    return typeof window[name] === 'function' ? window[name](...args) : null;
  } catch (e) {
    return null;
  }
};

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

const noop = () => {};

export function createStage({ quality = 'medium' } = {}) {
  const shadows = quality !== 'low';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1226');
  const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 220);

  const hemi = new THREE.HemisphereLight(0xffe0c0, 0x6a5540, 1.15);
  const amb = new THREE.AmbientLight(0xfff0dd, 0.65);
  const key = new THREE.DirectionalLight(0xffd8b0, 1.05);
  key.position.set(7, 14, 9);
  key.castShadow = shadows;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -14;
  key.shadow.camera.right = 14;
  key.shadow.camera.top = 14;
  key.shadow.camera.bottom = -14;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 60;
  key.shadow.bias = -0.0015;
  key.shadow.normalBias = 0.03;
  scene.add(hemi, amb, key);

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const focus = new THREE.Vector3();
  const focusGoal = new THREE.Vector3();
  const camGoal = new THREE.Vector3();
  const size = new THREE.Vector2();
  const avs = new Map();
  const mOn = markerTexture('!', '#ffc928');
  const mDone = markerTexture('✓', '#7dffa8');

  let room = null;
  let roomRef = null;
  let roomSig = '';
  let floorMesh = null;
  let canvas = null;
  let on = false;
  let savedRender = null;
  let cur = null;
  let lastLog = -1;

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
  }

  function enter() {
    const s = document.getElementById('sGame');
    if (s) s.classList.add('stage3d');
    const hud = document.getElementById('twHud');
    if (hud) hud.style.display = 'none';
    canvas = document.getElementById('twCanvas');
    if (canvas) canvas.addEventListener('pointerdown', onPointer);
    savedRender = window.render;
    window.render = noop;
  }

  function leave() {
    const s = document.getElementById('sGame');
    if (s) s.classList.remove('stage3d');
    const hud = document.getElementById('twHud');
    if (hud) hud.style.display = '';
    if (canvas) canvas.removeEventListener('pointerdown', onPointer);
    canvas = null;
    if (savedRender) window.render = savedRender;
    savedRender = null;
    clearRoom();
    cur = null;
  }

  const furniSig = (R) =>
    (R.furni || []).map((f) => `${f.t}${f.i},${f.j},${f.w || 0},${f.d || 0}`).join(';');

  function build(R) {
    clearRoom();
    roomSig = furniSig(R);
    room = buildRoom(R);
    scene.add(room.group);
    floorMesh = room.floor;
    roomRef = R;
    if (shadows) {
      room.group.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = !o.material.transparent;
          o.receiveShadow = true;
        }
      });
    }
    const light = R.light;
    const night = light === 'night';
    hemi.intensity = night ? 0.62 : 1.15;
    hemi.color.set(night ? '#6a7ba8' : '#ffe0c0');
    hemi.groundColor.set(night ? '#2a2436' : '#6a5540');
    amb.intensity = night ? 0.45 : 0.7;
    key.intensity = night ? 0.55 : 1.05;
    key.color.set(night ? '#8fa8d8' : light === 'warm' || light === 'sunset' ? '#ffc98a' : '#ffe2c4');
    scene.background.set(night ? '#0b0d1c' : '#1a1226');
  }

  function syncAvatars(g, dt) {
    const R = g.R;
    const list = Array.isArray(g.ents) ? g.ents : [];
    const seen = new Set();
    list.forEach((e) => {
      if (!e || !e.look || typeof e.ci !== 'number' || typeof e.cj !== 'number') return;
      seen.add(e);
      let a = avs.get(e);
      if (!a) {
        const isMe = e === g.p;
        const av = createAvatar({
          name: String(isMe ? playerName() : e.nm || '').slice(0, 14),
          level: Math.max(1, Math.round(isMe ? level() : e.lv || 1)),
          look: lookFrom(e.look),
          isSelf: isMe,
        });
        av.group.userData.ent = e;
        if (shadows) av.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        scene.add(av.group);
        a = { av, marker: null, kind: null };
        avs.set(e, a);
      }
      a.av.group.position.set((e.ci - R.w / 2) * T, 0, (e.cj - R.h / 2) * T);
      const dir = Math.max(0, Math.min(3, typeof e.dir === 'number' ? e.dir : 1));
      a.av.group.rotation.y = [Math.PI / 2, 0, Math.PI, -Math.PI / 2][dir];
      a.av.update(dt, !!e.moving, e.moving ? 1.2 : 1);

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
          a.marker = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: kind === 'done' ? mDone : mOn, transparent: true, depthWrite: false })
          );
          a.marker.scale.set(0.62, 0.62, 1);
          a.marker.position.y = 2.2;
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

  function updateCamera(dt, g) {
    const R = g.R;
    const p = g.p;
    if (!p || typeof p.ci !== 'number') return;
    const px = (p.ci - R.w / 2) * T;
    const pz = (p.cj - R.h / 2) * T;
    const dlg = readDlg();
    const sp = g.speaker;
    const k = 1 - Math.exp(-Math.max(0.001, dt) * 6);
    if (dlg && dlg.active && sp && sp !== p && typeof sp.ci === 'number') {
      const sx = (sp.ci - R.w / 2) * T;
      const sz = (sp.cj - R.h / 2) * T;
      const mx = (px + sx) / 2;
      const mz = (pz + sz) / 2;
      let dx = sx - px;
      let dz = sz - pz;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      camGoal.set(mx - dz * 3.3, 2.45, mz + dx * 3.3);
      focusGoal.set(mx, 1.3, mz);
    } else {
      camGoal.set(px, 8.4, pz + 8.0);
      focusGoal.set(px, 1.05, pz - 0.6);
    }
    camera.position.lerp(camGoal, k);
    focus.lerp(focusGoal, k);
    camera.lookAt(focus);
  }

  function tapEnt(g, e) {
    if (g.mode === 'explore' && e.id) {
      call('talk', e);
      return;
    }
    if (e.bot) {
      call('openPlayer', { bot: e.bot });
      return;
    }
    if (e.peer) {
      call('openPlayer', { peer: e.peer });
      return;
    }
    if (g.p && typeof e.ci === 'number') call('walkTo', g.p, Math.round(e.ci), Math.round(e.cj));
  }

  function onPointer(ev) {
    const g = cur;
    if (!on || !g || !g.R || !canvas) return;
    const dlg = readDlg();
    if (dlg && dlg.active) return;
    if (document.getElementById('sheet')?.style.display === 'flex') return;
    const intro = document.getElementById('intro');
    if (intro && intro.style.display === 'flex') return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(scene.children, true);
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o && !o.userData.ent) o = o.parent;
      if (o && o.userData.ent) {
        tapEnt(g, o.userData.ent);
        return;
      }
      if (hits[i].object === floorMesh) break;
    }
    const fl = hits.find((h) => h.object === floorMesh);
    if (!fl) return;
    const i = Math.floor(fl.point.x / T + g.R.w / 2);
    const j = Math.floor(fl.point.z / T + g.R.h / 2);
    if (i < 0 || j < 0 || i >= g.R.w || j >= g.R.h) return;
    if (g.p) call('walkTo', g.p, i, j);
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
    syncAvatars(g, d);
    updateCamera(d, g);
    // Une décision vient d'être prise : le conseiller approuve ou marque son désaccord.
    const log = Array.isArray(g.log) ? g.log.length : 0;
    if (lastLog >= 0 && log > lastLog && g.speaker && g.speaker.look) {
      const a = avs.get(g.speaker);
      if (a) a.av.wave();
    }
    lastLog = log;
  }

  function render(renderer) {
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
    window.startWorld = function (rid, from, owner) {
      if (rid === 'hall' && window.__twTower) {
        if (on) {
          on = false;
          leave();
        }
        const s = document.getElementById('sGame');
        if (s) s.classList.remove('on');
        call('processPayouts');
        return;
      }
      return prevStartWorld.apply(this, arguments);
    };
  }

  return {
    sync,
    update,
    render,
    get active() {
      return on;
    },
    dispose() {
      if (on) leave();
      clearRoom();
      window.__twStageHook = false;
    },
  };
}