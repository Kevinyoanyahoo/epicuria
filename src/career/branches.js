import { sheet, q, all, toast } from '../growth/ui.js';
import { S, city, level } from './state.js';
import { cityInfo, cityName } from './cities.js';
import { myBranches, api, me } from './cloud.js';
import { cr, spend, earn, fmt } from './wallet.js';
import { branchCard } from './cards.js';

// Filiales : un Boss achète un étage dans une tour, recrute 3 à 8 personnes et
// prend des décisions de management qui produisent un revenu quotidien.
const FLOORS = [
  { floor: 12, price: 100000 },
  { floor: 14, price: 160000 },
  { floor: 16, price: 240000 },
  { floor: 18, price: 320000 },
  { floor: 20, price: 400000 },
];

const ROLES = ['Directeur de filiale', 'Responsable commercial', 'Analyste', 'Ingénieur', 'Juriste', 'Chargé RH', 'Data analyst', 'Chef de projet'];
const NAMES = ['Awa', 'Kwame', 'Nadia', 'Moussa', 'Chidi', 'Fatou', 'Thabo', 'Zola', 'Inès', 'Kofi', 'Léa', 'Yann', 'Sara', 'Bakari'];
const PRIORITIES = [
  { id: 'clients', name: 'Clients', mult: 1.15 },
  { id: 'talents', name: 'Talents', mult: 1.05 },
  { id: 'innovation', name: 'Innovation', mult: 1.25 },
];

const st = { cityId: null, rows: [], uid: null, me: null };

function teamCost(n) {
  return 4000 + n * 1500;
}

function revenueOf(team, priority, budget) {
  const p = PRIORITIES.find((x) => x.id === priority) || PRIORITIES[0];
  const n = (team || []).length;
  return Math.round((700 * n + Math.round((budget || 0) / 2000)) * p.mult);
}

function payDue(rows) {
  const now = Date.now();
  let total = 0;
  (rows || []).forEach((b) => {
    const last = b.lastPaid || now;
    const days = Math.floor((now - last) / 86400000);
    if (days <= 0) return;
    const gain = days * Math.max(0, b.revenuePerDay || 0);
    if (!gain) return;
    total += gain;
    const b44 = api();
    if (b44) b44.entities.Branch.update(b.id, { lastPaid: last + days * 86400000 }).catch(() => {});
  });
  if (total > 0) {
    earn(total);
    toast(`Filiales : ${fmt(total)} crédits encaissés`);
  }
}

function mine() {
  return st.rows || [];
}

function branchCardHtml(b) {
  const info = cityInfo(b.city);
  const team = Array.isArray(b.team) ? b.team : [];
  const free = FLOORS.filter((f) => !mine().some((x) => x.floor === f.floor));
  return `<div class="card" style="border-color:rgba(233,195,122,.45)">
      <div class="pill">${cityName(b.city)} · étage ${b.floor}</div>
      <div class="big" style="margin-top:6px">${b.name || 'Filiale'}</div>
      <div class="muted">${info.markets.join(' · ')}</div>
      <div class="muted" style="margin-top:4px">Revenu : <b>${fmt(b.revenuePerDay)} cr / jour</b> · budget ${fmt(b.budget)} · ${team.length}/8 personnes</div>
      <div class="btnrow" style="margin-top:8px">
        <button class="ghost" data-recruit="${b.id}" style="font-size:11.5px;padding:6px 9px">Recruter (${fmt(teamCost(team.length))} cr)</button>
        <button class="ghost" data-budget="${b.id}" style="font-size:11.5px;padding:6px 9px">Budget +5 000</button>
        <button class="ghost" data-card="${b.id}" style="font-size:11.5px;padding:6px 9px">Carte LinkedIn</button>
      </div>
      <div class="btnrow" style="margin-top:6px">
        ${PRIORITIES.map((p) => `<button class="${b.priority === p.id ? 'go' : 'ghost'}" data-prio="${b.id}:${p.id}" style="font-size:11.5px;padding:6px 9px">${p.name}</button>`).join('')}
      </div>
      <div class="muted" style="margin-top:6px;font-size:11.5px">${team.map((t) => t.name + ' · ' + t.role).join(' — ') || 'Aucune équipe : recrute au moins 3 personnes.'}</div>
    </div>`;
}

function buyHtml() {
  const taken = mine().map((b) => b.floor);
  const free = FLOORS.filter((f) => taken.indexOf(f.floor) < 0);
  if (!free.length) return '<div class="muted">Tous les étages disponibles sont déjà pris.</div>';
  return `<div class="card"><b>Ouvrir une filiale à ${cityName(st.cityId)}</b>
      <div class="muted" style="margin-top:4px">Crédits disponibles : ${fmt(cr())} cr</div>
      <div class="btnrow" style="margin-top:8px;flex-direction:column;gap:6px">
        ${free.map((f) => `<button class="ghost" data-buy="${f.floor}" data-price="${f.price}" style="text-align:left;width:100%"><b>Étage ${f.floor}</b><br><span class="muted" style="font-size:11.5px">${fmt(f.price)} crédits</span></button>`).join('')}
      </div>
    </div>`;
}

