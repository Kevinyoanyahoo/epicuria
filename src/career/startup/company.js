import { S, save, career, reliability, city, level, bump, card, toast, quit } from '../state.js';
import { spend, fmt } from '../wallet.js';
import {
  SECTORS, POSITIONS, PLAN, DECISIONS, START_CAPITAL, MIN_LEVEL, MIN_RELIABILITY, FLOOR_RENT,
  BANK, LBO_MIN_VALUATION, sectorOf, positionOf,
} from './data.js';

// Modèle de l'entreprise : vit dans la sauvegarde du jeu (S.career.startup) et
// se recopie dans l'entité Company pour le classement, la tour et les offres.
export function startup() {
  const c = career();
  return c && c.startup && c.startup.name ? c.startup : null;
}

export function activeCompany() {
  const s = startup();
  return s && s.status === 'active' ? s : null;
}

export function canFound() {
  if (!career()) return { ok: false, why: 'Sauvegarde indisponible' };
  if (activeCompany()) return { ok: false, why: 'Tu diriges déjà une entreprise' };
  if (level() < MIN_LEVEL) return { ok: false, why: `Niveau ${MIN_LEVEL} requis` };
  if (reliability() < MIN_RELIABILITY) return { ok: false, why: `Fiabilité ${MIN_RELIABILITY} requise` };
  return { ok: true, why: '' };
}

/* ---------- relationnel : réseau, fiabilité, anciens clients ---------- */
export function networkScore() {
  const c = career();
  const net = (c && c.rel && c.rel.network) || 0;
  return Math.round(reliability() * 0.6 + net * 0.4);
}

export function relational() {
  const n = networkScore();
  const mult = Math.max(0.55, Math.min(1.35, 0.55 + (n / 100) * 0.8));
  const label =
    n >= 78 ? 'Réseau solide : les anciens clients signent vite' :
    n >= 62 ? 'Bon relationnel : quelques contrats arrivent' :
    n >= 45 ? 'Réseau mince : les débuts sont lents' :
    'Mauvais relationnel : les portes restent fermées';
  return { n, mult, label };
}

/* ---------- business plan ---------- */
export function planEffect(plan) {
  const out = { rev: 1, payroll: 1, rep: 0 };
  PLAN.forEach((step) => {
    const chosen = (plan || {})[step.id];
    const opt = step.opts.find((o) => o.id === chosen);
    if (!opt) return;
    out.rev *= opt.eff.rev == null ? 1 : opt.eff.rev;
    out.payroll *= opt.eff.payroll == null ? 1 : opt.eff.payroll;
    out.rep += opt.eff.rep || 0;
  });
  return out;
}

/* ---------- finances ---------- */
export function payrollOf(c) {
  const staff = Array.isArray(c.staff) ? c.staff : [];
  const base = 12000 * Math.max(1, (c.floors || []).length) * (c.planPayroll || 1);
  return Math.round(base + staff.reduce((a, s) => a + Math.max(0, s.salary || 0), 0));
}

export function monthRevenue(c) {
  const sec = sectorOf(c.sector);
  const pos = positionOf(c.positioning);
  const staff = Array.isArray(c.staff) ? c.staff.length : 0;
  const cap = 1 + Math.min(2.1, staff * 0.3);
  const demand = Math.max(0.45, 1.55 - (c.price || 1) * 0.55);
  const rep = 0.7 + ((c.reputation == null ? 50 : c.reputation) / 100) * 0.7;
  const mk = 1 + Math.min(0.4, (c.marketing || 0) / 120000);
  const rel = 0.8 + (networkScore() / 100) * 0.4;
  const acquired = (c.acquisitions || []).reduce((a, x) => a + (x.revenue || 0), 0);
  return Math.round(sec.base * pos.mult * (c.planRev || 1) * cap * demand * rep * mk * rel + acquired);
}

export function debtOf(c) {
  return Math.round((c.loans || []).reduce((a, l) => a + Math.max(0, l.remaining || 0), 0));
}

export function installmentsOf(c) {
  return Math.round((c.loans || []).reduce((a, l) => a + Math.max(0, l.installment || 0), 0));
}

