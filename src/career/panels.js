import { CITIES, TRACKS, EMPLOYERS, employerOf, trackOf, TRAININGS, trainingOf } from './data.js';
import {
  S, career, city, track, setCity, setTrack, reliability, employed, employer, offers, offerById,
  eligible, cooldownLeft, hire, startStage, quit, hasTraining, buyTraining, certify, trainingLevel,
  promoPending, level, toast, save, card,
} from './state.js';
import { startInterview } from './interview.js';
import { createBackdrop } from '../landing/backdrop.js';
import { enterDistrict, teleportTo } from './district/scene.js';
import { enterBuilding } from './enterBuilding.js';
import { openPanel } from '../tower/game.js';
import { lang } from '../growth/store.js';
import { openStartup, openJobBoard } from './startup/index.js';
import { reputationMarkup } from '@/career/reputation.js';

// Derrière la fenêtre d'inscription : la tour 3D, jamais l'ancien rendu pixelisé.
let onbBackdrop = null;
function towerBackdrop() {
  if (document.getElementById('epOnb3d')) return;
  const layer = document.createElement('div');
  layer.id = 'epOnb3d';
  layer.style.cssText =
    'position:fixed;inset:0;z-index:21;pointer-events:none;background:radial-gradient(ellipse at 50% 62%,#5a3350 0%,#2a1c3a 42%,#140f20 78%)';
  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;inset:0';
  layer.appendChild(box);
  document.body.appendChild(layer);
  const small = window.matchMedia('(max-width: 760px)').matches && window.matchMedia('(pointer: coarse)').matches;
  try {
    onbBackdrop = createBackdrop(box, { quality: small ? 'low' : 'medium' });
    onbBackdrop.start();
    if (small) onbBackdrop.still();
  } catch (e) {
    onbBackdrop = null;
  }
  const sh = document.getElementById('sheet');
  if (!sh) return;
  sh.classList.add('epTowerBack');
  const obs = new MutationObserver(() => {
    if (sh.style.display === 'flex') return;
    obs.disconnect();
    sh.classList.remove('epTowerBack');
    try {
      if (onbBackdrop) onbBackdrop.stop();
    } catch (e) {}
    onbBackdrop = null;
    layer.remove();
  });
  obs.observe(sh, { attributes: true, attributeFilter: ['style'] });
}

