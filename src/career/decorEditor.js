import { toast } from './state.js';
import { cr, spend, earn, fmt } from './wallet.js';

// Décoration : catalogue par style, grille de pièce, prestige du mobilier.
export const STYLES = [
  { id: 'classique', name: 'Classique', color: '#cfc4a8' },
  { id: 'afro', name: 'Afro-design', color: '#d08a4a' },
  { id: 'moderne', name: 'Moderne', color: '#9ab4c8' },
  { id: 'nature', name: 'Nature', color: '#8fb87a' },
  { id: 'neon', name: 'Néon', color: '#c58cff' },
  { id: 'or', name: 'Or', color: '#f9e6ba' },
];

export const FURNITURE = [
  { id: 'cl-canape', style: 'classique', name: 'Canapé club', icon: '🛋️', price: 900, p: 9 },
  { id: 'cl-biblio', style: 'classique', name: 'Bibliothèque', icon: '📚', price: 1400, p: 14 },
  { id: 'cl-tapis', style: 'classique', name: 'Tapis persan', icon: '🟥', price: 500, p: 5 },
  { id: 'cl-lampe', style: 'classique', name: 'Lampe de salon', icon: '🕯️', price: 350, p: 3 },
  { id: 'af-fauteuil', style: 'afro', name: 'Fauteuil wax', icon: '🪑', price: 1200, p: 12 },
  { id: 'af-masque', style: 'afro', name: 'Masque sculpté', icon: '🗿', price: 1800, p: 18 },
  { id: 'af-bogolan', style: 'afro', name: 'Bogolan mural', icon: '🧵', price: 1500, p: 15 },
  { id: 'af-tabouret', style: 'afro', name: 'Tabouret de bois', icon: '🪵', price: 600, p: 6 },
  { id: 'mo-canape', style: 'moderne', name: 'Canapé modulaire', icon: '🛋️', price: 2200, p: 22 },
  { id: 'mo-table', style: 'moderne', name: 'Table en verre', icon: '🪟', price: 1600, p: 16 },
  { id: 'mo-ecran', style: 'moderne', name: 'Écran mural', icon: '📺', price: 3000, p: 30 },
  { id: 'mo-lampadaire', style: 'moderne', name: 'Lampadaire', icon: '💡', price: 800, p: 8 },
  { id: 'na-plante', style: 'nature', name: 'Plante XXL', icon: '🌿', price: 700, p: 7 },
  { id: 'na-mur', style: 'nature', name: 'Mur végétal', icon: '🌱', price: 2400, p: 24 },
  { id: 'na-table', style: 'nature', name: 'Table bois brut', icon: '🪵', price: 1800, p: 18 },
  { id: 'na-fontaine', style: 'nature', name: 'Fontaine', icon: '⛲', price: 3200, p: 32 },
  { id: 'ne-enseigne', style: 'neon', name: 'Enseigne néon', icon: '🟣', price: 1500, p: 15 },
  { id: 'ne-bar', style: 'neon', name: 'Bar lumineux', icon: '🍸', price: 4200, p: 42 },
  { id: 'ne-canape', style: 'neon', name: 'Canapé néon', icon: '🟪', price: 2600, p: 26 },
  { id: 'ne-dj', style: 'neon', name: 'Borne DJ', icon: '🎧', price: 5000, p: 50 },
  { id: 'or-sol', style: 'or', name: 'Sol doré', icon: '🟨', price: 12000, p: 120 },
  { id: 'or-mur', style: 'or', name: 'Mur doré', icon: '🧱', price: 9000, p: 90 },
  { id: 'or-lustre', style: 'or', name: 'Lustre cristal', icon: '💎', price: 15000, p: 150 },
  { id: 'or-statue', style: 'or', name: 'Statue', icon: '🗽', price: 18000, p: 180 },
  { id: 'or-jacuzzi', style: 'or', name: 'Jacuzzi', icon: '🛁', price: 26000, p: 260 },
  { id: 'or-piscine', style: 'or', name: 'Piscine intérieure', icon: '🏊', price: 40000, p: 400 },
];

export function itemOf(id) {
  return FURNITURE.find((f) => f.id === id) || null;
}

export function prestigeOf(decor) {
  return (decor || []).reduce((n, d) => n + (itemOf(d.i) ? itemOf(d.i).p : 0), 0);
}

function grid(apt) {
  const layout = (apt && apt.layout) || {};
  return { cols: Math.max(3, Math.round(layout.cols || 6)), rows: Math.max(3, Math.round(layout.rows || 5)) };
}

export function renderGrid(apt, decor, opts = {}) {
  const { cols, rows } = grid(apt);
  const cells = [];
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      const it = (decor || []).find((d) => d.x === x && d.z === z);
      const item = it ? itemOf(it.i) : null;
      const sel = opts.selected && it && opts.selected.x === x && opts.selected.z === z;
      cells.push(
        `<button data-cell="${x},${z}" style="aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:${opts.small ? 13 : 18}px;border-radius:8px;cursor:${opts.editable ? 'pointer' : 'default'};border:1px solid ${sel ? '#f9e6ba' : 'rgba(255,255,255,.09)'};background:${item ? 'rgba(233,195,122,.12)' : 'rgba(255,255,255,.03)'};transform:rotate(${it ? it.r || 0 : 0}deg)">${item ? item.icon : ''}</button>`
      );
    }
  }
  return `<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px">${cells.join('')}</div>`;
}

