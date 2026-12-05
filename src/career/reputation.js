import { S } from '@/career/state.js';

// Les meilleurs résultats sauvegardés font foi. Un rejeu ne rapporte que l'amélioration.
const POINTS = [5, 10, 20, 30];
const pointsFor = (stars) => POINTS[Math.max(0, Math.min(3, Math.round(Number(stars) || 0)))];

export function reputation() {
  const completed = Object.values(S()?.done || {}).filter((result) => result && typeof result === 'object');
  const points = completed.reduce((total, result) => total + pointsFor(result.st), 0);
  const title = points >= 600 ? 'Ambassadeur du développement' : points >= 300 ? 'Leader engagé' : points >= 100 ? 'Acteur du changement' : 'Contributeur';
  return { points, missions: completed.length, title };
}

export function missionReputation(payload) {
  const result = S()?.done?.[payload.mid];
  const previous = payload.previousCompleted ? pointsFor(payload.previousStars) : 0;
  const gained = payload.failed || !result ? 0 : Math.max(0, pointsFor(result.st) - previous);
  return { gained, ...reputation() };
}

export function reputationMarkup() {
  const rep = reputation();
  return `<h4 style="margin-top:14px">Réputation</h4><div class="q"><b>${rep.points.toLocaleString('fr-FR')} points · ${rep.title}</b><div class="muted">${rep.missions} mission${rep.missions > 1 ? 's' : ''} réussie${rep.missions > 1 ? 's' : ''} pour le développement africain.</div><div class="why">A : 30 points · B : 20 · C : 10 · D : 5 · Échec : 0.<br>Chaque mission compte une fois. Améliorer son résultat rapporte uniquement la différence.</div></div>`;
}