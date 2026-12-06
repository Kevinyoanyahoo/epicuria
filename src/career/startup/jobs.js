import { sheet, q, all, toast } from '../../growth/ui.js';
import { cityJobs, myApplications, applyToJob, companyById, claimWage } from './cloud.js';
import { me } from '../cloud.js';
import { judgeInterview } from './ai.js';
import { questionOf } from './data.js';
import { jobAnswers, suggestionButtons, installSuggestionStyles } from '../suggestions.js';
import { offers, city, level, reliability } from '../state.js';
import { employerOf } from '../data.js';
import { fmt } from '../wallet.js';
import { logoDataUrl } from './logos.js';

// « Offres d'emploi » : les quatre employeurs de la ville et les entreprises de
// joueurs côte à côte. Candidature = entretien conçu par le fondateur, jugé par l'IA.
const st = { jobs: [], apps: [], busy: false };

// Offres, fiches entreprise et équipes viennent d'autres joueurs : jamais
// insérées telles quelles dans le HTML.
const esc = (v) =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function openJobBoard() {
  sheet('Offres d’emploi · ' + city().name, '<div class="muted">Chargement des offres…</div>');
  try {
    st.jobs = await cityJobs(city().id);
    st.apps = await myApplications();
  } catch (e) {}
  render();
}

function employerRows() {
  const groups = offers();
  return groups
    .map((g) => {
      const emp = g.emp;
      return `<div class="card">
        <div style="display:flex;gap:10px;align-items:center">
          <div style="flex:1"><b>${emp.name}</b><div class="muted">${emp.kind} · ${g.list.length} offre(s)</div></div>
          <button class="ghost" data-emp="${emp.id}" style="font-size:12px;padding:7px 10px">Voir</button>
        </div>
      </div>`;
    })
    .join('');
}

function companyRows() {
  if (!st.jobs.length) return '<div class="muted">Aucune offre d’entreprise de joueur dans cette ville.</div>';
  return st.jobs
    .map((j) => `<div class="card">
      <div style="display:flex;gap:10px;align-items:center">
        <div style="flex:1"><b>${esc(j.title)}</b><div class="muted">${esc(j.companyName)} · étage ${esc(j.floor || 1)} · ${fmt(j.salary)} crédits/mois</div></div>
        <button class="go" data-job="${j.id}" style="font-size:12px;padding:8px 10px">Postuler</button>
      </div>
    </div>`)
    .join('');
}

function render() {
  sheet(
    'Offres d’emploi · ' + city().name,
    `<div class="card" style="border-color:rgba(233,195,122,.4)">
       <b>${st.jobs.length} offre(s) d’entreprise</b>
       <div class="muted">Niveau ${level()} · fiabilité ${reliability()}/100 · ${city().name}</div>
     </div>
     <h4>Entreprises de joueurs</h4>
     ${companyRows()}
     <h4>Les quatre employeurs</h4>
     ${employerRows()}
     <h4>Mes candidatures</h4>
     ${(st.apps || []).map((a) => `<div class="muted" style="margin-bottom:4px">${esc(a.companyName || 'Entreprise')} · ${esc(a.status)} · score ${esc(a.score || 0)}/100</div>`).join('') || '<div class="muted">Aucune candidature envoyée.</div>'}
     <div class="btnrow"><button class="ghost" id="epJobsWork" style="flex:1">Mon poste et ma paie</button></div>`
  );
  wire();
}

function wire() {
  all('[data-emp]').forEach((b) => {
    b.onclick = () => {
      import('../panels.js').then((m) => m.openEmployer(b.dataset.emp));
    };
  });
  all('[data-job]').forEach((b) => {
    b.onclick = () => {
      const job = st.jobs.find((j) => j.id === b.dataset.job);
      if (job) startCompanyInterview(job);
    };
  });
  const work = q('#epJobsWork');
  if (work) work.onclick = () => openMyWork();
}

/* ---------- entretien d'embauche chez une entreprise de joueur ---------- */
export function startCompanyInterview(job) {
  const qs = (job.questions || []).map(questionOf);
  if (!qs.length) {
    toast('Cette offre n’a pas encore de questions');
    return;
  }
  const answers = [];
  let step = 0;

  function ask() {
    const item = qs[step];
    const items = jobAnswers(job, item);
    let busy = false;
    installSuggestionStyles();
    sheet(
      `Entretien · ${job.companyName}`,
      `<div class="card"><span class="pill">Question ${step + 1}/${qs.length}</span>
         <b style="margin-top:8px">${item.q}</b>
         <div class="muted" style="margin-top:4px">Choisis ta réponse : le fondateur la lit, puis l’IA la note.</div>
         ${suggestionButtons(items)}
         <div class="epSugNote" id="epAppHint">Choisis une réponse.</div>
       </div>`
    );
    all('[data-sug]').forEach((b) => {
      b.onclick = async () => {
        if (busy) return;
        busy = true;
        all('[data-sug]').forEach((x) => {
          x.disabled = true;
        });
        b.classList.add('top');
        answers.push(items[Number(b.dataset.sug)].t);
        if (step < qs.length - 1) {
          step += 1;
          ask();
          return;
        }
        const hint = q('#epAppHint');
        if (hint) hint.textContent = 'Évaluation…';
        const verdict = await judgeInterview(job, qs.map((x) => x.q), answers);
        const app = await applyToJob(job, answers, verdict.score, verdict.comment);
        result(job, verdict, !!app);
      };
    });
  }

  function result(jb, v, sent) {
    sheet(
      `Candidature · ${jb.companyName}`,
      `<div class="card" style="border-color:rgba(233,195,122,.45)">
         <span class="pill">${v.score >= 55 ? 'Entretien réussi' : 'Entretien difficile'}</span>
         <div class="big" style="margin-top:8px">${v.score}/100</div>
         <div class="muted" style="margin-top:6px">${esc(v.comment || '')}</div>
       </div>
       <div class="muted">${sent ? 'Ta candidature est envoyée : le fondateur décide de l’embauche depuis son tableau de bord.' : 'Connexion requise pour envoyer une candidature.'}</div>
       <div class="btnrow"><button class="go" id="epAppBack" style="flex:1">Retour aux offres</button></div>`
    );
    const back = q('#epAppBack');
    if (back) back.onclick = () => openJobBoard();
  }

  ask();
}

