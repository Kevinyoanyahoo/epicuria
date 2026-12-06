import { base44 } from '@/api/base44Client';
import { colleagueById, SPONTANEOUS } from './colleagues.js';
import { career } from '@/career/state.js';
import playerChat from '@/tower/playerChat.js';

// Chat d'étage : les vrais joueurs présents écrivent, 4 à 6 collègues non
// joueurs répondent depuis leur métier. 20 questions par jour, réponses
// fréquentes mises en cache, badge « Esprit d'équipe » à la première aide
// demandée avant une décision de mission.
const DAILY = 20;
const KEY_QUOTA = 'epicuria.teamchat';
const KEY_CACHE = 'epicuria.teamcache';
const KEY_BADGE = 'epicuria.teambadge';

const CSS = `
#epTeamBtn{position:fixed;left:14px;top:calc(146px + env(safe-area-inset-top));right:auto;bottom:auto;z-index:32;display:flex;align-items:center;gap:8px;
  padding:10px 14px;border-radius:999px;border:1px solid rgba(233,195,122,.4);background:linear-gradient(180deg,rgba(41,31,58,.95),rgba(20,14,31,.95));
  color:#f4efe4;font-family:var(--ep-font,'Outfit',sans-serif);font-size:13px;font-weight:700;cursor:pointer;backdrop-filter:blur(8px);
  box-shadow:0 10px 24px rgba(0,0,0,.4)}
#epTeamBtn:hover{border-color:#e9c37a}
#epTeamBtn.hide{display:none}
#epTeam{position:fixed;right:12px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:40;display:none;flex-direction:column;
  width:min(380px,calc(100vw - 24px));height:min(64vh,520px);border-radius:16px;overflow:hidden;
  border:1px solid rgba(233,195,122,.28);background:linear-gradient(180deg,#221a33,#140f20);color:#f4efe4;
  font-family:var(--ep-font,'Outfit',sans-serif);box-shadow:0 24px 60px rgba(0,0,0,.55)}
#epTeam.on{display:flex}
#epTeam header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(233,195,122,.08)}
#epTeam header b{font-size:13.5px;letter-spacing:.01em}
#epTeam header small{display:block;font-size:11px;color:#a89ab8;font-weight:500}
#epTeam .epSpacer{flex:1}
#epTeamQuota{font-size:11.5px;font-weight:700;color:#e9c37a;border:1px solid rgba(233,195,122,.4);border-radius:999px;padding:3px 9px;white-space:nowrap}
#epTeamBadge{display:none;font-size:11px;font-weight:700;color:#1b1226;background:linear-gradient(180deg,#f9e6ba,#e9c37a);border-radius:999px;padding:3px 8px;white-space:nowrap}
#epTeamBadge.on{display:inline-block}
#epTeamClose{background:none;border:0;color:#a89ab8;font-size:16px;cursor:pointer;padding:2px 4px}
#epTeamLog{flex:1;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
#epTeam .epMsg{max-width:92%;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07)}
#epTeam .epMsg.mine{align-self:flex-end;background:rgba(233,195,122,.16);border-color:rgba(233,195,122,.35)}
#epTeam .epMsg.mate{background:rgba(122,208,255,.08);border-color:rgba(122,208,255,.25)}
#epTeam .epMsgTop{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:2px}
#epTeam .epMsgTop b{font-size:12px}
#epTeam .epMsgTop i{font-style:normal;font-size:11px;color:#a89ab8}
#epTeam .epTag{font-size:9.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#1b1226;background:#7ad0ff;border-radius:999px;padding:1px 6px}
#epTeam .epMsg p{margin:0;font-size:13px;line-height:1.45}
#epTeam .epSys{align-self:center;font-size:11.5px;color:#a89ab8;text-align:center;padding:2px 8px}
#epTeam form{display:flex;gap:6px;padding:8px 10px;border-top:1px solid rgba(255,255,255,.1)}
#epTeam form input{flex:1;min-width:0;padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.3);color:#f4efe4;font-family:inherit;font-size:13.5px}
#epTeam form button{padding:9px 13px;border-radius:10px;border:0;background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;font-weight:800;font-family:inherit;font-size:13px;cursor:pointer}
#epTeam form button:disabled{opacity:.5;cursor:default}
#epTeam .epNote{margin:0;padding:0 12px 10px;font-size:10.5px;color:#8d8299;line-height:1.4}
#epTeam .epChatTabs{display:flex;gap:6px;padding:8px 10px}
#epTeam .epChatTabs button{flex:1;padding:8px 6px;border:1px solid rgba(233,195,122,.25);border-radius:8px;background:transparent;color:var(--ep-text,#f4efe4);font:600 12px var(--ep-font,sans-serif);cursor:pointer}
#epTeam .epChatTabs button.on{background:var(--ep-gold,#e9c37a);color:#1b1226}
#epTeam .epLocalLog{flex:1;min-height:0;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
#epTeam .epLocalLog b{font-size:11px;color:var(--ep-gold,#e9c37a)}
#epTeam .epMsg{overflow-wrap:anywhere}
#epTeamQuota[hidden]{display:none}
@media (max-width:760px){
  #epTeam{left:8px;right:8px;bottom:calc(84px + env(safe-area-inset-bottom));width:auto;height:min(62vh,460px)}
  #epTeamBtn{left:12px;top:calc(136px + env(safe-area-inset-top));font-size:12px;padding:9px 12px}
}
`;

