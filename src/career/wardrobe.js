import { S, save, level, toast } from './state.js';
import { sheet, q } from '../growth/ui.js';
import { cr, spend, fmt } from './wallet.js';
import { stylesFor } from '@/tower/characters/gltf.js';
import { accessoriesFor, normalizeSelection } from '@/tower/characters/options.js';
import { wardrobeStyle, wardrobeHair } from '@/tower/characters/wardrobeOptions.js';

// Garde-robe : vêtements, coiffures et accessoires achetés en crédits.
// L'inventaire vit dans S.wardrobe, la tenue portée dans S.look (lue par l'avatar 3D
// et envoyée aux autres joueurs avec la présence).
const TIERS = [
  { id: 0, name: 'Basique', color: '#9aa4b2' },
  { id: 1, name: 'Tendance', color: '#6cc7e8' },
  { id: 2, name: 'Prestige', color: '#c58cff' },
  { id: 3, name: 'Or', color: '#f9e6ba', lv: 45 },
];

const ITEMS = [
  // Tenues (garm : 0 costume, 1 blazer, 2 chemise, 3 col roulé, 4 robe, 5 soirée,
  // 6 blouse, 7 boubou, 8 polo, 9 trench, 10 gilet, 11 smoking)
  { id: 'costume-bas', kind: 'top', tier: 0, price: 180, name: 'Costume de travail', look: { garm: 0, outfit: 1 } },
  { id: 'chemise', kind: 'top', tier: 0, price: 90, name: 'Chemise blanche', look: { garm: 2, c2: 7 } },
  { id: 'polo', kind: 'top', tier: 0, price: 120, name: 'Polo d’équipe', look: { garm: 8, outfit: 3 } },
  { id: 'blouse', kind: 'top', tier: 0, price: 150, name: 'Blouse simple', look: { garm: 6, outfit: 4 } },
  { id: 'jupe', kind: 'top', tier: 0, price: 130, name: 'Ensemble jupe', look: { garm: 6, outfit: 5, bottom: 'skirt' } },
  { id: 'boubou-bas', kind: 'top', tier: 0, price: 260, name: 'Boubou coton', look: { garm: 7, outfit: 6 } },
  { id: 'blazer', kind: 'top', tier: 1, price: 480, name: 'Blazer structuré', look: { garm: 1, outfit: 2 } },
  { id: 'trench', kind: 'top', tier: 1, price: 760, name: 'Trench urbain', look: { garm: 9, outfit: 0 } },
  { id: 'robe-bureau', kind: 'top', tier: 1, price: 1100, name: 'Robe de bureau', look: { garm: 4, outfit: 5 } },
  { id: 'wax', kind: 'top', tier: 1, price: 900, name: 'Ensemble wax', look: { garm: 7, outfit: 4, c2: 7 } },
  { id: 'smoking', kind: 'top', tier: 1, price: 1400, name: 'Smoking de soirée', look: { garm: 11, outfit: 0 } },
  { id: 'tailleur', kind: 'top', tier: 2, price: 5400, name: 'Tailleur couture', look: { garm: 1, outfit: 6, bottom: 'skirt' } },
  { id: 'gala', kind: 'top', tier: 2, price: 2600, name: 'Robe de soirée', look: { garm: 5, outfit: 5 } },
  { id: 'brode', kind: 'top', tier: 2, price: 6800, name: 'Grand boubou brodé', look: { garm: 7, outfit: 3, c2: 7 } },
  { id: 'smoking-p', kind: 'top', tier: 2, price: 3200, name: 'Smoking prestige', look: { garm: 11, outfit: 1 } },
  { id: 'costume-or', kind: 'top', tier: 3, price: 12000, name: 'Costume or', look: { garm: 0, outfit: 7, c2: 7 } },
  { id: 'gala-or', kind: 'top', tier: 3, price: 18000, name: 'Tenue de gala', look: { garm: 5, outfit: 7 } },
  { id: 'imperial', kind: 'top', tier: 3, price: 24000, name: 'Boubou impérial', look: { garm: 7, outfit: 7, c2: 6 } },
  { id: 'smoking-or', kind: 'top', tier: 3, price: 40000, name: 'Smoking d’or', look: { garm: 11, outfit: 7 } },
  // Coiffures (hs : 0 courte, 1 afro, 2 longs, 3 chignon, 4 locks, 5 ras, 6 carré,
  // 7 tresses, 8 foulard, 9 dégradé, 10 queue ; hc : couleur de cheveux)
  { id: 'courte', kind: 'hair', tier: 0, price: 50, name: 'Coupe courte', look: { hs: 0 } },
  { id: 'degrade', kind: 'hair', tier: 0, price: 80, name: 'Dégradé', look: { hs: 9 } },
  { id: 'chignon', kind: 'hair', tier: 0, price: 120, name: 'Chignon', look: { hs: 3 } },
  { id: 'cheveux-noirs', kind: 'hair', tier: 0, price: 60, name: 'Cheveux noirs', look: { hc: 0 } },
  { id: 'cheveux-bruns', kind: 'hair', tier: 0, price: 90, name: 'Cheveux bruns', look: { hc: 1 } },
  { id: 'afro', kind: 'hair', tier: 1, price: 320, name: 'Afro', look: { hs: 1 } },
  { id: 'carre', kind: 'hair', tier: 1, price: 380, name: 'Carré', look: { hs: 6 } },
  { id: 'longs', kind: 'hair', tier: 1, price: 450, name: 'Cheveux longs', look: { hs: 2 } },
  { id: 'auburn', kind: 'hair', tier: 1, price: 340, name: 'Cheveux auburn', look: { hc: 2 } },
  { id: 'locks', kind: 'hair', tier: 2, price: 1600, name: 'Locks', look: { hs: 4 } },
  { id: 'tresses', kind: 'hair', tier: 2, price: 2200, name: 'Tresses', look: { hs: 7 } },
  { id: 'queue', kind: 'hair', tier: 2, price: 1900, name: 'Queue-de-cheval', look: { hs: 10 } },
  { id: 'blond', kind: 'hair', tier: 2, price: 1700, name: 'Cheveux blonds', look: { hc: 3 } },
  { id: 'foulard-or', kind: 'hair', tier: 3, price: 8200, name: 'Foulard doré', look: { hs: 8 } },
  { id: 'platine', kind: 'hair', tier: 3, price: 9000, name: 'Cheveux platine', look: { hc: 4 } },
  // Accessoires (portés dans look.accs)
  { id: 'lunettes', kind: 'acc', tier: 0, price: 150, name: 'Lunettes', acc: 'glasses' },
  { id: 'cravate', kind: 'acc', tier: 0, price: 200, name: 'Cravate', acc: 'tie' },
  { id: 'noeud', kind: 'acc', tier: 1, price: 380, name: 'Nœud papillon', acc: 'bowtie' },
  { id: 'montre', kind: 'acc', tier: 1, price: 420, name: 'Montre acier', acc: 'watch' },
  { id: 'echarpe', kind: 'acc', tier: 1, price: 560, name: 'Écharpe', acc: 'scarf' },
  { id: 'sac', kind: 'acc', tier: 1, price: 900, name: 'Sac cuir', acc: 'bag' },
  { id: 'boucles', kind: 'acc', tier: 2, price: 1600, name: 'Boucles d’oreilles', acc: 'earrings' },
  { id: 'collier', kind: 'acc', tier: 2, price: 3400, name: 'Collier', acc: 'necklace' },
  { id: 'joyau', kind: 'acc', tier: 3, price: 9800, name: 'Parure d’or', acc: 'jewel' },
  { id: 'collier-or', kind: 'acc', tier: 3, price: 12000, name: 'Collier d’or', acc: 'necklace' },
];

