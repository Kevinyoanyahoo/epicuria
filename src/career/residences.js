import { sheet } from '../growth/ui.js';
import { level, toast } from './state.js';
import { cr, fmt } from './wallet.js';
import { SIZES, ACCESS, sizeOf, myApartments, directory, buy, updateApt, saveDecor, countVisit, payEntry, claimPayouts, myEarnings, me } from './apartments.js';
import { renderGrid, openDecorEditor, prestigeOf } from './decorEditor.js';

// Résidences : achat, décoration, annuaire, visites et gains du propriétaire.
let tab = 'mine';
let sel = null;
let data = { mine: [], dir: [], earn: { pending: 0, paid: 0, visits: 0 } };
let loaded = false;

export async function openResidences(next) {
  if (next) tab = next;
  sheet('Résidences', '<div class="card"><b>Chargement…</b><div class="muted">Les appartements de la ville arrivent.</div></div>');
  if (!loaded) {
    await claimPayouts();
    const [mine, dir, earn] = await Promise.all([myApartments(), directory(), myEarnings()]);
    data = { mine, dir, earn };
    loaded = true;
  }
  draw();
}

const accessOf = (id) => ACCESS.find((a) => a.id === id) || ACCESS[0];

function bar() {
  const T = [
    ['mine', 'Mes résidences'],
    ['buy', 'Acheter'],
    ['directory', 'Annuaire'],
  ];
  return `<div style="display:flex;gap:6px;margin-bottom:10px">${T.map(
    ([id, label]) =>
      `<button data-tab="${id}" style="flex:1;padding:9px;border-radius:11px;border:1px solid rgba(255,255,255,.14);background:${tab === id ? 'linear-gradient(180deg,#f9e6ba,#e9c37a)' : 'rgba(255,255,255,.05)'};color:${tab === id ? '#1b1226' : '#f4efe4'};font:inherit;font-size:12.5px;font-weight:800;cursor:pointer">${label}</button>`
  ).join('')}</div>`;
}

function mineHtml() {
  if (!data.mine.length)
    return `<div class="card"><b>Aucun appartement</b><div class="muted">Un studio coûte 2 000 crédits, le penthouse doré 500 000 (niveau 45).</div>
      <div class="btnrow"><button class="go" data-tab="buy" style="flex:1">Voir les appartements</button></div></div>`;
  const earn = data.earn;
  return `<div class="card"><b>Mes gains</b><div class="muted">${fmt(earn.paid)} crédits encaissés · ${fmt(earn.pending)} en attente · ${earn.visits} visite(s) payée(s)</div></div>
    ${data.mine
      .map((a) => {
        const acc = accessOf(a.access);
        return `<div class="card">
          <b>${a.name || 'Mon appartement'} <span class="pill">${sizeOf(a.size).name}</span></b>
          <div class="muted">Prestige ${a.prestige || 0} · ${a.visits || 0} visite(s) · ${acc.label}${a.access === 'paid' ? ` · ${fmt(a.entryFee || 0)} cr` : ''}</div>
          <div class="btnrow">
            <button class="go" data-decor="${a.id}" style="flex:1">Décorer</button>
            <button class="ghost" data-visit="${a.id}">Voir</button>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px">${ACCESS.map(
            (m) => `<button data-acc="${a.id}" data-mode="${m.id}" style="padding:6px 9px;border-radius:999px;border:1px solid ${a.access === m.id ? '#e9c37a' : 'rgba(255,255,255,.16)'};background:${a.access === m.id ? 'rgba(233,195,122,.2)' : 'transparent'};color:${a.access === m.id ? '#f9e6ba' : '#cdc4dd'};font:inherit;font-size:11.5px;font-weight:700;cursor:pointer">${m.label}</button>`
          ).join('')}</div>
          ${a.access === 'paid' ? `<div class="btnrow"><input id="fee-${a.id}" type="number" min="10" max="5000" value="${a.entryFee || 100}" style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.25);color:#fff;font:inherit"><button class="ghost" data-fee="${a.id}">Prix d’entrée</button></div>` : ''}
        </div>`;
      })
      .join('')}`;
}

