import { api, me } from '../cloud.js';
import { S } from '../state.js';

// Accès backend de l'entrepreneuriat : entreprise publiée, offres, candidatures,
// investissements et classement des entreprises de la ville.
function rows(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return res.items || [];
}

export async function myCompany() {
  const b = api();
  const user = await me();
  if (!b || !user) return null;
  try {
    const mine = rows(await b.entities.Company.filter({ ownerUid: user.id }, { sort: '-created_date', limit: 5 }));
    return mine[0] || null;
  } catch (e) {
    return null;
  }
}

export function publicFields(c, ownerName) {
  return {
    ownerUid: c.ownerUid || null,
    ownerName: ownerName || c.ownerName || '',
    name: c.name,
    sector: c.sector,
    city: c.city,
    logo: c.logo,
    color: c.color,
    positioning: c.positioning,
    floors: c.floors || [],
    cash: Math.round(c.cash || 0),
    revenue: Math.round(c.revenue || 0),
    payroll: Math.round(c.payroll || 0),
    valuation: Math.round(c.valuation || 0),
    employees: (c.staff || []).length,
    staff: c.staff || [],
    loans: c.loans || [],
    rounds: c.rounds || [],
    acquisitions: c.acquisitions || [],
    month: c.month || 1,
    reputation: c.reputation || 50,
    price: c.price || 1,
    marketing: c.marketing || 0,
    equity: c.equity || 100,
    debt: Math.round((c.loans || []).reduce((a, l) => a + (l.remaining || 0), 0)),
    faults: c.faults || 0,
    status: c.status || 'active',
    founded: c.founded || Date.now(),
  };
}

// Recopie l'entreprise locale dans l'entité (création puis mises à jour).
export async function publishCompany(c) {
  const b = api();
  const user = await me();
  if (!b || !user || !c) return null;
  const body = publicFields(Object.assign({ ownerUid: user.id }, c), user.full_name || 'Fondateur');
  try {
    if (c.id) {
      const out = await b.entities.Company.update(c.id, body);
      return out || null;
    }
    const made = await b.entities.Company.create(body);
    if (made && made.id) c.id = made.id;
    return made || null;
  } catch (e) {
    return null;
  }
}

export async function cityCompanies(cityId) {
  const b = api();
  if (!b) return [];
  try {
    const list = rows(await b.entities.Company.filter({ city: cityId }, { sort: '-valuation', limit: 30 }));
    return list;
  } catch (e) {
    return [];
  }
}

export async function companyById(id) {
  const b = api();
  if (!b || !id) return null;
  try {
    return await b.entities.Company.get(id);
  } catch (e) {
    return null;
  }
}

/* ---------- offres et candidatures ---------- */
export async function cityJobs(cityId) {
  const b = api();
  if (!b) return [];
  try {
    return rows(await b.entities.CompanyJob.filter({ city: cityId, status: 'open' }, { sort: '-created_date', limit: 20 }));
  } catch (e) {
    return [];
  }
}

export async function myJobs() {
  const b = api();
  const user = await me();
  if (!b || !user) return [];
  try {
    return rows(await b.entities.CompanyJob.filter({ ownerUid: user.id, status: 'open' }, { sort: '-created_date', limit: 20 }));
  } catch (e) {
    return [];
  }
}

export async function postJob(job) {
  const b = api();
  const user = await me();
  if (!b || !user) return null;
  try {
    return await b.entities.CompanyJob.create(Object.assign({ ownerUid: user.id, ownerName: user.full_name || 'Fondateur', status: 'open' }, job));
  } catch (e) {
    return null;
  }
}

export async function closeJob(id) {
  const b = api();
  if (!b || !id) return;
  try {
    await b.entities.CompanyJob.update(id, { status: 'closed' });
  } catch (e) {}
}

export async function applyToJob(job, answers, score, comment) {
  const b = api();
  const user = await me();
  if (!b || !user) return null;
  try {
    return await b.entities.CompanyApplication.create({
      jobId: job.id,
      companyId: job.companyId,
      companyName: job.companyName,
      ownerUid: job.ownerUid,
      city: job.city,
      applicantUid: user.id,
      applicantName: user.full_name || 'Candidat',
      answers: answers || [],
      score: Math.round(score || 0),
      comment: comment || '',
      status: 'pending',
    });
  } catch (e) {
    return null;
  }
}

export async function applicationsFor(companyId) {
  const b = api();
  if (!b || !companyId) return [];
  try {
    return rows(await b.entities.CompanyApplication.filter({ companyId }, { sort: '-created_date', limit: 30 }));
  } catch (e) {
    return [];
  }
}

export async function myApplications() {
  const b = api();
  const user = await me();
  if (!b || !user) return [];
  try {
    return rows(await b.entities.CompanyApplication.filter({ applicantUid: user.id }, { sort: '-created_date', limit: 10 }));
  } catch (e) {
    return [];
  }
}

export async function decideApplication(app, status) {
  const b = api();
  if (!b || !app) return;
  try {
    await b.entities.CompanyApplication.update(app.id, { status });
  } catch (e) {}
}

/* ---------- investissements de Boss ---------- */
export async function proposeInvestment(company, amount, equity) {
  const b = api();
  const user = await me();
  if (!b || !user || !company) return null;
  try {
    return await b.entities.CompanyInvestment.create({
      companyId: company.id,
      companyName: company.name,
      city: company.city,
      ownerUid: company.ownerUid,
      investorUid: user.id,
      investorName: user.full_name || 'Boss',
      amount: Math.round(amount),
      equity: Math.round(equity),
      status: 'proposed',
    });
  } catch (e) {
    return null;
  }
}

export async function investmentsFor(companyId) {
  const b = api();
  if (!b || !companyId) return [];
  try {
    return rows(await b.entities.CompanyInvestment.filter({ companyId }, { sort: '-created_date', limit: 20 }));
  } catch (e) {
    return [];
  }
}

export async function decideInvestment(inv, status) {
  const b = api();
  if (!b || !inv) return;
  try {
    await b.entities.CompanyInvestment.update(inv.id, { status });
  } catch (e) {}
}

/* ---------- paie d'un salarié joueur ---------- */
export async function claimWage(companyId, month, amount) {
  const b = api();
  const user = await me();
  if (!b || !user || !amount) return false;
  try {
    const mine = rows(await b.entities.Player.filter({ uid: user.id }));
    const rec = mine[0];
    const data = Object.assign({}, (rec && rec.data) || {});
    const claims = Object.assign({}, data.wageClaims || {});
    if (claims[companyId] === month) return false;
    claims[companyId] = month;
    data.wageClaims = claims;
    // Le profil public s'écrit côté serveur, jamais l'entité directement.
    await b.functions.invoke('playerProfile', { data: { wageClaims: claims } });
    const s = S();
    if (s) {
      s.cr = Math.round((s.cr || 0) + amount);
      if (typeof window.save === 'function') window.save();
    }
    return true;
  } catch (e) {
    return false;
  }
}