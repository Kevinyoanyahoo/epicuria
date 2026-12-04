import { CITIES, TRACKS, EMPLOYERS, employerOf, trackOf, TRAININGS, trainingOf, offersFor } from './data.js';
import { cityEmployers as employersOfCity, cityEmployer } from './cities.js';

// État de carrière : vit dans la sauvegarde du jeu (S), sans nouvelle entité.
export function S() {
  try {
    const live = (0, eval)('S');
    if (live) return live;
  } catch (e) {}
  return window.S || null;
}

export function save() {
  try {
    if (typeof window.save === 'function') window.save();
  } catch (e) {}
}

export function toast(text) {
  try {
    if (typeof window.toast2 === 'function') window.toast2(text);
  } catch (e) {}
}

export function level() {
  try {
    return typeof window.myLv === 'function' ? window.myLv() : 1;
  } catch (e) {
    return 1;
  }
}

export function fresh() {
  return {
    status: 'candidat',
    city: 'kinshasa',
    track: 'finance',
    employer: null,
    poste: null,
    floor: 0,
    salary: 0,
    since: 0,
    lastEmployer: null,
    lastLevelAtHire: 0,
    rel: { integrity: 72, stability: 62, performance: 50, network: 34 },
    faults: 0,
    strike: 0,
    cooldowns: {},
    trainings: [],
    cards: [],
    history: [],
    stage: null,
    lastPay: '',
    evalDone: [],
  };
}

export function career() {
  const s = S();
  if (!s) return null;
  if (!s.career || typeof s.career !== 'object') s.career = fresh();
  const c = s.career;
  if (!c.rel) c.rel = fresh().rel;
  if (!Array.isArray(c.trainings)) c.trainings = [];
  if (!Array.isArray(c.cards)) c.cards = [];
  if (!Array.isArray(c.history)) c.history = [];
  if (!Array.isArray(c.evalDone)) c.evalDone = [];
  if (!c.cooldowns) c.cooldowns = {};
  if (s.city && !c.city) c.city = s.city;
  if (s.track && !c.track) c.track = s.track;
  return c;
}

// Ville en visite (voyage en hélicoptère) : prioritaire tant qu'elle est active.
export function visit() {
  const s = S();
  const v = s && s.visit;
  if (v && v.city && (!v.until || v.until > Date.now())) return v;
  return null;
}

export function city() {
  const s = S();
  const v = visit();
  const id = (v && v.city) || (s && s.city) || (career() || {}).city || 'kinshasa';
  return CITIES.find((c) => c.id === id) || CITIES[0];
}

export function track() {
  const s = S();
  return trackOf((s && s.track) || (career() || {}).track || 'finance');
}

export function setCity(id) {
  const s = S();
  const c = career();
  if (!s || !c) return;
  if (!CITIES.some((x) => x.id === id)) return;
  s.city = id;
  c.city = id;
  save();
}

export function setTrack(id) {
  const s = S();
  const c = career();
  if (!s || !c) return;
  if (!TRACKS.some((x) => x.id === id)) return;
  s.track = id;
  c.track = id;
  save();
}

export function isOnboarded() {
  const s = S();
  return !!(s && s.city && s.track && career());
}