export function openDecorEditor(apt, decor, onChange) {
  let list = (decor || []).map((d) => ({ ...d }));
  let selected = null;
  let style = 'classique';
  let moveMode = false;

  const host = document.getElementById('epDecorHost');
  if (!host) return;

  const free = () => {
    const { cols, rows } = grid(apt);
    for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) if (!list.find((d) => d.x === x && d.z === z)) return { x, z };
    return null;
  };

  const push = () => onChange(list.slice(), prestigeOf(list));

  function draw() {
    const { cols, rows } = grid(apt);
    const sel = selected ? list.find((d) => d.x === selected.x && d.z === selected.z) : null;
    const selItem = sel ? itemOf(sel.i) : null;
    host.innerHTML = `
      <div class="card"><b>${apt.name || 'Mon appartement'} · ${cols}×${rows}</b>
        <div class="muted">Prestige ${prestigeOf(list)} · ${list.length} meuble(s) · ${fmt(cr())} crédits</div>
        <div style="margin-top:10px">${renderGrid(apt, list, { editable: true, selected, small: cols > 8 })}</div>
        ${selItem ? `<div class="btnrow">
          <button class="ghost" id="epDecorRot">⟳ Tourner</button>
          <button class="ghost" id="epDecorMove">↔ Déplacer</button>
          <button class="ghost" id="epDecorSell">✕ Revendre ${fmt(Math.round(selItem.price * 0.5))}</button>
        </div>` : `<div class="muted" style="margin-top:8px">${moveMode ? 'Choisis une case libre.' : 'Clique un meuble pour le tourner, le déplacer ou le revendre.'}</div>`}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${STYLES.map((s) => `<button data-st="${s.id}" style="padding:7px 11px;border-radius:999px;border:1px solid ${style === s.id ? s.color : 'rgba(255,255,255,.16)'};background:${style === s.id ? 'rgba(233,195,122,.18)' : 'rgba(255,255,255,.04)'};color:${style === s.id ? s.color : '#f4efe4'};font:inherit;font-size:12px;font-weight:700;cursor:pointer">${s.name}</button>`).join('')}</div>
      <div id="epDecorCatalog">${FURNITURE.filter((f) => f.style === style)
        .map((f) => `<div class="card" style="display:flex;align-items:center;gap:10px;margin-bottom:7px">
          <div style="font-size:22px">${f.icon}</div>
          <div style="flex:1"><b style="font-size:14px">${f.name}</b><div class="muted">prestige ${f.p}</div></div>
          <button class="go" data-buy="${f.id}" style="min-width:104px" ${cr() < f.price ? 'disabled' : ''}>${fmt(f.price)} cr</button>
        </div>`).join('')}</div>`;
    wire();
  }

  function wire() {
    Array.from(host.querySelectorAll('[data-st]')).forEach((b) => {
      b.onclick = () => {
        style = b.getAttribute('data-st');
        draw();
      };
    });
    Array.from(host.querySelectorAll('[data-buy]')).forEach((b) => {
      b.onclick = () => {
        const it = itemOf(b.getAttribute('data-buy'));
        if (!it) return;
        const cell = free();
        if (!cell) {
          toast('Plus de place : revends un meuble');
          return;
        }
        if (!spend(it.price)) {
          toast(`Il manque ${fmt(it.price - cr())} crédits`);
          return;
        }
        list.push({ i: it.id, x: cell.x, z: cell.z, r: 0 });
        push();
        draw();
      };
    });
    Array.from(host.querySelectorAll('[data-cell]')).forEach((b) => {
      b.onclick = () => {
        const [x, z] = b.getAttribute('data-cell').split(',').map(Number);
        const here = list.find((d) => d.x === x && d.z === z);
        if (moveMode && selected && !here) {
          const it = list.find((d) => d.x === selected.x && d.z === selected.z);
          if (it) {
            it.x = x;
            it.z = z;
            selected = { x, z };
          }
          moveMode = false;
          push();
          draw();
          return;
        }
        selected = here ? { x, z } : null;
        moveMode = false;
        draw();
      };
    });
    const rot = host.querySelector('#epDecorRot');
    if (rot)
      rot.onclick = () => {
        const it = selected && list.find((d) => d.x === selected.x && d.z === selected.z);
        if (!it) return;
        it.r = ((it.r || 0) + 90) % 360;
        push();
        draw();
      };
    const mv = host.querySelector('#epDecorMove');
    if (mv)
      mv.onclick = () => {
        moveMode = true;
        draw();
      };
    const sell = host.querySelector('#epDecorSell');
    if (sell)
      sell.onclick = () => {
        const it = selected && list.find((d) => d.x === selected.x && d.z === selected.z);
        if (!it) return;
        const item = itemOf(it.i);
        list = list.filter((d) => d !== it);
        if (item) earn(Math.round(item.price * 0.5));
        selected = null;
        toast(item ? `${item.name} revendu` : 'Meuble revendu');
        push();
        draw();
      };
  }

  draw();
}