/* ---------- mon poste, ma paie, le hall de l'entreprise ---------- */
export async function openMyWork() {
  const user = await me();
  if (!user) {
    toast('Connecte-toi pour voir ton poste');
    return;
  }
  const apps = await myApplications();
  const hired = (apps || []).filter((a) => a.status === 'hired');
  if (!hired.length) {
    sheet(
      'Mon poste',
      `<div class="card"><b>Aucun poste pour l’instant</b><div class="muted">Postule auprès d’une entreprise de joueur : une fois embauché, ton salaire est versé chaque mois depuis sa trésorerie.</div></div>
       <div class="btnrow"><button class="go" id="epWorkBack" style="flex:1">Voir les offres</button></div>`
    );
    const back = q('#epWorkBack');
    if (back) back.onclick = () => openJobBoard();
    return;
  }
  const rows = [];
  for (const app of hired.slice(0, 3)) {
    const co = await companyById(app.companyId);
    if (!co) continue;
    const mine = (co.staff || []).find((s) => s.uid === user.id);
    rows.push({ co, mine });
  }
  sheet(
    'Mon poste',
    rows
      .map(({ co, mine }) => `<div class="card">
        <div style="display:flex;gap:10px;align-items:center">
          <img src="${esc(logoDataUrl(co.logo, co.color))}" width="34" height="34" alt="">
          <div style="flex:1"><b>${esc(co.name)}</b><div class="muted">${mine ? esc(mine.role) : 'Salarié'} · ${mine ? fmt(mine.salary) : '—'} crédits/mois</div></div>
        </div>
        <div class="muted" style="margin-top:6px">Salaire en attente : <b>${fmt((mine && mine.owed) || 0)} crédits</b></div>
        <div class="btnrow">
          <button class="go" data-wage="${co.id}" data-month="${(mine && mine.paidMonth) || 0}" data-owed="${(mine && mine.owed) || 0}" style="font-size:12px;padding:7px 10px">Retirer ma paie</button>
          <button class="ghost" data-hall="${co.id}" style="font-size:12px;padding:7px 10px">Aller au siège</button>
        </div>
      </div>`)
      .join('') || '<div class="card muted">Ton entreprise n’est plus disponible.</div>'
  );
  all('[data-wage]').forEach((b) => {
    b.onclick = async () => {
      const amount = Number(b.dataset.owed || 0);
      if (amount <= 0) {
        toast('Aucune paie en attente');
        return;
      }
      const ok = await claimWage(b.dataset.wage, Number(b.dataset.month || 0), amount);
      toast(ok ? `Paie reçue : ${fmt(amount)} crédits` : 'Paie déjà retirée ce mois-ci');
      openMyWork();
    };
  });
  all('[data-hall]').forEach((b) => {
    b.onclick = async () => {
      const co = await companyById(b.dataset.hall);
      if (co) openCompanyHall(co);
    };
  });
}

// Hall de l'entreprise : logo, étages, équipe. Le siège est aussi visible dans
// le quartier des affaires (façade et enseigne).
export function openCompanyHall(co) {
  const floors = co.floors || [];
  const staff = co.staff || [];
  sheet(
    `Hall · ${co.name}`,
    `<div class="card" style="border-color:rgba(233,195,122,.45)">
       <div style="display:flex;gap:12px;align-items:center">
         <img src="${esc(logoDataUrl(co.logo, co.color))}" width="56" height="56" alt="">
         <div style="flex:1"><b>${esc(co.name)}</b><div class="muted">${esc(co.ownerName || 'Fondateur')} · ${city().name}</div>
           <div class="muted">${floors.length} étage(s) : ${floors.map((f) => 'niv. ' + esc(f)).join(', ')}</div></div>
       </div>
     </div>
     <div class="card"><b>Équipe</b>
       ${staff.map((s) => `<div class="muted" style="margin-top:4px">${esc(s.name)} · ${esc(s.role)}</div>`).join('') || '<div class="muted" style="margin-top:4px">Personne encore.</div>'}
     </div>
     <div class="card"><b>Activité</b><div class="muted">CA ${fmt(co.revenue || 0)} · masse salariale ${fmt(co.payroll || 0)} · valorisation ${fmt(co.valuation || 0)}</div></div>`
  );
}