const CSS = `
#epCar{font-family:var(--ep-font,'Outfit',sans-serif);color:var(--ep-text,#f4efe4)}
#epCar h4{margin:0 0 8px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--ep-gold,#e9c37a);font-weight:700}
#epCar .grid{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}
#epCar .tile{position:relative;border-radius:16px;padding:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);cursor:pointer;text-align:left;transition:transform .16s,border-color .16s,background .16s}
#epCar .tile:hover{transform:translateY(-2px);border-color:rgba(233,195,122,.55);background:rgba(233,195,122,.1)}
#epCar .tile.on{border-color:var(--ep-gold,#e9c37a);background:rgba(233,195,122,.16);box-shadow:0 0 0 2px rgba(233,195,122,.3)}
#epCar .tile b{display:block;font-size:14.5px}
#epCar .tile small{display:block;font-size:11.5px;color:var(--ep-mut,#a89ab8);margin-top:3px}
#epCar .tower{border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.12);cursor:pointer;text-align:left;padding:0;background:rgba(255,255,255,.04);transition:transform .16s,border-color .16s}
#epCar .tower:hover{transform:translateY(-3px);border-color:rgba(233,195,122,.6)}
#epCar .tower .head{height:76px;position:relative;display:flex;align-items:flex-end;padding:10px 12px}
#epCar .tower .head b{font-size:15px;text-shadow:0 2px 8px rgba(0,0,0,.6)}
#epCar .tower .body{padding:10px 12px 12px}
#epCar .tower .body small{display:block;color:var(--ep-mut,#a89ab8);font-size:11.5px;line-height:1.4}
/* Les quatre tours sur une seule ligne, en 2×2 sur téléphone. */
#epCar .towers{display:grid;gap:8px;grid-template-columns:repeat(4,minmax(0,1fr))}
#epCar .tower .head{height:60px;padding:8px 9px}
#epCar .tower .head b{font-size:12.5px;line-height:1.2}
#epCar .tower .body{padding:8px 9px 10px}
#epCar .tower .body small{font-size:10.5px;line-height:1.35}
#epCar .tower .body small.desc{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
@media (max-width:720px){#epCar .towers{grid-template-columns:repeat(2,minmax(0,1fr))}}
#epCar .row{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:10px 12px;border-radius:13px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.045);margin-bottom:8px}
#epCar .row .who{flex:1;min-width:0}
#epCar .row .who b{display:block;font-size:14px}
#epCar .row .who small{display:block;font-size:11.5px;color:var(--ep-mut,#a89ab8);margin-top:2px}
#epCar .pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(233,195,122,.18);color:#f9e6ba;border:1px solid rgba(233,195,122,.3)}
#epCar .pill.ko{background:rgba(217,115,107,.16);color:#f0b3ac;border-color:rgba(217,115,107,.4)}
#epCar .pill.ok{background:rgba(120,200,150,.16);color:#b8e7c8;border-color:rgba(120,200,150,.35)}
#epCar button.go{border-radius:12px;border:1px solid rgba(0,0,0,.18);background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;font-weight:700;padding:9px 14px;cursor:pointer;font-size:13px}
#epCar button.go:disabled{opacity:.45;cursor:not-allowed}
#epCar button.ghost{border-radius:12px;border:1px solid rgba(255,255,255,.2);background:transparent;color:#f4efe4;padding:9px 14px;cursor:pointer;font-size:13px;font-weight:600}
#epCar .bars{display:grid;gap:6px;margin:8px 0}
#epCar .bar{display:flex;align-items:center;gap:8px;font-size:12px}
#epCar .bar i{flex:1;height:7px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden;display:block}
#epCar .bar i b{display:block;height:100%;background:linear-gradient(90deg,#b78d43,#f9e6ba)}
#epCar .q{border-radius:14px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);padding:12px;margin-bottom:10px}
#epCar .opt{display:block;width:100%;text-align:left;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.045);color:#f4efe4;padding:10px 12px;margin-top:7px;cursor:pointer;font-size:13.5px;line-height:1.4;transition:background .14s,border-color .14s,transform .12s}
#epCar .opt:hover{background:rgba(233,195,122,.14);border-color:rgba(233,195,122,.5);transform:translateX(2px)}
#epCar .opt.top{border-color:rgba(120,200,150,.6);background:rgba(120,200,150,.12)}
#epCar .opt.bad{border-color:rgba(217,115,107,.6);background:rgba(217,115,107,.12)}
#epCar .opt.ok{border-color:rgba(233,195,122,.55);background:rgba(233,195,122,.12)}
#epCar .why{font-size:12px;color:var(--ep-mut,#a89ab8);margin-top:6px;line-height:1.45}
#epCar textarea{width:100%;min-height:88px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.14);color:#f4efe4;padding:10px;font-size:13.5px;font-family:inherit}
#epCar .card{position:relative;border-radius:16px;padding:14px;background:linear-gradient(160deg,#241a33,#150f22);border:1px solid rgba(233,195,122,.28);margin-bottom:10px}
#epCar .card .k{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#e9c37a}
#epCar .card .t{font-size:15px;font-weight:700;margin-top:6px}
#epCar .card .s{font-size:12px;color:#a89ab8;margin-top:4px}
#epCar .muted{color:var(--ep-mut,#a89ab8);font-size:12.5px;line-height:1.5}
#epCar .big{font-size:34px;font-weight:800;color:#f9e6ba;line-height:1}
#epCar .hire{position:relative;border-radius:18px;padding:18px 16px;margin-bottom:10px;text-align:center;background:linear-gradient(160deg,rgba(233,195,122,.22),rgba(27,21,40,.92));border:1px solid rgba(233,195,122,.55);box-shadow:0 18px 44px rgba(0,0,0,.45)}
#epCar .hire-k{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#f9e6ba;font-weight:700}
#epCar .hire-t{font-size:21px;font-weight:800;line-height:1.25;margin-top:6px;color:#fff}
#epCar .hire-s{font-size:13px;color:#f4efe4;opacity:.92;margin-top:8px}
#epCar .hire-badge{display:inline-block;margin-top:10px;padding:3px 10px;border-radius:999px;background:rgba(0,0,0,.32);border:1px solid rgba(233,195,122,.5);color:#f9e6ba;font-size:12px;font-weight:700}
/* Inscription : la tour 3D reste visible derrière la fenêtre. */
#sheet.epTowerBack{background:rgba(8,5,15,.3);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px)}
#epOnb3d{transition:opacity .3s}
`;

