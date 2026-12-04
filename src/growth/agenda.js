import { S, save, city } from '../career/state.js';
import { g, setG } from './store.js';
import { sheet, toast } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { dayKey, weekKey, weekNumber, nextWeekday, fmtLeft, isNight } from './clock.js';
import { mark } from './workday.js';
import { restoreEnergy } from './energy.js';

// Agenda des événements en direct : chaque samedi la Coupe d'Afrique des appels
// d'offres, chaque mois un temps fort du calendrier réel, chaque lundi une
// mission d'actualité tirée d'un grand sujet économique africain.
const CALENDAR = [
  { md: '05-25', name: 'Journée de l’Afrique', text: 'Les cinquante-quatre se retrouvent autour d’un agenda commun.', q: 'Quel chantier financer en priorité cette année ?', o: [['Le corridor énergétique régional', 180], ['La formation des jeunes diplômés', 140], ['La numérisation des douanes', 160]] },
  { md: '09-01', name: 'Rentrée des affaires', text: 'Les budgets se votent, les équipes se recomposent.', q: 'Ton premier chantier de la rentrée ?', o: [['Sécuriser la trésorerie', 150], ['Recruter deux talents clés', 170], ['Lancer un nouveau marché', 130]] },
  { md: '03-08', name: 'Journée des droits des femmes', text: 'Les entreprises publient leurs engagements de parité.', q: 'Quelle mesure prends-tu ?', o: [['Un objectif de parité dans chaque comité', 180], ['Un programme de mentorat', 160], ['Une communication interne', 90]] },
  { md: '11-20', name: 'Journée de l’industrialisation africaine', text: 'Transformer sur place devient l’enjeu de la décennie.', q: 'Où mettre l’effort ?', o: [['Une usine de transformation locale', 190], ['Un centre de logistique', 150], ['Un incubateur industriel', 140]] },
];

const TOPICS = [
  { t: 'Le corridor de Lobito accélère', s: 'Le fret vers l’Atlantique double. Ton employeur veut y placer deux clients.', q: 'Ta recommandation ?', o: [['Un contrat de logistique à long terme', 200], ['Une étude de marché prudente', 120], ['Attendre la prochaine saison', 60]] },
  { t: 'La ZLECAf entre en phase opérationnelle', s: 'Les droits de douane baissent sur 90 % des lignes tarifaires.', q: 'Comment en profiter ?', o: [['Ouvrir une offre panafricaine', 210], ['Renégocier tes fournisseurs', 150], ['Ne rien changer', 50]] },
  { t: 'L’IA coûte moins cher que prévu', s: 'Les modèles ouverts divisent les coûts par trois ce trimestre.', q: 'Quel usage lancer ?', o: [['Un service client augmenté', 180], ['Un pilote de conformité', 170], ['Une campagne de communication', 80]] },
  { t: 'Sécheresse et sécurité alimentaire', s: 'Trois pays activent leurs réserves stratégiques.', q: 'Quelle réponse professionnelle ?', o: [['Sécuriser une chaîne d’approvisionnement', 190], ['Financer une irrigation locale', 200], ['Augmenter les prix', 60]] },
  { t: 'La dette des États se renégocie', s: 'Les taux obligataires bougent sur tout le continent.', q: 'Ton avis au comité ?', o: [['Refinancer les projets à échéance', 180], ['Geler les investissements', 120], ['Emprunter pour croître', 100]] },
];

