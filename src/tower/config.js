import { career } from '../career/state.js';
import { isBoss as bossStatus } from '../career/boss.js';

// Plan de la tour : 22 boutons (RDC, étages 1 à 20, Toit) et paliers de déblocage.
export const BOSS_LEVEL = 70; // le « Boss de la ville » : résidences, héliport et toit

export const TIERS = [
  { id: 'juniors', label: 'Juniors', range: 'niveaux 1 à 9', floors: [1, 2, 3, 4] },
  { id: 'consultants', label: 'Consultants', range: 'niveaux 10 à 19', floors: [5, 6, 7, 8] },
  { id: 'managers', label: 'Managers', range: 'niveaux 20 à 34', floors: [9, 10, 11, 12] },
  { id: 'direction', label: 'Direction', range: 'niveaux 35 à 49', floors: [13, 14, 15, 16] },
  { id: 'sommet', label: 'Sommet', range: 'COMEX niv. 50 · Conseil niv. 60', floors: [17, 18] },
  { id: 'residences', label: 'Résidences & toit', range: 'réservé au Boss de la ville', floors: [19, 20, 21] },
];

export const FLOORS = [
  { id: 0, short: 'RDC', label: 'Hall d’accueil', tier: 'accueil', req: 1, kind: 'ground' },
  { id: 1, short: '1', label: 'Open space Juniors', tier: 'juniors', req: 1, kind: 'juniors' },
  { id: 2, short: '2', label: 'Cafétéria & Bibliothèque', tier: 'juniors', req: 2, kind: 'cafeteria' },
  { id: 3, short: '3', label: 'Open space Analystes', tier: 'juniors', req: 5, kind: 'office' },
  { id: 4, short: '4', label: 'Lab IA', tier: 'juniors', req: 7, kind: 'office' },
  { id: 5, short: '5', label: 'Plateau Consultants', tier: 'consultants', req: 10, kind: 'office' },
  { id: 6, short: '6', label: 'Salle des appels d’offres', tier: 'consultants', req: 12, kind: 'office' },
  { id: 7, short: '7', label: 'Salons clients', tier: 'consultants', req: 15, kind: 'office' },
  { id: 8, short: '8', label: 'Pôle Afrique', tier: 'consultants', req: 17, kind: 'office' },
  { id: 9, short: '9', label: 'Managers', tier: 'managers', req: 20, kind: 'office' },
  { id: 10, short: '10', label: 'Direction de projets', tier: 'managers', req: 24, kind: 'office' },
  { id: 11, short: '11', label: 'Salle de crise', tier: 'managers', req: 28, kind: 'office' },
  { id: 12, short: '12', label: 'Talents et RH', tier: 'managers', req: 31, kind: 'office' },
  { id: 13, short: '13', label: 'Directeurs', tier: 'direction', req: 35, kind: 'office' },
  { id: 14, short: '14', label: 'Finance et Investissements', tier: 'direction', req: 38, kind: 'office' },
  { id: 15, short: '15', label: 'Partners', tier: 'direction', req: 42, kind: 'office' },
  { id: 16, short: '16', label: 'Direction générale', tier: 'direction', req: 46, kind: 'office' },
  { id: 17, short: '17', label: 'COMEX', tier: 'sommet', req: 50, kind: 'office' },
  { id: 18, short: '18', label: 'Conseil d’administration', tier: 'sommet', req: 60, kind: 'office' },
  { id: 19, short: '19', label: 'Agence & résidences', tier: 'residences', req: 20, kind: 'summit' },
  { id: 20, short: '20', label: 'Mes résidences', tier: 'residences', req: 25, kind: 'summit' },
  { id: 21, short: 'Toit', label: 'Toit-terrasse VIP', tier: 'residences', req: 1, boss: true, kind: 'summit' },
];

export const ROOM = { w: 34, d: 24, h: 4.2, core: 7 };

export function floorById(id) {
  return FLOORS.find((f) => f.id === id) || FLOORS[0];
}

export function tierOf(id) {
  const f = floorById(id);
  return TIERS.find((t) => t.id === f.tier) || TIERS[0];
}

export function roomSlug(city, floorId) {
  const f = floorById(floorId);
  return `${city}-${f.id === 21 ? 'toit' : f.id}`;
}

// Palier de l'employeur actuel : les étages ouverts suivent le parcours de carrière.
export function floorTierIndex(id) {
  if (id >= 19) return -1;
  return TIERS.findIndex((t) => t.floors.indexOf(id) >= 0);
}

export function employerTier() {
  try {
    const c = career();
    if (c && c.employer) {
      const f = Math.max(1, Math.round(c.floor || 1));
      const i = floorTierIndex(f);
      if (i >= 0) return i;
      if (f > 18) return TIERS.length - 1;
    }
  } catch (e) {}
  return 0;
}

export function floorUnlocked(floor, lv) {
  if (floor.id === 0) return true;
  if (floor.boss) return bossStatus();
  if (lv < floor.req) return false;
  const ti = floorTierIndex(floor.id);
  if (ti < 0) return true;
  return ti <= employerTier();
}

export function floorLockReason(floor, lv) {
  if (floor.boss) return 'Deviens Boss de la ville au COMEX (étage 17)';
  if (lv < floor.req) return `Niveau ${floor.req} requis pour cet étage`;
  const ti = floorTierIndex(floor.id);
  if (ti >= 0 && ti > employerTier()) {
    const t = TIERS[ti];
    return `${t.label} (${t.range}) : ton employeur actuel n'ouvre pas ces étages`;
  }
  return 'Étage verrouillé';
}

export function floorLockHint(floor, lv) {
  if (floor.boss) return 'Boss de la ville';
  if (lv < floor.req) return `niv. ${floor.req}`;
  const ti = floorTierIndex(floor.id);
  return ti >= 0 ? TIERS[ti].label : 'verrouillé';
}

export function isBoss(lv) {
  return lv >= BOSS_LEVEL;
}