export function valuationOf(c) {
  const acq = (c.acquisitions || []).reduce((a, x) => a + (x.price || 0) * 0.8, 0);
  return Math.max(0, Math.round(monthRevenue(c) * 5 + (c.cash || 0) * 0.7 + ((c.reputation || 50) * 900) - debtOf(c) + acq));
}

export function metrics(c) {
  const rev = monthRevenue(c);
  const pay = payrollOf(c);
  return {
    cash: Math.round(c.cash || 0),
    revenue: rev,
    payroll: pay,
    valuation: valuationOf(c),
    debt: debtOf(c),
    installment: installmentsOf(c),
    margin: rev ? Math.round(((rev - pay) / rev) * 100) : 0,
    daily: Math.round(rev / 30),
    dailyCost: Math.round(pay / 30),
    employees: (c.staff || []).length,
    month: c.month || 1,
  };
}

/* ---------- création ---------- */
export function found({ name, sector, logo, color, positioning, plan, floors, finance, raised }) {
  const gate = canFound();
  if (!gate.ok) return { ok: false, why: gate.why };
  const s = S();
  const c = career();
  if (!s || !c) return { ok: false, why: 'Sauvegarde indisponible' };
  const n = Math.max(1, Math.min(3, Math.round(floors || 1)));
  const rent = FLOOR_RENT.slice(0, n).reduce((a, b) => a + b, 0);
  let cash = 0;
  let loans = [];
  let rounds = [];
  let equity = 100;
  if (finance === 'auto') {
    if (!spend(START_CAPITAL)) return { ok: false, why: `Capital de ${fmt(START_CAPITAL)} crédits requis` };
    cash = START_CAPITAL;
  } else if (finance === 'loan') {
    if (reliability() < 65) return { ok: false, why: 'Fiabilité 65 requise pour emprunter' };
    cash = BANK.amount;
    loans = [makeLoan(BANK.amount)];
  } else {
    const amount = Math.round(raised || 0);
    if (amount < 50000) return { ok: false, why: 'Levée de fonds non finalisée' };
    cash = amount;
    equity = 82;
    rounds = [{ t: Date.now(), amount, equity: 18, source: 'investisseurs' }];
  }
  if (cash < rent + 10000) {
    return { ok: false, why: `Il manque ${fmt(rent + 10000 - cash)} crédits pour louer ${n} étage${n > 1 ? 's' : ''}` };
  }
  const eff = planEffect(plan);
  const company = {
    id: null,
    name: String(name || '').trim().slice(0, 28) || 'Sans nom',
    sector,
    logo,
    color,
    positioning,
    city: city().id,
    floors: [8, 10, 12].slice(0, n),
    cash: cash - rent,
    revenue: 0,
    payroll: 0,
    valuation: 0,
    staff: [],
    loans,
    rounds,
    acquisitions: [],
    month: 1,
    reputation: Math.max(20, Math.min(80, 52 + (eff.rep || 0))),
    price: positionOf(positioning).price,
    marketing: 0,
    equity,
    faults: 0,
    status: 'active',
    founded: Date.now(),
    plan: Object.assign({}, plan),
    planRev: eff.rev,
    planPayroll: eff.payroll,
    lastMonth: null,
  };
  if (c.employer) quit('entreprendre');
  company.payroll = payrollOf(company);
  company.revenue = monthRevenue(company);
  company.valuation = valuationOf(company);
  c.startup = company;
  c.status = 'fondateur';
  c.history.push({ t: Date.now(), a: 'creation', company: company.name });
  card('création', `Création de ${company.name} (${sectorOf(sector).name})`);
  save();
  return { ok: true, company };
}

function makeLoan(amount) {
  const rate = BANK.rate;
  const months = BANK.months;
  return {
    id: 'l' + Date.now(),
    bank: BANK.name,
    amount,
    rate,
    months,
    remaining: amount,
    installment: Math.round((amount * (1 + rate * months)) / months),
    start: Date.now(),
  };
}

