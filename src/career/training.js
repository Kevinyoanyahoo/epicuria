import { trainingOf } from './data.js';
import { curriculumOf, passMark, PASS_RATE } from './curriculum.js';
import { S, hasTraining, buyTraining, certify } from './state.js';

// Une formation se joue en trois temps : le cours (contexte et connaissance),
// le quiz de plusieurs questions thématiques, puis le certificat si le score
// atteint le seuil (70 %).
const CSS = `
#epCar .lesson{border-radius:14px;border:1px solid rgba(233,195,122,.28);background:rgba(233,195,122,.07);padding:13px;margin-bottom:10px;font-size:13.5px;line-height:1.55}
#epCar .lesson b{display:block;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#e9c37a;margin-bottom:7px}
#epCar .lesson p{color:#e8e0ef}
#epCar .prog{display:flex;align-items:center;gap:4px;font-size:11.5px;color:#a89ab8;margin-bottom:9px}
`;

function install() {
  if (document.getElementById('epTrainStyles')) return;
  const st = document.createElement('style');
  st.id = 'epTrainStyles';
  st.textContent = CSS;
  document.head.appendChild(st);
}

const q = (sel) => document.querySelector('#epCar ' + sel);
const all = (sel) => Array.from(document.querySelectorAll('#epCar ' + sel));

function paint(title, html) {
  install();
  if (typeof window.openSheet === 'function') window.openSheet(title, `<div id="epCar">${html}</div>`);
}

export function openTraining(id) {
  const t = trainingOf(id);
  const cur = curriculumOf(id);
  if (!t || !cur) return;
  const n = cur.q.length;
  const need = passMark(n);
  let answers = [];
  let index = 0;
  const title = 'Formation · ' + t.name;
  const back = () => import('./panels.js').then((m) => m.openTrainings());

  function lessonStep() {
    const s = S();
    const cr = Math.round((s && s.cr) || 0);
    const own = hasTraining(id);
    const enough = cr >= t.cost;
    paint(
      title,
      `<div class="lesson"><b>Le cours</b>${cur.lesson.map((p) => `<p style="margin:0 0 8px">${p}</p>`).join('')}</div>
       <div class="q"><b>Ce que le quiz vérifie</b><div class="muted" style="margin-top:6px">${cur.q.map((x) => x.theme).join(' · ')}</div></div>
       <div class="why">${n} questions · ${need} bonnes réponses sur ${n} (${Math.round(PASS_RATE * 100)} %) pour obtenir le certificat.${own ? '' : ` Coût : ${t.cost} crédits · solde : ${cr}.`}</div>
       ${
         own
           ? '<div class="pill ok" style="margin-top:8px">Déjà certifié</div>'
           : `<button class="go" id="epTrStart" style="margin-top:10px"${enough ? '' : ' disabled'}>Commencer le quiz</button>${
               enough ? '' : '<div class="why">Crédits insuffisants pour cette formation.</div>'
             }`
       }
       <button class="ghost" id="epTrBack" style="margin-top:8px">← Formations</button>`
    );
    const start = q('#epTrStart');
    if (start)
      start.onclick = () => {
        index = 0;
        answers = [];
        questionStep();
      };
    const b = q('#epTrBack');
    if (b) b.onclick = back;
  }

  function questionStep() {
    const x = cur.q[index];
    const dots = cur.q
      .map(
        (_, i) =>
          `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${
            i < index ? '#e9c37a' : i === index ? 'rgba(233,195,122,.55)' : 'rgba(255,255,255,.18)'
          }"></span>`
      )
      .join('');
    paint(
      title,
      `<div class="prog">${dots}<span style="margin-left:6px">Question ${index + 1} / ${n}</span></div>
       <div class="q">
         <div style="font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#e9c37a;font-weight:700">${x.theme}</div>
         <div style="font-size:12px;color:#a89ab8;line-height:1.45;margin:6px 0 10px">${x.ctx}</div>
         <b>${x.ask}</b>
         ${x.opts.map((o, i) => `<button class="opt" data-a="${i}">${o}</button>`).join('')}
       </div>
       <div id="epTrOut" class="why"></div>
       <button class="go" id="epTrNext" style="display:none;margin-top:10px">Question suivante</button>
       <button class="ghost" id="epTrQuit" style="margin-top:8px">Quitter</button>`
    );
    const quit = q('#epTrQuit');
    if (quit) quit.onclick = back;
    all('[data-a]').forEach((btn) => {
      btn.onclick = () => {
        const pick = Number(btn.dataset.a);
        const ok = pick === x.a;
        answers.push(ok);
        all('[data-a]').forEach((b, k) => {
          b.disabled = true;
          if (k === x.a) b.classList.add('top');
          if (k === pick && !ok) b.classList.add('bad');
        });
        const out = q('#epTrOut');
        if (out) out.innerHTML = `<b style="color:${ok ? '#b8e7c8' : '#f0b3ac'}">${ok ? 'Exact.' : 'Pas tout à fait.'}</b> ${x.why}`;
        const next = q('#epTrNext');
        if (next) {
          next.style.display = 'inline-block';
          next.textContent = index === n - 1 ? 'Voir mon résultat' : 'Question suivante';
          next.onclick = () => {
            index += 1;
            if (index < n) questionStep();
            else resultStep();
          };
        }
      };
    });
  }

  function resultStep() {
    const correct = answers.filter(Boolean).length;
    const pct = Math.round((correct / n) * 100);
    if (correct < need) {
      paint(
        title,
        `<div class="card"><div class="k">Quiz terminé</div><div class="t">${correct} / ${n} · ${pct} %</div><div class="s">Il faut ${need} bonnes réponses sur ${n}. Aucun crédit n’a été débité : reprends le cours et retente.</div></div>
         <button class="go" id="epTrAgain">Revoir la formation</button>
         <button class="ghost" id="epTrBack" style="margin-top:8px">← Formations</button>`
      );
      const again = q('#epTrAgain');
      if (again) again.onclick = lessonStep;
      const b = q('#epTrBack');
      if (b) b.onclick = back;
      return;
    }
    const res = buyTraining(id);
    if (!res.ok) {
      paint(
        title,
        `<div class="card"><div class="k">Quiz réussi</div><div class="t">${correct} / ${n} · ${pct} %</div><div class="s">${res.why}</div></div>
         <button class="ghost" id="epTrBack">← Formations</button>`
      );
      const b = q('#epTrBack');
      if (b) b.onclick = back;
      return;
    }
    certify(id);
    paint(
      title,
      `<div class="hire">
         <div class="hire-k">Certificat obtenu</div>
         <div class="hire-t">${t.name}</div>
         <div class="hire-s">${correct} / ${n} bonnes réponses · ${pct} %</div>
         <div class="hire-badge">Seuil de validation : ${Math.round(PASS_RATE * 100)} %</div>
       </div>
       <div class="card"><div class="k">En mission</div><div class="t">Option éclairée</div><div class="s">${cur.reminder}</div></div>
       <button class="go" id="epTrBack2">Mes formations</button>`
    );
    const b = q('#epTrBack2');
    if (b) b.onclick = back;
  }

  lessonStep();
}