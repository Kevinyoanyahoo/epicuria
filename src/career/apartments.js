import { S, toast } from './state.js';
import { cr, spend, earn, fmt } from './wallet.js';

// Appartements : achat, décoration, accès et visites. Les appartements vivent
// dans l'entité Apartment (lecture publique pour l'annuaire), les paiements
// d'entrée dans CreditTransfer (90 % reversés au propriétaire).

export const SIZES = [
  { id: 'studio', name: 'Studio', price: 2000, cols: 6, rows: 5, req: 1 },
  { id: 'appartement', name: 'Appartement', price: 12000, cols: 8, rows: 6, req: 10 },
  { id: 'suite', name: 'Suite', price: 60000, cols: 10, rows: 7, req: 25 },
  { id: 'penthouse', name: 'Penthouse doré', price: 500000, cols: 12, rows: 8, req: 45 },
];

export const ACCESS = [
  { id: 'open', label: 'Ouvert à tous', hint: 'Tout le monde entre librement.' },
  { id: 'bell', label: 'Sur sonnette', hint: 'Le visiteur sonne, puis entre.' },
  { id: 'paid', label: 'Entrée payante', hint: 'De 10 à 5 000 crédits par visite.' },
  { id: 'closed', label: 'Fermé', hint: 'Personne n’entre.' },
  { id: 'friends', label: 'Amis seulement', hint: 'Réservé à la liste d’amis (à venir).' },
];

export const SHARE = 0.9;

export function sizeOf(id) {
  return SIZES.find((s) => s.id === id) || SIZES[0];
}

function rows(res) {
  if (!res) return [];
  return Array.isArray(res) ? res : Array.isArray(res.items) ? res.items : [];
}

function api() {
  const b = window.base44;
  return b && b.entities && b.entities.Apartment ? b : null;
}

export async function me() {
  try {
    const b = window.base44;
    if (!b || !(await b.auth.isAuthenticated())) return null;
    return await b.auth.me();
  } catch (e) {
    return null;
  }
}

export async function myApartments() {
  const b = api();
  const u = await me();
  if (!b || !u) return [];
  try {
    return rows(await b.entities.Apartment.filter({ ownerUid: u.id }, { sort: '-created_date', limit: 20 }));
  } catch (e) {
    return [];
  }
}

export async function directory() {
  const b = api();
  if (!b) return [];
  try {
    const list = rows(await b.entities.Apartment.filter({}, { sort: '-prestige', limit: 60 }));
    return list.sort((a, z) => (z.prestige || 0) - (a.prestige || 0) || (z.visits || 0) - (a.visits || 0));
  } catch (e) {
    return [];
  }
}

export async function buy(sizeId, name) {
  const b = api();
  const u = await me();
  if (!b) return null;
  if (!u) {
    toast('Crée ton compte pour acheter un appartement');
    return null;
  }
  const size = sizeOf(sizeId);
  if (!spend(size.price)) {
    toast(`Il manque ${fmt(size.price - cr())} crédits`);
    return null;
  }
  const s = S() || {};
  const apt = {
    ownerUid: u.id,
    ownerName: String(s.name || u.full_name || 'Joueur').slice(0, 20),
    name: String(name || `Chez ${s.name || 'moi'}`).slice(0, 32),
    size: size.id,
    layout: { cols: size.cols, rows: size.rows },
    access: 'open',
    entryFee: 0,
    prestige: 0,
    visits: 0,
    earned: 0,
    decor: [],
  };
  try {
    const rec = await b.entities.Apartment.create(apt);
    toast(`${size.name} acheté · ${fmt(size.price)} crédits`);
    return rec;
  } catch (e) {
    earn(size.price);
    toast('Achat impossible pour le moment');
    return null;
  }
}

export async function updateApt(apt, patch) {
  const b = api();
  if (!b || !apt || !apt.id) return null;
  try {
    return await b.entities.Apartment.update(apt.id, patch);
  } catch (e) {
    return null;
  }
}

export async function saveDecor(apt, decor, prestige) {
  return updateApt(apt, { decor, prestige });
}

export function countVisit(apt) {
  const b = api();
  if (!b || !apt || !apt.id) return;
  b.entities.Apartment.update(apt.id, { visits: Math.max(0, Math.round(apt.visits || 0)) + 1 }).catch(() => {});
}

export async function payEntry(apt) {
  const b = api();
  const u = await me();
  if (!b || !u) return { ok: false, reason: 'account' };
  if (apt.ownerUid === u.id) return { ok: false, reason: 'self' };
  const fee = Math.max(0, Math.round(apt.entryFee || 0));
  if (fee <= 0) return { ok: true, free: true };
  if (!spend(fee)) return { ok: false, reason: 'credits' };
  const s = S() || {};
  try {
    await b.entities.CreditTransfer.create({
      fromUid: u.id,
      fromName: String(s.name || u.full_name || 'Joueur').slice(0, 20),
      toUid: apt.ownerUid,
      apartmentId: String(apt.id),
      amount: fee,
      status: 'pending',
    });
  } catch (e) {
    earn(fee);
    return { ok: false, reason: 'failed' };
  }
  countVisit(apt);
  return { ok: true, paid: fee };
}

// Versements dus au propriétaire : 90 % du prix d'entrée, crédités à sa connexion.
export async function claimPayouts() {
  const b = api();
  const u = await me();
  if (!b || !u) return 0;
  try {
    const list = rows(await b.entities.CreditTransfer.filter({ toUid: u.id, status: 'pending' }, { limit: 50 }));
    let total = 0;
    for (const t of list) {
      const part = Math.round(Math.max(0, t.amount || 0) * SHARE);
      total += part;
      await b.entities.CreditTransfer.update(t.id, { status: 'paid' });
    }
    if (total > 0) {
      earn(total);
      toast(`+${fmt(total)} crédits de visites`);
    }
    return total;
  } catch (e) {
    return 0;
  }
}

export async function myEarnings() {
  const b = api();
  const u = await me();
  if (!b || !u) return { pending: 0, paid: 0, visits: 0 };
  try {
    const list = rows(await b.entities.CreditTransfer.filter({ toUid: u.id }, { limit: 100 }));
    let pending = 0;
    let paid = 0;
    list.forEach((t) => {
      const part = Math.round(Math.max(0, t.amount || 0) * SHARE);
      if (t.status === 'paid') paid += part;
      else pending += part;
    });
    return { pending, paid, visits: list.length };
  } catch (e) {
    return { pending: 0, paid: 0, visits: 0 };
  }
}