// Entrées : ZQSD/WASD + souris sur ordinateur, joystick + glisser sur téléphone.
const KEY_MAP = {
  KeyW: 'f', KeyZ: 'f', ArrowUp: 'f',
  KeyS: 'b', ArrowDown: 'b',
  KeyA: 'l', KeyQ: 'l', ArrowLeft: 'l',
  KeyD: 'r', ArrowRight: 'r',
};

// Joystick virtuel : base fixe en bas à gauche, sur téléphone.
const CSS = `
#twJoy{position:fixed;left:16px;bottom:calc(116px + env(safe-area-inset-bottom));width:112px;height:112px;margin:0;
  border-radius:50%;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.10),rgba(12,8,20,.42));
  border:1px solid rgba(233,195,122,.34);z-index:26;display:none;touch-action:none;pointer-events:none;backdrop-filter:blur(4px)}
#twJoy.on{display:block}
#twJoyKnob{position:absolute;left:50%;top:50%;width:50px;height:50px;border-radius:50%;transform:translate(-50%,-50%);
  background:linear-gradient(180deg,#f9e6ba,#d8ab63);box-shadow:0 4px 14px rgba(0,0,0,.45);border:1px solid rgba(0,0,0,.25)}
`;

export function createControls(canvas, { onInteract, onElevator, minDist = 4.5, maxDist = 15, joyBottom = 116 } = {}) {
  const keys = new Set();
  const state = { yaw: 0, pitch: 0.24, dist: 8.8, topdown: false, run: false, joy: { x: 0, y: 0 } };
  const pointers = new Map();
  const touches = new Map();
  let pinchStart = 0;
  let joyEl = null;
  let joyKnob = null;

  if (!document.getElementById('twJoyCss')) {
    const st = document.createElement('style');
    st.id = 'twJoyCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  const joy = document.createElement('div');
  joy.id = 'twJoy';
  joy.innerHTML = '<div id="twJoyKnob"></div>';
  joyEl = joy;
  joyKnob = joy.firstElementChild;
  joy.style.bottom = `calc(${joyBottom}px + env(safe-area-inset-bottom))`;
  let joyOrigin = null;
  // Sur téléphone la base reste affichée au même endroit, elle ne suit pas le doigt.
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) joy.classList.add('on');

  const isTyping = (el) => el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);

  const down = (e) => {
    if (isTyping(e.target)) return;
    const dir = KEY_MAP[e.code];
    if (dir) {
      keys.add(dir);
      e.preventDefault();
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') state.run = true;
    if (e.code === 'KeyE' || e.code === 'Enter') {
      if (!isTyping(e.target)) {
        e.preventDefault();
        onInteract && onInteract();
      }
    }
    if (e.code === 'KeyX') onElevator && onElevator();
  };
  const up = (e) => {
    const dir = KEY_MAP[e.code];
    if (dir) keys.delete(dir);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') state.run = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);

  const onPointerDown = (e) => {
    if (isTyping(e.target)) return;
    const touch = e.pointerType === 'touch';
    const leftSide = e.clientX < window.innerWidth * 0.45;
    const mode = touch && leftSide && !pointers.has('joy') ? 'joy' : 'look';
    pointers.set(mode === 'joy' ? 'joy' : e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY, mode });
    if (e.pointerType === 'touch') touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mode === 'joy') {
      joy.classList.add('on');
      const r = joy.getBoundingClientRect();
      joyOrigin = r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: e.clientX, y: e.clientY };
      joyKnob.style.transform = 'translate(-50%,-50%)';
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {}
  };

  const onPointerMove = (e) => {
    // Pincement à deux doigts : rapproche ou éloigne la caméra.
    if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size >= 2) {
        const [a, b] = [...touches.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchStart > 0) state.dist = Math.max(minDist, Math.min(maxDist, state.dist - (d - pinchStart) * 0.035));
        pinchStart = d;
        return;
      }
    }
    const p = pointers.get(e.pointerId) || pointers.get('joy');
    if (!p) return;
    if (p.mode === 'joy' && p.id === e.pointerId && joyOrigin) {
      const dx = e.clientX - joyOrigin.x;
      const dy = e.clientY - joyOrigin.y;
      const len = Math.hypot(dx, dy) || 1;
      const cap = Math.min(len, 52);
      state.joy.x = (dx / len) * (cap / 52);
      state.joy.y = (dy / len) * (cap / 52);
      joyKnob.style.transform = `translate(calc(-50% + ${(dx / len) * cap}px), calc(-50% + ${(dy / len) * cap}px))`;
      return;
    }
    if (p.mode === 'look') {
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      state.yaw -= dx * 0.005;
      state.pitch = Math.max(-0.25, Math.min(0.85, state.pitch + dy * 0.004));
    }
  };

  const onPointerUp = (e) => {
    touches.delete(e.pointerId);
    if (touches.size < 2) pinchStart = 0;
    const p = pointers.get(e.pointerId) || pointers.get('joy');
    if (!p) return;
    if (p.mode === 'joy') {
      state.joy.x = 0;
      state.joy.y = 0;
      joyKnob.style.transform = 'translate(-50%,-50%)';
      joyOrigin = null;
      pointers.delete('joy');
    }
    pointers.delete(e.pointerId);
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  const onWheel = (e) => {
    state.dist = Math.max(minDist, Math.min(maxDist, state.dist + Math.sign(e.deltaY) * 0.5));
  };
  canvas.addEventListener('wheel', onWheel, { passive: true });

  return {
    state,
    joyEl: joy,
    get move() {
      let x = 0;
      let z = 0;
      if (keys.has('f')) z -= 1;
      if (keys.has('b')) z += 1;
      if (keys.has('l')) x -= 1;
      if (keys.has('r')) x += 1;
      x += state.joy.x;
      z += state.joy.y;
      const len = Math.hypot(x, z);
      if (len > 1) {
        x /= len;
        z /= len;
      }
      return { x, z, active: Math.hypot(x, z) > 0.08, run: state.run };
    },
    dispose() {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      joy.remove();
    },
  };
}