function buyHtml() {
  return `<div class="muted" style="margin-bottom:10px">${fmt(cr())} crédits · niveau ${level()}</div>
    ${SIZES.map((s) => {
      const lock = level() < s.req;
      const rich = cr() >= s.price;
      return `<div class="card" style="display:flex;align-items:center;gap:10px">
        <div style="flex:1"><b>${s.name}</b><div class="muted">${s.cols}×${s.rows} cases · ${s.price === 2000 ? 'entrée de gamme' : s.id === 'penthouse' ? 'vue sur le fleuve' : 'vue sur la ville'}${lock ? ` · niveau ${s.req}` : ''}</div></div>
        <button class="go" data-size="${s.id}" style="min-width:118px" ${lock || !rich ? 'disabled' : ''}>${fmt(s.price)} cr</button>
      </div>`;
    }).join('')}
    <div class="btnrow"><input id="epAptName" maxlength="24" placeholder="Nom de l’appartement" style="flex:1;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.25);color:#fff;font:inherit"></div>`;
}

function dirHtml() {
  if (!data.dir.length) return `<div class="card"><b>Aucun appartement publié</b><div class="muted">Les premiers propriétaires apparaîtront ici, triés par prestige.</div></div>`;
  return data.dir
    .map(
      (a) => `<div class="card" style="display:flex;align-items:center;gap:10px">
      <div style="flex:1"><b>${a.name || 'Appartement'}</b>
        <div class="muted">${a.ownerName || 'Joueur'} · ${sizeOf(a.size).name} · prestige ${a.prestige || 0} · ${a.visits || 0} visite(s)</div>
        <div class="muted">${accessOf(a.access).label}${a.access === 'paid' ? ` · ${fmt(a.entryFee || 0)} cr` : ''}</div></div>
      <button class="go" data-enter="${a.id}" style="min-width:96px">Entrer</button>
    </div>`
    )
    .join('');
}

function visitHtml(a) {
  return `<div class="card"><b>${a.name || 'Appartement'} <span class="pill">${sizeOf(a.size).name}</span></b>
      <div class="muted">${a.ownerName || 'Joueur'} · prestige ${a.prestige || 0} · ${a.visits || 0} visite(s)</div>
      <div style="margin-top:10px">${renderGrid(a, a.decor || [], { small: (a.layout && a.layout.cols) > 8 })}</div></div>
    <div class="btnrow"><button class="ghost" data-tab="directory" style="flex:1">Retour à l’annuaire</button></div>`;
}

function payHtml(a) {
  return `<div class="card"><b>${a.name || 'Appartement'}</b>
      <div class="muted">Entrée payante de ${fmt(a.entryFee || 0)} crédits, reversés à ${a.ownerName || 'son propriétaire'} (90 %).</div>
      <div class="muted">Ton solde : ${fmt(cr())} crédits.</div>
      <div class="btnrow"><button class="go" id="epAptPay" style="flex:1">Payer ${fmt(a.entryFee || 0)} cr</button></div>
      <div class="btnrow"><button class="ghost" data-tab="directory">Annuler</button></div></div>`;
}

function draw() {
  const a = sel;
  let body = mineHtml();
  if (tab === 'buy') body = buyHtml();
  else if (tab === 'directory') body = dirHtml();
  else if (tab === 'visit' && a) body = visitHtml(a);
  else if (tab === 'pay' && a) body = payHtml(a);
  else if (tab === 'decor' && a) body = '<div id="epDecorHost"></div><div class="btnrow"><button class="ghost" data-tab="mine" style="flex:1">Retour</button></div>';
  sheet('Résidences', bar() + body);
  wire();
  if (tab === 'decor' && a)
    openDecorEditor(a, a.decor || [], (decor, prestige) => {
      a.decor = decor;
      a.prestige = prestige;
      saveDecor(a, decor, prestige);
    });
}

