import { api, me, cityPlayers } from '../career/cloud.js';
import { S, save, city } from '../career/state.js';
import { g, setG } from './store.js';
import { sheet, toast, playerName } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { weekKey } from './clock.js';
import { mark } from './workday.js';
import { level } from '../career/state.js';

// Cabinets entre amis : 2 à 6 joueurs d'une même ville, un bureau commun dans la
// tour, un objectif hebdomadaire collectif et des missions en coopération.
const MAX_MEMBERS = 6;
const ROLES = ['Analyste', 'Négociateur', 'Porte-parole'];

const COOP = [
  {
    t: 'Le dossier de la ZLECAf',
    s: 'Un client veut s’implanter dans trois pays. Le cabinet a une semaine.',
    steps: [
      { q: 'Par où commencer ?', o: [['Cartographier les barrières douanières', 60], ['Copier l’étude d’un concurrent', 20], ['Demander un délai au client', 30]] },
      { q: 'Qui parle au client ?', o: [['Le porte-parole, avec le dossier validé', 70], ['Chacun son tour, sans brief', 25], ['Le plus ancien, sans préparation', 35]] },
      { q: 'Comment conclure ?', o: [['Un pilote sur un pays, avec indicateurs', 80], ['Une promesse de couverture totale', 30], ['Reporter la décision', 20]] },
    ],
  },
  {
    t: 'La levée de fonds du cabinet',
    s: 'Un fonds veut entrer au capital. Le cabinet doit parler d’une seule voix.',
    steps: [
      { q: 'Le récit de croissance ?', o: [['Des preuves par mission livrée', 75], ['Une projection ambitieuse', 40], ['Le charisme du fondateur', 30]] },
      { q: 'La valorisation ?', o: [['Une fourchette argumentée', 70], ['Le prix le plus haut', 35], ['Ce que le fonds propose', 45]] },
      { q: 'La gouvernance ?', o: [['Un pacte clair et écrit', 80], ['Une poignée de main', 25], ['Une clause floue', 20]] },
    ],
  },
];

function rows(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return res.items || [];
}

async function myMember(user) {
  const b = api();
  if (!b || !user) return null;
  try {
    const list = rows(await b.entities.CabinetMember.filter({ uid: user.id }, { limit: 5 }));
    return list[0] || null;
  } catch (e) {
    return null;
  }
}

async function membersOf(cabinetId) {
  const b = api();
  if (!b) return [];
  try {
    return rows(await b.entities.CabinetMember.filter({ cabinetId }, { sort: '-score', limit: 10 }));
  } catch (e) {
    return [];
  }
}

async function cityCabinets() {
  const b = api();
  if (!b) return [];
  try {
    return rows(await b.entities.Cabinet.filter({ city: city().id }, { limit: 20 }));
  } catch (e) {
    return [];
  }
}

async function ranking() {
  const b = api();
  if (!b) return [];
  try {
    const list = rows(await b.entities.CabinetMember.filter({ city: city().id, week: weekKey() }, { limit: 200 }));
    const by = {};
    list.forEach((m) => {
      const k = m.cabinetId;
      if (!by[k]) by[k] = { id: k, name: m.cabinetName || 'Cabinet', score: 0, n: 0 };
      by[k].score += Number(m.score) || 0;
      by[k].n += 1;
    });
    return Object.values(by).sort((a, b2) => b2.score - a.score).slice(0, 5);
  } catch (e) {
    return [];
  }
}

export async function addScore(n) {
  const b = api();
  const user = await me();
  if (!b || !user) return;
  const m = await myMember(user);
  if (!m) return;
  try {
    await b.entities.CabinetMember.update(m.id, { score: (Number(m.score) || 0) + n, week: weekKey() });
  } catch (e) {}
}

