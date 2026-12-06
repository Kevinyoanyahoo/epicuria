import { sheet, q, all, toast } from '../../growth/ui.js';
import { logoDataUrl } from './logos.js';
import { sectorOf, QUESTIONS, LBO_TARGETS, LBO_MIN_VALUATION, BANK } from './data.js';
import {
  activeCompany, startup, metrics, monthDecisions, closeMonth, takeLoan, addRound, hire, fire,
  lboCheck, acquire, relational,
} from './company.js';
import {
  publishCompany, cityCompanies, myJobs, postJob, closeJob, applicationsFor, decideApplication,
  investmentsFor, decideInvestment, proposeInvestment,
} from './cloud.js';
import { openPitch } from './pitch.js';
import { openCreate } from './create.js';
import { city, career, level, reliability } from '../state.js';
import { cr, spend, fmt } from '../wallet.js';
import { shareCard } from '../cards.js';
import { isBoss } from '../../tower/config.js';

// Tableau de bord de l'entreprise : indicateurs, décisions mensuelles, équipe,
// financement (banque, levée, LBO) et classement des entreprises de la ville.
// Les candidatures viennent d'autres joueurs : tout texte affiché est échappé.
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const st = { tab: 'cockpit', picks: {}, banner: '', jobs: [], apps: [], invs: [], rank: [], busy: false };
const NPCS = ['Awa', 'Kwame', 'Nadia', 'Moussa', 'Chidi', 'Fatou', 'Thabo', 'Zola', 'Inès', 'Kofi'];
const ROLES = ['Commercial', 'Développeur', 'Analyste', 'Opérations', 'Juriste', 'Designer'];

function sync() {
  const c = activeCompany();
  if (c) publishCompany(c);
}

export async function openStartup(tab) {
  const c = startup();
  if (!c) {
    openCreate();
    return;
  }
  if (c.status !== 'active') {
    openFailed(c);
    return;
  }
  if (tab) st.tab = tab;
  render();
  refresh();
}

async function refresh() {
  const c = activeCompany();
  if (!c) return;
  try {
    if (!c.id) await publishCompany(c);
    const [jobs, apps, invs, rank] = await Promise.all([
      myJobs(),
      c.id ? applicationsFor(c.id) : Promise.resolve([]),
      c.id ? investmentsFor(c.id) : Promise.resolve([]),
      cityCompanies(city().id),
    ]);
    st.jobs = jobs || [];
    st.apps = apps || [];
    st.invs = invs || [];
    st.rank = rank || [];
    if (st.tab !== 'cockpit') render();
  } catch (e) {}
}

const money = (n) => `${fmt(n)} cr`;

function body(c, m) {
  if (st.tab === 'decisions') return decisions(c, m);
  if (st.tab === 'team') return team(c, m);
  if (st.tab === 'finance') return finance(c, m);
  if (st.tab === 'rank') return rank(c);
  return cockpit(c, m);
}

