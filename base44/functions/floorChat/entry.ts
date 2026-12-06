import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Chat d'étage : les collègues non joueurs répondent au joueur, dans leur rôle,
// sans jamais donner la bonne réponse d'une mission.
const COLLEAGUES = [
  { id: 'awa', name: 'Awa Diallo', role: 'Analyste finance', style: 'précise et factuelle' },
  { id: 'theo', name: 'Théo Mbarga', role: 'Juriste conformité', style: 'prudent et méthodique' },
  { id: 'nadia', name: 'Nadia Kabeya', role: 'Manager RH', style: 'bienveillante, directe sur la posture' },
  { id: 'koffi', name: 'Koffi Mensah', role: 'Vétéran du cabinet', style: 'franc et expérimenté' },
  { id: 'leo', name: 'Léo Tshibanda', role: 'Stagiaire curieux', style: 'enthousiaste, questions simples' },
  { id: 'fatou', name: 'Fatou Sow', role: 'Experte IA', style: 'rationnelle et calme' },
];

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
// Coupe sur la dernière phrase complète : jamais de mot tronqué dans le chat.
const clip = (v, max) => {
  const text = clean(v, 900);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const stop = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('!'), cut.lastIndexOf('?'));
  return stop > 60 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' '));
};
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const question = clean(body && body.question, 320);
    if (question.length < 3) return Response.json({ error: 'question is required' }, { status: 400 });

    const ctx = (body && body.context) || {};
    const rel = (ctx && ctx.rel) || {};
    const profile = [
      `Ville : ${clean(ctx.city, 40) || 'Kinshasa'}`,
      `Filière : ${clean(ctx.track, 40) || 'finance'}`,
      `Niveau : ${num(ctx.level) || 1}`,
      `Employeur : ${clean(ctx.employer, 60) || 'aucun pour le moment'}`,
      `Poste : ${clean(ctx.poste, 60) || 'candidat'}`,
      `Étage : ${clean(ctx.floor, 60) || 'rez-de-chaussée'}`,
      `Jauges — intégrité ${num(rel.integrity)}, stabilité ${num(rel.stability)}, performance ${num(rel.performance)}, réseau ${num(rel.network)}`,
      `Fautes : ${num(ctx.faults)}`,
      `Formations suivies : ${num(ctx.trainings)}`,
      `Dernière étape : ${clean(ctx.mission, 80) || 'aucune'}`,
    ].join('\n');

    const roster = COLLEAGUES.map((c) => `- ${c.id} : ${c.name}, ${c.role} (${c.style})`).join('\n');

    const prompt = `Tu animes le chat d'étage d'EpikurIA, un serious game sur le leadership, l'IA et les enjeux du développement africain.

Profil du joueur :
${profile}

Question posée par le joueur : "${question}"

Choisis 2 ou 3 collègues dans cette liste et réponds à sa place :
${roster}

Règles :
- 3 phrases maximum par collègue, 280 caractères au plus, ton professionnel et chaleureux, ancré dans le contexte africain (villes, entreprises, réalités locales), sans clichés.
- Ne donne JAMAIS la bonne réponse d'une mission, ni une option à choisir. Pour une mission : d'abord une question qui fait réfléchir, puis un retour d'expérience, puis un indice implicite.
- Aucun chiffre inventé, aucune promesse de résultat, aucune donnée personnelle.
- Les collègues peuvent avoir des avis différents : le joueur doit arbitrer.
- Si la question sort du cadre professionnel du jeu, ramène-la avec bienveillance au travail.
- Utilise uniquement les identifiants fournis dans la liste.`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: {
          replies: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                text: { type: 'string' },
              },
              required: ['id', 'text'],
            },
          },
        },
        required: ['replies'],
      },
    });

    const raw = result && Array.isArray(result.replies) ? result.replies : [];
    const seen = new Set();
    const replies = [];
    for (const item of raw) {
      const person = COLLEAGUES.find((c) => c.id === String((item && item.id) || '').trim());
      const text = clip(item && item.text, 300);
      if (!person || !text || seen.has(person.id)) continue;
      seen.add(person.id);
      replies.push({ id: person.id, name: person.name, role: person.role, text });
      if (replies.length >= 3) break;
    }
    if (!replies.length) {
      return Response.json({
        replies: [{ id: 'koffi', name: 'Koffi Mensah', role: 'Vétéran du cabinet', text: 'Reformule ta question en une phrase : on te répondra plus utilement.' }],
      });
    }
    return Response.json({ replies });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}