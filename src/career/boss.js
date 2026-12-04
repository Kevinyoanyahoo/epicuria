import { S, save, level, toast } from './state.js';
import { sheet, q, copy } from '../growth/ui.js';

// Statut « Boss de la ville » : gagné en réussissant les trois missions
// stratégiques du COMEX (étage 17), publié sur le profil public du joueur.
export function isBoss() {
  const s = S();
  return !!(s && s.boss);
}

const MISSIONS = [
  {
    q: 'Quel cap proposes-tu au COMEX pour les trois prochaines années ?',
    o: [
      'Une croissance rentable sur trois marchés, avec un point d’équilibre daté.',
      'Tout miser sur un seul grand client, pour aller vite.',
      'Couper la R&D pour protéger la marge court terme.',
    ],
    a: 0,
    why: 'Un COMEX attend un cap chiffré et daté, pas un pari unique.',
  },
  {
    q: 'Le régulateur demande l’accès à vos données d’entraînement.',
    o: ['Refuser et communiquer sur le secret industriel.', 'Ouvrir un accès encadré, documenté et audité.', 'Attendre qu’il insiste pour gagner du temps.'],
    a: 1,
    why: 'Coopérer de façon encadrée protège la licence sociale et la conformité.',
  },
  {
    q: 'Le conseil veut un plan de succession pour la direction.',
    o: ['Promouvoir en interne, avec un passage de relais documenté.', 'Recruter dehors du jour au lendemain.', 'Reporter la décision au prochain mandat.'],
    a: 0,
    why: 'Une succession préparée en interne sécurise l’exécution.',
  },
];

function done() {
  const s = S();
  if (!s) return [];
  if (!Array.isArray(s.comex)) s.comex = [];
  return s.comex;
}

function body() {
  const d = done();
  const rows = MISSIONS.map((m, i) => {
    const ok = d.indexOf(i) >= 0;
    if (ok) return `<div class="card"><b>Mission ${i + 1} · validée</b><div class="muted">${m.why}</div></div>`;
    return `<div class="card"><b>Mission ${i + 1}</b><div class="muted" style="margin:6px 0 4px">${m.q}</div>
      <div class="btnrow">${m.o.map((t, k) => `<button class="ghost" data-m="${i}" data-k="${k}" style="flex:1;min-width:100%;text-align:left">${t}</button>`).join('')}</div></div>`;
  }).join('');
  const boss = isBoss();
  return `${boss ? '<div class="card" style="border-color:rgba(233,195,122,.6)"><b>👑 Boss de la ville</b><div class="muted">Ton statut est publié sur ton profil public.</div></div>' : ''}
    <div class="muted">Trois décisions stratégiques. Les réussir toutes donne le statut de Boss de la ville, l’accès au toit et au penthouse.</div>
    ${rows}
    ${d.length >= MISSIONS.length && !boss ? '<div class="btnrow"><button class="go" id="epBossGo" style="flex:1">Recevoir le statut de Boss</button></div>' : ''}
    ${boss ? '<div class="btnrow"><button class="go" id="epBossCard" style="flex:1">Ma carte LinkedIn</button></div>' : ''}`;
}

export function openComex() {
  sheet('COMEX · missions stratégiques', `<div id="epBossBody">${body()}</div>`);
  const host = document.getElementById('epBossBody');
  const rerender = () => {
    if (host) host.innerHTML = body();
    wire();
  };
  function wire() {
    Array.from(document.querySelectorAll('#epBossBody [data-m]')).forEach((b) => {
      b.onclick = () => {
        const i = Number(b.getAttribute('data-m'));
        const k = Number(b.getAttribute('data-k'));
        const m = MISSIONS[i];
        if (!m) return;
        if (k !== m.a) {
          toast(m.why);
          return;
        }
        const d = done();
        if (d.indexOf(i) < 0) d.push(i);
        save();
        toast('Mission validée par le COMEX');
        rerender();
      };
    });
    const go = document.getElementById('epBossGo');
    if (go)
      go.onclick = () => {
        grantBoss();
        rerender();
      };
    const card = document.getElementById('epBossCard');
    if (card) card.onclick = () => openBossCard();
  }
  wire();
}

async function publish() {
  try {
    const b = window.base44;
    if (!b) return;
    if (!(await b.auth.isAuthenticated())) return;
    const me = await b.auth.me();
    const rows = await b.entities.Player.filter({ uid: me.id });
    const rec = rows && rows[0];
    const s = S() || {};
    const data = Object.assign({}, (rec && rec.data) || {}, { boss: true, bossAt: Date.now() });
    const patch = { data, isBoss: true, city: s.city || 'kinshasa', name: String(s.name || 'Joueur') };
    if (rec) await b.entities.Player.update(rec.id, patch);
    else await b.entities.Player.create(Object.assign({ uid: me.id, xp: 0 }, patch));
  } catch (e) {}
}

export function grantBoss() {
  const s = S();
  if (!s) return false;
  s.boss = true;
  save();
  publish();
  toast('👑 Boss de la ville : le toit et les résidences s’ouvrent');
  openBossCard();
  return true;
}

export function openBossCard() {
  const s = S() || {};
  const name = String(s.name || 'Joueur');
  const lv = level();
  const text = `${name} est désormais Boss de la ville sur EpicurIA (niveau ${lv}) : COMEX, résidences et toit-terrasse.`;
  sheet(
    'Carte LinkedIn',
    `<div class="card" style="border-color:rgba(233,195,122,.6);background:linear-gradient(160deg,rgba(233,195,122,.22),rgba(233,195,122,.04))">
      <div class="pill">Boss de la ville</div>
      <div class="big" style="margin-top:8px">${name}</div>
      <div class="muted">EpicurIA · Kinshasa · niveau ${lv}</div>
    </div>
    <div class="btnrow"><button class="go" id="epBossLi" style="flex:1">Partager sur LinkedIn</button></div>
    <div class="btnrow"><button class="ghost" id="epBossCopy" style="flex:1">Copier le texte</button></div>`
  );
  const li = q('#epBossLi');
  if (li) li.onclick = () => window.open('https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(text + ' https://epicuria.base44.app'), '_blank');
  const cp = q('#epBossCopy');
  if (cp)
    cp.onclick = async () => {
      await copy(text + ' https://epicuria.base44.app');
      toast('Texte copié');
    };
}