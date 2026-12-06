import { g, setG } from './store.js';
import { sheet, toast } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { S, save } from '../career/state.js';

// Cadre professionnel : accès réservé aux 18 ans et plus, plafond de dépenses
// mensuel réglable, rappel de pause optionnel, aucun tirage au sort payant.
const DEFAULT_CAP = 20000;

export function adult() {
  return g().adult || {};
}

export function birth() {
  const a = adult();
  if (a.birth) return a.birth;
  const s = S();
  return (s && s.birth) || '';
}

export function age() {
  const b = birth();
  if (!b) return 0;
  const d = new Date(b);
  if (Number.isNaN(d.getTime())) return 0;
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a -= 1;
  return a;
}

export function isAdult() {
  return age() >= 18;
}

export function setBirth(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) {
    toast('Date de naissance au format année-mois-jour');
    return false;
  }
  const s = S();
  if (s) {
    s.birth = v;
    save();
  }
  setG({ adult: Object.assign({}, adult(), { birth: v }) });
  return true;
}

export function cap() {
  const c = adult().cap;
  return typeof c === 'number' ? c : DEFAULT_CAP;
}

export function setCap(v) {
  const n = Math.max(0, Math.min(200000, Math.round(Number(v) || 0)));
  setG({ adult: Object.assign({}, adult(), { cap: n }) });
}

function monthKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

export function spent() {
  const sp = adult().spend || {};
  return sp.month === monthKey() ? Number(sp.v) || 0 : 0;
}

export function canSpend(n) {
  if (!isAdult()) {
    toast('Accès réservé aux 18 ans et plus');
    return false;
  }
  const c = cap();
  if (c > 0 && spent() + n > c) {
    toast(`Plafond mensuel de ${fmt(c)} crédits atteint`);
    return false;
  }
  return true;
}

export function noteSpend(n) {
  const sp = adult().spend || {};
  const v = (sp.month === monthKey() ? Number(sp.v) || 0 : 0) + n;
  setG({ adult: Object.assign({}, adult(), { spend: { month: monthKey(), v } }) });
}

export function breakOn() {
  return adult().pause !== false;
}

export function setBreak(on) {
  setG({ adult: Object.assign({}, adult(), { pause: !!on }) });
}

// Rappel de pause : un message toutes les 45 minutes de jeu, jamais bloquant.
export function initBreak() {
  const iv = setInterval(() => {
    if (!breakOn()) return;
    const last = Number(adult().lastBreak) || 0;
    if (Date.now() - last < 45 * 60000) return;
    setG({ adult: Object.assign({}, adult(), { lastBreak: Date.now() }) });
    toast('⏸ Pause : lève les yeux, étire-toi, reviens dans deux minutes');
  }, 300000);
  return () => clearInterval(iv);
}

export function openAdult() {
  bind('adBirth', () => {
    const el = document.getElementById('adBirth');
    if (el && setBirth(el.value)) {
      toast('Date de naissance enregistrée');
      openAdult();
    }
  });
  bind('adCap', (v) => {
    setCap(v);
    toast('Plafond mensuel mis à jour');
    openAdult();
  });
  bind('adBreak', () => {
    setBreak(!breakOn());
    openAdult();
  });
  const a = age();
  const c = cap();
  const options = [0, 5000, 10000, 20000, 50000];
  sheet(
    'Cadre professionnel',
    `<div class="card"><b>${a ? `${a} ans` : 'Date de naissance requise'}</b>
      <div class="muted">Epikuria est un espace professionnel réservé aux 18 ans et plus.</div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><input id="adBirth" type="date" value="${esc(birth())}" style="padding:10px;border-radius:10px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.16);color:#f4efe4;font-family:inherit" />
      <button class="go" onclick="__epAct.adBirth()">Enregistrer</button></div></div>
    <div class="card"><b>Plafond de dépenses mensuel</b>
      <div class="muted">${c > 0 ? `${fmt(spent())} crédits dépensés sur ${fmt(c)} ce mois.` : 'Aucun plafond fixé.'}</div>
      <div class="btnrow">${options.map((v) => `<button class="ghost" onclick="__epAct.adCap(${v})">${v === 0 ? 'Sans plafond' : fmt(v)}</button>`).join('')}</div></div>
    <div class="card"><b>Rappel de pause</b><div class="muted">Un rappel discret toutes les 45 minutes. ${breakOn() ? 'Activé' : 'Désactivé'}.</div>
      <div class="btnrow"><button class="ghost" onclick="__epAct.adBreak()">${breakOn() ? 'Désactiver' : 'Activer'}</button></div></div>
    <div class="card"><b>Jeu responsable</b><div class="muted">Aucun tirage au sort payant. Les crédits s’obtiennent en jouant, et le Club n’achète ni XP, ni promotion, ni certificat.</div></div>`
  );
}

// Première ouverture : la date de naissance est demandée avant les fonctions payantes.
export function needBirth() {
  return !birth();
}

export function askBirth() {
  openAdult();
}