export async function openCabinet() {
  bind('cbCreate', async () => {
    const el = document.getElementById('cbName');
    const name = (el && el.value.trim()) || '';
    if (name.length < 3) {
      toast('Nom du cabinet trop court');
      return;
    }
    await createCabinet(name);
    openCabinet();
  });
  bind('cbJoin', async (id) => {
    await join(id);
    openCabinet();
  });
  bind('cbLeave', async () => {
    const b = api();
    const user = await me();
    const m = await myMember(user);
    if (b && m) {
      try {
        await b.entities.CabinetMember.delete(m.id);
      } catch (e) {}
    }
    setG({ cabinet: null });
    toast('Tu as quitté le cabinet');
    openCabinet();
  });
  bind('cbCoop', () => openCoop());

  const user = await me();
  if (!user) {
    sheet('Cabinet', '<div class="card"><b>Connexion requise</b><div class="muted">Les cabinets réunissent de vrais joueurs de ta ville : connecte-toi pour en créer un ou en rejoindre un.</div></div>');
    return;
  }
  const m = await myMember(user);
  if (m) {
    const list = await membersOf(m.cabinetId);
    const total = list.reduce((n, x) => n + (Number(x.score) || 0), 0);
    const rank = await ranking();
    const cab = (await cityCabinets()).find((c) => c.id === m.cabinetId);
    const obj = (cab && Number(cab.objective)) || 1200;
    const members = list
      .map((x) => `<div class="card" style="display:flex;justify-content:space-between;margin-bottom:6px"><span>${esc(x.name || 'Membre')} · ${esc(x.role || 'Analyste')}</span><b>${fmt(x.score || 0)}</b></div>`)
      .join('');
    const board = rank.map((r, i) => `<div class="card" style="display:flex;justify-content:space-between;margin-bottom:6px"><span>${i + 1}. ${esc(r.name)} · ${r.n} membres</span><b>${fmt(r.score)}</b></div>`).join('');
    sheet(
      'Mon cabinet',
      `<div class="card"><b>${esc(m.cabinetName || 'Cabinet')}</b>
        <div class="muted">Objectif hebdomadaire : ${fmt(total)} / ${fmt(obj)} points.</div>
        <div class="bar" style="margin-top:8px"><i style="width:${Math.min(100, Math.round((total / obj) * 100))}%"></i></div>
        <div class="muted" style="margin-top:6px">Semaine ${weekKey().slice(6)} · ${list.length}/${MAX_MEMBERS} membres</div></div>
      <h4>Membres</h4>${members}
      <div class="btnrow"><button class="go" onclick="__epAct.cbCoop()">Mission de coopération</button>
        <button class="ghost" onclick="__epAct.cbLeave()">Quitter</button></div>
      <h4>Classement des cabinets · ${esc(city().name)}</h4>${board || '<div class="muted">Aucun cabinet classé cette semaine.</div>'}`
    );
    return;
  }
  const list = await cityCabinets();
  const rowsHtml = await Promise.all(
    list.map(async (c) => {
      const ms = await membersOf(c.id);
      const full = ms.length >= MAX_MEMBERS;
      return `<div class="card" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><div><b>${esc(c.name)}</b><div class="muted">${ms.length}/${MAX_MEMBERS} membres · objectif ${fmt(c.objective || 1200)}</div></div>
        <button class="ghost" ${full ? 'disabled' : ''} onclick="__epAct.cbJoin('${c.id}')">${full ? 'Complet' : 'Rejoindre'}</button></div>`;
    })
  );
  sheet(
    'Cabinet entre amis',
    `<div class="card"><b>Créer un cabinet</b><div class="muted">2 à 6 joueurs de ${esc(city().name)}, un bureau commun dans la tour, un objectif hebdomadaire.</div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><input id="cbName" placeholder="Nom du cabinet" maxlength="28" style="flex:1;min-width:160px;padding:10px;border-radius:10px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.16);color:#f4efe4;font-family:inherit" />
      <button class="go" onclick="__epAct.cbCreate()">Créer</button></div></div>
    <h4>Cabinet de ta ville</h4>${rowsHtml.join('') || '<div class="muted">Aucun cabinet pour l’instant : crée le premier.</div>'}`
  );
}

async function createCabinet(name) {
  const b = api();
  const user = await me();
  if (!b || !user) return;
  try {
    const cab = await b.entities.Cabinet.create({
      name: name.slice(0, 28),
      city: city().id,
      ownerUid: user.id,
      ownerName: playerName(),
      objective: 1200,
      week: weekKey(),
      open: true,
    });
    await b.entities.CabinetMember.create({
      cabinetId: cab.id,
      cabinetName: cab.name,
      city: city().id,
      uid: user.id,
      name: playerName(),
      role: 'Analyste',
      score: 0,
      week: weekKey(),
    });
    setG({ cabinet: { id: cab.id, name: cab.name } });
    toast('Cabinet créé');
  } catch (e) {
    toast('Création impossible pour le moment');
  }
}

async function join(id) {
  const b = api();
  const user = await me();
  if (!b || !user) return;
  try {
    const cab = await b.entities.Cabinet.get(id);
    const ms = await membersOf(id);
    if (ms.length >= MAX_MEMBERS) {
      toast('Cabinet complet');
      return;
    }
    await b.entities.CabinetMember.create({
      cabinetId: id,
      cabinetName: cab.name,
      city: cab.city,
      uid: user.id,
      name: playerName(),
      role: 'Analyste',
      score: 0,
      week: weekKey(),
    });
    setG({ cabinet: { id, name: cab.name } });
    toast(`Tu rejoins ${cab.name}`);
  } catch (e) {
    toast('Impossible de rejoindre ce cabinet');
  }
}

function openCoop() {
  const m = COOP[Math.floor(Math.random() * COOP.length)];
  let step = 0;
  let gain = 0;
  const role = ROLES[Math.floor(Math.random() * ROLES.length)];
  const draw = () => {
    bind('coPick', (i) => {
      const o = m.steps[step].o[Number(i)];
      gain += o[1];
      step += 1;
      if (step < m.steps.length) draw();
      else finish();
    });
    sheet(
      `Coopération · ${m.t}`,
      `<div class="card"><b>Ton rôle : ${role}</b><div class="muted">${esc(m.s)}</div></div>
      <div class="card"><b>${esc(m.steps[step].q)}</b><div class="muted">Étape ${step + 1}/${m.steps.length}</div></div>
      ${m.steps[step].o.map((o, i) => `<div class="card" style="cursor:pointer" onclick="__epAct.coPick(${i})"><b>${esc(o[0])}</b></div>`).join('')}`
    );
  };
  const finish = async () => {
    const s = S();
    const cr = 80 + gain * 2;
    if (s) {
      s.cr = Math.round((s.cr || 0) + cr);
      save();
    }
    await addScore(Math.round(gain / 2));
    mark('mission');
    sheet(
      'Bilan du cabinet',
      `<div class="card"><b>${gain} points de coopération</b><div class="muted">${gain >= 190 ? 'Le cabinet a parlé d’une seule voix.' : gain >= 120 ? 'Dossier solide, quelques frictions.' : 'Le client a senti les désaccords.'}</div>
        <div class="big" style="margin-top:8px">+${fmt(cr)} crédits</div>
        <div class="muted">+${Math.round(gain / 2)} points pour l’objectif hebdomadaire du cabinet.</div></div>`
    );
  };
  draw();
}

export async function cabinetRank() {
  const r = await ranking();
  return r;
}

export async function cityMates(limit) {
  return cityPlayers(city().id, limit || 8);
}

export function myCabinet() {
  return g().cabinet || null;
}

export function levelOf() {
  return level();
}