function todayMd() {
  const d = new Date();
  return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function nextCalendar() {
  const md = todayMd();
  const list = CALENDAR.slice().sort((a, b) => (a.md < b.md ? -1 : 1));
  const upcoming = list.find((c) => c.md >= md) || list[0];
  const today = list.find((c) => c.md === md);
  const d = new Date();
  const target = new Date(d.getFullYear(), Number(upcoming.md.slice(0, 2)) - 1, Number(upcoming.md.slice(3)));
  if (target < d) target.setFullYear(d.getFullYear() + 1);
  return { upcoming, today, when: target };
}

function reward(cr, xp) {
  const s = S();
  if (!s) return;
  s.cr = Math.round((s.cr || 0) + cr);
  s.pts = Math.round((s.pts || 0) + (xp || 0));
  save();
}

function openCup() {
  const week = weekKey();
  const st = g().cup || {};
  const rivalCity = ['Abidjan', 'Dakar', 'Nairobi', 'Casablanca', 'Johannesburg'][weekNumber() % 5];
  const QUESTIONS = [
    { q: 'Le client exige une remise de 20 % sur un contrat de trois ans.', o: [['Proposer un palier de volume', 80], ['Accorder la remise', 40], ['Réduire le périmètre', 70]] },
    { q: 'Ta proposition est la meilleure mais deux fois plus chère.', o: [['Chiffrer le retour sur investissement', 90], ['Aligner le prix', 45], ['Retirer la garantie', 30]] },
    { q: 'Le jury demande une preuve en une phrase.', o: [['Un résultat mesuré chez un client comparable', 90], ['Une promesse de qualité', 40], ['Une référence de taille', 60]] },
  ];
  let step = 0;
  let score = 0;
  const draw = () => {
    bind('cupPick', (i) => {
      const o = QUESTIONS[step].o[Number(i)];
      score += o[1];
      step += 1;
      if (step < QUESTIONS.length) draw();
      else done();
    });
    sheet(
      `Coupe d’Afrique · contre ${rivalCity}`,
      `<div class="card"><b>Manche ${step + 1} sur ${QUESTIONS.length}</b><div class="muted">Chaque samedi, les villes s’affrontent sur les appels d’offres. Score de la semaine : ${fmt(st.score || 0)}.</div></div>
      <div class="card"><b>${esc(QUESTIONS[step].q)}</b></div>
      ${QUESTIONS[step].o.map((o, i) => `<div class="card" style="cursor:pointer" onclick="__epAct.cupPick(${i})"><b>${esc(o[0])}</b></div>`).join('')}`
    );
  };
  const done = () => {
    const cr = 200 + score * 3;
    reward(cr, 60);
    setG({ cup: { week, score: Math.max(Number(st.score) || 0, score) } });
    mark('mission');
    sheet(
      'Coupe d’Afrique · résultat',
      `<div class="card"><b>${score} points face à ${esc(rivalCity)}</b>
        <div class="muted">${score >= 220 ? 'La ville remporte la manche haut la main.' : score >= 150 ? 'Victoire courte, la ville garde l’avantage.' : 'Défaite : la ville reviendra samedi prochain.'}</div>
        <div class="big" style="margin-top:8px">+${fmt(cr)} crédits</div></div>`
    );
  };
  draw();
}

function openNews() {
  const day = dayKey();
  const st = g().news || {};
  if (st.day === day) {
    toast('Mission d’actualité déjà traitée aujourd’hui');
    return;
  }
  const topic = TOPICS[weekNumber() % TOPICS.length];
  bind('nwPick', (i) => {
    const o = topic.o[Number(i)];
    reward(o[1], 50);
    setG({ news: { day, week: weekKey() } });
    mark('mission');
    toast(`Dossier d’actualité traité · +${fmt(o[1])} crédits`);
    if (typeof window.hideSheet === 'function') window.hideSheet();
  });
  sheet(
    'Mission d’actualité',
    `<div class="card"><div class="muted">Semaine ${weekKey().slice(6)} · sujet économique africain</div><b>${esc(topic.t)}</b><div class="muted" style="margin-top:6px">${esc(topic.s)}</div></div>
    <div class="card"><b>${esc(topic.q)}</b></div>
    ${topic.o.map((o, i) => `<div class="card" style="cursor:pointer" onclick="__epAct.nwPick(${i})"><b>${esc(o[0])}</b><div class="muted">+${fmt(o[1])} crédits</div></div>`).join('')}`
  );
}

function openMonthly() {
  const { today } = nextCalendar();
  const ev = today || CALENDAR[0];
  bind('moPick', (i) => {
    const o = ev.o[Number(i)];
    reward(o[1], 40);
    restoreEnergy(20);
    toast(`${ev.name} · +${fmt(o[1])} crédits`);
    if (typeof window.hideSheet === 'function') window.hideSheet();
  });
  sheet(
    ev.name,
    `<div class="card"><b>${esc(ev.name)}</b><div class="muted">${esc(ev.text)}</div></div>
    <div class="card"><b>${esc(ev.q)}</b></div>
    ${ev.o.map((o, i) => `<div class="card" style="cursor:pointer" onclick="__epAct.moPick(${i})"><b>${esc(o[0])}</b><div class="muted">+${fmt(o[1])} crédits</div></div>`).join('')}`
  );
}

export function openAgenda() {
  bind('agCup', () => openCup());
  bind('agNews', () => openNews());
  bind('agMonth', () => openMonthly());
  const sat = nextWeekday(6);
  const cup = g().cup || {};
  const { upcoming, when } = nextCalendar();
  const news = g().news || {};
  const isSat = new Date().getDay() === 6;
  const isMon = new Date().getDay() === 1;
  const newsDone = news.day === dayKey();
  sheet(
    'Agenda',
    `<div class="card"><div class="muted">Prochain rendez-vous dans ${fmtLeft(when - Date.now())}</div><b>${esc(upcoming.name)}</b>
      <div class="muted">Temps fort du calendrier réel.</div>
      <div class="btnrow"><button class="ghost" onclick="__epAct.agMonth()">Ouvrir</button></div></div>
    <div class="card"><b>Coupe d’Afrique des appels d’offres</b>
      <div class="muted">Chaque samedi, ta ville affronte une autre capitale. ${isSat ? 'La manche est ouverte.' : `Prochaine manche dans ${fmtLeft(sat - Date.now())}.`}</div>
      <div class="muted">Score de la semaine : ${fmt(cup.score || 0)}${cup.week === weekKey() ? '' : ' (nouvelle semaine)'}</div>
      <div class="btnrow"><button class="${isSat ? 'go' : 'ghost'}" onclick="__epAct.agCup()">Entrer dans la manche</button></div></div>
    <div class="card"><b>Mission d’actualité</b>
      <div class="muted">Chaque lundi, un grand sujet économique africain, traité en trois décisions. ${newsDone ? 'Sujet de la semaine traité.' : isMon ? 'Sujet du jour disponible.' : 'Disponible dès lundi.'}</div>
      <div class="btnrow"><button class="${newsDone ? 'ghost' : 'go'}" onclick="__epAct.agNews()" ${newsDone ? 'disabled' : ''}>${newsDone ? 'Déjà traité' : 'Traiter le sujet'}</button></div></div>
    <div class="muted">${isNight() ? 'Les rappels restent silencieux cette nuit.' : 'Rappels limités à deux par jour.'}</div>`
  );
}

export function cupScore() {
  const c = g().cup || {};
  return c.week === weekKey() ? Number(c.score) || 0 : 0;
}

export function nextEvent() {
  const sat = nextWeekday(6);
  return { name: 'Coupe d’Afrique des appels d’offres', at: sat, city: city().name };
}