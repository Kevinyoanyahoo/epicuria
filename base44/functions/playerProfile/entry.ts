import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Profil public : seule porte d'écriture de l'entité Player. L'XP vient du
// serveur (Progress, validé par saveProgress) et n'est jamais acceptée du client.
const CITIES = ['kinshasa', 'abidjan', 'dakar', 'nairobi', 'johannesburg', 'casablanca'];
const MAX_DATA = 12000;
const BLOCKED = ['xp', 'cr', 'pts', 'uid'];

const text = (v, n) =>
  String(v == null ? '' : v)
    .replace(/[<>&"]/g, '')
    .slice(0, n)
    .trim();

const int = (v, lo, hi, fallback) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};

const listOf = (page) => (Array.isArray(page) ? page : (page && page.items) || []);

// Les champs libres du profil (look, salle, accroche…) sont bornés et ne peuvent
// pas porter l'XP ni les crédits.
function cleanData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  Object.keys(raw)
    .slice(0, 40)
    .forEach((k) => {
      const key = String(k).slice(0, 40);
      if (BLOCKED.indexOf(key) >= 0) return;
      out[key] = raw[k];
    });
  if (JSON.stringify(out).length > MAX_DATA) return null;
  return out;
}

async function serverXp(base44, uid) {
  const rows = listOf(await base44.asServiceRole.entities.Progress.filter({ uid }, '-created_date', 1));
  const row = rows[0] || null;
  return Math.max(0, Math.round(Number(row && row.pts) || 0));
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));

    // Seul le score de mentor d'un autre joueur peut être touché, d'une unité.
    if (body.action === 'mentor') {
      const targetUid = String(body.targetUid || '').slice(0, 64);
      if (!targetUid || targetUid === user.id) return Response.json({ ok: false }, { status: 400 });
      const rows = listOf(await base44.asServiceRole.entities.Player.filter({ uid: targetUid }, '-created_date', 1));
      const target = rows[0] || null;
      if (!target) return Response.json({ ok: false }, { status: 404 });
      const data = Object.assign({}, target.data || {});
      data.mentorScore = Math.min(100000, Math.max(0, Math.round(Number(data.mentorScore) || 0)) + 1);
      await base44.asServiceRole.entities.Player.update(target.id, { data });
      return Response.json({ ok: true });
    }

    const patch = {};
    if (body.name !== undefined) patch.name = text(body.name, 20) || 'Joueur';
    if (typeof body.city === 'string' && CITIES.indexOf(body.city) >= 0) patch.city = body.city;
    if (body.isBoss !== undefined) patch.isBoss = body.isBoss === true;
    if (body.cityRank !== undefined) patch.cityRank = int(body.cityRank, 0, 9999, 0);

    const incoming = cleanData(body.data);
    const rows = listOf(await base44.asServiceRole.entities.Player.filter({ uid: user.id }, '-created_date', 1));
    const mine = rows[0] || null;

    if (mine) {
      // L'XP existante reste celle validée par le serveur : jamais dans le patch.
      const fields = Object.assign({}, patch);
      if (incoming) fields.data = Object.assign({}, mine.data || {}, incoming);
      if (!Object.keys(fields).length) return Response.json({ ok: true, xp: Math.max(0, Math.round(Number(mine.xp) || 0)) });
      const saved = await base44.asServiceRole.entities.Player.update(mine.id, fields);
      return Response.json({ ok: true, xp: Math.max(0, Math.round(Number((saved && saved.xp) || mine.xp) || 0)) });
    }

    const record = Object.assign({ uid: user.id, xp: await serverXp(base44, user.id) }, patch);
    if (incoming) record.data = incoming;
    const created = await base44.asServiceRole.entities.Player.create(record);
    return Response.json({ ok: true, xp: Math.max(0, Math.round(Number((created && created.xp) || 0))) });
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}