function cockpit(c, m) {
  const rel = relational();
  return `${st.banner ? `<div class="card" style="border-color:rgba(233,195,122,.5)"><div class="muted">${st.banner}</div></div>` : ''}
    <div class="card">
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
        <div><div class="muted">Trésorerie</div><div class="big">${fmt(m.cash)}</div></div>
        <div><div class="muted">Valorisation</div><div class="big">${fmt(m.valuation)}</div></div>
        <div><div class="muted">Chiffre d’affaires</div><div class="big">${fmt(m.revenue)}</div><div class="muted">${money(m.daily)} / jour</div></div>
        <div><div class="muted">Masse salariale</div><div class="big">${fmt(m.payroll)}</div><div class="muted">${money(m.dailyCost)} / jour</div></div>
      </div>
    </div>
    <div class="card">
      <b>Santé de l’entreprise</b>
      <div class="muted" style="margin-top:4px">Marge mensuelle ${m.margin} % · ${m.employees} salarié(s) · dette ${money(m.debt)} · échéance ${money(m.installment)}/mois</div>
      <div class="muted" style="margin-top:4px">Réseau ${rel.n}/100 — ${rel.label}</div>
      <div class="bar"><i style="width:${Math.max(4, Math.min(100, c.reputation || 50))}%"></i></div>
      <div class="muted" style="margin-top:4px">Réputation ${Math.round(c.reputation || 50)}/100 · mois ${m.month}</div>
    </div>
    ${c.lastMonth ? `<div class="card"><b>Bilan du mois ${m.month - 1}</b>
      <div class="muted" style="margin-top:4px">CA ${money(c.lastMonth.rev)} · salaires ${money(c.lastMonth.pay)} · échéances ${money(c.lastMonth.inst)} · décisions ${(c.lastMonth.log || []).length}</div></div>` : ''}
    <div class="btnrow">
      <button class="go" id="epGoDecisions" style="flex:1">Prendre les décisions du mois</button>
      <button class="ghost" id="epGoTeam">Équipe</button>
    </div>`;
}

function decisions(c, m) {
  const list = monthDecisions(c);
  const done = list.filter((d) => st.picks[d.id] != null).length;
  return `<div class="card"><b>Mois ${m.month}</b><div class="muted">Trois décisions à prendre. Les choix douteux sont des fautes d’intégrité : elles rapportent vite et coûtent cher.</div></div>
    ${list.map((d) => `<div class="card"><b>${d.title}</b><div class="muted">${d.sub}</div>
      ${d.opts.map((o, k) => `<button class="${st.picks[d.id] === k ? 'go' : 'ghost'}" data-dec="${d.id}" data-k="${k}" style="display:block;width:100%;text-align:left;margin-top:6px">${o.t}</button>`).join('')}
    </div>`).join('')}
    <div class="card"><b>Clôturer le mois</b><div class="muted">${done}/3 décisions prises.</div>
      <div class="btnrow"><button class="go" id="epClose" ${done < 3 ? 'disabled' : ''} style="flex:1">Clôturer le mois</button></div>
    </div>`;
}

