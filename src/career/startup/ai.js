import { api } from '../cloud.js';

// Juge IA de l'entrepreneuriat : pitch devant les investisseurs et entretien
// d'embauche conçu par le fondateur. Repli par heuristique hors connexion.
function words(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function heuristicAnswers(answers) {
  const list = Array.isArray(answers) ? answers : [];
  let score = 0;
  list.forEach((a) => {
    const n = words(a);
    if (n >= 10) score += 22;
    if (n >= 25) score += 14;
    if (/\d/.test(String(a))) score += 8;
  });
  return Math.max(10, Math.min(100, Math.round(score / Math.max(1, list.length)) + 10));
}

async function call(payload) {
  const b = api();
  if (!b || !b.functions) return null;
  try {
    const res = await b.functions.invoke('startupAI', payload);
    return res && res.data ? res.data : null;
  } catch (e) {
    return null;
  }
}

export async function judgePitch(company, questions, answers) {
  const out = await call({
    action: 'pitch',
    company: {
      name: company.name,
      sector: company.sector,
      positioning: company.positioning,
      city: company.city,
      month: company.month || 1,
      revenue: Math.round(company.revenue || 0),
      valuation: Math.round(company.valuation || 0),
      floors: (company.floors || []).length,
      equity: company.equity || 100,
    },
    questions: questions || [],
    answers: answers || [],
  });
  if (out && typeof out.score === 'number') {
    const score = Math.max(0, Math.min(100, Math.round(out.score)));
    return {
      score,
      ok: out.ok == null ? score >= 55 : !!out.ok,
      amount: Math.max(0, Math.round(out.amount || 0)),
      equity: Math.max(0, Math.min(35, Math.round(out.equity || 0))),
      feedback: Array.isArray(out.feedback) ? out.feedback.slice(0, 4).map(String) : [],
      objection: String(out.objection || ''),
    };
  }
  const score = heuristicAnswers(answers);
  return {
    score,
    ok: score >= 55,
    amount: Math.round(score * 2200),
    equity: Math.max(6, Math.min(24, Math.round(30 - score / 5))),
    feedback: ['Verdict hors connexion : réponses évaluées sur la précision et les chiffres cités.'],
    objection: '',
  };
}

export async function judgeInterview(job, questions, answers) {
  const out = await call({
    action: 'interview',
    job: { title: job.title, salary: job.salary, company: job.companyName },
    questions: questions || [],
    answers: answers || [],
  });
  if (out && typeof out.score === 'number') {
    return {
      score: Math.max(0, Math.min(100, Math.round(out.score))),
      comment: String(out.comment || ''),
    };
  }
  const score = heuristicAnswers(answers);
  return { score, comment: 'Évaluation hors connexion : précision et exemples concrets.' };
}