/* ---------- indice de fiabilité ---------- */
export function reliability() {
  const c = career();
  if (!c) return 50;
  const r = c.rel || {};
  const score =
    (r.integrity || 0) * 0.4 + (r.stability || 0) * 0.25 + (r.performance || 0) * 0.22 + (r.network || 0) * 0.13;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function bump(key, delta) {
  const c = career();
  if (!c) return;
  const r = c.rel;
  r[key] = Math.max(0, Math.min(100, Math.round((r[key] || 0) + delta)));
  save();
}

/* ---------- employeur courant ---------- */
export function employed() {
  const c = career();
  return !!(c && c.employer && c.status === 'employe');
}

export function employer() {
  const c = career();
  return c && c.employer ? cityEmployer(city().id, c.employer) : null;
}

export function offers() {
  const c = career();
  if (!c) return [];
  const lv = level();
  return cityEmployers().map((emp) => ({ emp, list: offersFor(emp, c.track, lv) }));
}

export function offerById(id) {
  const all = offers();
  for (const g of all) {
    const found = g.list.find((o) => o.id === id);
    if (found) return found;
  }
  return null;
}

export function cooldownLeft(empId) {
  const c = career();
  if (!c || !c.cooldowns[empId]) return 0;
  const left = c.cooldowns[empId] - Date.now();
  return left > 0 ? left : 0;
}

export function setCooldown(empId, hours) {
  const c = career();
  if (!c) return;
  c.cooldowns[empId] = Date.now() + hours * 3600 * 1000;
  save();
}

export function eligible(offer) {
  if (!offer) return { ok: false, why: 'Offre inconnue' };
  const c = career();
  if (!c) return { ok: false, why: 'Sauvegarde indisponible' };
  if (cooldownLeft(offer.emp) > 0) return { ok: false, why: 'Candidature bloquée 24 h' };
  const rel = reliability();
  if (offer.req.lv && level() < offer.req.lv) return { ok: false, why: `Niveau ${offer.req.lv} requis` };
  if (offer.req.reliability && rel < offer.req.reliability) return { ok: false, why: `Fiabilité ${offer.req.reliability} requise` };
  if (offer.req.training && !hasTraining(offer.req.training)) {
    return { ok: false, why: `Formation « ${trainingOf(offer.req.training).name} » requise` };
  }
  return { ok: true, why: '' };
}

/* ---------- embauche, démission, licenciement ---------- */
export function hire(offer) {
  const c = career();
  if (!c || !offer) return;
  const emp = employerOf(offer.emp);
  if (c.employer && c.employer !== offer.emp) c.lastEmployer = c.employer;
  c.employer = emp.id;
  c.poste = offer.poste;
  c.floor = offer.floor;
  c.salary = offer.salary;
  c.status = 'employe';
  c.since = Date.now();
  c.lastLevelAtHire = level();
  c.strike = 0;
  c.faults = 0;
  c.stage = offer.kind === 'stage' ? { missions: 0, done: false } : null;
  c.history.push({ t: Date.now(), a: offer.kind === 'stage' ? 'stage' : 'embauche', emp: emp.id, poste: offer.poste });
  delete c.cooldowns[emp.id];
  bump('stability', 4);
  card('embauche', `${offer.poste} chez ${emp.name}`);
  save();
}

export function startStage(offer) {
  hire({ ...offer, kind: 'stage' });
  card('embauche', `Stage chez ${employerOf(offer.emp).name}`);
}

export function quit(reason) {
  const c = career();
  if (!c || !c.employer) return;
  const emp = employerOf(c.employer);
  const gap = level() - (c.lastLevelAtHire || 1);
  c.lastEmployer = c.employer;
  c.employer = null;
  c.poste = null;
  c.floor = 0;
  c.salary = 0;
  c.status = 'candidat';
  c.history.push({ t: Date.now(), a: 'demission', emp: emp.id, reason: reason || '' });
  if (gap < 5) bump('stability', -12);
  else bump('stability', 2);
  save();
}

export function terminate(kind) {
  const c = career();
  if (!c || !c.employer) return;
  const emp = employerOf(c.employer);
  c.lastEmployer = c.employer;
  c.employer = null;
  c.poste = null;
  c.floor = 0;
  c.salary = 0;
  c.status = 'candidat';
  c.history.push({ t: Date.now(), a: 'licenciement', emp: emp.id, kind: kind || 'faute' });
  bump('integrity', kind === 'integrite' ? -26 : -10);
  bump('stability', -18);
  c.strike = 0;
  card('licenciement', `Licenciement chez ${emp.name}, puis reconstruction`);
  save();
}

/* ---------- fautes ---------- */
// Renvoie le niveau de sanction appliqué.
export function fault(kind, label) {
  const c = career();
  if (!c || !employed()) return null;
  if (kind === 'integrite') {
    c.faults += 1;
    terminate('integrite');
    toast('⛔ Faute d’intégrité : licenciement immédiat');
    return 'licenciement';
  }
  c.faults += 1;
  c.strike = (c.strike || 0) + 1;
  bump('integrity', -6);
  if (c.strike >= 3) {
    terminate('competence');
    toast('⛔ Troisième faute de compétence : licenciement');
    return 'licenciement';
  }
  const label2 = c.strike === 1 ? 'Avertissement' : 'Mise en garde officielle';
  toast(`⚠ ${label2} : ${label || 'faute de compétence'}`);
  save();
  return label2;
}

/* ---------- salaire quotidien ---------- */
export function payDaily() {
  const c = career();
  if (!c || !employed()) return 0;
  const today = new Date().toISOString().slice(0, 10);
  if (c.lastPay === today) return 0;
  const s = S();
  const rel = reliability();
  const bonus = 1 + Math.max(-0.15, Math.min(0.35, (rel - 55) / 120));
  const amount = Math.max(1, Math.round(c.salary * bonus));
  if (s) s.cr = Math.max(0, Math.round((s.cr || 0) + amount));
  c.lastPay = today;
  bump('stability', 1);
  save();
  toast(`💼 Salaire du jour : +${amount} crédits`);
  return amount;
}

/* ---------- formations ---------- */
export function hasTraining(id) {
  const c = career();
  return !!(c && c.trainings.indexOf(id) >= 0);
}

export function buyTraining(id) {
  const s = S();
  const c = career();
  const t = trainingOf(id);
  if (!s || !c || !t) return { ok: false, why: 'Formation inconnue' };
  if (hasTraining(id)) return { ok: false, why: 'Déjà certifié' };
  if ((s.cr || 0) < t.cost) return { ok: false, why: 'Crédits insuffisants' };
  s.cr -= t.cost;
  c.trainings.push(id);
  bump('performance', 2);
  save();
  return { ok: true, why: '' };
}

export function certify(id) {
  const c = career();
  if (!c) return;
  const t = trainingOf(id);
  if (!t) return;
  card('formation', `Certification « ${t.name} »`);
  save();
}

export function trainingLevel(id) {
  // Niveau d'expertise dérivé de l'ancienneté du certificat (0 à 3).
  const c = career();
  if (!c || !hasTraining(id)) return 0;
  const h = c.history.filter((x) => x.a === 'formation' && x.training === id);
  return Math.min(3, 1 + h.length);
}

/* ---------- cartes ---------- */
export function card(type, text) {
  const c = career();
  if (!c) return null;
  const item = { t: Date.now(), type, text };
  c.cards.unshift(item);
  if (c.cards.length > 12) c.cards.length = 12;
  save();
  return item;
}

/* ---------- promotion ---------- */
export const PROMO_LEVELS = [10, 20, 35, 50];

export function promoPending() {
  const c = career();
  if (!c || !employed()) return null;
  const lv = level();
  for (const p of PROMO_LEVELS) {
    if (lv >= p && c.evalDone.indexOf(p) < 0) return p;
  }
  return null;
}

export function promote(palier, ok) {
  const c = career();
  if (!c) return;
  c.evalDone.push(palier);
  if (ok) {
    c.floor = (c.floor || 0) + 2;
    c.salary = Math.round((c.salary || 0) * 1.25);
    bump('performance', 6);
    card('promotion', `Promotion · ${c.poste} (palier ${palier})`);
    toast('🎉 Promotion validée par ton manager');
  } else {
    bump('performance', -3);
    c.strike = (c.strike || 0) + 1;
    toast('Évaluation non validée : un palier de plus sera demandé');
  }
  save();
}

/* ---------- missions : étoiles et fautes ---------- */
export function onMissionDone(entry) {
  const c = career();
  if (!c) return;
  if (!entry) return;
  if (entry.q === 'top') {
    bump('performance', 2);
    bump('integrity', 1);
  } else if (entry.q === 'bad') {
    const comp = String(entry.k || '');
    if (comp === 'ethique' || comp === 'conformite' || comp === 'integrite') fault('integrite', entry.l);
    else fault('competence', entry.l);
  }
  if (c.stage && !c.stage.done && entry.q === 'top') {
    c.stage.missions = (c.stage.missions || 0) + 1;
    if (c.stage.missions >= 2) {
      c.stage.done = true;
      toast('🎓 Stage réussi : offre d’embauche directe débloquée');
      save();
    }
  }
}

export function cityEmployers(id) {
  return employersOfCity(id || city().id);
}