function team(c, m) {
  const staff = Array.isArray(c.staff) ? c.staff : [];
  const candidates = [0, 1, 2].map((i) => {
    const n = NPCS[(m.month * 3 + i * 4) % NPCS.length];
    const role = ROLES[(m.month + i * 2) % ROLES.length];
    const salary = 2400 + i * 900 + Math.round((c.reputation || 50) * 12);
    return { name: n, role, salary };
  });
  return `<div class="card"><b>Effectif ${staff.length}/12</b><div class="muted">Masse salariale ${money(m.payroll)} par mois.</div>
      ${staff.map((s, i) => `<div class="muted" style="margin-top:6px;display:flex;justify-content:space-between;gap:8px"><span>${s.name} · ${s.role}${s.uid ? ' · joueur' : ''} — ${money(s.salary)}</span><button class="ghost" data-fire="${i}" style="padding:3px 8px;font-size:11px">Renvoyer</button></div>`).join('') || '<div class="muted" style="margin-top:6px">Aucun salarié.</div>'}
    </div>
    <div class="card"><b>Recruter un personnage du jeu</b>
      ${candidates.map((x, i) => `<button class="ghost" data-npc="${i}" style="display:block;width:100%;text-align:left;margin-top:6px"><b>${x.name}</b> · ${x.role} — <span class="muted">${money(x.salary)}/mois</span></button>`).join('')}
    </div>
    <div class="card"><b>Publier une offre d’emploi</b><div class="muted">Visible par les joueurs de la ville dans « Offres d’emploi ».</div>
      <input id="epJobTitle" maxlength="32" placeholder="Intitulé du poste" style="width:100%;margin-top:8px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.14);color:#f4efe4;padding:10px;font-family:inherit;font-size:13.5px">
      <input id="epJobSalary" type="number" min="800" step="200" value="3600" style="width:100%;margin-top:6px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.14);color:#f4efe4;padding:10px;font-family:inherit;font-size:13.5px">
      <div class="muted" style="margin-top:8px">Trois questions d’entretien :</div>
      <div id="epJobQs" style="margin-top:4px">${QUESTIONS.map((x) => `<label class="muted" style="display:block;margin-top:4px;font-size:12px"><input type="checkbox" data-qid="${x.id}" style="margin-right:6px">${x.q}</label>`).join('')}</div>
      <div class="btnrow"><button class="go" id="epJobPost" style="flex:1">Publier l’offre</button></div>
    </div>
    <div class="card"><b>Offres en ligne</b>
      ${(st.jobs || []).map((j) => `<div class="muted" style="margin-top:6px;display:flex;justify-content:space-between;gap:8px"><span>${j.title} — ${money(j.salary)}</span><button class="ghost" data-closejob="${j.id}" style="padding:3px 8px;font-size:11px">Fermer</button></div>`).join('') || '<div class="muted" style="margin-top:6px">Aucune offre publiée.</div>'}
    </div>
    <div class="card"><b>Candidatures reçues</b>
      ${(st.apps || []).map((a) => `<div style="margin-top:8px">
        <div class="muted"><b style="color:#f4efe4">${esc(a.applicantName || 'Joueur')}</b> · ${esc(a.status)} · score ${Math.max(0, Math.round(Number(a.score) || 0))}/100</div>
        ${(a.answers || []).slice(0, 3).map((x) => `<div class="muted" style="font-size:11.5px">« ${esc(String(x).slice(0, 120))} »</div>`).join('')}
        ${a.status === 'pending' ? `<div class="btnrow"><button class="go" data-hireapp="${a.id}" style="font-size:12px;padding:7px 10px">Embaucher</button><button class="ghost" data-refuseapp="${a.id}" style="font-size:12px;padding:7px 10px">Refuser</button></div>` : ''}
      </div>`).join('') || '<div class="muted" style="margin-top:6px">Aucune candidature pour l’instant.</div>'}
    </div>`;
}

function finance(c, m) {
  const canLbo = m.valuation >= LBO_MIN_VALUATION;
  return `<div class="card"><b>Banque</b><div class="muted">${BANK.name} prête jusqu’à 40 % de la valorisation, ${Math.round(BANK.rate * 100)} % sur ${BANK.months} mois.</div>
      <div class="muted" style="margin-top:4px">Dette actuelle ${money(m.debt)} · échéance ${money(m.installment)}/mois · fiabilité ${reliability()}</div>
      <div class="btnrow">
        <button class="ghost" data-loan="50000">Emprunter 50 000</button>
        <button class="ghost" data-loan="120000">Emprunter 120 000</button>
      </div>
    </div>
    <div class="card"><b>Levée de fonds</b><div class="muted">Pitch devant trois investisseurs dans la salle 3D. Verdict et montant jugés par l’IA.</div>
      <div class="muted" style="margin-top:4px">${(c.rounds || []).length ? `${c.rounds.length} tour(s) — ${fmt((c.rounds || []).reduce((a, r) => a + (r.amount || 0), 0))} crédits levés` : 'Aucune levée pour l’instant'}</div>
      <div class="btnrow"><button class="go" id="epPitchGo" style="flex:1">Pitcher des investisseurs</button></div>
    </div>
    ${(st.invs || []).length ? `<div class="card"><b>Investisseurs Boss</b>
      ${st.invs.map((i) => `<div class="muted" style="margin-top:6px">${i.investorName || 'Boss'} — ${money(i.amount)} pour ${i.equity} % · ${i.status}
        ${i.status === 'proposed' ? `<div class="btnrow"><button class="go" data-takeinv="${i.id}" data-amount="${i.amount}" data-equity="${i.equity}" style="font-size:12px;padding:7px 10px">Accepter</button><button class="ghost" data-dropinv="${i.id}" style="font-size:12px;padding:7px 10px">Refuser</button></div>` : ''}</div>`).join('')}
    </div>` : ''}
    <div class="card"><b>Rachat par endettement (LBO)</b>
      <div class="muted">${canLbo ? 'Choisis une cible, l’apport et la dette : le montage doit tenir.' : `Valorisation ${fmt(LBO_MIN_VALUATION)} crédits requise (actuelle ${fmt(m.valuation)}).`}</div>
      ${canLbo
        ? LBO_TARGETS.map((t) => {
            const apport = Math.round(t.price * 0.35);
            return `<div style="margin-top:8px"><div class="muted"><b style="color:#f4efe4">${t.name}</b> · ${t.city} · ${money(t.price)} · EBITDA ${money(t.ebitda)}</div>
              <div class="btnrow"><button class="ghost" data-lbo="${t.id}" data-apport="${apport}" style="font-size:12px;padding:7px 10px">Racheter (apport ${fmt(apport)})</button></div></div>`;
          }).join('')
        : ''}
      ${(c.acquisitions || []).length ? `<div class="muted" style="margin-top:8px">Filiales rachetées : ${c.acquisitions.map((a) => a.name).join(', ')}</div>` : ''}
      ${isBoss(level()) ? '<div class="muted" style="margin-top:8px">Boss : tu peux ouvrir des filiales et racheter des entreprises locales depuis l’héliport.</div>' : ''}
    </div>`;
}

