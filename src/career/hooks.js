import { S, career, payDaily, promoPending, onMissionDone, toast } from './state.js';
import { trainingOf } from './data.js';
import { curriculumOf } from './curriculum.js';
import { openOnboarding } from './panels.js';

// Branchements discrets sur le jeu existant : aucune logique du jeu n'est réécrite.
const HINTS = {
  finance: 'vérifie les chiffres et documente le risque avant de trancher',
  tech: 'mesure l’impact réel et documente les limites de ton modèle',
  conformite: 'alerte par écrit et propose une voie conforme',
  commercial: 'cherche l’intérêt réel de l’autre partie avant de céder',
  ingenierie: 'présente les faits, le coût et un plan de rattrapage',
  management: 'écoute la cause avant de sanctionner',
};

function game() {
  try {
    const g = (0, eval)('G');
    if (g) return g;
  } catch (e) {}
  return window.G || null;
}

export function installHooks() {
  if (document.getElementById('epHintStyles') === null) {
    const st = document.createElement('style');
    st.id = 'epHintStyles';
    st.textContent =
      '.epHint{margin:0 0 8px;padding:8px 10px;border-radius:11px;font-size:12.5px;line-height:1.4;color:#f9e6ba;background:rgba(233,195,122,.14);border:1px solid rgba(233,195,122,.4);font-family:var(--ep-font,sans-serif)}';
    document.head.appendChild(st);
  }

  // Inscription au premier lancement, salaire quotidien, palier de promotion.
  let asked = false;
  const notified = new Set();
  const tick = () => {
    const s = S();
    if (!s || !s.name) return;
    if (!asked && !s.city) {
      asked = true;
      openOnboarding();
      return;
    }
    payDaily();
    const p = promoPending();
    if (p && !notified.has(p)) {
      notified.add(p);
      toast(`📈 Palier ${p} atteint : évaluation avec ton manager disponible dans « Ma carrière »`);
    }
  };
  setInterval(tick, 6000);
  setTimeout(tick, 1200);

  // Fautes d'intégrité et de compétence : on lit le journal de mission du jeu.
  let lastLog = -1;
  setInterval(() => {
    const g = game();
    if (!g || !Array.isArray(g.log)) return;
    if (lastLog < 0) {
      lastLog = g.log.length;
      return;
    }
    while (lastLog < g.log.length) {
      onMissionDone(g.log[lastLog]);
      lastLog += 1;
    }
  }, 1500);

  // Option éclairée : environ une décision sur trois quand une formation est suivie.
  const observer = new MutationObserver(() => {
    const box = document.getElementById('opts');
    if (!box) return;
    if (!box.children.length) {
      box.dataset.epHint = '';
      return;
    }
    if (box.dataset.epHint === '1') return;
    box.dataset.epHint = '1';
    const c = career();
    if (!c || !c.trainings.length) return;
    if (Math.random() > 0.34) return;
    const id = c.trainings[Math.floor(Math.random() * c.trainings.length)];
    const t = trainingOf(id);
    if (!t) return;
    const el = document.createElement('div');
    el.className = 'epHint';
    const cur = curriculumOf(id);
    el.textContent = `Grâce à ta formation ${t.name} : ${(cur && cur.reminder) || HINTS[t.comp] || 'appuie ta décision sur des faits vérifiables'}.`;
    box.prepend(el);
    setTimeout(() => el.remove(), 14000);
  });
  observer.observe(document.body, { childList: true, subtree: true });
}