/* ---------- financement ---------- */
export function takeLoan(amount) {
  const c = activeCompany();
  if (!c) return { ok: false, why: 'Aucune entreprise' };
  if (reliability() < 65) return { ok: false, why: 'Fiabilité 65 requise' };
  if ((c.loans || []).length >= 2) return { ok: false, why: 'Deux prêts déjà en cours' };
  const val = valuationOf(c);
  const cap = Math.max(50000, Math.round(val * 0.4));
  const v = Math.max(20000, Math.min(cap, Math.round(amount || 0)));
  c.loans = (c.loans || []).concat([makeLoan(v)]);
  c.cash += v;
  c.valuation = valuationOf(c);
  save();
  toast(`🏦 ${BANK.name} : ${fmt(v)} crédits empruntés`);
  return { ok: true, amount: v };
}

export function addRound({ amount, equity, source }) {
  const c = activeCompany();
  if (!c) return { ok: false, why: 'Aucune entreprise' };
  const a = Math.max(0, Math.round(amount || 0));
  const e = Math.max(0, Math.min(60, Math.round(equity || 0)));
  if (!a) return { ok: false, why: 'Montant invalide' };
  const first = !(c.rounds || []).length;
  c.cash += a;
  c.equity = Math.max(5, (c.equity || 100) - e);
  c.rounds = (c.rounds || []).concat([{ t: Date.now(), amount: a, equity: e, source: source || 'investisseurs' }]);
  c.valuation = valuationOf(c);
  save();
  if (first) card('levée', `Première levée de ${fmt(a)} crédits pour ${c.name}`);
  toast(`💸 ${fmt(a)} crédits levés`);
  return { ok: true, first };
}

/* ---------- recrutement ---------- */
export function hire({ uid, name, role, salary }) {
  const c = activeCompany();
  if (!c) return { ok: false, why: 'Aucune entreprise' };
  if ((c.staff || []).length >= 12) return { ok: false, why: 'Équipe complète (12 personnes)' };
  const sal = Math.max(800, Math.round(salary || 0));
  c.staff = (c.staff || []).concat([{ uid: uid || null, name: String(name || 'Recrue').slice(0, 18), role: role || 'Équipier', salary: sal, owed: 0, paidMonth: c.month, since: Date.now() }]);
  c.payroll = payrollOf(c);
  c.valuation = valuationOf(c);
  save();
  return { ok: true };
}

export function fire(index) {
  const c = activeCompany();
  if (!c || !Array.isArray(c.staff)) return;
  const [out] = c.staff.splice(index, 1);
  c.payroll = payrollOf(c);
  save();
  if (out) toast(`${out.name} quitte l’entreprise`);
}

/* ---------- décisions mensuelles ---------- */
export function monthDecisions(c) {
  const m = (c && c.month) || 1;
  const out = [];
  let i = 0;
  while (out.length < 3 && i < 16) {
    const d = DECISIONS[(m * 3 + i * 5) % DECISIONS.length];
    if (out.indexOf(d) < 0) out.push(d);
    i += 1;
  }
  return out;
}

export function closeMonth(chosen) {
  const c = activeCompany();
  if (!c) return { ok: false, why: 'Aucune entreprise' };
  const list = Array.isArray(chosen) ? chosen : [];
  if (list.length < 3) return { ok: false, why: 'Prends les trois décisions du mois' };
  let revMult = 1;
  let payMult = 1;
  let cashDelta = 0;
  let repDelta = 0;
  let faults = 0;
  const log = [];
  list.forEach(({ dec, opt }) => {
    const d = DECISIONS.find((x) => x.id === dec);
    const o = d && d.opts[opt];
    if (!o) return;
    const e = o.eff || {};
    if (e.rev) revMult *= 1 + e.rev;
    if (e.payroll) payMult *= e.payroll;
    if (e.cash) cashDelta += e.cash;
    if (e.rep) repDelta += e.rep;
    if (e.integrity) faults += Math.abs(e.integrity);
    log.push({ title: d.title, choice: o.t, s: o.s, why: o.why });
  });
  const rev = Math.round(monthRevenue(c) * revMult);
  const pay = Math.round(payrollOf(c) * payMult);
  const inst = installmentsOf(c);
  c.cash = Math.round((c.cash || 0) + rev - pay - inst + cashDelta);
  c.reputation = Math.max(0, Math.min(100, Math.round((c.reputation || 50) + repDelta - (faults ? 6 : 0))));
  c.faults = (c.faults || 0) + faults;
  // Remboursement des échéances.
  (c.loans || []).forEach((l) => {
    l.remaining = Math.max(0, Math.round((l.remaining || 0) - l.amount / l.months));
  });
  c.loans = (c.loans || []).filter((l) => l.remaining > 0);
  // Salaires dus aux joueurs embauchés (ils les retirent depuis leur écran).
  (c.staff || []).forEach((st) => {
    if (st.uid) st.owed = Math.round((st.owed || 0) + (st.salary || 0));
    st.paidMonth = c.month;
  });
  c.month = (c.month || 1) + 1;
  c.revenue = rev;
  c.payroll = pay;
  c.lastMonth = { rev, pay, inst, cash: cashDelta, log };
  if (faults) {
    bump('integrity', -14);
    toast('⚠ Faute d’intégrité enregistrée : contrôle et réputation');
  }
  // Scandale après trois fautes : amende et perte de confiance.
  if (c.faults >= 3) {
    c.cash -= 60000;
    c.reputation = Math.max(0, c.reputation - 10);
    c.faults = 0;
    c.scandal = true;
  }
  c.valuation = valuationOf(c);
  save();
  if (c.cash < 0) return bankrupt(c);
  return { ok: true, rev, pay, inst, month: c.month };
}