export function installCareerStyles() {
  if (document.getElementById('epCareerStyles')) return;
  const st = document.createElement('style');
  st.id = 'epCareerStyles';
  st.textContent = CSS;
  document.head.appendChild(st);
}

function sheet(title, html) {
  installCareerStyles();
  const body = `<div id="epCar">${html}</div>`;
  if (typeof window.openSheet === 'function') window.openSheet(title, body);
  return body;
}

function closeSheet() {
  try {
    if (typeof window.hideSheet === 'function') window.hideSheet();
  } catch (e) {}
}

const q = (sel) => document.querySelector(`#epCar ${sel}`);
const all = (sel) => Array.from(document.querySelectorAll(`#epCar ${sel}`));

function statusLine() {
  const c = career();
  const rel = reliability();
  const emp = employer();
  const lv = level();
  const pos = emp ? `${c.poste} · ${emp.name} · étage ${c.floor}` : 'Candidat · sans employeur';
  return `<div class="row"><div class="who"><b>${pos}</b><small>Niveau ${lv} · Fiabilité ${rel}/100 · ${track().name} · ${city().name}</small></div><span class="pill">${emp ? 'Employé' : 'Candidat'}</span></div>`;
}

/* ---------- 1. inscription ---------- */
export function openOnboarding() {
  const c = career() || {};
  const cityId = (S() && S().city) || c.city || 'kinshasa';
  const trackId = (S() && S().track) || c.track || 'finance';
  sheet(
    'Commencer ma carrière',
    `<h4>Ville de départ</h4>
     <div class="grid">${CITIES.map(
       (x) => `<button class="tile ${x.id === cityId ? 'on' : ''}" data-city="${x.id}"><b>${x.name}</b><small>${x.river}</small></button>`
     ).join('')}</div>
     <h4 style="margin-top:16px">Filière</h4>
     <div class="grid">${TRACKS.map(
       (x) => `<button class="tile ${x.id === trackId ? 'on' : ''}" data-track="${x.id}"><b>${x.name}</b><small>${lang() === 'en' ? x.descEn : x.desc}</small></button>`
     ).join('')}</div>
     <p class="muted" style="margin-top:14px">Tu démarres « Candidat », sans employeur. Postule dans les quatre tours du quartier des affaires.</p>
     <button class="go" id="epStart" style="width:100%;margin-top:6px">Entrer dans le quartier</button>`
  );
  towerBackdrop();
  let pickCity = cityId;
  let pickTrack = trackId;
  all('[data-city]').forEach((b) => {
    b.onclick = () => {
      pickCity = b.dataset.city;
      all('[data-city]').forEach((x) => x.classList.toggle('on', x === b));
    };
  });
  all('[data-track]').forEach((b) => {
    b.onclick = () => {
      pickTrack = b.dataset.track;
      all('[data-track]').forEach((x) => x.classList.toggle('on', x === b));
    };
  });
  const start = q('#epStart');
  if (start)
    start.onclick = () => {
      setCity(pickCity);
      setTrack(pickTrack);
      toast(`Bienvenue à ${city().name} · ${track().name}`);
      openDistrict();
    };
}

/* ---------- 2. quartier des affaires : à pied sur l'esplanade ---------- */
export function openDistrict() {
  closeSheet();
  const ok = enterDistrict({
    employer: (id) => openEmployer(id),
    trainings: () => openTrainings(),
    career: () => openCareer(),
    map: () => openDistrictMap(),
    jobs: () => openJobBoard(),
    company: () => openStartup(),
    cafe: () => {
      if (!openPanel('panelOnline')) toast('Café réseau : la communauté se retrouve depuis le menu de la tour');
    },
    closeSheet,
  });
  if (!ok) openDistrictMap();
}

