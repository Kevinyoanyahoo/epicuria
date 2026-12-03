import { showLoading } from '../landing/loading.js';

// Entrée de la tour : le jeu s'ouvre directement en 3D, avec l'écran de chargement.
let mounted = null;
let loading = false;

export function installTowerEntry() {
  // Entrer dans le jeu (Continuer, Nouvelle partie, accueil) ouvre la tour.
  const start = window.startPlaza;
  if (typeof start === 'function' && !start.__towerWrapped) {
    const wrapped = function (...args) {
      const out = start.apply(this, args);
      setTimeout(() => openTower(), 80);
      return out;
    };
    wrapped.__towerWrapped = true;
    window.startPlaza = wrapped;
  }
}

// Départ de partie : l'esplanade du quartier (ou le choix ville / filière au premier lancement).
function openEsplanade() {
  const career = window.EPCareer;
  if (!career || !mounted) return;
  let s = null;
  try {
    s = (0, eval)('S');
  } catch (e) {
    s = window.S;
  }
  if (s && !s.city) career.onboarding();
  else career.district();
}

export async function openTower() {
  if (mounted || loading) return;
  loading = true;
  const loader = showLoading();
  try {
    const mod = await import('./TowerApp.js');
    loader.set(72);
    // La tour se ferme par son propre bouton « Quitter » : elle prévient ici,
    // sinon on garderait une tour « montée » fantôme et le jeu retomberait en 2D.
    window.__twOnDispose = () => {
      mounted = null;
    };
    const app = await mod.mountTower();
    loader.set(100);
    loader.finish();
    mounted = {
      dispose: () => {
        app.dispose();
        mounted = null;
      },
    };
    // On atterrit directement sur l'esplanade du quartier des affaires.
    setTimeout(() => openEsplanade(), 900);
  } catch (e) {
    console.error('Tour 3D', e);
    loader.fail();
    if (typeof window.toast2 === 'function') window.toast2('La tour 3D n’a pas pu démarrer sur cet appareil');
  } finally {
    loading = false;
  }
}