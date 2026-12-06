import { installStyles, sheet, toast } from './ui.js';
import { esc, fmt, bind } from './act.js';
import { g } from './store.js';
import { balance, entries } from './ledger.js';
import { level, city, career } from '../career/state.js';
import { energy, energyMax, openEnergy } from './energy.js';
import { openWorkday, needPoint, canClaim } from './workday.js';
import { openCabinet } from './cabinet.js';
import { openSeason } from './season.js';
import { openAgenda } from './agenda.js';
import { openClub, isClub } from './club.js';
import { openAlbum } from './collection.js';
import { openRival, rival } from './rival.js';
import { openCoach } from './coach.js';
import { openMentor } from './mentor.js';
import { openAdult } from './adult.js';
import { openOffline } from './offline.js';
import { ask as askNotify, permission } from './notify.js';

// Téléphone du jeu : une seule entrée (touche T ou bouton) vers toutes les applis.
const CSS = `
#epPhoneBtn{position:fixed;left:14px;top:calc(86px + env(safe-area-inset-top));right:auto;bottom:auto;z-index:26;width:52px;height:52px;border-radius:16px;
  border:1px solid rgba(233,195,122,.45);background:linear-gradient(180deg,rgba(41,31,58,.96),rgba(18,12,28,.96));color:#f9e6ba;
  font-size:22px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 14px 30px rgba(0,0,0,.45);backdrop-filter:blur(8px)}
#epPhoneBtn i{position:absolute;top:7px;right:8px;width:8px;height:8px;border-radius:50%;background:#e9c37a;display:none}
#epPhoneBtn.dot i{display:block}
#epPhone{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;background:rgba(8,5,14,.72);backdrop-filter:blur(6px)}
#epPhone.on{display:flex}
#epPhone .ph{width:min(420px,96vw);max-height:min(760px,92vh);display:flex;flex-direction:column;border-radius:26px;overflow:hidden;
  border:1px solid rgba(233,195,122,.28);background:linear-gradient(180deg,#221933,#120c1c);box-shadow:0 30px 70px rgba(0,0,0,.6);font-family:var(--ep-font,'Outfit',sans-serif);color:#f4efe4}
#epPhone .bar{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;font-size:11.5px;color:#a89ab8;border-bottom:1px solid rgba(255,255,255,.07)}
#epPhone .bar b{color:#f9e6ba;font-size:12px}
#epPhone .screen{overflow-y:auto;padding:14px 14px 18px;flex:1}
#epPhone .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
#epPhone .app{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 4px;border-radius:16px;border:1px solid rgba(255,255,255,.08);
  background:rgba(255,255,255,.045);cursor:pointer;color:#f4efe4;font-family:inherit;font-size:11px;text-align:center;line-height:1.2}
#epPhone .app:hover{border-color:rgba(233,195,122,.5);background:rgba(233,195,122,.1)}
#epPhone .app span{font-size:20px}
#epPhone h5{margin:16px 2px 8px;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#e9c37a}
#epPhone .foot{padding:10px 14px;border-top:1px solid rgba(255,255,255,.07);display:flex;gap:8px}
#epPhone .foot button{flex:1;padding:10px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#f4efe4;font-family:inherit;font-weight:600;cursor:pointer}
@media (max-width:760px){#epPhoneBtn{left:12px;top:calc(80px + env(safe-area-inset-top));width:48px;height:48px}}
`;

function dyn(path, name) {
  return import(path).then((m) => (typeof m[name] === 'function' ? m[name]() : null)).catch(() => toast('Application indisponible'));
}

const APPS = [
  { id: 'day', icon: '📋', label: 'Pointage', run: () => openWorkday() },
  { id: 'miss', icon: '🎯', label: 'Missions', run: () => openMissions() },
  { id: 'msg', icon: '✉️', label: 'Messages', run: () => openMessages() },
  { id: 'jobs', icon: '💼', label: 'Offres', run: () => (window.EPCity && window.EPCity.jobs ? window.EPCity.jobs() : dyn('../career/startup/jobs.js', 'openJobBoard')) },
  { id: 'bank', icon: '🏦', label: 'Banque', run: () => openBank() },
  { id: 'map', icon: '🗺️', label: 'Carte', run: () => dyn('../career/panels.js', 'openDistrictMap') },
  { id: 'home', icon: '🏠', label: 'Immobilier', run: () => dyn('../career/residences.js', 'openResidences') },
  { id: 'train', icon: '🎓', label: 'Formations', run: () => (window.EPCareer ? window.EPCareer.trainings() : null) },
  { id: 'city', icon: '🌍', label: 'Ma ville', run: () => (window.EPCity ? window.EPCity.open() : null) },
  { id: 'co', icon: '🏢', label: 'Mon entreprise', run: () => (window.EPCity ? window.EPCity.startup() : null) },
  { id: 'agenda', icon: '📅', label: 'Agenda', run: () => openAgenda() },
  { id: 'me', icon: '👤', label: 'Profil', run: () => openProfile() },
];

