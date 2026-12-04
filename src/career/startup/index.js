import { openStartup } from './dashboard.js';
import { openCreate } from './create.js';
import { openJobBoard, openMyWork, openCompanyHall } from './jobs.js';
import { startup, activeCompany, canFound, metrics, relational } from './company.js';
import { reliability, level, city } from '../state.js';

// Point d'entrée de l'entrepreneuriat : API publique pour le jeu et la tour.
export function installStartup() {
  if (window.__epStartup) return;
  window.__epStartup = true;
  window.EPStartup = {
    open: openStartup,
    create: openCreate,
    jobs: openJobBoard,
    work: openMyWork,
    hall: openCompanyHall,
    status: () => {
      const c = startup();
      return {
        exists: !!c,
        name: c ? c.name : null,
        sector: c ? c.sector : null,
        city: c ? c.city : city().id,
        status: c ? c.status : null,
        valuation: c ? Math.round(c.valuation || 0) : 0,
        cash: c ? Math.round(c.cash || 0) : 0,
        month: c ? c.month || 1 : 0,
        employees: c && c.staff ? c.staff.length : 0,
        canFound: canFound().ok,
        level: level(),
        reliability: reliability(),
      };
    },
  };
}

// Enseigne de la tour d'entreprise dans le quartier (null si aucune société).
export function companyTower() {
  const c = activeCompany();
  if (!c) return null;
  return {
    id: 'siege',
    name: c.name,
    logo: c.logo,
    color: c.color,
    floors: c.floors || [],
    valuation: c.valuation || 0,
  };
}

export { openStartup, openCreate, openJobBoard, openMyWork, openCompanyHall, metrics, relational };