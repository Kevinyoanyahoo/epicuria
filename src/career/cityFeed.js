import { sheet, q, all, toast } from '../growth/ui.js';
import { city, level, S } from './state.js';
import { cityInfo, ambassadors, isAmbassador } from './cities.js';
import { syncProfile, cityPlayers, cityPosts, addPost, reportPost, onlineIn, me } from './cloud.js';
import { fmt } from './wallet.js';
import { openDeal, openDeals } from './deals.js';
import { ambassadorCard } from './cards.js';

// Réseau social local : fil de la ville, classement, joueurs en ligne.
const BAD = ['merde', 'connard', 'salope', 'pute', 'enculé', 'encule', 'nique', 'bâtard', 'batard', 'fdp', 'ntm', 'abruti'];
export function clean(t) {
  let out = String(t || '');
  BAD.forEach((w) => {
    out = out.replace(new RegExp(w, 'gi'), '•••');
  });
  return out.slice(0, 240);
}

const KINDS = [
  ['post', 'Message'],
  ['annonce', 'Annonce'],
  ['offre', 'Offre'],
  ['victoire', 'Victoire'],
];

const st = { cityId: null, posts: [], rank: [], online: [], uid: null, me: null, busy: false };

function timeAgo(ts) {
  const d = Math.max(0, Date.now() - (ts || 0));
  const m = Math.floor(d / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.floor(h / 24)} j`;
}

function myUid() {
  return (st.me && st.me.id) || st.uid || null;
}

function friends() {
  const s = S();
  if (!s) return [];
  if (!Array.isArray(s.friends)) s.friends = [];
  return s.friends;
}

async function load() {
  const id = st.cityId;
  const meRow = await me();
  st.me = meRow;
  st.uid = meRow ? meRow.id : null;
  const s = S() || {};
  await syncProfile({
    name: String(s.name || 'Joueur'),
    xp: Math.max(0, Math.round(s.pts || 0)),
    city: id,
    isBoss: !!s.boss,
  });
  const [posts, rank] = await Promise.all([cityPosts(id), cityPlayers(id, 12)]);
  st.posts = posts;
  st.rank = rank;
  st.online = onlineIn(id);
  // Rang local publié sur le profil public.
  const pos = rank.findIndex((p) => p.uid === st.uid);
  if (pos >= 0) syncProfile({ cityRank: pos + 1 });
  // Ambassadeurs du pays : les trois Boss les mieux classés de la ville.
  window.__epAmbassadors = ambassadors(rank);
  window.__epMeAmb = isAmbassador(st.uid, rank);
  if (typeof window.__epRefreshTag === 'function') window.__epRefreshTag();
}

function postRow(p) {
  const kind = (KINDS.find((k) => k[0] === p.type) || KINDS[0])[1];
  const mine = p.authorUid === myUid();
  return `<div class="card" style="padding:10px 12px">
    <div class="muted" style="font-size:11.5px;display:flex;justify-content:space-between;gap:8px">
      <span>${p.type !== 'post' ? `<b style="color:#f9e6ba">${kind}</b> · ` : ''}${escapeHtml(String(p.authorName || 'Joueur').slice(0, 18))}</span>
      <span>${timeAgo(p.createdAt)}</span>
    </div>
    <div style="margin-top:6px;line-height:1.4;white-space:pre-wrap">${escapeHtml(p.text)}</div>
    <div class="btnrow" style="margin-top:6px">
      ${mine ? '' : `<button class="ghost" data-report="${p.id}" style="font-size:11.5px;padding:6px 10px">Signaler</button>`}
    </div>
  </div>`;
}

function escapeHtml(t) {
  return String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function rankRow(p, i, amb) {
  const mine = p.uid === myUid();
  const boss = !!p.isBoss;
  return `<div class="card" style="padding:9px 11px;${mine ? 'border-color:rgba(233,195,122,.55)' : ''}">
    <div style="display:flex;align-items:center;gap:9px">
      <b style="width:22px;color:${i < 3 ? '#f9e6ba' : '#a89ab8'}">${i + 1}</b>
      <div style="flex:1;min-width:0">
        <b>${escapeHtml(String(p.name || 'Joueur').slice(0, 18))}</b>${boss ? ' 👑' : ''}
        <div class="muted" style="font-size:11.5px">${fmt(p.xp || 0)} XP${amb ? ' · 🏅 ' + cityInfo(st.cityId).title : ''}</div>
      </div>
      ${mine ? '<span class="pill">Moi</span>' : boss ? `<button class="ghost" data-deal="${p.uid}" data-name="${escapeHtml(p.name || 'Boss')}" style="font-size:11.5px;padding:6px 9px">Proposer une affaire</button>` : ''}
    </div>
  </div>`;
}

function onlineRow(p) {
  const uid = p.uid;
  const friend = uid && friends().indexOf(uid) >= 0;
  return `<div class="card" style="padding:9px 11px">
    <div style="display:flex;align-items:center;gap:8px">
      <div style="flex:1;min-width:0"><b>${escapeHtml(String(p.nm || 'Joueur').slice(0, 16))}</b> <span class="muted" style="font-size:11.5px">niv ${Math.max(1, Math.round(Number(p.lv) || 1))}</span></div>
      <button class="ghost" data-msg="${uid || ''}" data-name="${escapeHtml(p.nm || '')}" style="font-size:11.5px;padding:6px 9px">Message</button>
      <button class="ghost" data-friend="${uid || ''}" style="font-size:11.5px;padding:6px 9px">${friend ? 'Ami ✓' : 'Ajouter en ami'}</button>
    </div>
  </div>`;
}

function body() {
  const info = cityInfo(st.cityId);
  const name = st.cityId.charAt(0).toUpperCase() + st.cityId.slice(1);
  const pos = st.rank.findIndex((p) => p.uid === myUid());
  const feed = st.posts.length ? st.posts.map(postRow).join('') : '<div class="muted">Aucune publication pour le moment. Lance le fil de la ville.</div>';
  const rank = st.rank.length ? st.rank.map((p, i) => rankRow(p, i, isAmbassador(p.uid, st.rank))).join('') : '<div class="muted">Classement en cours de chargement.</div>';
  const online = st.online.length ? st.online.map(onlineRow).join('') : '<div class="muted">Personne d’autre dans la ville pour l’instant.</div>';
  return `<div class="card" style="border-color:rgba(233,195,122,.5)">
      <div class="pill">${name}</div>
      <div class="big" style="margin-top:6px">${info.country}</div>
      <div class="muted">${info.waterName} · ${info.markets.join(' · ')}</div>
      <div class="muted" style="margin-top:4px">${pos >= 0 ? `Ton rang local : ${pos + 1}<sup>e</sup>` : 'Rang local en cours de calcul'} · ${st.online.length} joueur(s) en ligne</div>
      ${isAmbassador(myUid(), st.rank) ? '<div class="btnrow" style="margin-top:8px"><button class="go" id="epAmbCard" style="flex:1">Ma carte Ambassadeur</button></div>' : ''}
    </div>
    <div class="card">
      <b>Publier dans la ville</b>
      <textarea id="epCityTxt" maxlength="240" rows="3" placeholder="Une annonce, une offre, une victoire…"
        style="width:100%;margin-top:8px;border-radius:11px;padding:10px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.16);color:#f4efe4;font-family:inherit;font-size:14px;resize:vertical"></textarea>
      <div class="btnrow" style="margin-top:8px">
        ${KINDS.map((k, i) => `<button class="${i === 0 ? 'go' : 'ghost'}" data-kind="${k[0]}" style="font-size:12px;padding:7px 11px">${k[1]}</button>`).join('')}
      </div>
      <div class="btnrow" style="margin-top:8px"><button class="go" id="epCitySend" style="flex:1">Publier dans ${name}</button></div>
    </div>
    <div class="card"><b>Fil de la ville</b><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">${feed}</div></div>
    <div class="card"><b>Classement local</b><div style="display:flex;flex-direction:column;gap:7px;margin-top:8px">${rank}</div></div>
    <div class="card"><b>Joueurs de la ville en ligne</b><div style="display:flex;flex-direction:column;gap:7px;margin-top:8px">${online}</div></div>
    <div class="btnrow"><button class="ghost" id="epDealsBtn" style="flex:1">Mes affaires</button></div>`;
}

let kind = 'post';

function render() {
  const host = document.getElementById('epCityBody');
  if (!host) return;
  host.innerHTML = body();
  wire();
}

function wire() {
  all('[data-kind]').forEach((b) => {
    b.onclick = () => {
      kind = b.getAttribute('data-kind');
      all('[data-kind]').forEach((x) => {
        x.className = x === b ? 'go' : 'ghost';
        x.style.fontSize = '12px';
        x.style.padding = '7px 11px';
      });
    };
  });
  const send = document.getElementById('epCitySend');
  if (send) send.onclick = publish;
  all('[data-report]').forEach((b) => {
    b.onclick = async () => {
      const p = st.posts.find((x) => x.id === b.getAttribute('data-report'));
      await reportPost(p);
      toast('Publication signalée');
      st.posts = await cityPosts(st.cityId);
      render();
    };
  });
  all('[data-deal]').forEach((b) => {
    b.onclick = () => openDeal({ uid: b.getAttribute('data-deal'), name: b.getAttribute('data-name') });
  });
  all('[data-msg]').forEach((b) => {
    b.onclick = () => messageTo({ uid: b.getAttribute('data-msg'), nm: b.getAttribute('data-name') });
  });
  all('[data-friend]').forEach((b) => {
    b.onclick = () => {
      const uid = b.getAttribute('data-friend');
      if (!uid) return;
      const list = friends();
      const i = list.indexOf(uid);
      if (i >= 0) list.splice(i, 1);
      else list.push(uid);
      try {
        if (typeof window.save === 'function') window.save();
      } catch (e) {}
      toast(i >= 0 ? 'Retiré de tes amis' : 'Ajouté à tes amis');
      render();
    };
  });
  const deals = document.getElementById('epDealsBtn');
  if (deals) deals.onclick = () => openDeals();
  const amb = document.getElementById('epAmbCard');
  if (amb) amb.onclick = () => ambassadorCard(String((S() || {}).name || 'Boss'), level());
}

async function publish() {
  const txt = document.getElementById('epCityTxt');
  const text = clean(txt ? txt.value : '');
  if (!text.trim()) {
    toast('Écris d’abord un message');
    return;
  }
  const row = await addPost({ city: st.cityId, text, type: kind });
  if (!row) {
    toast('Publication impossible hors connexion');
    return;
  }
  st.posts = await cityPosts(st.cityId);
  render();
}

// Message direct : passe par le chat de l'étage quand on est dans la tour.
function messageTo(p) {
  if (!p.uid) return;
  const txt = window.prompt(`Message à ${p.nm || 'ce joueur'}`);
  if (!txt) return;
  const text = clean(txt).trim();
  if (!text) return;
  if (typeof window.__epSay === 'function') window.__epSay(`@${p.nm} ${text}`);
  else addPost({ city: st.cityId, text: `@${p.nm} ${text}`, type: 'post' }).then(() => toast('Message publié dans le fil de la ville'));
}

export async function openCity() {
  const c = city();
  st.cityId = c.id;
  st.posts = [];
  st.rank = [];
  st.online = [];
  sheet(`Ma ville · ${c.name}`, '<div id="epCityBody"><div class="muted">Chargement du fil…</div></div>');
  try {
    await load();
  } catch (e) {}
  render();
}