import { g, setG } from './store.js';
import { sheet, toast } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { dayKey, daysBetween } from './clock.js';
import { S, save, career } from '../career/state.js';

// Journée de travail : pointage quotidien, prime de présence qui grandit avec la
// série, et trois tâches courtes (5 minutes au total) payées en une fois.
const POOL = [
  { id: 'mission', label: 'Terminer une mission ou un comité' },
  { id: 'district', label: 'Passer par l’esplanade du quartier' },
  { id: 'ville', label: 'Ouvrir le fil de ta ville' },
  { id: 'season', label: 'Voter l’épisode de la semaine' },
  { id: 'offres', label: 'Consulter les offres d’emploi' },
  { id: 'formation', label: 'Ouvrir le catalogue de formations' },
  { id: 'entreprise', label: 'Faire le point sur ton entreprise' },
];

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function today() {
  const key = dayKey();
  const w = g().work || {};
  if (w.date === key) return w;
  const y = dayKey(new Date(Date.now() - 86400000));
  const streak = w.last === y ? Number(w.streak) || 0 : 0;
  const h = hash(key);
  const list = [];
  for (let i = 0; i < 3; i++) list.push(POOL[(h + i * 3) % POOL.length].id);
  const fresh = { date: key, pointed: w.date === key ? !!w.pointed : false, streak, last: w.last || '', tasks: list, done: [], claimed: false };
  setG({ work: fresh });
  return fresh;
}

export function workState() {
  return today();
}

export function streak() {
  return Number(today().streak) || 0;
}

export function needPoint() {
  return !today().pointed;
}

export function point() {
  const w = today();
  if (w.pointed) {
    toast('Journée déjà pointée');
    return { ok: false };
  }
  const c = career();
  const y = dayKey(new Date(Date.now() - 86400000));
  const next = w.last === y ? (Number(w.streak) || 0) + 1 : 1;
  const prime = Math.min(400, 50 * next);
  const s = S();
  let salary = 0;
  if (s && c && c.salary && c.status === 'employe') {
    try {
      salary = typeof window.payDaily === 'function' ? Number(window.payDaily()) || 0 : 0;
    } catch (e) {
      salary = 0;
    }
  }
  if (s) {
    s.cr = Math.round((s.cr || 0) + prime);
    save();
  }
  setG({ work: Object.assign({}, w, { pointed: true, last: w.date, streak: next }) });
  toast(`Pointage · série ${next} jour${next > 1 ? 's' : ''} · +${fmt(prime)} crédits${salary ? ` · salaire ${fmt(salary)}` : ''}`);
  return { ok: true, prime, salary, streak: next };
}

export function mark(kind) {
  const w = today();
  if (!w.tasks || w.tasks.indexOf(kind) < 0) return false;
  if (w.done.indexOf(kind) >= 0) return false;
  const done = w.done.concat(kind);
  setG({ work: Object.assign({}, w, { done }) });
  if (done.length === w.tasks.length) toast('🎯 Les trois tâches du jour sont faites : récompense à récupérer');
  return true;
}

export function tasksDone() {
  const w = today();
  return (w.done || []).length;
}

export function canClaim() {
  const w = today();
  return !w.claimed && (w.done || []).length >= (w.tasks || []).length;
}

export function claim() {
  const w = today();
  if (!canClaim()) {
    toast('Termine les trois tâches du jour');
    return { ok: false };
  }
  const s = S();
  const cr = 120 + 30 * (Number(w.streak) || 0);
  const xp = 40;
  if (s) {
    s.cr = Math.round((s.cr || 0) + cr);
    s.pts = Math.round((s.pts || 0) + xp);
    save();
  }
  setG({ work: Object.assign({}, w, { claimed: true }) });
  toast(`✅ Tâches du jour : +${fmt(cr)} crédits · +${xp} XP`);
  openWorkday();
  return { ok: true, cr, xp };
}

export function openWorkday() {
  bind('wdPoint', () => {
    point();
    openWorkday();
  });
  bind('wdClaim', () => claim());
  const w = today();
  const s = S();
  const c = career();
  const prime = Math.min(400, 50 * ((Number(w.streak) || 0) + 1));
  const salary = c && c.salary && c.status === 'employe' ? c.salary : 0;
  const rows = (w.tasks || [])
    .map((id) => {
      const t = POOL.find((x) => x.id === id) || { label: id };
      const ok = (w.done || []).indexOf(id) >= 0;
      return `<div class="card" style="display:flex;gap:10px;align-items:center;margin-bottom:6px"><span style="font-size:18px">${ok ? '✅' : '⬜'}</span><div><b>${esc(t.label)}</b></div></div>`;
    })
    .join('');
  const reward = 120 + 30 * (Number(w.streak) || 0);
  sheet(
    'Journée de travail',
    `<div class="card"><b>Série de ${Number(w.streak) || 0} jour${(Number(w.streak) || 0) > 1 ? 's' : ''}</b>
      <div class="muted">${w.pointed ? 'Journée pointée. Reviens demain pour prolonger la série.' : `Pointage : ${salary ? `salaire du jour ${fmt(salary)} crédits + ` : ''}prime de présence ${fmt(prime)} crédits.`}</div>
      <div class="btnrow">${w.pointed ? '' : '<button class="go" onclick="__epAct.wdPoint()">Pointer ma journée</button>'}</div></div>
    <h4>Les trois tâches du jour · 5 minutes</h4>${rows}
    <div class="card"><b>Récompense groupée</b><div class="muted">${fmt(reward)} crédits et 40 XP quand les trois tâches sont faites.</div>
      <div class="btnrow"><button class="${canClaim() ? 'go' : 'ghost'}" onclick="__epAct.wdClaim()" ${canClaim() ? '' : 'disabled'}>${w.claimed ? 'Récompense reçue' : 'Récupérer'}</button></div></div>
    <div class="muted">Crédits : 🪙 ${fmt((s && s.cr) || 0)}</div>`
  );
}