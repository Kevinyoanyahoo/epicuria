import createJoystick from '@/tower/joystick.js';

const KEY_MAP = { KeyW: 'f', KeyZ: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyQ: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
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
  const down = (event) => {
    if (!enabled || typing(event.target)) return;
    const key = KEY_MAP[event.code];
    if (key) { keys.add(key); event.preventDefault(); }
    if (event.key === 'Shift') state.run = true;
    if (['KeyE', 'Enter', 'Space'].includes(event.code)) { event.preventDefault(); onInteract?.(); }
    if (event.code === 'KeyX') onElevator?.();
  };
  const up = (event) => { keys.delete(KEY_MAP[event.code]); if (event.key === 'Shift') state.run = false; };
  const pointerDown = (event) => {
    if (!enabled || event.target !== canvas || typing(event.target)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, touch: event.pointerType === 'touch' });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
    canvas.setPointerCapture(event.pointerId);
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
  const wheel = (event) => { if (enabled && event.target === canvas) state.dist = Math.max(minDist, Math.min(maxDist, state.dist + Math.sign(event.deltaY) * 0.5)); };
  const visibility = () => { if (document.hidden) reset(); };
  window.addEventListener('keydown', down); window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', pointerDown); canvas.addEventListener('wheel', wheel, { passive: true });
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
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up);
      canvas.removeEventListener('pointerdown', pointerDown); canvas.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', pointerMove); window.removeEventListener('pointerup', pointerUp); window.removeEventListener('pointercancel', pointerUp);
      window.removeEventListener('blur', reset); document.removeEventListener('visibilitychange', visibility);
    },
  };
}