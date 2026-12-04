import { g, setG } from './store.js';
import { sheet, toast } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { S, save, career, level } from '../career/state.js';
import { dayKey } from './clock.js';

// Rival : un personnage embauché le même jour que le joueur, qui progresse en
// parallèle, provoque gentiment et offre une prime quand on le dépasse.
const FIRST = ['Awa', 'Kwame', 'Nadia', 'Tunde', 'Zola', 'Imane', 'Kofi', 'Sara'];
const LAST = ['Diallo', 'Mensah', 'Okonkwo', 'Benali', 'Mbeki', 'Ndiaye', 'Traoré', 'Kabongo'];

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function since() {
  const st = g().rival || {};
  if (st.since) return st.since;
  const c = career();
  const start = (c && c.since) || Date.now();
  setG({ rival: Object.assign({}, st, { since: start }) });
  return start;
}

export function rival() {
  const s = S();
  const name = (s && s.name) || 'joueur';
  const h = hash(name);
  const id = g().rival || {};
  const nm = id.name || `${FIRST[h % FIRST.length]} ${LAST[(h >> 5) % LAST.length]}`;
  if (!id.name) setG({ rival: Object.assign({}, id, { name: nm }) });
  const days = Math.max(0, (Date.now() - since()) / 86400000);
  const xp = Math.round(120 + 95 * Math.pow(days, 1.35));
  const mine = Math.round((s && s.pts) || 0);
  const lv = Math.max(1, Math.floor(Math.pow(xp / 90, 0.62)) + 1);
  return { name: nm, xp, mine, days, level: lv, lead: mine - xp };
}

const PROVOCATIONS = [
  '« Je viens de boucler mon troisième dossier. Et toi ? »',
  '« Le comité m’a félicité ce matin. Tu as vu mon bilan ? »',
  '« J’ai pris deux étages d’avance. Rien de personnel. »',
  '« On m’a proposé une mission élite. Je laisse la place si tu veux. »',
];

// Une provocation par jour, sans notification nocturne.
export function check() {
  const st = g().rival || {};
  const today = dayKey();
  if (st.last === today) return null;
  setG({ rival: Object.assign({}, st, { last: today }) });
  const r = rival();
  const msg = PROVOCATIONS[Math.floor(Math.random() * PROVOCATIONS.length)];
  if (r.lead < 0 && r.days > 0.2) {
    toast(`${r.name} : ${msg}`);
    return r;
  }
  if (r.lead > 0 && st.beaten !== today) {
    const s = S();
    const cr = 250 + 20 * level();
    if (s) {
      s.cr = Math.round((s.cr || 0) + cr);
      save();
    }
    setG({ rival: Object.assign({}, st, { last: today, beaten: today }) });
    toast(`🏁 Tu dépasses ${r.name} · +${fmt(cr)} crédits`);
    return r;
  }
  return null;
}

export function openRival() {
  bind('rvTaunt', () => {
    const r = rival();
    const lines = [
      `« ${r.name}, je te propose un défi : la prochaine mission, on compare nos bilans. »`,
      `« Tu progresses vite. Continue, ça me force à travailler. »`,
      `« Le classement de la ville ne ment pas. On se retrouve au comité. »`,
    ];
    toast(lines[Math.floor(Math.random() * lines.length)]);
  });
  const r = rival();
  const gap = Math.abs(r.lead);
  sheet(
    'Ton rival',
    `<div class="card"><b>${esc(r.name)} · niveau ${r.level}</b>
      <div class="muted">Embauché le même jour que toi, il progresse au même rythme et te provoque gentiment.</div>
      <div class="bar" style="margin-top:8px"><i style="width:${Math.min(100, Math.max(4, (r.xp / Math.max(1, r.mine + r.xp)) * 100))}%"></i></div>
      <div class="muted" style="margin-top:6px">${r.lead >= 0 ? `Tu mènes de ${fmt(gap)} XP.` : `Il te devance de ${fmt(gap)} XP.`}</div></div>
    <div class="card"><b>Le dépasser</b><div class="muted">Chaque jour où tu gardes l’avantage, une prime de classement tombe.</div></div>
    <div class="btnrow"><button class="ghost" onclick="__epAct.rvTaunt()">Lui répondre</button></div>`
  );
}