function rank(c) {
  const mine = c.id;
  const list = st.rank || [];
  return `<div class="card"><b>Entreprises de ${city().name}</b><div class="muted">Classement par valorisation.</div></div>
    ${list.map((x, i) => `<div class="card" style="${x.id === mine ? 'border-color:rgba(233,195,122,.6)' : ''}">
      <div style="display:flex;gap:10px;align-items:center">
        <img src="${logoDataUrl(x.logo, x.color)}" width="34" height="34" alt="">
        <div style="flex:1"><b>${x.name}</b><div class="muted">${sectorOf(x.sector).name} · ${x.employees || 0} salarié(s)</div></div>
        <div style="text-align:right"><b>${fmt(x.valuation || 0)}</b><div class="muted">#${i + 1}</div></div>
      </div>
      ${x.ownerUid !== c.ownerUid && isBoss(level()) ? `<div class="btnrow"><button class="ghost" data-invest="${x.id}" style="font-size:12px;padding:7px 10px">Investir 50 000 cr (8 %)</button></div>` : ''}
    </div>`).join('') || '<div class="card muted">Aucune entreprise publiée dans cette ville pour l’instant.</div>'}`;
}

function render() {
  const c = activeCompany();
  if (!c) {
    openCreate();
    return;
  }
  const m = metrics(c);
  const tabs = [
    ['cockpit', 'Tableau de bord'],
    ['decisions', 'Décisions'],
    ['team', 'Équipe'],
    ['finance', 'Financement'],
    ['rank', 'Classement'],
  ];
  sheet(
    `Mon entreprise · ${c.name}`,
    `<div class="card" style="border-color:rgba(233,195,122,.4)">
      <div style="display:flex;gap:10px;align-items:center">
        <img src="${logoDataUrl(c.logo, c.color)}" width="42" height="42" alt="">
        <div style="flex:1"><b>${c.name}</b><div class="muted">${sectorOf(c.sector).name} · ${city().name} · ${(c.floors || []).length} étage(s) · capital ${c.equity || 100} %</div></div>
      </div>
    </div>
    <div class="btnrow">${tabs.map(([id, label]) => `<button class="${st.tab === id ? 'go' : 'ghost'}" data-tab="${id}" style="font-size:11.5px;padding:7px 9px">${label}</button>`).join('')}</div>
    ${body(c, m)}`
  );
  wire(c, m);
}

