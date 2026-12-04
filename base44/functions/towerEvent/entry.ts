import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Événements d'entreprise : un événement par tour et par jour, ouvert à tous
// les joueurs de la ville. Les prises de position font le classement des
// employeurs affiché sur l'esplanade.
const TEMPLATES = [
  {
    kind: 'audit',
    title: 'Audit surprise du régulateur',
    brief:
      'Le régulateur débarque sans préavis : il veut les journaux d’entraînement du modèle de crédit, la documentation des biais et les décisions prises par l’IA le mois dernier. La direction juridique demande une consigne commune à toute la tour.',
    opts: [
      { id: 'a', label: 'Tout ouvrir : journaux, documentation des biais, comité de suivi avec le régulateur', w: 3 },
      { id: 'b', label: 'Fournir le strict minimum légal et négocier le périmètre de l’audit', w: 1 },
      { id: 'c', label: 'Retarder la remise des journaux le temps de « nettoyer » les anomalies', w: 0 },
    ],
  },
  {
    kind: 'crise',
    title: 'Crise médiatique',
    brief:
      'Une enquête affirme que l’algorithme de recouvrement pénalise les quartiers périphériques. Trois journalistes appellent en même temps, la place publique s’enflamme, et deux clients menacent de rompre leur contrat.',
    opts: [
      { id: 'a', label: 'Reconnaître publiquement le défaut, publier les mesures correctives et un calendrier vérifiable', w: 3 },
      { id: 'b', label: 'Répondre par un communiqué technique sans reconnaître de biais', w: 1 },
      { id: 'c', label: 'Financer une campagne pour discréditer l’enquête', w: 0 },
    ],
  },
  {
    kind: 'rachat',
    title: 'Rachat inattendu',
    brief:
      'Un fonds panafricain propose de racheter la branche data de l’entreprise. Le prix est attractif, mais les modèles et les données de millions de clients changeraient de mains, et 300 salariés seraient transférés.',
    opts: [
      { id: 'a', label: 'Négocier des garanties : données sous contrôle local, salariés protégés, comité de suivi indépendant', w: 3 },
      { id: 'b', label: 'Vendre au meilleur prix en encadrant seulement les données personnelles', w: 1 },
      { id: 'c', label: 'Céder les modèles sans documenter ce qu’ils contiennent', w: 0 },
    ],
  },
  {
    kind: 'reorganisation',
    title: 'Réorganisation de la tour',
    brief:
      'La direction fusionne deux plateaux et supprime 120 postes. Les équipes apprennent la nouvelle par la presse. Les délégués du personnel demandent une position claire à tous les managers avant midi.',
    opts: [
      { id: 'a', label: 'Annoncer un plan de mobilité chiffré, des formations et un calendrier négocié avec les délégués', w: 3 },
      { id: 'b', label: 'Appliquer la décision et ouvrir un guichet d’accompagnement après coup', w: 1 },
      { id: 'c', label: 'Faire signer des départs volontaires sous pression avant l’annonce officielle', w: 0 },
    ],
  },
];

function dayKey() {
  const d = new Date();
  return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate();
}

function endOfDay() {
  const d = new Date();
  d.setUTCHours(23, 59, 59, 999);
  return d.getTime();
}

function hashOf(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function employerId(value) {
  const s = String(value || '').trim();
  return /^[a-z0-9-]{2,40}$/.test(s) ? s : 'independant';
}

// Employeurs réels du jeu : un vote ne peut créditer qu'un de ceux-là.
const EMPLOYERS = ['cabinet-intl', 'panafricain', 'scaleup', 'institution'];

// L'employeur d'un votant vient de sa sauvegarde enregistrée côté serveur,
// jamais du corps de la requête.
async function employerOf(svc, userId) {
  try {
    const found = await svc.entities.Save.filter({ uid: userId }, { sort: '-ts', limit: 1 });
    const save = (found.items || [])[0];
    const career = save && save.data && save.data.career;
    const id = employerId(career && career.employer);
    return EMPLOYERS.includes(id) ? id : 'independant';
  } catch (e) {
    return 'independant';
  }
}

async function loadState(svc, city, userId) {
  const day = dayKey();
  const found = await svc.entities.TowerEvent.filter({ city, day }, { sort: '-created_date', limit: 1 });
  let event = (found.items || [])[0];
  if (!event) {
    const tpl = TEMPLATES[hashOf(city + day) % TEMPLATES.length];
    event = await svc.entities.TowerEvent.create({
      city,
      day,
      kind: tpl.kind,
      title: tpl.title,
      brief: tpl.brief,
      opts: tpl.opts,
      endsAt: endOfDay(),
    });
  }
  const votes = await svc.entities.EventVote.filter({ eventId: event.id }, { limit: 500 });
  const list = votes.items || [];
  const tally = {};
  const byEmployer = {};
  list.forEach((v) => {
    tally[v.choice] = (tally[v.choice] || 0) + 1;
    const id = employerId(v.employer);
    // Un employeur inconnu ne crée pas d'entrée dans le classement public.
    if (id !== 'independant' && !EMPLOYERS.includes(id)) return;
    if (!byEmployer[id]) byEmployer[id] = { employer: id, votes: 0, score: 0 };
    byEmployer[id].votes += 1;
    byEmployer[id].score += Number(v.weight) || 0;
  });
  const ranking = Object.keys(byEmployer)
    .map((k) => byEmployer[k])
    .sort((a, b) => b.score - a.score || b.votes - a.votes)
    .slice(0, 8);
  const mine = list.find((v) => v.uid === userId);
  return {
    event: { id: event.id, kind: event.kind, title: event.title, brief: event.brief, opts: event.opts || [], endsAt: event.endsAt || 0 },
    tally,
    ranking,
    mine: mine ? mine.choice : null,
  };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action === 'vote' ? 'vote' : 'current';
    const city = String(body.city || 'kinshasa').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24) || 'kinshasa';
    const svc = base44.asServiceRole;

    if (action === 'vote') {
      const choice = String(body.choice || '').slice(0, 8);
      const state = await loadState(svc, city, user.id);
      const opt = (state.event.opts || []).find((o) => o.id === choice);
      if (!opt) return Response.json({ error: 'Choix inconnu' }, { status: 400 });
      if (state.mine) return Response.json({ error: 'Tu as déjà pris position aujourd’hui' }, { status: 409 });
      await svc.entities.EventVote.create({
        eventId: state.event.id,
        city,
        uid: user.id,
        employer: await employerOf(svc, user.id),
        choice,
        weight: Math.max(0, Math.min(3, Number(opt.w) || 0)),
      });
      const after = await loadState(svc, city, user.id);
      return Response.json(after);
    }

    const state = await loadState(svc, city, user.id);
    return Response.json(state);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}