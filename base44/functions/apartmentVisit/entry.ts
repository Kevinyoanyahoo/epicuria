import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Paiement d'entrée d'un appartement : le montant et le destinataire sont lus
// sur l'appartement côté serveur, jamais dans la requête du joueur. Le solde du
// visiteur est vérifié et débité côté serveur avant de créer le transfert.
const MIN_FEE = 10;
const MAX_FEE = 5000;

const listOf = (page) => (Array.isArray(page) ? page : (page && page.items) || []);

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

    // Le solde de référence est celui du serveur (Progress, alimenté par
    // saveProgress) : sans crédits validés, aucun transfert n'est créé.
    const progress = listOf(await base44.asServiceRole.entities.Progress.filter({ uid: user.id }, '-created_date', 1));
    const account = progress[0] || null;
    const balance = Math.max(0, Math.round(Number(account && account.cr) || 0));
    if (!account || balance < fee) return Response.json({ ok: false, reason: 'credits' }, { status: 402 });
    // Débit atomique : la condition « solde suffisant » et le débit sont une
    // seule opération. Deux requêtes concurrentes ne peuvent donc pas passer la
    // vérification avec le même solde et repartir sans payer.
    const debit = await base44.asServiceRole.entities.Progress.updateMany(
      { id: account.id, cr: { $gte: fee } },
      { $inc: { cr: -fee } }
    );
    if (!debit || Number(debit.updated) !== 1) return Response.json({ ok: false, reason: 'credits' }, { status: 402 });

    let transfer = null;
    try {
      transfer = await base44.asServiceRole.entities.CreditTransfer.create({
        fromUid: user.id,
        fromName: String(user.full_name || 'Joueur').slice(0, 20),
        toUid: apt.ownerUid,
        apartmentId,
        amount: fee,
        status: 'pending',
      });
    } catch (e) {
      // Le transfert n'a pas été créé : le débit est rendu au visiteur.
      await base44.asServiceRole.entities.Progress.updateMany({ id: account.id }, { $inc: { cr: fee } }).catch(() => {});
      throw e;
    }
    await base44.asServiceRole.entities.Apartment.update(apartmentId, {
      visits: Math.max(0, Math.round(Number(apt.visits) || 0)) + 1,
    });
    return Response.json({ ok: true, paid: fee, transferId: transfer.id });
  } catch (error) {
    return Response.json({ ok: false, reason: 'failed', error: error.message }, { status: 500 });
  }
}