const MORE = [
  { id: 'cab', icon: '🤝', label: 'Cabinet', run: () => openCabinet() },
  { id: 'season', icon: '📖', label: 'Saison', run: () => openSeason() },
  { id: 'club', icon: '★', label: 'Club', run: () => openClub() },
  { id: 'album', icon: '🃏', label: 'Album', run: () => openAlbum() },
  { id: 'coach', icon: '🧭', label: 'Coach', run: () => openCoach() },
  { id: 'mentor', icon: '🧑‍🏫', label: 'Mentorat', run: () => openMentor() },
  { id: 'energy', icon: '⚡', label: 'Énergie', run: () => openEnergy() },
  { id: 'rival', icon: '🏁', label: 'Rival', run: () => openRival() },
];

function openMissions() {
  bind('phVip', () => {
    if (typeof window.hideSheet === 'function') window.hideSheet();
    dyn('../career/generated.js', 'openVip');
  });
  bind('phTour', () => {
    if (typeof window.hideSheet === 'function') window.hideSheet();
    close();
    if (typeof window.openTower === 'function') window.openTower();
    else toast('La tour est déjà ouverte');
  });
  sheet(
    'Missions',
    `<div class="card"><b>Tes missions se jouent dans la tour</b><div class="muted">Monte d’un étage pour trouver les dossiers de ton employeur, les missions VIP et les comités.</div>
      <div class="btnrow"><button class="go" onclick="__epAct.phTour()">Ouvrir la tour</button></div></div>
    <div class="card"><b>Mission du jour</b><div class="muted">Trois tâches courtes, une récompense groupée.</div>
      <div class="btnrow"><button class="ghost" onclick="__epAct.phDay()">Voir le pointage</button></div></div>
    <div class="card"><b>Mission VIP</b><div class="muted">Aux étages Partners, COMEX et sur le toit, renouvelées chaque jour.</div>
      <div class="btnrow"><button class="ghost" onclick="__epAct.phVip()">Missions VIP</button></div></div>
    <div class="card"><b>Actualité de la semaine</b><div class="muted">Un grand sujet économique africain, trois décisions.</div>
      <div class="btnrow"><button class="ghost" onclick="__epAct.phNews()">Traiter le sujet</button></div></div>`
  );
  bind('phDay', () => openWorkday());
  bind('phNews', () => openAgenda());
}

function openMessages() {
  const list = g().inbox || [];
  const items = list
    .slice(0, 12)
    .map((m) => `<div class="card"><b>${esc(m.t || 'Message')}</b><div class="muted">${esc(m.b || '')}</div><div class="muted" style="opacity:.6">${new Date(m.at || Date.now()).toLocaleString('fr-FR')}</div></div>`)
    .join('');
  sheet(
    'Messages',
    `${items || '<div class="card"><b>Boîte vide</b><div class="muted">Les nouvelles de ton cabinet, de ton appartement et de la saison arrivent ici.</div></div>'}
    <div class="card"><b>Notifications</b><div class="muted">${permission() === 'granted' ? 'Activées sur cet appareil, deux par jour au maximum, jamais la nuit.' : 'Autorise les notifications pour recevoir les nouvelles du jeu.'}</div>
      <div class="btnrow"><button class="ghost" onclick="__epAct.phNotif()">Activer</button></div></div>`
  );
  bind('phNotif', async () => {
    const p = await askNotify();
    toast(p === 'granted' ? 'Notifications activées' : 'Notifications refusées par le navigateur');
    openMessages();
  });
}

function openBank() {
  const rows = entries()
    .slice(0, 20)
    .map((e) => `<div class="card" style="display:flex;justify-content:space-between;margin-bottom:6px"><span>${esc(e.l)}<div class="muted" style="opacity:.6">${new Date(e.t).toLocaleString('fr-FR')}</div></span><b style="color:${e.a >= 0 ? '#7dffa8' : '#ff9a7a'}">${e.a >= 0 ? '+' : ''}${fmt(e.a)}</b></div>`)
    .join('');
  const c = career();
  sheet(
    'Banque',
    `<div class="card"><div class="muted">Solde</div><div class="big">🪙 ${fmt(balance())}</div>
      ${c && c.salary ? `<div class="muted">Salaire quotidien : ${fmt(c.salary)} crédits</div>` : '<div class="muted">Pas de salaire : tu es indépendant.</div>'}</div>
    <h4>Historique</h4>${rows || '<div class="muted">Aucun mouvement enregistré pour le moment.</div>'}
    <div class="btnrow"><button class="ghost" onclick="__epAct.phAbsent()">Revenus d’absence</button></div>`
  );
  bind('phAbsent', () => openOffline());
}

