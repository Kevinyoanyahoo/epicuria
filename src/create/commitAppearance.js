import { normalizeSelection, selectionAssets } from '@/tower/characters/options.js';
import { preloadCharacters, characterReady } from '@/tower/characters/gltf.js';

export default function commitAppearance(readState) {
  const button = document.getElementById('bStart');
  if (!button || button.dataset.appearanceCommit) return;
  button.dataset.appearanceCommit = '1';
  const start = button.onclick;
  button.onclick = async function (event) {
    button.disabled = true;
    try {
      const state = readState();
      if (!state?.look) return;
      Object.assign(state.look, normalizeSelection(state.look));
      const assets = selectionAssets(state.look);
      await preloadCharacters(assets);
      if (!assets.every(characterReady)) throw new Error('Ton apparence n’a pas pu être chargée. Réessaie avant de commencer.');
      window.save?.();
      await window.__epDress?.();
      start?.call(this, event);
    } catch (error) {
      window.toast2?.(error.message);
    } finally { button.disabled = false; }
  };
}