// Carte du quartier : la fenêtre d'origine, pour se téléporter directement.
export function openDistrictMap() {
  const c = career();
  const towers = EMPLOYERS.map((emp) => {
    const cd = cooldownLeft(emp.id);
    const here = c && c.employer === emp.id;
    const count = ((offers().find((g) => g.emp.id === emp.id) || {}).list || []).length;
    return `<button class="tower" data-emp="${emp.id}">
      <div class="head" style="background:linear-gradient(180deg,${emp.palette.wall},${emp.palette.floor})">
        <b style="color:#fff">${emp.name}</b>
      </div>
      <div class="body">
        <small>${emp.kind}</small>
        <small class="desc">${emp.desc}</small>
        <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap">
          ${here ? '<span class="pill ok">Ton employeur</span>' : ''}
          ${cd > 0 ? `<span class="pill ko">Refus ${Math.ceil(cd / 3600000)} h</span>` : `<span class="pill">${count} offres</span>`}
        </div>
      </div>
    </button>`;
  }).join('');
  sheet(
    'Carte du quartier · ' + city().name,
    `${statusLine()}
     <h4 style="margin-top:14px">Les quatre tours</h4>
     <div class="towers">${towers}</div>
     <p class="muted" style="margin-top:12px">Choisis une tour : tu t’y retrouves directement sur l’esplanade. Sur place, marche jusqu’au cercle doré pour ouvrir les offres.</p>
     <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
       <button class="ghost" id="epBackPlaza">← Retour à l’esplanade</button>
       <button class="ghost" id="epCareerBtn">Ma carrière</button>
       <button class="ghost" id="epTrainBtn">Formations</button>
       <button class="ghost" id="epCardBtn">Mes cartes</button>
     </div>`
  );
  all('[data-emp]').forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.emp;
      closeSheet();
      if (!teleportTo(id)) openEmployer(id);
    };
  });
  const bp = q('#epBackPlaza');
  if (bp)
    bp.onclick = () => {
      closeSheet();
      openDistrict();
    };
  const cb = q('#epCareerBtn');
  if (cb) cb.onclick = openCareer;
  const tb = q('#epTrainBtn');
  if (tb) tb.onclick = openTrainings;
  const kb = q('#epCardBtn');
  if (kb) kb.onclick = openCards;
}

