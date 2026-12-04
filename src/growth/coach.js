import { sheet, toast } from './ui.js';
import { bind, esc } from './act.js';
import { g, setG } from './store.js';
import { trainingOf } from '../career/data.js';
import { career, hasTraining, level, track } from '../career/state.js';
import { api } from '../career/cloud.js';

// Coach IA : après chaque mission, un débrief de trente secondes qui relie les
// décisions du joueur à une compétence réelle et propose la formation adaptée.
const SKILLS = {
  L: { name: 'Leadership et décision', train: 'leadership', why: 'Tu as arbitré avec d’autres personnes autour de la table.' },
  C: { name: 'Communication et influence', train: 'prise-de-parole', why: 'Tes arguments ont fait bouger un interlocuteur.' },
  R: { name: 'Risques et gouvernance', train: 'droit-affaires', why: 'Tu as pesé les conséquences avant de t’engager.' },
  V: { name: 'Valeur et usage de l’IA', train: 'ia-generative', why: 'Tu as relié une technologie à un résultat métier.' },
};

const STRONG = [
  'Tu as tenu la décision jusqu’au bout, sans changer de cap sous pression.',
  'Tu as posé la bonne question avant de proposer une solution.',
  'Tu as protégé la relation sans renoncer à l’exigence.',
];
const WEAK = [
  'Tu as choisi vite sans vérifier l’hypothèse principale.',
  'Tu as laissé l’autre partie fixer le cadre de la discussion.',
  'Tu as sous-estimé le coût de la mise en œuvre.',
];

function pick(arr, seed) {
  return arr[Math.abs(seed) % arr.length];
}

export function lastDebrief() {
  return g().debrief || null;
}

function localText(payload) {
  const comp = payload.comp || {};
  const keys = Object.keys(SKILLS);
  const best = keys.reduce((a, b) => ((comp[b] || 0) > (comp[a] || 0) ? b : a), 'L');
  const worst = keys.reduce((a, b) => ((comp[b] || 0) < (comp[a] || 0) ? b : a), 'L');
  const seed = String(payload.mid || '').length + Math.round(payload.score || 0);
  return {
    best,
    worst,
    text: `${pick(STRONG, seed)} ${SKILLS[best].why} À travailler : ${SKILLS[worst].name.toLowerCase()}. ${pick(WEAK, seed + 3)}`,
    train: SKILLS[worst].train,
  };
}

// Le débrief ne s'ouvre jamais par-dessus l'écran de résultats : il attend le
// retour au bureau, sinon il recouvre le bouton « Retour à l'Office ».
let pending = null;

function resultsOpen() {
  const el = document.getElementById('sEnd');
  return !!(el && el.classList.contains('on'));
}

export function flushDebrief() {
  const st = pending;
  pending = null;
  if (st) openDebrief(st);
}

export function installCoachHook() {
  if (window.__epCoachHook) return;
  window.__epCoachHook = true;
  // L'écran de résultats passe au-dessus des panneaux : ses boutons restent cliquables.
  const style = document.createElement('style');
  style.id = 'epCoachCss';
  style.textContent = '#sEnd{position:relative;z-index:34}';
  document.head.appendChild(style);
  const fn = window.startPlaza;
  if (typeof fn !== 'function' || fn.__epCoach) return;
  const wrapped = function (...args) {
    const out = fn.apply(this, args);
    setTimeout(flushDebrief, 900);
    return out;
  };
  wrapped.__epCoach = true;
  window.startPlaza = wrapped;
}

export function debrief(payload) {
  if (!payload) return;
  const d = localText(payload);
  const st = { mid: payload.mid, grade: payload.grade, score: payload.score, best: d.best, worst: d.worst, text: d.text, train: d.train, at: Date.now() };
  setG({ debrief: st });
  if (resultsOpen()) pending = st;
  else openDebrief(st);
  // Le texte est ensuite enrichi par l'IA, sans bloquer le joueur.
  const b = api();
  if (b && b.functions && b.functions.invoke) {
    b.functions
      .invoke('growthAI', { action: 'coach', mission: payload.mid, grade: payload.grade, score: payload.score, comp: payload.comp, level: level(), track: track().id })
      .then((res) => {
        const out = res && (res.data || res);
        if (out && out.text) {
          const merged = Object.assign({}, st, { text: String(out.text).slice(0, 420), train: out.train || st.train, ai: true });
          setG({ debrief: merged });
          const el = document.getElementById('coachText');
          if (el) el.textContent = merged.text;
        }
      })
      .catch(() => {});
  }
}

export function openDebrief(st) {
  const d = st || lastDebrief();
  if (!d) {
    toast('Aucun débrief pour l’instant : termine une mission');
    return;
  }
  bind('coTrain', (id) => {
    if (typeof window.hideSheet === 'function') window.hideSheet();
    if (typeof window.EPCareer === 'object' && window.EPCareer.trainings) window.EPCareer.trainings();
  });
  const t = trainingOf(d.train);
  const c = career();
  const owned = t && hasTraining(t.id);
  sheet(
    'Débrief du coach · 30 secondes',
    `<div class="card"><b>Compétence travaillée : ${esc(SKILLS[d.best] ? SKILLS[d.best].name : d.best)}</b>
      <div class="muted" id="coachText">${esc(d.text)}</div></div>
    ${t ? `<div class="card"><b>Formation conseillée : ${esc(t.name)}</b><div class="muted">${owned ? 'Déjà certifiée.' : `${t.cost} crédits · ${c && c.trainings ? 'catalogue de formations' : 'catalogue'}`}</div>
      <div class="btnrow">${owned ? '' : `<button class="go" onclick="__epAct.coTrain('${t.id}')">Ouvrir la formation</button>`}</div></div>` : ''}
    <div class="muted">Le coach relit tes décisions, jamais tes notes. Il ne débloque ni XP ni promotion.</div>`
  );
}

export function openCoach() {
  openDebrief();
}

export function skills() {
  return SKILLS;
}