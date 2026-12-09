import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Parrainage : code du joueur, comptage des filleuls, 200 crédits au parrain
// quand le filleul crée son compte, badge Ambassadeur à 10 filleuls.
const AMBASSADOR_AT = 10;
const BONUS = 200;
// Un compte créé ne suffit pas : il faut une progression validée par le serveur
// (saveProgress) pour qu'un parrainage compte et rapporte le bonus.
const MIN_XP = 150;

const listOf = (page) => (Array.isArray(page) ? page : (page && page.items) || []);

function codeFor(uid) {
  const s = String(uid || '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'EP' + (h >>> 0).toString(36).toUpperCase().slice(0, 5);
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'code');
    const admin = base44.asServiceRole;

    if (action === 'code') {
      const wanted = String(body.code || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 12);
      const mine = await admin.entities.Referral.filter({ uid: user.id }, { limit: 1 });
      let rec = (mine.items || [])[0];
      if (!rec) {
        // Le code partagé avant la création du compte est conservé s'il est libre.
        let code = codeFor(user.id);
        if (wanted.length >= 4) {
          const taken = await admin.entities.Referral.filter({ code: wanted }, { limit: 1 });
          if (!(taken.items || [])[0]) code = wanted;
        }
        rec = await admin.entities.Referral.create({
          code,
          uid: user.id,
          name: String(user.full_name || '').slice(0, 40),
          count: 0,
          ambassador: false,
          claimed: [],
        });
      }
      const count = Math.max(0, Math.round(rec.count || 0));
      return Response.json({ code: rec.code, count, ambassador: count >= AMBASSADOR_AT });
    }

    if (action === 'claim') {
      const code = String(body.code || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 12);
      if (!code) return Response.json({ error: 'code is required' }, { status: 400 });
      const found = await admin.entities.Referral.filter({ code }, { limit: 1 });
      const rec = (found.items || [])[0];
      if (!rec) return Response.json({ ok: false, reason: 'unknown' }, { status: 404 });
      if (rec.uid === user.id) return Response.json({ ok: false, reason: 'self' });

      const claimed = Array.isArray(rec.claimed) ? rec.claimed : [];
      if (claimed.includes(user.id)) {
        return Response.json({ ok: true, already: true, count: Math.max(0, Math.round(rec.count || 0)) });
      }

      // Preuve d'un vrai joueur : l'XP vient de saveProgress, jamais du client.
      // Créer des comptes en série ne rapporte donc aucun crédit.
      const prog = listOf(await admin.entities.Progress.filter({ uid: user.id }, '-created_date', 1));
      const pts = Math.max(0, Math.round(Number((prog[0] || {}).pts) || 0));
      if (pts < MIN_XP) {
        return Response.json({ ok: true, pending: true, count: Math.max(0, Math.round(rec.count || 0)) });
      }

      const count = Math.max(0, Math.round(rec.count || 0)) + 1;
      await admin.entities.Referral.update(rec.id, {
        claimed: claimed.concat([user.id]).slice(-500),
        count,
        ambassador: count >= AMBASSADOR_AT,
      });

      // Crédits du parrain, ajoutés à sa sauvegarde de jeu.
      const saves = await admin.entities.Save.filter({ uid: rec.uid }, { limit: 1 });
      const save = (saves.items || [])[0];
      if (save && save.data && save.data.S) {
        const data = Object.assign({}, save.data);
        const s = Object.assign({}, data.S);
        s.cr = Math.max(0, Math.round((s.cr || 0) + BONUS));
        s.ts = Date.now();
        data.S = s;
        data.ts = Date.now();
        await admin.entities.Save.update(save.id, { ts: data.ts, data });
      }

      return Response.json({ ok: true, count, ambassador: count >= AMBASSADOR_AT });
    }

    return Response.json({ error: 'unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}