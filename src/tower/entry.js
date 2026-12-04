import { showLoading } from '../landing/loading.js';
import { webglAvailable, showFatal, clearFatal } from './gpu.js';

// Entrée de la tour : le jeu s'ouvre directement en 3D, avec l'écran de chargement.
let mounted = null;
let loading = false;

// Voyage en hélicoptère : on remonte la tour pour changer de ville.
export function reloadTower() {
  const m = mounted;
  mounted = null;
  if (m) {
    try {
      m.dispose();
    } catch (e) {}
  }
  setTimeout(() => openTower(), 120);
}

export function installTowerEntry() {
  window.__epReloadTower = reloadTower;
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
  // Appareil sans WebGL : on le dit au lieu de laisser un écran noir.
  if (!webglAvailable()) {
    showFatal({
      title: 'La 3D n’est pas disponible',
      text: 'Ce navigateur n’ouvre pas l’affichage 3D. Mets-le à jour, active l’accélération graphique, puis réessaie.',
      action: 'Réessayer',
      onAction: () => window.location.reload(),
    });
    return;
  }
  loading = true;
  const loader = showLoading();
  clearFatal();
  try {
    const mod = await import('./TowerApp.js');
    loader.set(72);
    // La tour se ferme par son propre bouton « Quitter » : elle prévient ici,
    // sinon on garderait une tour « montée » fantôme et le jeu retomberait en 2D.
    window.__twOnDispose = () => {
      mounted = null;
    };
    const app = await mod.mountTower();
    if (!app) {
      loader.fail();
      return;
    }
    loader.set(100);
    loader.finish();
    mounted = {
      dispose: () => {
        app.dispose();
        mounted = null;
      },
    };
    // On atterrit directement sur l'esplanade du quartier des affaires.
    // Après un vol, on reste sur le toit de la tour d'arrivée.
    setTimeout(() => {
      if (window.__epArriveRoof) {
        window.__epArriveRoof = false;
        return;
      }
      openEsplanade();
    }, 900);
  } catch (e) {
    console.error('Tour 3D', e);
    loader.fail();
    showFatal({
      title: 'Le jeu n’a pas pu démarrer',
      text: 'Ferme les autres onglets du navigateur puis réessaie. Sur téléphone, la première ouverture peut demander quelques secondes.',
      action: 'Réessayer',
      onAction: () => window.location.reload(),
    });
  } finally {
    loading = false;
  }
}