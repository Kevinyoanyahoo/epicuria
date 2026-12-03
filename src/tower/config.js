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
  { id: 3, short: '3', label: 'Bureaux Juniors', tier: 'juniors', req: 4, kind: 'construction' },
  { id: 4, short: '4', label: 'Salle de formation', tier: 'juniors', req: 7, kind: 'construction' },
  { id: 5, short: '5', label: 'Consultants', tier: 'consultants', req: 10, kind: 'construction' },
  { id: 6, short: '6', label: 'Salle projets', tier: 'consultants', req: 12, kind: 'construction' },
  { id: 7, short: '7', label: 'Consultants senior', tier: 'consultants', req: 15, kind: 'construction' },
  { id: 8, short: '8', label: 'Studio données', tier: 'consultants', req: 18, kind: 'construction' },
  { id: 9, short: '9', label: 'Managers', tier: 'managers', req: 20, kind: 'construction' },
  { id: 10, short: '10', label: 'Salle de réunion', tier: 'managers', req: 23, kind: 'construction' },
  { id: 11, short: '11', label: 'Bureaux managers', tier: 'managers', req: 27, kind: 'construction' },
  { id: 12, short: '12', label: 'Observatoire', tier: 'managers', req: 31, kind: 'construction' },
  { id: 13, short: '13', label: 'Direction', tier: 'direction', req: 35, kind: 'construction' },
  { id: 14, short: '14', label: 'Salle du conseil', tier: 'direction', req: 38, kind: 'construction' },
  { id: 15, short: '15', label: 'Bureaux de direction', tier: 'direction', req: 42, kind: 'construction' },
  { id: 16, short: '16', label: 'Salon d’honneur', tier: 'direction', req: 46, kind: 'construction' },
  { id: 17, short: '17', label: 'COMEX', tier: 'sommet', req: 50, kind: 'construction' },
  { id: 18, short: '18', label: 'Conseil d’administration', tier: 'sommet', req: 60, kind: 'construction' },
  { id: 19, short: '19', label: 'Résidence privée', tier: 'residences', req: BOSS_LEVEL, boss: true, kind: 'construction' },
  { id: 20, short: '20', label: 'Héliport', tier: 'residences', req: BOSS_LEVEL, boss: true, kind: 'construction' },
  { id: 21, short: 'Toit', label: 'Toit-terrasse', tier: 'residences', req: BOSS_LEVEL, boss: true, kind: 'construction' },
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

export function floorUnlocked(floor, lv) {
  if (floor.id === 0) return true;
  return lv >= floor.req;
}

export function isBoss(lv) {
  return lv >= BOSS_LEVEL;
}