export function bankrupt(c) {
  const company = c || activeCompany();
  if (!company) return { ok: false };
  company.status = 'faillite';
  const car = career();
  if (car) {
    car.status = 'candidat';
    car.history.push({ t: Date.now(), a: 'faillite', company: company.name });
    card('faillite', `${company.name} : faillite, retour au statut Candidat`);
  }
  bump('stability', -6);
  bump('integrity', -3);
  save();
  toast('💥 Faillite : tu redeviens Candidat, tu peux repostuler');
  return { ok: true, bankrupt: true };
}

/* ---------- LBO ---------- */
export function lboCheck(target, apport) {
  const c = activeCompany();
  if (!c) return { ok: false, why: 'Aucune entreprise' };
  if (valuationOf(c) < LBO_MIN_VALUATION) return { ok: false, why: `Valorisation ${fmt(LBO_MIN_VALUATION)} crédits requise` };
  const price = target.price;
  const equity = Math.max(0, Math.round(apport || 0));
  const debt = price - equity;
  if (equity < price * 0.3) return { ok: false, why: 'Apport minimum : 30 % du prix' };
  if (debt > price * 0.7) return { ok: false, why: 'Dette trop élevée pour la banque' };
  const interest = debt * 0.1;
  if (target.ebitda * 12 < interest * 1.5) return { ok: false, why: 'La cible ne couvre pas les intérêts de la dette' };
  if ((c.cash || 0) < equity) return { ok: false, why: 'Trésorerie insuffisante pour l’apport' };
  return { ok: true, price, equity, debt, interest };
}

export function acquire(target, apport) {
  const check = lboCheck(target, apport);
  if (!check.ok) return check;
  const c = activeCompany();
  const first = !(c.acquisitions || []).length;
  c.cash -= check.equity;
  c.loans = (c.loans || []).concat([makeLoan(check.debt)]);
  c.acquisitions = (c.acquisitions || []).concat([{
    id: target.id, name: target.name, city: target.city, price: target.price,
    revenue: Math.round(target.ebitda * 1.6), ebitda: target.ebitda, t: Date.now(),
  }]);
  c.revenue = monthRevenue(c);
  c.valuation = valuationOf(c);
  save();
  if (first) card('rachat', `Rachat de ${target.name} (${fmt(target.price)} crédits)`);
  toast(`🏛 ${target.name} rachetée`);
  return { ok: true, first };
}

/* ---------- employé d'une entreprise de joueur ---------- */
export function myEmployment(company) {
  const s = S();
  if (!s || !company || !Array.isArray(company.staff)) return null;
  return company.staff.find((x) => x.uid && s.uid && x.uid === s.uid) || null;
}

export function setCompanyStatus(status) {
  const c = startup();
  if (!c) return;
  c.status = status;
  save();
}

export { SECTORS, POSITIONS, PLAN, DECISIONS };