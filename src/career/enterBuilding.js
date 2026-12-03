import { leaveDistrict } from './district/scene.js';
import { career } from './state.js';

// Entrer dans le bâtiment : quitter l'esplanade et monter directement au bureau
// du joueur, à l'étage de son poste, dans la tour 3D.
export function enterBuilding(floor) {
  const c = career();
  const target = Math.round(Number(floor != null ? floor : c && c.floor) || 0);
  try {
    if (typeof window.hideSheet === 'function') window.hideSheet();
  } catch (e) {}
  leaveDistrict();
  setTimeout(() => {
    if (typeof window.__epEnterOffice === 'function') window.__epEnterOffice(target);
    else if (typeof window.toast2 === 'function') window.toast2('Ton bureau s’ouvre depuis la tour');
  }, 420);
}