const esc = (s) =>
  String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const today = () => new Date().toISOString().slice(0, 10);

function readQuota() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY_QUOTA) || 'null');
    if (raw && raw.date === today()) return { date: raw.date, count: Number(raw.count) || 0 };
  } catch (e) {}
  return { date: today(), count: 0 };
}

function writeQuota(q) {
  try {
    localStorage.setItem(KEY_QUOTA, JSON.stringify(q));
  } catch (e) {}
}

function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY_CACHE) || 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch (e) {}
  return {};
}

function writeCache(map) {
  try {
    const keep = {};
    const now = Date.now();
    Object.keys(map).forEach((k) => {
      if (map[k] && now - map[k].t < 86400000) keep[k] = map[k];
    });
    localStorage.setItem(KEY_CACHE, JSON.stringify(keep));
  } catch (e) {}
}

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

const badgeEarned = () => {
  try {
    return localStorage.getItem(KEY_BADGE) === '1';
  } catch (e) {
    return false;
  }
};

export function installFloorChat({ getContext, getUid, inMission, onSend }) {
  if (window.__epFloorChat) return window.__epFloorChat;

  const style = document.createElement('style');
  style.id = 'epTeamCss';
  style.textContent = CSS;
  document.head.appendChild(style);

  const btn = document.createElement('button');
  btn.id = 'epTeamBtn';
  btn.type = 'button';
  btn.textContent = 'Chat de l’étage';

  const panel = document.createElement('div');
  panel.id = 'epTeam';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Chat de l’étage');
  panel.innerHTML = `<header>
      <div><b>Chat de l’étage</b><small>Joueurs présents et aide des collègues IA</small></div>
      <span class="epSpacer"></span>
      <span id="epTeamBadge">🏅 Esprit d’équipe</span>
      <span id="epTeamQuota"></span>
      <button id="epTeamClose" type="button" aria-label="Fermer">✕</button>
    </header>
    <div id="epTeamLog" aria-live="polite"></div>
    <form id="epTeamForm"><input id="epTeamIn" maxlength="240" autocomplete="off" placeholder="Pose ta question à l’équipe…" aria-label="Ta question"><button id="epTeamSend" type="submit">Envoyer</button></form>
    <p class="epNote">20 questions par jour. Les collègues aident à réfléchir, ils ne donnent jamais la réponse d’une mission.</p>`;

  document.body.appendChild(btn);
  document.body.appendChild(panel);

  const log = panel.querySelector('#epTeamLog');
  const quotaEl = panel.querySelector('#epTeamQuota');
  const badgeEl = panel.querySelector('#epTeamBadge');
  const input = panel.querySelector('#epTeamIn');
  const sendBtn = panel.querySelector('#epTeamSend');
  const form = panel.querySelector('#epTeamForm');

  let busy = false;
  let missionMarked = false;
  const local = playerChat({ panel, onSend, isAiBusy: () => busy });
  panel.addEventListener('keydown', (event) => event.stopPropagation());

  const quota = readQuota();
  if (badgeEarned()) badgeEl.classList.add('on');

  function refreshQuota() {
    const left = Math.max(0, DAILY - quota.count);
    quotaEl.textContent = `${left}/${DAILY} aujourd’hui`;
  }
  refreshQuota();

  function push({ who, role, text, mine, mate, sys }) {
    const row = document.createElement('div');
    if (sys) {
      row.className = 'epSys';
      row.textContent = text;
    } else {
      row.className = `epMsg${mine ? ' mine' : ''}${mate ? ' mate' : ''}`;
      row.innerHTML = `<div class="epMsgTop"><b>${esc(who)}</b>${mate ? '<span class="epTag">Collègue</span>' : ''}${role ? `<i>${esc(role)}</i>` : ''}</div><p>${esc(text)}</p>`;
    }
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  function pushColleague(id, text) {
    const person = colleagueById(id);
    return push({ who: person.name, role: person.role, text, mate: true });
  }

  function awardBadge() {
    if (badgeEarned()) return;
    try {
      localStorage.setItem(KEY_BADGE, '1');
    } catch (e) {}
    badgeEl.classList.add('on');
    push({ sys: true, text: 'Badge débloqué : Esprit d’équipe. Demander de l’aide fait toujours progresser.' });
    const c = career();
    if (c && c.rel) {
      c.rel.network = Math.min(100, (Number(c.rel.network) || 0) + 2);
      try {
        if (typeof window.save === 'function') window.save();
      } catch (e) {}
    }
    try {
      if (typeof window.SFX === 'object' && window.SFX && window.SFX.blip) window.SFX.blip(880);
    } catch (e) {}
  }

  // Le joystick ne doit jamais passer par-dessus la conversation.
  function stick(away) {
    const joy = document.getElementById('epJoystick');
    if (joy) joy.classList.toggle('away', !!away);
  }

  function open() {
    panel.classList.add('on');
    btn.classList.add('hide');
    stick(true);
    setTimeout(() => input.focus(), 60);
    if (!log.children.length) {
      push({ sys: true, text: 'Tes collègues de l’étage sont là. Pose ta question, ils répondent depuis leur métier.' });
    }
  }

  function close() {
    panel.classList.remove('on');
    btn.classList.remove('hide');
    stick(false);
  }

  async function ask(text) {
    const question = String(text || '').trim().slice(0, 240);
    if (!question || busy) return;
    if (quota.count >= DAILY) {
      push({ sys: true, text: 'Tu as posé tes 20 questions du jour. L’équipe te répond dès demain.' });
      return;
    }
    push({ who: 'Toi', text: question, mine: true });
    input.value = '';
    // Les questions aux collègues IA ne sont jamais diffusées aux joueurs.
    if (inMission && inMission()) awardBadge();

    const ctx = typeof getContext === 'function' ? getContext() || {} : {};
    const key = `${norm(ctx.floor)}|${Math.floor((Number(ctx.level) || 1) / 3)}|${norm(question)}`;
    const cache = readCache();
    const hit = cache[key];
    if (hit && Date.now() - hit.t < 86400000 && Array.isArray(hit.replies)) {
      hit.replies.forEach((r) => pushColleague(r.id, r.text));
      return;
    }

    busy = true;
    sendBtn.disabled = true;
    const typing = push({ sys: true, text: 'L’équipe réfléchit…' });
    quota.count += 1;
    writeQuota(quota);
    refreshQuota();
    try {
      const res = await base44.functions.invoke('floorChat', {
        question,
        context: ctx,
        uid: typeof getUid === 'function' ? getUid() : null,
      });
      const replies = (res && res.data && Array.isArray(res.data.replies) ? res.data.replies : []).slice(0, 3);
      typing.remove();
      if (!replies.length) {
        push({ sys: true, text: 'Personne n’a répondu cette fois. Reformule ta question en une phrase.' });
      } else {
        replies.forEach((r) => pushColleague(r.id, r.text));
        cache[key] = { t: Date.now(), replies: replies.map((r) => ({ id: r.id, text: r.text })) };
        writeCache(cache);
      }
    } catch (e) {
      typing.remove();
      // Hors ligne ou réseau chargé : l'équipe répond avec ce qu'elle sait déjà.
      const person = colleagueById('koffi');
      pushColleague(person.id, 'Le réseau de l’étage est saturé, je te réponds de mémoire : reformule ta question et réessaie dans un instant.');
    } finally {
      busy = false;
      local.update();
      if (!local.active) input.focus();
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (local.active) local.send(input.value);
    else ask(input.value);
  });
  btn.addEventListener('click', open);
  panel.querySelector('#epTeamClose').addEventListener('click', close);

  // Une intervention spontanée par mission au maximum.
  function notifyMission(title) {
    if (missionMarked) return;
    missionMarked = true;
    if (Math.random() > 0.45) return;
    const ids = Object.keys(SPONTANEOUS);
    const id = ids[Math.floor(Math.random() * ids.length)];
    const lines = SPONTANEOUS[id];
    const text = lines[Math.floor(Math.random() * lines.length)];
    pushColleague(id, title ? `${text}` : text);
    if (!panel.classList.contains('on')) {
      btn.classList.add('ping');
      setTimeout(() => btn.classList.remove('ping'), 4000);
    }
  }

  function pushPlayer(name, text, mine, ts) {
    if (text) local.add(name || 'Joueur', text, mine, ts);
  }

  // Le bouton ne doit jamais apparaître sur l'écran de création.
  const watch = setInterval(() => {
    const create = document.getElementById('sCreate');
    // Dans le quartier, les boutons de droite occupent déjà le bas de l'écran.
    const away = !!(create && create.classList.contains('on')) || !!window.__epDistrict;
    if (away && panel.classList.contains('on')) close();
    btn.classList.toggle('hide', away || panel.classList.contains('on'));
  }, 600);

  const api = {
    open,
    close,
    ask,
    pushPlayer,
    setRoom: local.setRoom,
    setPresence: local.setPresence,
    setStatus: local.setStatus,
    notifyMission,
    dispose() {
      clearInterval(watch);
      style.remove();
      btn.remove();
      panel.remove();
      delete window.__epFloorChat;
    },
  };
  window.__epFloorChat = api;
  return api;
}