function body() {
  const rows = mine();
  return `${rows.length ? rows.map(branchCardHtml).join('') : '<div class="card"><b>Aucune filiale ici</b><div class="muted">Achète un étage, recrute 3 à 8 personnes, puis prends les décisions de management : elles produisent un revenu quotidien.</div></div>'}
    ${buyHtml()}`;
}

function render() {
  sheet(`Filiales · ${cityName(st.cityId)}`, `<div id="epBranchBody">${body()}</div>`);
  wire();
}

function recalc(b) {
  b.revenuePerDay = revenueOf(b.team, b.priority, b.budget);
}

function wire() {
  all('[data-buy]').forEach((btn) => {
    btn.onclick = async () => {
      const floor = Number(btn.getAttribute('data-buy'));
      const price = Number(btn.getAttribute('data-price'));
      if (!spend(price)) {
        toast('Crédits insuffisants');
        return;
      }
      const b44 = api();
      const user = st.me;
      if (!b44 || !user) {
        earn(price);
        toast('Connexion requise');
        return;
      }
      const s = S() || {};
      try {
        await b44.entities.Branch.create({
          ownerUid: user.id,
          ownerName: String(s.name || 'Boss'),
          city: st.cityId,
          floor,
          name: `${String(s.name || 'Boss')} ${cityName(st.cityId)}`,
          team: [],
          revenuePerDay: 0,
          budget: 0,
          priority: 'clients',
          lastPaid: Date.now(),
        });
        toast(`Filiale ouverte à l’étage ${floor}`);
        await reload();
        const fresh = mine().find((x) => x.floor === floor);
        if (fresh) branchCard(fresh, String(s.name || 'Boss'), level());
      } catch (e) {
        earn(price);
        toast('Ouverture impossible');
      }
    };
  });
  all('[data-recruit]').forEach((btn) => {
    btn.onclick = async () => {
      const b = mine().find((x) => x.id === btn.getAttribute('data-recruit'));
      if (!b) return;
      const team = Array.isArray(b.team) ? b.team.slice() : [];
      if (team.length >= 8) {
        toast('Équipe complète (8 personnes)');
        return;
      }
      const cost = teamCost(team.length);
      if (!spend(cost)) {
        toast('Crédits insuffisants');
        return;
      }
      const i = team.length;
      team.push({ name: NAMES[(i * 5 + b.floor) % NAMES.length], role: ROLES[i % ROLES.length], skill: 3 + ((i * 7) % 4) });
      const patch = { team, revenuePerDay: revenueOf(team, b.priority, b.budget) };
      await save(b, patch);
      toast('Recrutement signé');
      render();
    };
  });
  all('[data-budget]').forEach((btn) => {
    btn.onclick = async () => {
      const b = mine().find((x) => x.id === btn.getAttribute('data-budget'));
      if (!b) return;
      if (!spend(5000)) {
        toast('Crédits insuffisants');
        return;
      }
      const budget = (b.budget || 0) + 5000;
      await save(b, { budget, revenuePerDay: revenueOf(b.team, b.priority, budget) });
      render();
    };
  });
  all('[data-prio]').forEach((btn) => {
    btn.onclick = async () => {
      const [id, prio] = btn.getAttribute('data-prio').split(':');
      const b = mine().find((x) => x.id === id);
      if (!b) return;
      await save(b, { priority: prio, revenuePerDay: revenueOf(b.team, prio, b.budget) });
      render();
    };
  });
  all('[data-card]').forEach((btn) => {
    btn.onclick = () => {
      const b = mine().find((x) => x.id === btn.getAttribute('data-card'));
      if (!b) return;
      const s = S() || {};
      branchCard(b, String(s.name || 'Boss'), level());
    };
  });
}

async function save(branch, patch) {
  const b44 = api();
  if (!b44) return;
  try {
    await b44.entities.Branch.update(branch.id, patch);
    Object.assign(branch, patch);
  } catch (e) {
    toast('Enregistrement impossible');
  }
}

async function reload() {
  st.me = await me();
  st.rows = await myBranches(st.cityId);
  payDue(st.rows);
  return st.rows;
}

export async function openBranches(cityId) {
  st.cityId = cityId || city().id;
  sheet(`Filiales · ${cityName(st.cityId)}`, '<div id="epBranchBody"><div class="muted">Chargement…</div></div>');
  try {
    await reload();
  } catch (e) {}
  render();
}