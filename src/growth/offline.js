import { api, me, myBranches } from '../career/cloud.js';
import { startup } from '../career/startup/company.js';
import { S, save, city, career } from '../career/state.js';
import { g, setG } from './store.js';
import { lastSeen, stampSeen } from './clock.js';
import { sheet, toast } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { isClub } from './club.js';
import { notify } from './notify.js';

// Revenus pendant l'absence : appartements, filiales, entreprise et
// investissements continuent de produire, avec un plafond de 24 heures.
const CAP_H = 24;

function rows(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return res.items || [];
}

async function apartmentsPerDay() {
  const b = api();
  if (!b || !b.entities || !b.entities.Apartment) return 0;
  const user = await me();
  if (!user) return 0;
  try {
    const list = rows(await b.entities.Apartment.filter({ ownerUid: user.id }, { limit: 10 }));
    return list.reduce((n, a) => n + 18 + Math.min(90, (Number(a.visits) || 0) * 2), 0);
  } catch (e) {
    return 0;
  }
}

async function branchesPerDay() {
  const list = await myBranches(city().id);
  return list.reduce((n, b) => n + (Number(b.revenuePerDay) || 0), 0);
}

function companyPerDay() {
  const c = startup();
  if (!c || c.status !== 'active') return 0;
  const rev = Number(c.revenue) || 0;
  const rounds = Array.isArray(c.rounds) ? c.rounds.reduce((n, r) => n + (Number(r.amount) || 0), 0) : 0;
  return Math.round(rev / 30 + rounds * 0.0006);
}

export async function sources() {
  const out = [];
  const apt = await apartmentsPerDay();
  if (apt > 0) out.push({ id: 'apt', label: 'Appartements (visites)', perDay: apt });
  const br = await branchesPerDay();
  if (br > 0) out.push({ id: 'branch', label: 'Filiales', perDay: br });
  const co = companyPerDay();
  if (co > 0) out.push({ id: 'company', label: 'Entreprise et investissements', perDay: co });
  return out;
}

// Montant dû depuis la dernière visite, plafonné à 24 heures.
export async function due(now) {
  const from = lastSeen();
  if (!from) return { hours: 0, amount: 0, parts: [] };
  const hours = Math.min(CAP_H, Math.max(0, ((now || Date.now()) - from) / 3600000));
  if (hours < 0.2) return { hours, amount: 0, parts: [] };
  const parts = await sources();
  const mult = isClub() ? 2 : 1;
  const list = parts.map((p) => ({ label: p.label, amount: Math.round((p.perDay * hours) / 24 * mult) })).filter((p) => p.amount > 0);
  const amount = list.reduce((n, p) => n + p.amount, 0);
  return { hours, amount, parts: list, club: mult > 1 };
}

export async function collect() {
  const d = await due();
  if (!d.amount) {
    stampSeen();
    return 0;
  }
  const s = S();
  if (s) {
    s.cr = Math.round((s.cr || 0) + d.amount);
    save();
  }
  stampSeen();
  toast(`Pendant ton absence : +${fmt(d.amount)} crédits`);
  return d.amount;
}

export async function openOffline() {
  bind('ofClaim', async () => {
    await collect();
    if (typeof window.hideSheet === 'function') window.hideSheet();
  });
  const d = await due();
  if (!d.amount) {
    sheet(
      'Pendant ton absence',
      `<div class="card"><b>Aucun revenu pour l’instant</b>
        <div class="muted">Les appartements, les filiales, ton entreprise et tes investissements produisent des crédits pendant que tu es hors ligne, dans la limite de 24 heures.</div></div>`
    );
    return;
  }
  const rowsHtml = d.parts
    .map((p) => `<div class="card" style="display:flex;justify-content:space-between;margin-bottom:6px"><span>${esc(p.label)}</span><b>+${fmt(p.amount)}</b></div>`)
    .join('');
  sheet(
    'Pendant ton absence',
    `<div class="card"><div class="muted">${d.hours >= CAP_H ? '24 heures de production (plafond atteint)' : Math.round(d.hours * 60) + ' minutes d’absence'}</div>
      <div class="big">+${fmt(d.amount)} crédits</div>${d.club ? '<div class="pill">Club Epicuria · revenus doublés</div>' : ''}</div>
    ${rowsHtml}
    <div class="btnrow"><button class="go" onclick="__epAct.ofClaim()">Récupérer</button></div>`
  );
}

export function initOffline() {
  const leave = () => stampSeen();
  window.addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
  });
  // Au retour sur l'onglet, on signale ce qui a été produit.
  document.addEventListener('visibilitychange', async () => {
    if (!document.hidden) return;
  });
}

export async function greet() {
  const d = await due();
  if (d.amount > 0) {
    const apt = d.parts.find((p) => p.label.indexOf('Appartements') === 0);
    if (apt) notify('Ton appartement a reçu des visites', `+${Math.round(apt.amount)} crédits à récupérer`);
    await openOffline();
  } else stampSeen();
}

export function currentCareer() {
  return career() || null;
}

export function offlineState() {
  return g().offline || {};
}

export function setOfflineState(v) {
  setG({ offline: v || {} });
}