function wire(c, m) {
  all('[data-tab]').forEach((b) => {
    b.onclick = () => {
      st.tab = b.dataset.tab;
      st.banner = '';
      render();
    };
  });
  const goDec = q('#epGoDecisions');
  if (goDec)
    goDec.onclick = () => {
      st.tab = 'decisions';
      render();
    };
  const goTeam = q('#epGoTeam');
  if (goTeam)
    goTeam.onclick = () => {
      st.tab = 'team';
      render();
    };
  all('[data-dec]').forEach((b) => {
    b.onclick = () => {
      st.picks[b.dataset.dec] = Number(b.dataset.k);
      render();
    };
  });
  const close = q('#epClose');
  if (close)
    close.onclick = () => {
      const list = monthDecisions(c);
      const chosen = list.filter((d) => st.picks[d.id] != null).map((d) => ({ dec: d.id, opt: st.picks[d.id] }));
      if (chosen.length < 3) {
        toast('Prends les trois décisions');
        return;
      }
      const res = closeMonth(chosen);
      st.picks = {};
      sync();
      if (res && res.bankrupt) {
        openFailed(activeCompany() || c);
        return;
      }
      if (res && res.ok) {
        st.banner = `Mois ${res.month - 1} clôturé : CA ${money(res.rev)}, salaires ${money(res.pay)}, échéances ${money(res.inst)}.`;
        st.tab = 'cockpit';
      }
      render();
    };
  all('[data-fire]').forEach((b) => {
    b.onclick = () => {
      fire(Number(b.dataset.fire));
      sync();
      render();
    };
  });
  all('[data-npc]').forEach((b) => {
    b.onclick = () => {
      const i = Number(b.dataset.npc);
      const n = NPCS[(m.month * 3 + i * 4) % NPCS.length];
      const role = ROLES[(m.month + i * 2) % ROLES.length];
      const salary = 2400 + i * 900 + Math.round((c.reputation || 50) * 12);
      const out = hire({ name: n, role, salary });
      if (!out.ok) toast(out.why);
      sync();
      render();
    };
  });
  const post = q('#epJobPost');
  if (post)
    post.onclick = async () => {
      const title = (q('#epJobTitle') || {}).value || '';
      const salary = Number((q('#epJobSalary') || {}).value || 0);
      const ids = all('[data-qid]').filter((x) => x.checked).map((x) => x.dataset.qid);
      if (!title.trim()) return toast('Donne un intitulé au poste');
      if (ids.length !== 3) return toast('Choisis trois questions d’entretien');
      if (salary < 800) return toast('Salaire minimum : 800 crédits');
      if (!c.id) await publishCompany(c);
      const job = await postJob({
        companyId: c.id || '',
        companyName: c.name,
        city: city().id,
        title: title.trim().slice(0, 32),
        salary: Math.round(salary),
        floor: (c.floors || [8])[0],
        questions: ids,
      });
      if (!job) return toast('Publication impossible : connecte-toi');
      toast('Offre publiée dans la ville');
      refresh();
      render();
    };
  all('[data-closejob]').forEach((b) => {
    b.onclick = async () => {
      await closeJob(b.dataset.closejob);
      refresh();
      render();
    };
  });
  all('[data-hireapp]').forEach((b) => {
    b.onclick = async () => {
      const app = (st.apps || []).find((x) => x.id === b.dataset.hireapp);
      if (!app) return;
      const job = (st.jobs || []).find((j) => j.id === app.jobId);
      const out = hire({ uid: app.applicantUid, name: app.applicantName, role: (job && job.title) || 'Équipier', salary: (job && job.salary) || 3600 });
      if (!out.ok) return toast(out.why);
      await decideApplication(app, 'hired');
      sync();
      toast(`${app.applicantName} rejoint l’entreprise`);
      refresh();
      render();
    };
  });
  all('[data-refuseapp]').forEach((b) => {
    b.onclick = async () => {
      const app = (st.apps || []).find((x) => x.id === b.dataset.refuseapp);
      if (!app) return;
      await decideApplication(app, 'refused');
      refresh();
      render();
    };
  });
  all('[data-loan]').forEach((b) => {
    b.onclick = () => {
      const out = takeLoan(Number(b.dataset.loan));
      if (!out.ok) return toast(out.why);
      sync();
      render();
    };
  });
  const pitch = q('#epPitchGo');
  if (pitch)
    pitch.onclick = () => {
      openPitch(c, (res) => {
        if (res) {
          addRound({ amount: res.amount, equity: res.equity, source: 'investisseurs' });
          sync();
          shareCard({
            badge: 'Première levée de fonds',
            name: c.name,
            lines: [money(res.amount), `${res.equity} % du capital`, city().name],
            text: `${c.name} lève ${fmt(res.amount)} crédits sur EpikurIA (${res.equity} % du capital) à ${city().name}.`,
            action: { label: 'Retour au tableau de bord', onClick: () => openStartup('finance') },
          });
          return;
        }
        openStartup('finance');
      });
    };
  all('[data-takeinv]').forEach((b) => {
    b.onclick = async () => {
      const inv = (st.invs || []).find((x) => x.id === b.dataset.takeinv);
      if (!inv) return;
      addRound({ amount: Number(b.dataset.amount), equity: Number(b.dataset.equity), source: inv.investorName || 'Boss' });
      await decideInvestment(inv, 'accepted');
      sync();
      refresh();
      render();
    };
  });
  all('[data-dropinv]').forEach((b) => {
    b.onclick = async () => {
      const inv = (st.invs || []).find((x) => x.id === b.dataset.dropinv);
      if (!inv) return;
      await decideInvestment(inv, 'declined');
      refresh();
      render();
    };
  });
  all('[data-lbo]').forEach((b) => {
    b.onclick = () => {
      const target = LBO_TARGETS.find((t) => t.id === b.dataset.lbo);
      if (!target) return;
      const apport = Number(b.dataset.apport);
      const check = lboCheck(target, apport);
      if (!check.ok) return toast(check.why);
      const out = acquire(target, apport);
      if (!out.ok) return toast(out.why);
      sync();
      if (out.first) {
        shareCard({
          badge: 'Premier rachat',
          name: c.name,
          lines: [target.name, money(target.price), 'LBO'],
          text: `${c.name} rachète ${target.name} (${fmt(target.price)} crédits) par endettement sur EpikurIA.`,
          action: { label: 'Retour au tableau de bord', onClick: () => openStartup('finance') },
        });
        return;
      }
      render();
    };
  });
  all('[data-invest]').forEach((b) => {
    b.onclick = async () => {
      const target = (st.rank || []).find((x) => x.id === b.dataset.invest);
      if (!target) return;
      if (!spend(50000)) return toast('Crédits insuffisants');
      const made = await proposeInvestment(target, 50000, 8);
      if (!made) {
        toast('Investissement impossible');
        return;
      }
      toast('Proposition envoyée au fondateur');
    };
  });
}

export function openFailed(c) {
  const name = (c && c.name) || 'ton entreprise';
  sheet(
    'Faillite',
    `<div class="card" style="border-color:rgba(217,115,107,.55)">
      <b>${name} n’a pas passé le mois</b>
      <div class="muted">La trésorerie est négative. Tu redeviens Candidat, avec une baisse modérée de fiabilité, et tu peux repostuler chez les employeurs du quartier.</div>
    </div>
    <div class="muted">Fiabilité actuelle ${reliability()}/100 · niveau ${level()}</div>
    <div class="btnrow">
      <button class="go" id="epFailedNew" style="flex:1">Relancer une entreprise</button>
      <button class="ghost" id="epFailedJobs">Voir les offres</button>
    </div>`
  );
  const nu = q('#epFailedNew');
  if (nu) nu.onclick = () => openCreate();
  const jobs = q('#epFailedJobs');
  if (jobs)
    jobs.onclick = () => {
      import('./jobs.js').then((mod) => mod.openJobBoard());
    };
}