/* ---------- 3. une tour : offres et stage ---------- */
export function openEmployer(empId) {
  const emp = employerOf(empId);
  const c = career();
  const here = c && c.employer === empId;
  const cd = cooldownLeft(empId);
  const list = (offers().find((g) => g.emp.id === empId) || { list: [] }).list;
  const rows = list
    .map((o) => {
      const e = eligible(o);
      const req = [
        o.req.lv ? `niv. ${o.req.lv}` : '',
        o.req.reliability ? `fiabilité ${o.req.reliability}` : '',
        o.req.training ? trainingOf(o.req.training).name : '',
      ]
        .filter(Boolean)
        .join(' · ');
      return `<div class="row">
        <div class="who">
          <b>${o.poste}</b>
          <small>Étage ${o.floor} · ${o.salary} crédits/jour${req ? ' · ' + req : ''}</small>
        </div>
        <span class="pill ${e.ok ? 'ok' : 'ko'}">${e.ok ? 'Ouvert' : e.why}</span>
        <button class="go" data-apply="${o.id}" ${e.ok && !here ? '' : 'disabled'}>${o.kind === 'stage' ? 'Stage' : 'Postuler'}</button>
      </div>`;
    })
    .join('');
  sheet(
    emp.name,
    `<div class="row" style="border:0;background:transparent;padding:0 0 8px">
       <div class="who"><b>${emp.kind}</b><small>« ${emp.motto} »</small></div>
       <span class="pill">${reliability()} fiabilité</span>
     </div>
     ${cd > 0 ? `<div class="q">Cet employeur refuse toute candidature pendant encore ${Math.ceil(cd / 3600000)} h.</div>` : ''}
     ${here ? `<div class="q"><b>${c.poste}</b> · étage ${c.floor} · ${c.salary} crédits/jour<br><span class="muted">Depuis le ${new Date(c.since).toLocaleDateString('fr-FR')}</span>
       <button class="go" id="epEnterOffice" style="width:100%;margin-top:10px">Entrer dans le bâtiment</button>
       <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
         <button class="ghost" id="epQuit">Démissionner</button>
         ${c.stage ? `<span class="pill">Stage ${c.stage.missions || 0}/2 missions 3★</span>` : ''}
         ${c.stage && c.stage.done ? '<button class="go" id="epDirect">Embauche directe</button>' : ''}
       </div></div>` : ''}
     <h4>Offres publiées</h4>${rows}
     <button class="ghost" id="epBack" style="margin-top:6px">← Quartier</button>`
  );
  all('[data-apply]').forEach((b) => {
    b.onclick = () => {
      const o = offerById(b.dataset.apply);
      if (o) startInterview(o);
    };
  });
  const back = q('#epBack');
  if (back) back.onclick = openDistrict;
  const direct = q('#epDirect');
  if (direct)
    direct.onclick = () => {
      const job = offers()
        .find((g) => g.emp.id === empId)
        .list.find((o) => o.kind === 'job');
      if (job) {
        hire({ ...job, kind: 'job' });
        toast('Embauche directe : stage validé, sans entretien');
        openEmployer(empId);
      }
    };
  const eb = q('#epEnterOffice');
  if (eb) eb.onclick = () => enterBuilding(c.floor);
  const qb = q('#epQuit');
  if (qb)
    qb.onclick = () => {
      const gap = level() - (c.lastLevelAtHire || 1);
      quit(gap < 5 ? 'départ rapide' : 'nouveau défi');
      toast(gap < 5 ? 'Démission : ta fiabilité baisse (départ < 5 niveaux)' : 'Démission enregistrée');
      openDistrict();
    };
}

/* ---------- 5. profil de carrière ---------- */
export function openCareer() {
  const c = career();
  const rel = reliability();
  const r = c.rel;
  const emp = employer();
  const promos = promoPending();
  const certs = c.trainings.length
    ? c.trainings.map((id) => `<span class="pill">${trainingOf(id).name}</span>`).join(' ')
    : '<span class="muted">Aucune formation validée</span>';
  sheet(
    'Ma carrière',
    `${statusLine()}
     <h4 style="margin-top:14px">Indice de fiabilité</h4>
     <div style="display:flex;align-items:center;gap:14px">
       <div class="big">${rel}</div>
       <div class="bars" style="flex:1">
         <div class="bar">Intégrité<i><b style="width:${r.integrity}%"></b></i>${r.integrity}</div>
         <div class="bar">Stabilité<i><b style="width:${r.stability}%"></b></i>${r.stability}</div>
         <div class="bar">Performance<i><b style="width:${r.performance}%"></b></i>${r.performance}</div>
         <div class="bar">Réseau<i><b style="width:${r.network}%"></b></i>${r.network}</div>
       </div>
     </div>
     ${reputationMarkup()}
     <h4 style="margin-top:14px">Poste</h4>
     ${emp ? `<div class="q"><b>${c.poste}</b> · ${emp.name}<br><span class="muted">Étage ${c.floor} · ${c.salary} crédits/jour · fautes : ${c.faults || 0}/3</span>
       ${promos ? `<div class="why">Évaluation de performance disponible au palier ${promos}.</div><button class="go" id="epEval" style="margin-top:8px">Passer l’évaluation</button>` : ''}
     </div>` : '<div class="q muted">Candidat sans employeur. Consulte les offres du quartier.</div>'}
     <h4 style="margin-top:14px">Certificats</h4><div style="display:flex;gap:6px;flex-wrap:wrap">${certs}</div>
     <h4 style="margin-top:14px">Historique</h4>
     <div class="muted">${
       c.history.length
         ? c.history
             .slice(-6)
             .reverse()
             .map((h) => `${new Date(h.t).toLocaleDateString('fr-FR')} · ${h.a}${h.emp ? ' · ' + employerOf(h.emp).name : ''}`)
             .join('<br>')
         : 'Rien pour l’instant'
     }</div>
     <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="ghost" id="epJobs">Offres d’emploi</button>
        <button class="go" id="epStartup">Entreprendre</button>
        <button class="ghost" id="epTrain">Formations</button>
        <button class="ghost" id="epCards">Cartes</button>
      </div>`
     );
     const jb = q('#epJobs');
     if (jb) jb.onclick = openJobBoard;
     const sb = q('#epStartup');
     if (sb) sb.onclick = openStartup;
  const tb = q('#epTrain');
  if (tb) tb.onclick = openTrainings;
  const kb = q('#epCards');
  if (kb) kb.onclick = openCards;
  const eb = q('#epEval');
  if (eb)
    eb.onclick = () => {
      import('./interview.js').then((m) => m.startEvaluation(promos));
    };
}

