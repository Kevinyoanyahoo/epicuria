// Entrées des scènes 3D (missions, comités, appels d'offres, bureaux) :
// clavier ZQSD/WASD/flèches, Maj pour courir, glisser pour la caméra, molette/pincement
// pour le zoom, joystick virtuel sur téléphone.
const KEYS = {
  KeyW: 'f', KeyZ: 'f', ArrowUp: 'f',
  KeyS: 'b', ArrowDown: 'b',
  KeyA: 'l', KeyQ: 'l', ArrowLeft: 'l',
  KeyD: 'r', ArrowRight: 'r',
};

const CSS = `
#twSJoy{position:fixed;left:18px;bottom:calc(22px + env(safe-area-inset-bottom));width:124px;height:124px;border-radius:50%;
  background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.10),rgba(12,8,20,.42));border:1px solid rgba(233,195,122,.34);
  z-index:41;display:none;touch-action:none;backdrop-filter:blur(4px)}
#twSJoy.on{display:block}
#twSJoy i{position:absolute;left:50%;top:50%;width:54px;height:54px;border-radius:50%;transform:translate(-50%,-50%);
  background:linear-gradient(180deg,#f9e6ba,#d8ab63);box-shadow:0 4px 14px rgba(0,0,0,.45);border:1px solid rgba(0,0,0,.25)}
`;

export function createStageInput({ onInteract } = {}) {
  if (!document.getElementById('twSJoyCss')) {
    const s = document.createElement('style');
    s.id = 'twSJoyCss';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  const joy = document.createElement('div');
  joy.id = 'twSJoy';
  joy.innerHTML = '<i></i>';
  document.body.appendChild(joy);
  const knob = joy.firstElementChild;
  // Sur téléphone la base reste affichée au même endroit, elle ne suit pas le doigt.
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) joy.classList.add('on');

  // Cadrage large : on voit le personnage, ses interlocuteurs et la salle entière.
  const state = { yaw: 0, pitch: 0.2, dist: 9.4, joy: { x: 0, y: 0 }, run: false };
  const keys = new Set();
  let joyId = null;
  let joyOrigin = null;
  const look = new Map();
  const touchPts = new Map();
  let pinch = 0;

  const typing = (el) => el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);

  const onKeyDown = (e) => {
    if (typing(e.target)) return;
    const k = KEYS[e.code];
    if (k) {
      keys.add(k);
      e.preventDefault();
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') state.run = true;
    if (e.code === 'KeyE' || e.code === 'Space') {
      e.preventDefault();
      onInteract && onInteract();
    }
  };
  const onKeyUp = (e) => {
    const k = KEYS[e.code];
    if (k) keys.delete(k);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') state.run = false;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Éléments d'interface à ne jamais transformer en geste de caméra.
  const ui = (t) => !!(t && t.closest && t.closest('#panel,#sheet,#topbar,#hud,#duelHud,#intro,#modal,#sEnd,#twStageAct,#twStageTuto,#twSJoy,#twMenu,.hx,#sCreate'));

  const onDown = (e) => {
    if (typing(e.target) || ui(e.target)) return;
    if (e.pointerType === 'touch') {
      touchPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPts.size >= 2) {
        const [a, b] = [...touchPts.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
        return;
      }
      const left = e.clientX < window.innerWidth * 0.44;
      if (left) {
        joyId = e.pointerId;
        joy.classList.add('on');
        // Origine = centre de la base fixe, jamais le point de contact.
        const r = joy.getBoundingClientRect();
        joyOrigin = r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: e.clientX, y: e.clientY };
        return;
      }
    }
    look.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  const onMove = (e) => {
    if (e.pointerType === 'touch' && touchPts.has(e.pointerId)) {
      touchPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPts.size >= 2) {
        const [a, b] = [...touchPts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0) state.dist = Math.max(4.4, Math.min(14, state.dist - (d - pinch) * 0.03));
        pinch = d;
        return;
      }
    }
    if (joyId === e.pointerId && joyOrigin) {
      const dx = e.clientX - joyOrigin.x;
      const dy = e.clientY - joyOrigin.y;
      const len = Math.hypot(dx, dy) || 1;
      const cap = Math.min(len, 46);
      state.joy.x = (dx / len) * (cap / 46);
      state.joy.y = (dy / len) * (cap / 46);
      knob.style.transform = `translate(calc(-50% + ${(dx / len) * cap}px), calc(-50% + ${(dy / len) * cap}px))`;
      return;
    }
    const p = look.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    state.yaw -= dx * 0.006;
    state.pitch = Math.max(-0.12, Math.min(0.72, state.pitch + dy * 0.004));
  };

  const onUp = (e) => {
    touchPts.delete(e.pointerId);
    if (touchPts.size < 2) pinch = 0;
    if (joyId === e.pointerId) {
      joyId = null;
      joyOrigin = null;
      state.joy.x = 0;
      state.joy.y = 0;
      knob.style.transform = 'translate(-50%,-50%)';
    }
    look.delete(e.pointerId);
  };

  const onWheel = (e) => {
    if (ui(e.target)) return;
    state.dist = Math.max(4.4, Math.min(14, state.dist + Math.sign(e.deltaY) * 0.6));
  };

  // Clic droit maintenu : on tourne la caméra sans ouvrir le menu du navigateur.
  const onContext = (e) => {
    if (e.target && e.target.id === 'twCanvas') e.preventDefault();
  };

  document.addEventListener('pointerdown', onDown, true);
  document.addEventListener('pointermove', onMove, true);
  document.addEventListener('pointerup', onUp, true);
  document.addEventListener('pointercancel', onUp, true);
  document.addEventListener('wheel', onWheel, { passive: true });
  document.addEventListener('contextmenu', onContext);

  return {
    state,
    get move() {
      let x = 0;
      let z = 0;
      if (keys.has('f')) z += 1;
      if (keys.has('b')) z -= 1;
      if (keys.has('l')) x -= 1;
      if (keys.has('r')) x += 1;
      x += state.joy.x;
      z -= state.joy.y;
      const len = Math.hypot(x, z);
      if (len > 1) {
        x /= len;
        z /= len;
      }
      return { x, z, run: state.run, active: Math.hypot(x, z) > 0.14 };
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerup', onUp, true);
      document.removeEventListener('pointercancel', onUp, true);
      document.removeEventListener('wheel', onWheel);
      document.removeEventListener('contextmenu', onContext);
      joy.remove();    },
  };
}