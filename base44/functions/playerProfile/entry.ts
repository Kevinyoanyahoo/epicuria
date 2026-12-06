import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Profil public : seule porte d'écriture de l'entité Player. L'XP vient du
// serveur (Progress, validé par saveProgress) et n'est jamais acceptée du client.
const CITIES = ['kinshasa', 'abidjan', 'dakar', 'nairobi', 'johannesburg', 'casablanca'];
const MAX_DATA = 12000;
const BLOCKED = ['xp', 'cr', 'pts', 'uid', 'isBoss', 'cityRank', 'mentorScore', 'mentorBy'];

const text = (v, n) =>
  String(v == null ? '' : v)
    .replace(/[<>&"]/g, '')
    .slice(0, n)
    .trim();

const listOf = (page) => (Array.isArray(page) ? page : (page && page.items) || []);

// Le statut public de Boss de la ville n'est jamais déclaré par le navigateur :
// il revient au premier joueur de la ville parmi ceux qui ont atteint le niveau
// du COMEX (niveau 50, barème du jeu : 60 × (n−1)^1,6).
const COMEX_XP = Math.round(60 * Math.pow(49, 1.6));

// Rang de ville et statut de Boss calculés par le serveur, à partir de l'XP
// validée : le navigateur ne les choisit jamais.
async function ranking(base44, uid, city, xp) {
  if (!city) return { cityRank: 0, isBoss: false };
  const rows = listOf(await base44.asServiceRole.entities.Player.filter({ city }, '-xp', 200));
  let rank = 1;
  rows.forEach((r) => {
    if (!r || r.uid === uid) return;
    if ((Number(r.xp) || 0) > xp) rank += 1;
  });
  return { cityRank: Math.min(9999, rank), isBoss: rank === 1 && xp >= COMEX_XP };
}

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
      // Un seul mentorat par joueur, par cible et par jour : la date est gardée
      // côté serveur, dans la fiche de la personne recommandée.
      const day = new Date().toISOString().slice(0, 10);
      const by = data.mentorBy && typeof data.mentorBy === 'object' ? Object.assign({}, data.mentorBy) : {};
      if (by[user.id] === day) return Response.json({ ok: true });
      by[user.id] = day;
      const keys = Object.keys(by);
      if (keys.length > 40) {
        keys
          .sort((a, b) => String(by[a]).localeCompare(String(by[b])))
          .slice(0, keys.length - 40)
          .forEach((k) => delete by[k]);
      }
      data.mentorBy = by;
      data.mentorScore = Math.min(100000, Math.max(0, Math.round(Number(data.mentorScore) || 0)) + 1);
      await base44.asServiceRole.entities.Player.update(target.id, { data });
      return Response.json({ ok: true });
    }

    // Seuls le nom, la ville et les champs libres viennent du client. Le statut
    // de Boss et le rang de ville sont calculés par le serveur (voir ranking).
    const patch = {};
    if (body.name !== undefined) patch.name = text(body.name, 20) || 'Joueur';
    if (typeof body.city === 'string' && CITIES.indexOf(body.city) >= 0) patch.city = body.city;

    const incoming = cleanData(body.data);
    const rows = listOf(await base44.asServiceRole.entities.Player.filter({ uid: user.id }, '-created_date', 1));
    const mine = rows[0] || null;

    if (mine) {
      // L'XP existante reste celle validée par le serveur : jamais dans le patch.
      const fields = Object.assign({}, patch);
      if (incoming) fields.data = Object.assign({}, mine.data || {}, incoming);
      // Rang et statut publics recalculés côté serveur, jamais fournis par le client.
      const myXp = Math.max(0, Math.round(Number(mine.xp) || 0));
      const rank = await ranking(base44, user.id, fields.city || mine.city || '', myXp);
      if (!Object.keys(fields).length && mine.cityRank === rank.cityRank && mine.isBoss === rank.isBoss) {
        return Response.json({ ok: true, xp: myXp });
      }
      fields.cityRank = rank.cityRank;
      fields.isBoss = rank.isBoss;
      const saved = await base44.asServiceRole.entities.Player.update(mine.id, fields);
      return Response.json({ ok: true, xp: Math.max(0, Math.round(Number((saved && saved.xp) || mine.xp) || 0)) });
    }

    const startXp = await serverXp(base44, user.id);
    const startRank = await ranking(base44, user.id, patch.city || 'kinshasa', startXp);
    const record = Object.assign({ uid: user.id, xp: startXp, city: 'kinshasa', cityRank: startRank.cityRank, isBoss: startRank.isBoss }, patch);
    if (incoming) record.data = incoming;
    const created = await base44.asServiceRole.entities.Player.create(record);
    return Response.json({ ok: true, xp: Math.max(0, Math.round(Number((created && created.xp) || 0))) });
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}