import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Versements des visites : seuls les transferts créés par le serveur existent,
// et chaque transfert n'est payé qu'une fois. La contrepartie est versée sur le
// solde serveur du propriétaire, comme le débit l'a été chez le visiteur.
const SHARE = 0.9;
const MIN_FEE = 10;
const MAX_FEE = 5000;
const CEIL_CR = 50000000;

const listOf = (page) => (Array.isArray(page) ? page : (page && page.items) || []);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ ok: false, reason: 'account' }, { status: 401 });

    const page = await base44.asServiceRole.entities.CreditTransfer.filter(
      { toUid: user.id, status: 'pending' },
      { limit: 50 }
    );
    const list = page && page.items ? page.items : [];
    if (!list.length) return Response.json({ ok: true, total: 0, count: 0 });

    // Le solde serveur doit exister avant qu'un transfert soit marqué payé.
    const rows = listOf(await base44.asServiceRole.entities.Progress.filter({ uid: user.id }, '-created_date', 1));
    const account = rows[0] || null;
    if (!account) return Response.json({ ok: true, total: 0, count: 0 });

    // Chaque transfert est réclamé par une transition conditionnelle
    // « pending → paid » : deux appels concurrents ne peuvent pas la réussir
    // tous les deux, donc un versement n'est jamais encaissé deux fois.
    let total = 0;
    let count = 0;
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const amount = Math.round(Number(t.amount) || 0);
      if (amount < MIN_FEE || amount > MAX_FEE) continue;
      const claim = await base44.asServiceRole.entities.CreditTransfer.updateMany(
        { id: t.id, status: 'pending' },
        { $set: { status: 'paid' } }
      );
      if (!claim || Number(claim.updated) !== 1) continue;
      total += Math.round(amount * SHARE);
      count += 1;
    }

    if (total > 0) {
      const current = Math.max(0, Math.round(Number(account.cr) || 0));
      const gain = Math.min(total, Math.max(0, CEIL_CR - current));
      if (gain > 0) {
        // Incrément atomique : deux versements simultanés s'additionnent au lieu
        // de s'écraser l'un l'autre.
        await base44.asServiceRole.entities.Progress.updateMany({ id: account.id }, { $inc: { cr: gain } });
      }
      total = gain;
    }
    return Response.json({ ok: true, total, count });
  } catch (error) {
    return Response.json({ ok: false, reason: 'failed', error: error.message }, { status: 500 });
  }
}