/* ---------- 7. formations ---------- */
export function openTrainings() {
  const s = S();
  const c = career();
  const cr = Math.round((s && s.cr) || 0);
  const rows = TRAININGS.map((t) => {
    const own = hasTraining(t.id);
    return `<div class="row">
      <div class="who"><b>${t.name}</b><small>${own ? 'Certifié · niveau ' + trainingLevel(t.id) : t.cost + ' crédits · quiz de validation'}</small></div>
      ${own ? '<span class="pill ok">Certificat</span>' : `<button class="go" data-buy="${t.id}">${t.cost} cr</button>`}
    </div>`;
  }).join('');
  sheet('Formations', `<div class="row" style="border:0;background:transparent;padding:0 0 8px"><div class="who"><b>${cr} crédits</b><small>Un certificat ouvre une « option éclairée » dans les missions.</small></div></div>${rows}<button class="ghost" id="epBack2">← Carrière</button>`);
  all('[data-buy]').forEach((b) => {
    b.onclick = () => openQuiz(b.dataset.buy);
  });
  const back = q('#epBack2');
  if (back) back.onclick = openCareer;
}

export function openQuiz(id) {
  const t = trainingOf(id);
  if (!t) return;
  const qz = t.q[0];
  sheet(
    'Quiz · ' + t.name,
    `<div class="q"><b>${qz[0]}</b>
      ${qz[1].map((opt, i) => `<button class="opt" data-a="${i}">${opt}</button>`).join('')}
     </div>
     <div id="epQuizOut" class="why"></div>
     <button class="ghost" id="epQuizBack" style="margin-top:8px">Annuler</button>`
  );
  let paid = false;
  all('[data-a]').forEach((b) => {
    b.onclick = () => {
      if (paid) return;
      paid = true;
      const ok = Number(b.dataset.a) === qz[1];
      const res = buyTraining(id);
      const out = q('#epQuizOut');
      if (!ok) {
        if (res.ok) {
          // Remboursé : le quiz doit être réussi.
          const s = S();
          if (s) s.cr += t.cost;
          save();
        }
        if (out) out.textContent = 'Réponse incorrecte. Formation non validée, crédits rendus.';
        return;
      }
      if (!res.ok) {
        if (out) out.textContent = res.why;
        return;
      }
      certify(id);
      card('formation', `Certification « ${t.name} »`);
      if (out) out.innerHTML = `<b>Certificat obtenu : ${t.name}</b><br>Grâce à ta formation, une option éclairée peut apparaître en mission.`;
    };
  });
  const back = q('#epQuizBack');
  if (back) back.onclick = openTrainings;
}

/* ---------- 10. cartes ---------- */
export function openCards() {
  const c = career();
  const items = c.cards.length
    ? c.cards
        .map(
          (x) => `<div class="card"><div class="k">${x.type}</div><div class="t">${x.text}</div><div class="s">${new Date(x.t).toLocaleDateString('fr-FR')} · EpikurIA</div></div>`
        )
        .join('')
    : '<div class="q muted">Aucune carte pour l’instant. Une embauche, une promotion, une formation validée ou un licenciement surmonté en génèrent une.</div>';
  sheet('Mes cartes', `${items}<button class="ghost" id="epBack3">← Carrière</button>`);
  const back = q('#epBack3');
  if (back) back.onclick = openCareer;
}

export { closeSheet };