import { openOnboarding, openDistrict, openEmployer, openCareer, openTrainings, openCards } from './panels.js';
import { installHooks } from './hooks.js';
import { reliability, employed, employer, city, track, career, level } from './state.js';

// Point d'entrée : expose l'API de carrière et branche les écrans sur le jeu.
export function installCareer() {
  if (window.__epCareer) return;
  window.__epCareer = true;
  window.EPCareer = {
    onboarding: openOnboarding,
    district: openDistrict,
    employer: openEmployer,
    career: openCareer,
    trainings: openTrainings,
    cards: openCards,
    status: () => {
      const c = career();
      return {
        city: city().id,
        track: track().id,
        status: c ? c.status : 'candidat',
        employer: c && c.employer,
        poste: c && c.poste,
        floor: c && c.floor,
        salary: c && c.salary,
        reliability: reliability(),
        level: level(),
        employed: employed(),
        company: (employer() || {}).name || null,
      };
    },
  };
  installHooks();
}