function byId(list, id) {
  return list.find((x) => String(x.id) === String(id)) || null;
}

function wire() {
  Array.from(document.querySelectorAll('.epG [data-tab]')).forEach((b) => {
    b.onclick = () => {
      tab = b.getAttribute('data-tab');
      draw();
    };
  });
  Array.from(document.querySelectorAll('.epG [data-size]')).forEach((b) => {
    b.onclick = async () => {
      const nameEl = document.getElementById('epAptName');
      const rec = await buy(b.getAttribute('data-size'), nameEl ? nameEl.value : '');
      if (rec) {
        loaded = false;
        data.mine = [rec, ...data.mine];
        tab = 'mine';
        draw();
      }
    };
  });
  Array.from(document.querySelectorAll('.epG [data-enter]')).forEach((b) => {
    b.onclick = () => enter(byId(data.dir, b.getAttribute('data-enter')));
  });
  Array.from(document.querySelectorAll('.epG [data-visit]')).forEach((b) => {
    b.onclick = () => {
      sel = byId(data.mine, b.getAttribute('data-visit'));
      tab = 'visit';
      draw();
    };
  });
  Array.from(document.querySelectorAll('.epG [data-decor]')).forEach((b) => {
    b.onclick = () => {
      sel = byId(data.mine, b.getAttribute('data-decor'));
      tab = 'decor';
      draw();
    };
  });
  Array.from(document.querySelectorAll('.epG [data-acc]')).forEach((b) => {
    b.onclick = async () => {
      const apt = byId(data.mine, b.getAttribute('data-acc'));
      const mode = b.getAttribute('data-mode');
      if (!apt) return;
      const fee = mode === 'paid' ? Math.min(5000, Math.max(10, Math.round(apt.entryFee || 100))) : 0;
      apt.access = mode;
      apt.entryFee = fee;
      await updateApt(apt, { access: mode, entryFee: fee });
      toast(`Accès : ${accessOf(mode).label}`);
      draw();
    };
  });
  Array.from(document.querySelectorAll('.epG [data-fee]')).forEach((b) => {
    b.onclick = async () => {
      const apt = byId(data.mine, b.getAttribute('data-fee'));
      const input = document.getElementById('fee-' + b.getAttribute('data-fee'));
      if (!apt || !input) return;
      const fee = Math.min(5000, Math.max(10, Math.round(Number(input.value) || 100)));
      apt.entryFee = fee;
      await updateApt(apt, { entryFee: fee });
      toast(`Entrée à ${fmt(fee)} crédits`);
      draw();
    };
  });
  const pay = document.getElementById('epAptPay');
  if (pay)
    pay.onclick = async () => {
      const r = await payEntry(sel);
      if (r.ok) {
        toast(r.paid ? `Entrée payée : ${fmt(r.paid)} crédits` : 'Entrée libre');
        tab = 'visit';
        loaded = false;
        draw();
        return;
      }
      toast(r.reason === 'credits' ? 'Crédits insuffisants' : r.reason === 'account' ? 'Crée ton compte pour payer' : r.reason === 'self' ? 'C’est déjà chez toi' : 'Paiement impossible');
    };
}

async function enter(apt) {
  if (!apt) return;
  const a = apt.access || 'open';
  if (a === 'closed') {
    toast('Cet appartement est fermé');
    return;
  }
  if (a === 'friends') {
    toast('Réservé aux amis du propriétaire');
    return;
  }
  const u = await me();
  const mine = u && apt.ownerUid === u.id;
  if (!mine && a === 'paid') {
    sel = apt;
    tab = 'pay';
    draw();
    return;
  }
  if (!mine) {
    if (a === 'bell') toast('Tu sonnes : le propriétaire t’ouvre');
    countVisit(apt);
  }
  sel = apt;
  tab = 'visit';
  draw();
}

export function apartmentPrestige(decor) {
  return prestigeOf(decor);
}