function openProfile() {
  const s = (() => {
    try {
      return (0, eval)('S');
    } catch (e) {
      return window.S;
    }
  })();
  const r = rival();
  bind('pfCareer', () => {
    if (typeof window.hideSheet === 'function') window.hideSheet();
    if (window.EPCareer) window.EPCareer.career();
  });
  bind('pfAdult', () => openAdult());
  bind('pfAlbum', () => openAlbum());
  sheet(
    'Profil',
    `<div class="card"><b>${esc((s && s.name) || 'Joueur')} · niveau ${level()}</b>
      <div class="muted">${esc(city().name)} · ${fmt((s && s.pts) || 0)} XP · 🪙 ${fmt(balance())}</div>
      <div class="muted">Rival : ${esc(r.name)} (${r.lead >= 0 ? 'tu mènes' : 'il mène'})</div></div>
    <div class="card"><b>Cadre professionnel</b><div class="muted">18 ans et plus, plafond de dépenses et rappel de pause.</div>
      <div class="btnrow"><button class="ghost" onclick="__epAct.pfAdult()">Réglages</button></div></div>
    <div class="card"><b>Collection</b><div class="muted">Album des grands projets africains.</div>
      <div class="btnrow"><button class="ghost" onclick="__epAct.pfAlbum()">Ouvrir l’album</button></div></div>
    <div class="btnrow"><button class="go" onclick="__epAct.pfCareer()">Parcours professionnel</button></div>
    <div class="muted" style="margin-top:10px">${isClub() ? 'Membre du Club Epikuria.' : 'Le Club Epikuria ajoute du confort et des objets, jamais de l’XP.'}</div>`
  );
}

let root = null;
let btn = null;

function build() {
  installStyles('epPhoneCss', CSS);
  if (root) return root;
  btn = document.createElement('button');
  btn.id = 'epPhoneBtn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Téléphone');
  btn.innerHTML = '📱<i></i>';
  btn.onclick = () => toggle();
  document.body.appendChild(btn);

  root = document.createElement('div');
  root.id = 'epPhone';
  root.onclick = (e) => {
    if (e.target === root) close();
  };
  document.body.appendChild(root);
  return root;
}

function draw() {
  if (!root) return;
  const lv = level();
  const e = Math.round(energy());
  const tile = (a) => `<button class="app" data-app="${a.id}"><span>${a.icon}</span>${esc(a.label)}</button>`;
  root.innerHTML = `<div class="ph">
    <div class="bar"><b>Epikuria</b><span>Niv ${lv} · 🪙 ${fmt(balance())} · ⚡ ${e}/${energyMax()}</span></div>
    <div class="screen">
      <h5>Applications</h5>
      <div class="grid">${APPS.map(tile).join('')}</div>
      <h5>Fidélisation</h5>
      <div class="grid">${MORE.map(tile).join('')}</div>
    </div>
    <div class="foot"><button type="button" data-close="1">Fermer</button></div>
  </div>`;
  root.querySelectorAll('[data-app]').forEach((el) => {
    el.onclick = () => {
      const id = el.getAttribute('data-app');
      const app = APPS.concat(MORE).find((a) => a.id === id);
      if (!app) return;
      close();
      setTimeout(() => {
        try {
          const out = app.run();
          if (out && out.catch) out.catch(() => toast('Application indisponible'));
        } catch (err) {
          toast('Application indisponible');
        }
      }, 120);
    };
  });
  const c = root.querySelector('[data-close]');
  if (c) c.onclick = () => close();
}

export function open() {
  build();
  draw();
  root.classList.add('on');
}

export function close() {
  if (root) root.classList.remove('on');
}

export function toggle() {
  build();
  if (root.classList.contains('on')) close();
  else open();
}

export function init() {
  build();
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 't' && ev.key !== 'T') return;
    const tag = (ev.target && ev.target.tagName) || '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    ev.preventDefault();
    toggle();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && root && root.classList.contains('on')) close();
  });
  setInterval(() => {
    if (!btn) return;
    const stage = document.getElementById('sGame');
    const inGame = !!(window.__twTower || window.__epDistrict || (stage && stage.classList.contains('on')));
    btn.style.display = inGame ? 'flex' : 'none';
    const dot = needPoint() || canClaim();
    btn.classList.toggle('dot', !!dot);
  }, 2500);
}

export function appList() {
  return APPS.concat(MORE).map((a) => a.label);
}