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
  // Reprendre une partie suspendue : rien n'est reconstruit, donc aucun écran noir.
  window.__epResumeTower = () => {
    if (!mounted || typeof mounted.isPaused !== 'function' || !mounted.isPaused()) return false;
    mounted.resume();
    return true;
  };
  // Nouvelle partie ou reprise par code : on repart d'une tour neuve.
  window.__epDisposeTower = () => {
    if (!mounted) return;
    const m = mounted;
    mounted = null;
    try {
      m.dispose();
    } catch (e) {}
  };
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

// Première image réellement dessinée : c'est elle qui autorise l'écran de
// chargement à se retirer, jamais un simple minuteur.
function firstFrame(maxMs) {
  return new Promise((resolve) => {
    if (window.__epFirstFrame) return resolve(true);
    const started = performance.now();
    const timer = setInterval(() => {
      if (window.__epFirstFrame || performance.now() - started > maxMs) {
        clearInterval(timer);
        resolve(!!window.__epFirstFrame);
      }
    }, 70);
  });
}

function retryLow() {
  try {
    localStorage.setItem('epicuria.quality', 'low');
  } catch (e) {}
  window.location.reload();
}

export async function openTower() {
  if (mounted) {
    // Tour suspendue (retour depuis l'accueil) : on la reprend telle quelle.
    if (typeof mounted.isPaused === 'function' && mounted.isPaused()) {
      mounted.resume();
      return;
    }
    return;
  }
  if (loading) return;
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
  // Un premier lancement sur téléphone peut dépasser dix secondes : on rassure
  // plutôt que de laisser une barre immobile.
  const slow = setTimeout(
    () => loader.note('Première ouverture : la tour charge ses étages, encore un instant.'),
    7000
  );
  const stuck = setTimeout(() => {
    loader.fail();
    showFatal({
      title: 'Le chargement prend trop de temps',
      text: 'Le réseau ou l’appareil ralentit la première ouverture. Relance en qualité basse : la tour s’ouvrira plus vite, tu pourras remonter la qualité dans le menu.',
      action: 'Relancer en qualité basse',
      onAction: retryLow,
    });
  }, 30000);
  try {
    const mod = await import('./TowerApp.js');
    loader.set(72);
    loader.note('Construction de la tour…');
    // La tour se ferme par son propre bouton « Quitter » : elle prévient ici,
    // sinon on garderait une tour « montée » fantôme et le jeu retomberait en 2D.
    window.__twOnDispose = () => {
      mounted = null;
    };
    const app = await mod.mountTower();
    if (!app) {
      clearTimeout(slow);
      clearTimeout(stuck);
      loader.fail();
      return;
    }
    await firstFrame(2500);
    clearTimeout(slow);
    clearTimeout(stuck);
    loader.set(100);
    loader.finish();
    mounted = {
      dispose: () => {
        app.dispose();
        mounted = null;
      },
      suspend: app.suspend,
      resume: app.resume,
      isPaused: app.isPaused,
    };
    // On atterrit directement sur l'esplanade du quartier des affaires.
    // Après un vol, on reste sur le toit de la tour d'arrivée.
    setTimeout(() => {
      // Partie déjà quittée entre-temps : on n'ouvre pas le quartier par-dessus l'accueil.
      if (window.__twPaused) return;
      if (window.__epArriveRoof) {
        window.__epArriveRoof = false;
        return;
      }
      openEsplanade();
    }, 900);
  } catch (e) {
    clearTimeout(slow);
    clearTimeout(stuck);
    console.error('Tour 3D', e);
    loader.fail();
    showFatal({
      title: 'Le jeu n’a pas pu démarrer',
      text: 'Ferme les autres onglets du navigateur puis réessaie. Sur téléphone, la première ouverture peut demander quelques secondes.',
      action: 'Relancer en qualité basse',
      onAction: retryLow,
    });
  } finally {
    loading = false;
  }
}