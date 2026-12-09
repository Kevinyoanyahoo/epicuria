import { openOnboarding, openDistrict, openEmployer, openCareer, openTrainings, openCards } from './panels.js';
import { installHooks } from './hooks.js';
import { reliability, employed, employer, city, track, career, level } from './state.js';
import { openCity } from './cityFeed.js';
import { openHeliport, travelTo, returnHome } from './travel.js';
import { openBranches } from './branches.js';
import { openDeals } from './deals.js';
import { installStartup, openStartup, openJobBoard } from './startup/index.js';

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
  window.EPCity = {
    open: openCity,
    heliport: openHeliport,
    travel: travelTo,
    home: returnHome,
    branches: openBranches,
    deals: openDeals,
    startup: openStartup,
    jobs: openJobBoard,
  };
  // « Savoirs et formations » (menu de la tour, étagères, terminal, fil rouge)
  // ouvre le vrai parcours : la leçon, puis le quiz de plusieurs questions.
  window.panelSavoirs = () => openTrainings();
  installStartup();
  installHooks();
}