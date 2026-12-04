import { sheet, q, toast } from '../../growth/ui.js';
import { createPitchScene, closePitchScene } from './pitch3d.js';
import { judgePitch } from './ai.js';
import { PITCH } from './data.js';
import { fmt } from '../wallet.js';

// Levée de fonds : le fondateur pitche dans la salle 3D, les investisseurs
// posent trois questions et l'IA rend un verdict (montant, parts, objections).
let pitchSheetStyle = null;

function dimSheet() {
  const el = document.getElementById('sheet');
  if (!el) return;
  if (pitchSheetStyle == null) pitchSheetStyle = el.style.background || '';
  el.style.background = 'rgba(8,5,15,.42)';
}

function undimSheet() {
  const el = document.getElementById('sheet');
  if (el) el.style.background = pitchSheetStyle || '';
  pitchSheetStyle = null;
}

export function openPitch(company, onDone) {
  createPitchScene(company);
  const qs = [PITCH[0], PITCH[1], PITCH[4]];
  const answers = [];
  let step = 0;

  function close(result) {
    undimSheet();
    closePitchScene();
    if (typeof onDone === 'function') onDone(result);
  }

  function ask() {
    const item = qs[step];
    sheet(
      `Salle de pitch · ${company.name}`,
      `<div class="card" style="border-color:rgba(233,195,122,.45)">
         <b>Les investisseurs sont en face de toi</b>
         <div class="muted">Trois questions, réponses jugées par l'IA. Sois précis : chiffres, clients, usage des fonds.</div>
       </div>
       <div class="card">
         <span class="pill">Question ${step + 1}/3</span>
         <b style="margin-top:8px">${item.q}</b>
         <textarea id="epPitchAns" style="width:100%;min-height:96px;margin-top:8px;border-radius:12px;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.14);color:#f4efe4;padding:10px;font-family:inherit;font-size:13.5px" placeholder="Trois phrases, avec un chiffre si possible…"></textarea>
       </div>
       <div class="btnrow"><button class="go" id="epPitchNext" style="flex:1">${step === 2 ? 'Envoyer le pitch' : 'Question suivante'}</button></div>`
    );
    dimSheet();
    const btn = q('#epPitchNext');
    if (btn)
      btn.onclick = async () => {
        const ta = q('#epPitchAns');
        const text = ta ? ta.value.trim() : '';
        if (text.split(/\s+/).filter(Boolean).length < 4) {
          toast('Développe un peu ta réponse');
          return;
        }
        answers.push(text);
        if (step < 2) {
          step += 1;
          ask();
          return;
        }
        btn.disabled = true;
        btn.textContent = 'Le jury délibère…';
        const verdict = await judgePitch(company, qs.map((x) => x.q), answers);
        result(verdict);
      };
  }

  function result(v) {
    const ok = v.ok && v.amount > 0;
    sheet(
      `Verdict des investisseurs · ${company.name}`,
      `<div class="card" style="border-color:${ok ? 'rgba(120,200,150,.5)' : 'rgba(217,115,107,.5)'}">
         <span class="pill">${ok ? 'Term sheet signée' : 'Refus'}</span>
         <div class="big" style="margin-top:8px">${v.score}/100</div>
         <div class="muted" style="margin-top:6px">${ok ? `${fmt(v.amount)} crédits contre ${v.equity} % du capital` : 'Les investisseurs passent leur tour.'}</div>
         ${v.objection ? `<div class="muted" style="margin-top:6px"><b>Objection :</b> ${v.objection}</div>` : ''}
       </div>
       ${(v.feedback || []).map((f) => `<div class="muted" style="margin-bottom:6px">• ${f}</div>`).join('')}
       <div class="btnrow">
         ${ok ? '<button class="go" id="epPitchTake" style="flex:1">Accepter les termes</button>' : '<button class="ghost" id="epPitchTake" style="flex:1">Fermer</button>'}
       </div>`
    );
    dimSheet();
    const take = q('#epPitchTake');
    if (take)
      take.onclick = () => {
        close(ok ? { amount: v.amount, equity: v.equity, score: v.score } : null);
      };
  }

  ask();
}