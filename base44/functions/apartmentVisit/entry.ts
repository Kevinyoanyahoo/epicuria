import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Paiement d'entrée d'un appartement : le montant et le destinataire sont lus
// sur l'appartement côté serveur, jamais dans la requête du joueur.
const MIN_FEE = 10;
const MAX_FEE = 5000;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ ok: false, reason: 'account' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const apartmentId = String(body.apartmentId || '').slice(0, 64);
    if (!apartmentId) return Response.json({ ok: false, reason: 'invalid' }, { status: 400 });

    const apt = await base44.asServiceRole.entities.Apartment.get(apartmentId).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!apt) return Response.json({ ok: false, reason: 'missing' }, { status: 404 });
    if (!apt.ownerUid || apt.ownerUid === user.id) return Response.json({ ok: false, reason: 'self' }, { status: 403 });

    const fee = Math.round(Number(apt.entryFee) || 0);
    if (fee < MIN_FEE || fee > MAX_FEE) return Response.json({ ok: false, reason: 'invalid' }, { status: 400 });

    // Une seule visite en attente par visiteur et par appartement.
    const pending = await base44.asServiceRole.entities.CreditTransfer.filter(
      { fromUid: user.id, apartmentId, status: 'pending' },
      { limit: 1 }
    );
    const existing = (pending && pending.items ? pending.items : [])[0];
    if (existing) return Response.json({ ok: true, paid: Number(existing.amount) || fee, transferId: existing.id });

    const transfer = await base44.asServiceRole.entities.CreditTransfer.create({
      fromUid: user.id,
      fromName: String(user.full_name || 'Joueur').slice(0, 20),
      toUid: apt.ownerUid,
      apartmentId,
      amount: fee,
      status: 'pending',
    });
    await base44.asServiceRole.entities.Apartment.update(apartmentId, {
      visits: Math.max(0, Math.round(Number(apt.visits) || 0)) + 1,
    });
    return Response.json({ ok: true, paid: fee, transferId: transfer.id });
  } catch (error) {
    return Response.json({ ok: false, reason: 'failed', error: error.message }, { status: 500 });
  }
}