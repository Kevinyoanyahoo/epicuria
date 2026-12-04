import { sheet, q, all, toast } from '../growth/ui.js';
import { S } from './state.js';
import { cityInfo } from './cities.js';
import { me, myDeals, api } from './cloud.js';
import { earn, fmt } from './wallet.js';

// Affaires entre Boss : joint-venture, réponse commune à un appel d'offres,
// prise de participation. Les gains sont partagés selon les termes acceptés.
const TYPES = [
  { id: 'jv', name: 'Joint-venture', desc: 'Un projet commun, les gains partagés.' },
  { id: 'tender', name: 'Appel d’offres en duo', desc: 'Vous répondez ensemble à un appel international.' },
  { id: 'equity', name: 'Prise de participation', desc: 'Tu entres au capital de son activité locale.' },
];

const st = { to: null, type: 'jv', share: 50, amount: 25000, sent: [], got: [], uid: null };

// Les termes d'une affaire viennent d'un autre joueur : jamais insérés tels quels dans le HTML.
const esc = (v) =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};

function pct(n) {
  return Math.max(10, Math.min(90, Math.round(Number(n) || 50)));
}

export async function openDeal(target) {
  st.to = target || st.to;
  if (!st.to || !st.to.uid) {
    toast('Choisis un Boss dans le classement de la ville');
    return;
  }
  st.type = 'jv';
  st.share = 50;
  st.amount = 25000;
  render();
}

function form() {
  const t = st.to || { name: 'Boss' };
  return `<div class="card"><b>Proposer une affaire à ${esc(String(t.name || 'Boss').slice(0, 18))}</b>
      <div class="muted" style="margin-top:4px">Les gains sont partagés selon les termes acceptés.</div>
      <div class="btnrow" style="margin-top:10px;flex-direction:column;gap:6px">
        ${TYPES.map((x) => `<button class="${x.id === st.type ? 'go' : 'ghost'}" data-type="${x.id}" style="text-align:left;width:100%"><b>${x.name}</b><br><span class="muted" style="font-size:11.5px">${x.desc}</span></button>`).join('')}
      </div>
      <div class="muted" style="margin-top:10px">Part des gains pour toi : <b>${st.share} %</b></div>
      <input id="epDealShare" type="range" min="10" max="90" step="5" value="${st.share}" style="width:100%">
      <div class="muted" style="margin-top:8px">Mise engagée (crédits)</div>
      <input id="epDealAmount" type="number" min="0" step="5000" value="${st.amount}" style="width:100%;border-radius:10px;padding:9px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.16);color:#f4efe4;font-family:inherit">
    </div>
    <div class="btnrow"><button class="go" id="epDealSend" style="flex:1">Envoyer la proposition</button></div>`;
}

function render() {
  sheet('Proposer une affaire', `<div id="epDealBody">${form()}</div>`);
  wire();
}

function wire() {
  all('[data-type]').forEach((b) => {
    b.onclick = () => {
      st.type = b.getAttribute('data-type');
      const host = document.getElementById('epDealBody');
      if (host) host.innerHTML = form();
      wire();
    };
  });
  const range = document.getElementById('epDealShare');
  if (range) range.oninput = () => {
    st.share = pct(range.value);
  };
  const amount = document.getElementById('epDealAmount');
  if (amount) amount.oninput = () => {
    st.amount = Math.max(0, Math.round(Number(amount.value) || 0));
  };
  const send = document.getElementById('epDealSend');
  if (send) send.onclick = submit;
}

async function submit() {
  const b = api();
  const user = await me();
  if (!b || !user) {
    toast('Connexion requise pour envoyer une affaire');
    return;
  }
  const s = S() || {};
  try {
    await b.entities.Deal.create({
      fromUid: user.id,
      fromName: String(s.name || 'Boss'),
      toUid: st.to.uid,
      toName: String(st.to.name || 'Boss'),
      type: st.type,
      terms: { share: st.share, amount: st.amount },
      status: 'proposed',
    });
    toast('Proposition envoyée');
    openDeals();
  } catch (e) {
    toast('Proposition impossible');
  }
}

function dealRow(d, incoming) {
  const t = TYPES.find((x) => x.id === d.type) || TYPES[0];
  // Termes reçus d'un autre joueur : ramenés à des nombres bornés avant tout affichage.
  const share = Math.max(0, Math.min(100, Math.round(num(d.terms && d.terms.share, 50))));
  const amount = Math.max(0, Math.round(num(d.terms && d.terms.amount, 0)));
  const status = d.status || 'proposed';
  const label = status === 'accepted' ? '✅ Acceptée' : status === 'declined' ? '✕ Refusée' : '⏳ En attente';
  return `<div class="card" style="padding:10px 12px">
    <b>${t.name}</b> <span class="muted" style="font-size:11.5px">· ${label}</span>
    <div class="muted" style="margin-top:4px">${incoming ? 'De ' + esc(String(d.fromName || 'Boss').slice(0, 16)) : 'À ' + esc(String(d.toName || 'Boss').slice(0, 16))} · part ${share} % · mise ${fmt(amount)} cr</div>
    ${incoming && status === 'proposed' ? `<div class="btnrow" style="margin-top:7px"><button class="go" data-accept="${esc(d.id)}" data-uid="${esc(d.fromUid)}" data-share="${share}" data-amount="${amount}" style="font-size:11.5px;padding:6px 10px">Accepter</button><button class="ghost" data-decline="${esc(d.id)}" style="font-size:11.5px;padding:6px 10px">Refuser</button></div>` : ''}
  </div>`;
}

export async function openDeals() {
  sheet('Mes affaires', '<div id="epDealsBody"><div class="muted">Chargement…</div></div>');
  const data = await myDeals();
  st.sent = data.sent || [];
  st.got = data.got || [];
  st.uid = data.uid;
  const host = document.getElementById('epDealsBody');
  if (!host) return;
  host.innerHTML = `
    <div class="card"><b>Reçues</b><div style="display:flex;flex-direction:column;gap:7px;margin-top:8px">
      ${st.got.length ? st.got.map((d) => dealRow(d, true)).join('') : '<div class="muted">Aucune proposition reçue.</div>'}
    </div></div>
    <div class="card"><b>Envoyées</b><div style="display:flex;flex-direction:column;gap:7px;margin-top:8px">
      ${st.sent.length ? st.sent.map((d) => dealRow(d, false)).join('') : '<div class="muted">Aucune proposition envoyée.</div>'}
    </div></div>`;
  all('[data-accept]').forEach((b) => {
    b.onclick = async () => {
      const id = b.getAttribute('data-accept');
      const share = Number(b.getAttribute('data-share')) || 50;
      const amount = Number(b.getAttribute('data-amount')) || 0;
      const b44 = api();
      try {
        await b44.entities.Deal.update(id, { status: 'accepted' });
      } catch (e) {
        toast('Acceptation impossible');
        return;
      }
      // Gains partagés : le porteur touche sa part de la mise, l'autre le reste.
      const mine = Math.round((amount * share) / 100);
      if (mine > 0) earn(mine);
      toast(`Affaire acceptée · ${fmt(mine)} cr crédités`);
      openDeals();
    };
  });
  all('[data-decline]').forEach((b) => {
    b.onclick = async () => {
      const b44 = api();
      try {
        await b44.entities.Deal.update(b.getAttribute('data-decline'), { status: 'declined' });
        toast('Proposition refusée');
      } catch (e) {}
      openDeals();
    };
  });
}