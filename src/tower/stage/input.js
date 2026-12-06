import { createControls } from '@/tower/controls.js';

// Les missions utilisent exactement les mêmes commandes que le hall.
export function createStageInput({ onInteract } = {}) {
  const controls = createControls(document.getElementById('twCanvas'), { onInteract, enabled: false, minDist: 4.5, maxDist: 15 });
  return {
    state: controls.state,
    setEnabled: controls.setEnabled,
    get move() { const movement = controls.move; return { ...movement, z: -movement.z }; },
    dispose: controls.dispose,
  };
}