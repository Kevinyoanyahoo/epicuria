import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Juge IA de l'entrepreneuriat : verdict d'un pitch d'investisseurs et note
// d'un entretien d'embauche conçu par le fondateur.
const SECTORS = {
  agritech: 'agritech',
  fintech: 'fintech',
  energie: 'énergie solaire',
  sante: 'santé',
  education: 'éducation et formation',
  logistique: 'logistique',
  ia: 'intelligence artificielle',
  tourisme: 'tourisme',
};

const clean = (v, max) => String(v == null ? '' : v).slice(0, max).trim();

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = clean(body.action, 20);

    if (action === 'pitch') {
      const co = body.company || {};
      const answers = Array.isArray(body.answers) ? body.answers.slice(0, 5).map((a) => clean(a, 700)) : [];
      const questions = Array.isArray(body.questions) ? body.questions.slice(0, 5).map((x) => clean(x, 200)) : [];
      if (!answers.length) return Response.json({ error: 'answers required' }, { status: 400 });

      const prompt =
        "Tu es un comité d'investissement africain (fonds d'amorçage panafricain) qui reçoit un fondateur dans une salle de pitch.\n" +
        'Entreprise : ' + clean(co.name, 40) + '.\n' +
        'Secteur : ' + (SECTORS[co.sector] || clean(co.sector, 30)) + '.\n' +
        'Ville : ' + clean(co.city, 20) + '. Positionnement : ' + clean(co.positioning, 20) + '.\n' +
        'Mois d’activité : ' + Number(co.month || 1) + '. CA mensuel : ' + Number(co.revenue || 0) + ' crédits. Valorisation : ' + Number(co.valuation || 0) + ' crédits. Étages loués : ' + Number(co.floors || 1) + '. Part du fondateur : ' + Number(co.equity || 100) + ' %.\n' +
        questions.map((q, i) => 'Question ' + (i + 1) + ' : ' + q + '\nRéponse : ' + (answers[i] || '(pas de réponse)')).join('\n') +
        '\n\nÉvalue la crédibilité, la précision chiffrée, la lucidité sur les risques et la cohérence du plan. ' +
        'Score entier 0 à 100 (55 = on investit). Si le score est inférieur à 55, propose 0 crédit et 0 % de parts. ' +
        'Sinon propose un montant entre 50000 et 300000 crédits et des parts entre 5 et 25 %. ' +
        'Réponds en français, dans le JSON demandé, avec 2 à 4 retours courts et une objection principale.';

      const res = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            score: { type: 'number' },
            ok: { type: 'boolean' },
            amount: { type: 'number' },
            equity: { type: 'number' },
            feedback: { type: 'array', items: { type: 'string' } },
            objection: { type: 'string' },
          },
          required: ['score', 'ok', 'amount', 'equity', 'feedback', 'objection'],
        },
      });

      const out = typeof res === 'string' ? JSON.parse(res) : res;
      const score = Math.max(0, Math.min(100, Math.round(Number(out.score) || 0)));
      const ok = score >= 55 && Number(out.amount) > 0;
      return Response.json({
        score,
        ok,
        amount: ok ? Math.max(50000, Math.min(300000, Math.round(Number(out.amount) || 0))) : 0,
        equity: ok ? Math.max(5, Math.min(25, Math.round(Number(out.equity) || 0))) : 0,
        feedback: Array.isArray(out.feedback) ? out.feedback.slice(0, 4).map((f) => clean(f, 220)) : [],
        objection: clean(out.objection, 220),
      });
    }

    if (action === 'interview') {
      const job = body.job || {};
      const questions = Array.isArray(body.questions) ? body.questions.slice(0, 5).map((x) => clean(x, 200)) : [];
      const answers = Array.isArray(body.answers) ? body.answers.slice(0, 5).map((a) => clean(a, 700)) : [];
      if (!questions.length || !answers.length) return Response.json({ error: 'questions and answers required' }, { status: 400 });

      const prompt =
        'Tu es le fondateur de ' + clean(job.company, 40) + ' qui recrute pour le poste de ' + clean(job.title, 40) + ' (' + Number(job.salary || 0) + ' crédits/mois). ' +
        'Évalue les réponses du candidat, question par question.\n' +
        questions.map((q, i) => 'Q : ' + q + '\nR : ' + (answers[i] || '(vide)')).join('\n') +
        '\n\nNote la clarté, les exemples concrets, la fiabilité et l’adéquation au poste. ' +
        'Réponds en français avec un score entier 0 à 100 et un commentaire de 25 mots maximum.';

      const res = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: { score: { type: 'number' }, comment: { type: 'string' } },
          required: ['score', 'comment'],
        },
      });
      const out = typeof res === 'string' ? JSON.parse(res) : res;
      return Response.json({
        score: Math.max(0, Math.min(100, Math.round(Number(out.score) || 0))),
        comment: clean(out.comment, 220),
      });
    }

    return Response.json({ error: 'action inconnue' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}