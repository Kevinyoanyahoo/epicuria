import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Coach IA et mission d'actualité : deux textes courts, bornés, au service du
// jeu. L'IA ne décide jamais de récompense : elle commente seulement.
const TRAININGS = {
  leadership: 'leadership',
  communication: 'prise-de-parole',
  risques: 'droit-affaires',
  valeur: 'ia-generative',
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '').slice(0, 20);

    if (action === 'coach') {
      const comp = body.comp && typeof body.comp === 'object' ? body.comp : {};
      const grade = String(body.grade || '').slice(0, 4);
      const score = Math.max(0, Math.min(120, Math.round(Number(body.score) || 0)));
      const track = String(body.track || 'finance').slice(0, 20);
      const level = Math.max(1, Math.min(400, Math.round(Number(body.level) || 1)));
      const prompt = `Tu es le coach de carrière d'Epicuria, un jeu professionnel sur l'IA et le développement africain.
Le joueur vient de terminer une mission (niveau ${level}, filière ${track}) avec la note ${grade} et un score de ${score}/100.
Ses quatre jauges de fin de mission sont : Leadership ${comp.L || 0}, Communication ${comp.C || 0}, Risques ${comp.R || 0}, Valeur ${comp.V || 0}.
Écris un débrief de trente secondes, en français, à la deuxième personne, trois phrases maximum :
1. ce que ses décisions montrent de solide, en citant la jauge la plus haute ;
2. ce qu'il doit travailler, en citant la plus basse ;
3. une action concrète pour la semaine.
Aucune flatterie, aucun jargon, pas de note chiffrée inventée. Puis choisis la formation la plus utile parmi : leadership, communication, risques, valeur.`;
      const out = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            text: { type: 'string' },
            train: { type: 'string', enum: Object.keys(TRAININGS) },
          },
          required: ['text', 'train'],
        },
      });
      const text = String((out && out.text) || '').slice(0, 420);
      const train = TRAININGS[(out && out.train) || 'leadership'] || 'leadership';
      if (!text) return Response.json({ error: 'Réponse vide' }, { status: 502 });
      return Response.json({ text, train });
    }

    if (action === 'news') {
      const prompt = `Tu prépares la mission d'actualité hebdomadaire d'Epicuria, un jeu professionnel sur l'IA et le développement africain.
Choisis un grand sujet économique africain réel et récent (énergie, corridors, ZLECAf, industrialisation, dette, IA, agriculture, villes).
Rédige en français : un titre de huit mots maximum, un contexte de deux phrases factuelles et prudentes, une question de décision professionnelle, et trois options courtes avec un gain de crédits entre 60 et 220.
N'invente aucun chiffre précis.`;
      const out = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: true,
        model: 'gemini_3_flash',
        response_json_schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            sub: { type: 'string' },
            question: { type: 'string' },
            options: {
              type: 'array',
              items: {
                type: 'object',
                properties: { label: { type: 'string' }, credits: { type: 'number' } },
                required: ['label', 'credits'],
              },
            },
          },
          required: ['title', 'sub', 'question', 'options'],
        },
      });
      const options = Array.isArray(out && out.options) ? out.options.slice(0, 3).map((o) => ({ label: String(o.label || '').slice(0, 90), credits: Math.max(40, Math.min(240, Math.round(Number(o.credits) || 80))) })) : [];
      if (!out || !out.title || options.length < 3) return Response.json({ error: 'Réponse incomplète' }, { status: 502 });
      return Response.json({
        title: String(out.title).slice(0, 90),
        sub: String(out.sub || '').slice(0, 260),
        question: String(out.question || '').slice(0, 160),
        options,
      });
    }

    return Response.json({ error: 'Action inconnue' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}