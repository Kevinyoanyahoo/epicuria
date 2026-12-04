import { g, setG } from './store.js';
import { sheet, toast } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { S, save } from '../career/state.js';

// Album des « Grands projets africains » : une carte gagnée en mission,
// des bonus quand une série est complète.
export const SERIES = {
  energie: 'Énergie',
  corridors: 'Corridors',
  villes: 'Villes nouvelles',
  startups: 'Start-up emblématiques',
};

export const CARDS = [
  { id: 'gerd', name: 'Barrage de la Renaissance', series: 'energie', text: 'Éthiopie · 6 000 MW pour la région.' },
  { id: 'inga', name: 'Grand Inga', series: 'energie', text: 'RDC · le plus grand potentiel hydroélectrique du monde.' },
  { id: 'noor', name: 'Centrale Noor Ouarzazate', series: 'energie', text: 'Maroc · 580 MW de solaire concentré.' },
  { id: 'lobito', name: 'Corridor de Lobito', series: 'corridors', text: 'Angola, Zambie, RDC · 1 300 km de fret vers l’Atlantique.' },
  { id: 'zlecaf', name: 'Corridor ZLECAf', series: 'corridors', text: 'Une zone de libre-échange de 1,4 milliard de personnes.' },
  { id: 'ndayane', name: 'Port de Ndayane', series: 'corridors', text: 'Sénégal · un nouveau terminal en eau profonde.' },
  { id: 'diamniadio', name: 'Ville nouvelle de Diamniadio', series: 'villes', text: 'Sénégal · une ville qui désature Dakar.' },
  { id: 'konza', name: 'Konza Technopolis', series: 'villes', text: 'Kenya · la Silicon Savannah au sud de Nairobi.' },
  { id: 'kigali', name: 'Kigali Innovation City', series: 'villes', text: 'Rwanda · campus, laboratoires et incubateurs.' },
  { id: 'mpesa', name: 'M-Pesa', series: 'startups', text: 'Kenya · le paiement mobile qui a bancarisé un continent.' },
  { id: 'andela', name: 'Andela', series: 'startups', text: 'Nigeria · les talents africains en remote.' },
  { id: 'flutterwave', name: 'Flutterwave', series: 'startups', text: 'Nigeria · l’infrastructure de paiement panafricaine.' },
];

export function album() {
  const a = g().album;
  return Array.isArray(a) ? a : [];
}

export function owns(id) {
  return album().indexOf(id) >= 0;
}

export function seriesOf(series) {
  return CARDS.filter((c) => c.series === series);
}

export function seriesDone(series) {
  return seriesOf(series).every((c) => owns(c.id));
}

function award(id) {
  const list = album();
  if (list.indexOf(id) >= 0) return false;
  list.push(id);
  setG({ album: list });
  const card = CARDS.find((c) => c.id === id);
  toast(`🃏 Nouvelle carte : ${card ? card.name : id}`);
  return true;
}

// Tirage après une mission : les bonnes notes ouvrent plus de cartes.
export function maybeAward(grade) {
  const pool = CARDS.filter((c) => !owns(c.id));
  if (!pool.length) return null;
  const chance = grade === 'A' ? 0.55 : grade === 'B' ? 0.32 : grade === 'C' ? 0.12 : 0;
  if (Math.random() > chance) return null;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  award(pick.id);
  return pick;
}

export function claimSeries() {
  const claimed = g().albumClaim || [];
  const done = Object.keys(SERIES).filter((s) => seriesDone(s) && claimed.indexOf(s) < 0);
  if (!done.length) return 0;
  const s = S();
  const cr = 800 * done.length;
  if (s) {
    s.cr = Math.round((s.cr || 0) + cr);
    save();
  }
  setG({ albumClaim: claimed.concat(done) });
  toast(`Série complète · +${fmt(cr)} crédits`);
  return cr;
}

export function openAlbum() {
  bind('alClaim', () => {
    claimSeries();
    openAlbum();
  });
  const owned = album();
  const claimed = g().albumClaim || [];
  const blocks = Object.keys(SERIES)
    .map((key) => {
      const list = seriesOf(key);
      const n = list.filter((c) => owned.indexOf(c.id) >= 0).length;
      const full = n === list.length;
      const cards = list
        .map((c) => {
          const has = owned.indexOf(c.id) >= 0;
          return `<div class="card" style="margin-bottom:6px;${has ? '' : 'opacity:.45'}"><b>${has ? esc(c.name) : 'Carte à découvrir'}</b><div class="muted">${has ? esc(c.text) : 'Gagnée en mission.'}</div></div>`;
        })
        .join('');
      return `<h4>${esc(SERIES[key])} · ${n}/${list.length}</h4>${cards}
        <div class="muted">${full ? (claimed.indexOf(key) >= 0 ? 'Bonus de série reçu.' : 'Série complète : bonus de 800 crédits à récupérer.') : 'Complète la série pour un bonus de 800 crédits.'}</div>`;
    })
    .join('');
  const ready = Object.keys(SERIES).some((k) => seriesDone(k) && claimed.indexOf(k) < 0);
  sheet(
    'Album · Grands projets africains',
    `<div class="card"><b>${owned.length} / ${CARDS.length} cartes</b><div class="muted">Chaque mission peut révéler une carte. Les séries complètes donnent un bonus.</div>
      <div class="btnrow">${ready ? '<button class="go" onclick="__epAct.alClaim()">Récupérer les bonus</button>' : ''}</div></div>
    ${blocks}`
  );
}