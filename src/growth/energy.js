import { g, setG } from './store.js';
import { sheet, toast } from './ui.js';
import { bind, fmt } from './act.js';
import { S, save, career } from '../career/state.js';

// Énergie : une jauge qui baisse avec les missions enchaînées et remonte avec
// les pauses. Elle ne bloque jamais : une jauge basse réduit seulement le gain.
const MAX = 100;
const REGEN = 180000; // 1 point toutes les 3 minutes
const COST = 16;

function load() {
  const e = g().energy || {};
  const v = typeof e.v === 'number' ? e.v : MAX;
  const ts = typeof e.ts === 'number' ? e.ts : Date.now();
  const gain = Math.floor((Date.now() - ts) / REGEN);
  return { v: Math.min(MAX, v + Math.max(0, gain)), ts: gain > 0 ? Date.now() : ts };
}

export function energy() {
  return load().v;
}

export function energyMax() {
  return MAX;
}

function put(v) {
  setG({ energy: { v: Math.max(0, Math.min(MAX, Math.round(v))), ts: Date.now() } });
}

export function spendEnergy(n = COST) {
  put(load().v - n);
}

export function restoreEnergy(n) {
  put(load().v + n);
}

// Facteur appliqué aux récompenses : jamais nul, le joueur peut toujours jouer.
export function energyFactor() {
  return energy() <= 15 ? 0.85 : 1;
}

function pause(minutes, gain) {
  put(load().v + gain);
  toast(`Pause de ${minutes} min · énergie ${Math.round(energy())}/${MAX}`);
  openEnergy();
}

function cafe() {
  const s = S();
  if (!s) return;
  if ((s.cr || 0) < 60) {
    toast('60 crédits nécessaires pour le café réseau');
    return;
  }
  s.cr -= 60;
  save();
  put(load().v + 35);
  toast('☕ Café réseau : énergie +35');
  openEnergy();
}

function conge() {
  const st = g().conge || '';
  const today = new Date().toISOString().slice(0, 10);
  if (st === today) {
    toast('Congés déjà pris aujourd’hui');
    return;
  }
  setG({ conge: today });
  put(MAX);
  toast('🌴 Congés : énergie au maximum');
  openEnergy();
}

export function openEnergy() {
  bind('enPause', () => pause(5, 25));
  bind('enCafe', cafe);
  bind('enConge', conge);
  const v = Math.round(energy());
  const c = career();
  const note = v > 60 ? 'Tu es en forme : les missions rapportent le maximum.' : v > 30 ? 'Forme correcte : une pause courte suffit.' : 'Fatigue : les gains sont réduits de 15 %, mais rien ne t’est interdit.';
  sheet(
    'Énergie',
    `<div class="card"><b>${v} / ${MAX}</b><div class="bar"><i style="width:${v}%"></i></div>
      <div class="muted" style="margin-top:8px">${note}</div>
      <div class="muted">Récupération naturelle : 1 point toutes les 3 minutes.</div></div>
    <div class="card"><b>Faire une pause</b><div class="muted">Le café réseau du quartier, une pause courte ou des congés.</div>
      <div class="btnrow">
        <button class="go" onclick="__epAct.enPause()">Pause 5 min · +25</button>
        <button class="ghost" onclick="__epAct.enCafe()">Café réseau · 60 crédits · +35</button>
        <button class="ghost" onclick="__epAct.enConge()">Congés du jour · +100</button>
      </div></div>
    ${c && c.employer ? '<div class="muted">Ton employeur ne voit pas la jauge : elle ne sert qu’à ton rythme.</div>' : ''}`
  );
}

export { MAX as ENERGY_MAX, COST as ENERGY_COST };
export const energyLabel = (v) => fmt(v);