const KIND_LABEL = { top: 'Tenues', hair: 'Coiffures', acc: 'Accessoires' };

function wardrobe() {
  const s = S();
  if (!s) return { owned: [] };
  if (!s.wardrobe || typeof s.wardrobe !== 'object') s.wardrobe = { owned: [] };
  if (!Array.isArray(s.wardrobe.owned)) s.wardrobe.owned = [];
  return s.wardrobe;
}

export function isOwned(id) {
  return wardrobe().owned.indexOf(id) >= 0;
}

function isWorn(it) {
  const s = S();
  const L = (s && s.look) || {};
  if (it.kind === 'acc') return Array.isArray(L.accs) && L.accs.indexOf(it.acc) >= 0;
  if (it.kind === 'top') return L.garm === it.look.garm && (it.look.outfit == null || L.outfit === it.look.outfit);
  if (it.look.hs != null && L.hs !== it.look.hs) return false;
  if (it.look.hc != null && L.hc !== it.look.hc) return false;
  return it.look.hs != null || it.look.hc != null;
}

function wear(it) {
  const s = S();
  if (!s) return;
  if (!s.look) s.look = {};
  const L = s.look;
  if (it.kind === 'top') {
    const style = stylesFor(L.gender === 'f').find((option) => option.id === wardrobeStyle(L, it.look.garm));
    if (!style) return;
    L.model = style.model;
    L.style = style.id;
    L.garm = it.look.garm;
    if (it.look.outfit != null) L.outfit = it.look.outfit;
    if (it.look.c2 != null) L.c2 = it.look.c2;
    L.bottom = it.look.bottom || ([4, 5].includes(it.look.garm) ? 'skirt' : 'pants');
  } else if (it.kind === 'hair') {
    if (it.look.hs != null) { L.hs = it.look.hs; L.lh = wardrobeHair(L, it.look.hs) || 'auto'; }
    if (it.look.hc != null) L.hc = it.look.hc;
  } else if (it.kind === 'acc') {
    const accs = (Array.isArray(L.accs) ? L.accs : []).filter((a) => a !== it.acc);
    if (isWorn(it)) {
      L.accs = accs;
      L.acc = accs[0] || 'none';
      save();
      if (typeof window.__epDress === 'function') window.__epDress();
      return;
    }
    accs.push(it.acc);
    L.accs = accs.slice(-8);
    if (L.acc === it.acc) L.acc = 'none';
  }
  Object.assign(L, normalizeSelection(L));
  save();
  if (typeof window.__epDress === 'function') window.__epDress();
}

