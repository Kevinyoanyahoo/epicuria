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
    const ids = [];
    let total = 0;
    list.forEach((t) => {
      const amount = Math.round(Number(t.amount) || 0);
      if (amount < MIN_FEE || amount > MAX_FEE) return;
      total += Math.round(amount * SHARE);
      ids.push(t.id);
    });
    if (ids.length) {
      await base44.asServiceRole.entities.CreditTransfer.updateMany({ id: { $in: ids } }, { $set: { status: 'paid' } });
      if (total > 0) {
        const rows = listOf(await base44.asServiceRole.entities.Progress.filter({ uid: user.id }, '-created_date', 1));
        const account = rows[0] || null;
        if (account) {
          const cr = Math.max(0, Math.round(Number(account.cr) || 0)) + total;
          await base44.asServiceRole.entities.Progress.update(account.id, { cr: Math.min(cr, CEIL_CR) });
        }
      }
    }
    return Response.json({ ok: true, total, count: ids.length });
  } catch (error) {
    return Response.json({ ok: false, reason: 'failed', error: error.message }, { status: 500 });
  }
}