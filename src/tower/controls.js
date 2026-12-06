import createJoystick from '@/tower/joystick.js';

// Clavier : ZQSD/WASD + flèches, quelle que soit la disposition.
const KEY_MAP = { KeyW: 'f', KeyZ: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyQ: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
const KEY_ALIAS = { w: 'f', z: 'f', arrowup: 'f', s: 'b', arrowdown: 'b', a: 'l', q: 'l', arrowleft: 'l', d: 'r', arrowright: 'r' };
// Éléments d'interface : un glissement qui commence dessus ne tourne pas la caméra.
const UI = 'button,a,input,textarea,select,label,[role="button"],#epJoystick,#epPhone,#epPhoneBtn,#epTeam,#epTeamBtn,#sheet,#twLift,.liftbox,#epDistHud';

export function createControls(canvas, { onInteract, onElevator, minDist = 4.5, maxDist = 15, enabled: initial = true } = {}) {
  const state = { yaw: 0, pitch: 0.24, dist: 8.8, topdown: false, run: false, joy: { x: 0, y: 0 } };
  const keys = new Set();
  const pointers = new Map();
  let enabled = initial;
  let joyId = null;
  let pinch = 0;
  const typing = (target) => target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName);
  const reset = () => { keys.clear(); pointers.clear(); joyId = null; pinch = 0; state.run = false; state.joy.x = state.joy.y = 0; joystick.move(0, 0); };
  const joystick = createJoystick((event) => {
    if (!enabled || joyId !== null) return;
    event.preventDefault();
    event.stopPropagation();
    joyId = event.pointerId;
    joystick.element.setPointerCapture(event.pointerId);
  });
  joystick.setEnabled(enabled);

  const moveKey = (event) => KEY_MAP[event.code] || KEY_ALIAS[String(event.key || '').toLowerCase()];
  const isInteract = (event) => event.code === 'KeyE' || event.code === 'Enter' || event.code === 'Space' || /^(e|enter| )$/i.test(event.key || '');

  // Capture : un champ de saisie qui bloque la propagation (chat) ne prive plus
  // le joueur de ses flèches ni de la touche E.
  const down = (event) => {
    if (!enabled || typing(event.target)) return;
    const key = moveKey(event);
    if (key) { keys.add(key); event.preventDefault(); }
    if (event.key === 'Shift') state.run = true;
    if (isInteract(event)) { event.preventDefault(); onInteract?.(); }
    if (event.code === 'KeyX') onElevator?.();
  };
  const up = (event) => { keys.delete(moveKey(event)); if (event.key === 'Shift') state.run = false; };

  const pointerDown = (event) => {
    if (!enabled || typing(event.target)) return;
    const target = event.target;
    if (target && target.closest && target.closest(UI)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, touch: event.pointerType === 'touch' });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
    if (target === canvas) {
      try { canvas.setPointerCapture(event.pointerId); } catch (e) {}
    }
  };
  const pointerMove = (event) => {
    if (!enabled) return;
    if (event.pointerId === joyId) {
      const rect = joystick.element.getBoundingClientRect();
      const dx = event.clientX - rect.left - rect.width / 2;
      const dy = event.clientY - rect.top - rect.height / 2;
      const length = Math.hypot(dx, dy) || 1;
      const radius = Math.min(length, 32);
      state.joy.x = dx / length * radius / 32;
      state.joy.y = dy / length * radius / 32;
      joystick.move(state.joy.x * 32, state.joy.y * 32);
      return;
    }
    const point = pointers.get(event.pointerId);
    if (!point) return;
    const dx = event.clientX - point.x;
    const dy = event.clientY - point.y;
    point.x = event.clientX; point.y = event.clientY;
    if (pointers.size === 2 && [...pointers.values()].every((p) => p.touch)) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      state.dist = Math.max(minDist, Math.min(maxDist, state.dist - (distance - pinch) * 0.035));
      pinch = distance;
    } else { state.yaw -= dx * 0.005; state.pitch = Math.max(-0.12, Math.min(0.85, state.pitch + dy * 0.004)); }
  };
  const pointerUp = (event) => {
    pointers.delete(event.pointerId);
    pinch = 0;
    if (joyId === event.pointerId) { joyId = null; state.joy.x = state.joy.y = 0; joystick.move(0, 0); }
  };
  const wheel = (event) => {
    if (!enabled) return;
    if (event.target && event.target.closest && event.target.closest(UI)) return;
    state.dist = Math.max(minDist, Math.min(maxDist, state.dist + Math.sign(event.deltaY) * 0.5));
  };
  const visibility = () => { if (document.hidden) reset(); };
  window.addEventListener('keydown', down, true); window.addEventListener('keyup', up, true);
  window.addEventListener('pointerdown', pointerDown, true); window.addEventListener('wheel', wheel, { passive: true });
  window.addEventListener('pointermove', pointerMove); window.addEventListener('pointerup', pointerUp); window.addEventListener('pointercancel', pointerUp);
  window.addEventListener('blur', reset); document.addEventListener('visibilitychange', visibility);
  return {
    state,
    setEnabled(next) { if (enabled === next) return; enabled = next; if (!next) reset(); joystick.setEnabled(next); },
    get move() {
      if (!enabled) return { x: 0, z: 0, active: false, run: false };
      let x = Number(keys.has('r')) - Number(keys.has('l')) + state.joy.x;
      let z = Number(keys.has('b')) - Number(keys.has('f')) + state.joy.y;
      const length = Math.max(1, Math.hypot(x, z)); x /= length; z /= length;
      return { x, z, active: Math.hypot(x, z) > 0.1, run: state.run };
    },
    dispose() {
      reset(); joystick.dispose();
      window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up, true);
      window.removeEventListener('pointerdown', pointerDown, true); window.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', pointerMove); window.removeEventListener('pointerup', pointerUp); window.removeEventListener('pointercancel', pointerUp);
      window.removeEventListener('blur', reset); document.removeEventListener('visibilitychange', visibility);
    },
  };
}