function buy(it) {
  if (isOwned(it.id)) return;
  const t = TIERS[it.tier];
  if (t.lv && level() < t.lv) {
    toast(`Gamme Or : niveau ${t.lv} requis`);
    return;
  }
  if (!spend(it.price)) {
    toast(`Il manque ${fmt(it.price - cr())} crédits`);
    return;
  }
  wardrobe().owned.push(it.id);
  wear(it);
  save();
  toast(`${it.name} acheté et porté`);
}

let filter = { kind: 'all', tier: -1 };

function listHtml() {
  const look = S()?.look || {};
  const allowed = accessoriesFor(look.gender === 'f').map(([id]) => id);
  const items = ITEMS.filter((it) => {
    if (it.kind === 'top' && (!wardrobeStyle(look, it.look.garm) || (it.look.bottom === 'skirt' && look.gender !== 'f'))) return false;
    if (it.kind === 'hair' && it.look.hs != null && !wardrobeHair(look, it.look.hs)) return false;
    if (it.kind === 'acc' && !allowed.includes(it.acc)) return false;
    return (filter.kind === 'all' || it.kind === filter.kind) && (filter.tier < 0 || it.tier === filter.tier);
  });
  const lv = level();
  return items
    .map((it) => {
      const owned = isOwned(it.id);
      const worn = owned && isWorn(it);
      const t = TIERS[it.tier];
      const locked = t.lv && lv < t.lv;
      const btn = worn
        ? `<button class="ghost" data-id="${it.id}" data-w="1" style="min-width:110px">Retirer</button>`
        : owned
          ? `<button class="go" data-id="${it.id}" style="min-width:110px">Porter</button>`
          : `<button class="go" data-id="${it.id}" data-buy="1" style="min-width:110px" ${locked ? 'disabled' : ''}>${fmt(it.price)} cr</button>`;
      return `<div class="card" style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <div style="flex:1"><b style="font-size:14px">${it.name}</b>
          <div class="muted"><span style="color:${t.color}">● ${t.name}</span> · ${KIND_LABEL[it.kind]}${worn ? ' · porté' : owned ? ' · possédé' : ''}${locked ? ` · niv ${t.lv}` : ''}</div></div>
        ${btn}</div>`;
    })
    .join('');
}

export function openWardrobe() {
  const chips = (label, key, value) => `<button class="${filter[key] === value ? 'on' : ''}" data-f="${key}" data-v="${value}" style="padding:7px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:${filter[key] === value ? 'linear-gradient(180deg,#f9e6ba,#e9c37a)' : 'rgba(255,255,255,.05)'};color:${filter[key] === value ? '#1b1226' : '#f4efe4'};font:inherit;font-size:12px;font-weight:700;cursor:pointer">${label}</button>`;
  sheet(
    'Garde-robe',
    `<div class="card"><b>${fmt(cr())} crédits</b><div class="muted">Niveau ${level()} · ${wardrobe().owned.length} article(s) possédé(s)</div></div>
     <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">${chips('Tout', 'kind', 'all')}${chips('Tenues', 'kind', 'top')}${chips('Coiffures', 'kind', 'hair')}${chips('Accessoires', 'kind', 'acc')}</div>
     <div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px">${chips('Toutes gammes', 'tier', -1)}${TIERS.map((t) => chips(t.name, 'tier', t.id)).join('')}</div>
     <div id="epWardBody">${listHtml()}</div>`
  );
  const body = document.getElementById('epWardBody');
  const rerender = () => {
    if (body) body.innerHTML = listHtml();
    wire();
  };
  function wire() {
    Array.from(document.querySelectorAll('.epG [data-f]')).forEach((b) => {
      b.onclick = () => {
        const key = b.getAttribute('data-f');
        const raw = b.getAttribute('data-v');
        filter[key] = key === 'tier' ? Number(raw) : raw;
        openWardrobe();
      };
    });
    Array.from(document.querySelectorAll('#epWardBody [data-id]')).forEach((b) => {
      b.onclick = () => {
        const it = ITEMS.find((x) => x.id === b.getAttribute('data-id'));
        if (!it) return;
        if (b.getAttribute('data-buy') === '1') buy(it);
        else wear(it);
        rerender();
      };
    });
  }
  wire();
}

// Les articles achetés rejoignent aussi la création du personnage.
export function ownedLookOptions() {
  return wardrobe().owned.map((id) => ITEMS.find((it) => it.id === id)).filter(Boolean);
}

export const WARDROBE_ITEMS = ITEMS;