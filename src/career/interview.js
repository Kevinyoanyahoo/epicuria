import { interviewFor, OPEN_QUESTION, employerOf } from './data.js';
import { career, hire, startStage, setCooldown, promote, reliability, toast, level, save } from './state.js';
import { installCareerStyles, openEmployer, openDistrict } from './panels.js';
import { enterBuilding } from './enterBuilding.js';

let ses = null;

function render(title, html) {
  installCareerStyles();
  if (typeof window.openSheet === 'function') window.openSheet(title, `<div id="epCar">${html}</div>`);
}

const q = (sel) => document.querySelector(`#epCar ${sel}`);
const all = (sel) => Array.from(document.querySelectorAll(`#epCar ${sel}`));

/* ---------- juge IA : note la question ouverte ---------- */
function heuristic(text) {
  const t = String(text || '').trim();
  const words = t.split(/\s+/).filter(Boolean).length;
  let score = 0;
  if (words >= 12) score += 1;
  if (words >= 26) score += 1;
  if (/(décision|résultat|client|équipe|j’ai|j'ai|\d)/i.test(t)) score += 1;
  if (/(incompétent|nul|idiot|vol|fraude|corrompu)/i.test(t)) score -= 2;
  score = Math.max(0, Math.min(3, score));
  const notes = [
    'Réponse trop courte : le recruteur n’a rien à se mettre sous la dent.',
    'Réponse correcte mais très générale, sans situation précise.',
    'Bonne réponse : une situation et un résultat apparaissent.',
    'Réponse solide : situation, décision et conséquence mesurable.',
  ];
  return { score, note: notes[score] };
}

async function judge(text) {
  try {
    if (typeof window.sampleJSON === 'function') {
      const prompt =
        'Tu es recruteur senior. Évalue la réponse du candidat à la question : "' +
        OPEN_QUESTION +
        '". Réponse : "' +
        String(text || '').slice(0, 800) +
        '". Réponds uniquement en JSON {"score":0,"note":"..."} avec score entier de 0 à 3 et note de 20 mots maximum en français.';
      const r = await window.sampleJSON(prompt);
      const obj = typeof r === 'string' ? JSON.parse(r) : r;
      if (obj && typeof obj.score === 'number') {
        return { score: Math.max(0, Math.min(3, Math.round(obj.score))), note: String(obj.note || '') };
      }
    }
  } catch (e) {}
  return heuristic(text);
}

/* ---------- entretien d'embauche ---------- */
export function startInterview(offer, opts) {
  const c = career();
  const stage = offer.kind === 'stage';
  const bank = interviewFor(employerOf(offer.emp), c.track, c);
  const qs = stage ? [bank[0], bank[1], bank[3]] : bank;
  // Mode « défi » : le même entretien, sans embauche, avec un retour au demandeur.
  ses = { offer, stage, qs, i: 0, score: 0, bad: 0, log: [], open: null, max: qs.length * 2 + 3, dry: !!(opts && opts.dry), onResult: (opts && opts.onResult) || null };
  step();
}

function step() {
  const emp = employerOf(ses.offer.emp);
  if (ses.i >= ses.qs.length) return openQuestion();
  const item = ses.qs[ses.i];
  const prog = `${ses.i + 1}/${ses.qs.length + 1}`;
  const pct = Math.round((ses.score / Math.max(1, ses.max)) * 100);
  render(
    `Entretien · ${emp.name}`,
    `<div class="row" style="border:0;background:transparent;padding:0 0 6px">
       <div class="who"><b>${emp.kind}</b><small>${ses.offer.poste} · étage ${ses.offer.floor}</small></div>
       <span class="pill">${prog}</span>
     </div>
     <div class="bars"><div class="bar">Crédit du recruteur<i><b style="width:${pct}%"></b></i>${ses.score}/${ses.max}</div></div>
     <div class="q"><div class="muted" style="margin-bottom:6px">${item.cat}</div><b>${item.q}</b>
       ${item.opts.map((o, k) => `<button class="opt" data-k="${k}">${o.t}</button>`).join('')}
       <div class="why" id="epWhy"></div>
       <button class="go" id="epNext" style="margin-top:10px;display:none">Continuer</button>
     </div>`
  );
  let answered = false;
  all('[data-k]').forEach((b) => {
    b.onclick = () => {
      if (answered) return;
      answered = true;
      const k = Number(b.dataset.k);
      const o = item.opts[k];
      b.classList.add(o.s === 'top' ? 'top' : o.s === 'ok' ? 'ok' : 'bad');
      const why = q('#epWhy');
      if (why) why.textContent = o.why || '';
      ses.score += o.s === 'top' ? 2 : o.s === 'ok' ? 1 : 0;
      if (o.s === 'bad') ses.bad += 1;
      ses.log.push({ cat: item.cat, q: item.q, a: o.t, s: o.s, why: o.why });
      const next = q('#epNext');
      if (next) {
        next.style.display = 'inline-block';
        next.onclick = () => {
          ses.i += 1;
          step();
        };
      }
    };
  });
}

function openQuestion() {
  const emp = employerOf(ses.offer.emp);
  render(
    `Entretien · ${emp.name}`,
    `<div class="q"><div class="muted" style="margin-bottom:6px">Question ouverte · jugée par le recruteur</div><b>${OPEN_QUESTION}</b>
      <textarea id="epOpen" placeholder="Trois phrases suffisent…"></textarea>
      <button class="go" id="epSend" style="margin-top:10px">Envoyer au recruteur</button>
     </div>`
  );
  const btn = q('#epSend');
  if (btn)
    btn.onclick = async () => {
      const ta = q('#epOpen');
      btn.disabled = true;
      btn.textContent = 'Analyse…';
      const verdict = await judge(ta ? ta.value : '');
      ses.open = verdict;
      ses.score += verdict.score;
      finish();
    };
}

function finish() {
  const emp = employerOf(ses.offer.emp);
  const need = ses.stage ? 3 : Math.ceil(ses.qs.length * 1.05);
  const pass = ses.bad === 0 && ses.score >= need;
  const max = ses.qs.length * 2 + 3;
  const lines = ses.log
    .map((l) => `<div class="why"><b>${l.cat}</b> · ${l.s === 'top' ? 'excellent' : l.s === 'ok' ? 'correct' : 'éliminatoire'} — ${l.why || ''}</div>`)
    .join('');
  const openNote = ses.open ? `<div class="why"><b>Question ouverte</b> · ${ses.open.note}</div>` : '';
  if (ses.dry) {
    if (ses.onResult) ses.onResult({ score: ses.score, max, pass, log: ses.log, open: ses.open });
    return;
  }
  if (pass) {
    if (ses.stage) startStage(ses.offer);
    else hire(ses.offer);
    toast(`✅ ${ses.stage ? 'Stage accepté' : 'Embauché'} chez ${emp.name}`);
    announceHired(emp, lines, openNote, max);
    return;
  }
  setCooldown(emp.id, 24);
  toast('❌ Candidature refusée · nouvel essai dans 24 h');
  render(
    'Débrief · refusé',
    `<div class="row" style="border:0;background:transparent;padding:0 0 8px">
       <div class="who"><b>${emp.name}</b><small>${ses.offer.poste}</small></div>
       <span class="pill ko">${ses.score}/${max}</span>
     </div>
     <div class="q">Le recruteur ne retient pas ta candidature. Tu peux retenter chez cet employeur dans 24 h ; les autres tours restent ouvertes.</div>
     <h4>Ce que le recruteur attendait</h4>${lines}${openNote}
     <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
       <button class="go" id="epEnd" style="flex:1;min-width:150px">Continuer</button>
       <button class="ghost" id="epDuel">Défier un ami</button>
     </div>`
  );
  const end = q('#epEnd');
  if (end) end.onclick = () => openDistrict();
  const duel = q('#epDuel');
  if (duel)
    duel.onclick = () => {
      if (window.EPGrowth) window.EPGrowth.challenge(ses.score, max);
    };
}

/* ---------- verdict d'embauche : on annonce, puis on entre dans le bâtiment ---------- */
function announceHired(emp, lines, openNote, max) {
  const c = career();
  const floor = (c && c.floor) || ses.offer.floor;
  const stage = ses.stage;
  render(
    stage ? 'Stage accepté' : 'Tu es embauché',
    `<div class="hire">
       <div class="hire-k">${stage ? 'Stage accepté' : 'Félicitations'}</div>
       <div class="hire-t">${stage ? 'Tu intègres' : 'Tu es embauché chez'}<br>${emp.name}</div>
       <div class="hire-s">${ses.offer.poste} · étage ${floor} · ${ses.offer.salary} crédits/jour</div>
       <div class="hire-badge">${ses.score}/${max}</div>
     </div>
     <div class="q">${
       stage
         ? 'Deux missions 3 étoiles et l’embauche est directe. Ton badge ouvre déjà le bâtiment.'
         : `Ton badge est actif. Ton bureau t’attend à l’étage ${floor} : entre dans le bâtiment pour commencer.`
     }</div>
     <button class="go" id="epEnter" style="width:100%">Entrer dans le bâtiment</button>
     <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
       <button class="ghost" id="epStay" style="flex:1">Rester sur l’esplanade</button>
       <button class="ghost" id="epDuel">Défier un ami</button>
     </div>
     <h4 style="margin-top:14px">Ce que le recruteur a retenu</h4>${lines}${openNote}`
  );
  const enter = q('#epEnter');
  if (enter)
    enter.onclick = () => {
      afterHireSoon();
      enterBuilding(floor);
    };
  const stay = q('#epStay');
  if (stay)
    stay.onclick = () => {
      openDistrict();
      afterHireSoon();
    };
  const duel = q('#epDuel');
  if (duel)
    duel.onclick = () => {
      if (window.EPGrowth) window.EPGrowth.challenge(ses.score, max);
    };
}

// Invité : proposer de sauvegarder la carrière une fois le bureau ouvert.
function afterHireSoon() {
  setTimeout(() => {
    try {
      if (window.EPGrowth) window.EPGrowth.afterHire();
    } catch (e) {}
  }, 900);
}

/* ---------- évaluation de performance (promotion) ---------- */
export function startEvaluation(palier) {
  const c = career();
  const emp = employerOf(c.employer);
  const bank = interviewFor(emp, c.track, c);
  ses = { offer: null, stage: false, eval: palier, qs: [bank[1], bank[2], bank[3]], i: 0, score: 0, bad: 0, log: [], open: null };
  evalStep();
}

function evalStep() {
  const c = career();
  const emp = employerOf(c.employer);
  if (ses.i >= ses.qs.length) {
    const ok = ses.bad === 0 && ses.score >= Math.ceil(ses.qs.length * 1.1);
    promote(ses.eval, ok);
    render(
      ok ? 'Évaluation validée' : 'Évaluation non validée',
      `<div class="q">${ok ? `Ton manager valide le palier ${ses.eval} : promotion et salaire revalorisé.` : `Ton manager attend encore des preuves au palier ${ses.eval}.`}</div>
       ${ses.log.map((l) => `<div class="why"><b>${l.cat}</b> · ${l.s === 'top' ? 'excellent' : l.s === 'ok' ? 'correct' : 'éliminatoire'} — ${l.why || ''}</div>`).join('')}
       <button class="go" id="epEvalEnd" style="margin-top:10px;width:100%">Fermer</button>`
    );
    const b = q('#epEvalEnd');
    if (b) b.onclick = () => openEmployer(emp.id);
    return;
  }
  const item = ses.qs[ses.i];
  render(
    `Évaluation · ${emp.name}`,
    `<div class="row" style="border:0;background:transparent;padding:0 0 6px"><div class="who"><b>Entretien de performance</b><small>Palier ${ses.eval} · niveau ${level()} · fiabilité ${reliability()}</small></div><span class="pill">${ses.i + 1}/${ses.qs.length}</span></div>
     <div class="q"><div class="muted" style="margin-bottom:6px">${item.cat}</div><b>${item.q}</b>
       ${item.opts.map((o, k) => `<button class="opt" data-k="${k}">${o.t}</button>`).join('')}
       <div class="why" id="epWhy"></div>
       <button class="go" id="epNext" style="margin-top:10px;display:none">Continuer</button>
     </div>`
  );
  let answered = false;
  all('[data-k]').forEach((b) => {
    b.onclick = () => {
      if (answered) return;
      answered = true;
      const o = item.opts[Number(b.dataset.k)];
      b.classList.add(o.s === 'top' ? 'top' : o.s === 'ok' ? 'ok' : 'bad');
      const why = q('#epWhy');
      if (why) why.textContent = o.why || '';
      ses.score += o.s === 'top' ? 2 : o.s === 'ok' ? 1 : 0;
      if (o.s === 'bad') ses.bad += 1;
      ses.log.push({ cat: item.cat, s: o.s, why: o.why });
      const next = q('#epNext');
      if (next) {
        next.style.display = 'inline-block';
        next.onclick = () => {
          ses.i += 1;
          evalStep();
        };
      }
    };
  });
}