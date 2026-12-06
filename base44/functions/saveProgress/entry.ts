import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Le serveur garde la valeur de référence des crédits et de l'XP. Un gain venu
// du navigateur n'est accepté que dans la limite d'un rythme de jeu normal :
// au-delà, la valeur enregistrée reste celle du serveur.
const CEIL_CR = 50000000;
const CEIL_PTS = 10000000;
const STEP_CR = 150000;
const STEP_PTS = 50000;
const RATE_CR = 1000000;
const RATE_PTS = 200000;

const num = (value, fallback) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const cr = num(body.cr, null);
    const pts = num(body.pts, null);
    if (cr === null || pts === null) return Response.json({ error: 'Valeurs manquantes' }, { status: 400 });

    const rows = await base44.asServiceRole.entities.Progress.filter({ uid: user.id }, '-created_date', 1);
    const prev = (rows && rows[0]) || null;
    const now = Date.now();

    let outCr: number;
    let outPts: number;
    if (prev) {
      const hours = Math.max(0, Math.min(72, (now - (Number(prev.ts) || now)) / 3600000));
      outCr = Math.min(cr, CEIL_CR, Math.floor((Number(prev.cr) || 0) + STEP_CR + hours * RATE_CR));
      outPts = Math.min(pts, CEIL_PTS, Math.floor((Number(prev.pts) || 0) + STEP_PTS + hours * RATE_PTS));
    } else {
      // Premier enregistrement : la référence serveur part de zéro. Le solde et
      // l'XP de départ ne peuvent donc pas dépasser un pas de jeu normal, quel
      // que soit ce que le navigateur annonce.
      outCr = Math.min(cr, STEP_CR);
      outPts = Math.min(pts, STEP_PTS);
    }

    const payload = { uid: user.id, cr: outCr, pts: outPts, ts: now };
    if (prev) await base44.asServiceRole.entities.Progress.update(prev.id, payload);
    else await base44.asServiceRole.entities.Progress.create(payload);

    // Le classement de la ville suit la valeur validée, jamais celle du navigateur.
    const players = await base44.asServiceRole.entities.Player.filter({ uid: user.id }, '-created_date', 1);
    const mine = players && players[0];
    if (mine && Number(mine.xp) !== outPts) {
      await base44.asServiceRole.entities.Player.update(mine.id, { xp: outPts });
    }

    return Response.json({ cr: outCr, pts: outPts });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}