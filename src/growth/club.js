import { g, setG } from './store.js';
import { sheet, toast } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { S, save } from '../career/state.js';
import { dayKey } from './clock.js';
import { canSpend, noteSpend } from './adult.js';

// Club Epicuria : abonnement mensuel payé en crédits. Il donne du confort et
// des objets exclusifs, jamais de l'XP, des promotions ni des certificats.
const PRICE = 5000;
const DAYS = 30;

const MISSIONS = [
  {
    t: 'Le comité des membres',
    s: 'Trois membres du Club te demandent d’arbitrer un budget de transformation.',
    o: [['Financer le pilote le plus mesurable', 220, 'Tu choisis la preuve avant l’ampleur.'], ['Partager le budget en trois', 140, 'Personne n’est lésé, mais rien n’avance vite.'], ['Reporter pour financer plus grand', 90, 'La prudence coûte un trimestre.']],
  },
  {
    t: 'La table ronde du salon',
    s: 'Un investisseur veut rencontrer trois fondateurs africains ce soir.',
    o: [['Présenter deux fondateurs et toi', 240, 'Le réseau se construit en petit comité.'], ['Inviter tout le Club', 150, 'Belle énergie, peu de temps de parole.'], ['Décliner et envoyer un dossier', 100, 'Le dossier convainc, la relation attend.']],
  },
  {
    t: 'La recrue du mois',
    s: 'Une jeune diplômée hésite entre ton équipe et un cabinet international.',
    o: [['Lui proposer un vrai mandat', 230, 'La responsabilité attire plus que le titre.'], ['Aligner le salaire', 160, 'Efficace à court terme.'], ['Lui promettre une promotion', 80, 'Une promesse non datée se retourne.']],
  },
];

export function isClub() {
  const c = g().club || {};
  return Number(c.until) > Date.now();
}

export function clubUntil() {
  const c = g().club || {};
  return Number(c.until) || 0;
}

export function openClub() {
  bind('clJoin', () => {
    const s = S();
    if (!s) return;
    if (isClub()) {
      toast('Ton abonnement Club est actif');
      return;
    }
    if (!canSpend(PRICE)) {
      toast('Plafond de dépenses mensuel atteint');
      return;
    }
    if ((s.cr || 0) < PRICE) {
      toast(`${fmt(PRICE)} crédits nécessaires`);
      return;
    }
    s.cr -= PRICE;
    save();
    noteSpend(PRICE);
    setG({ club: { until: Date.now() + DAYS * 86400000, since: Date.now() } });
    unlockCosmetics();
    toast('Club Epicuria : bienvenue');
    openClub();
  });
  bind('clMission', () => openClubMission());
  bind('clSalon', () => openSalon());
  const active = isClub();
  const left = Math.max(0, Math.ceil((clubUntil() - Date.now()) / 86400000));
  sheet(
    'Club Epicuria',
    `<div class="card"><b>${active ? `Membre · ${left} jour${left > 1 ? 's' : ''} restant${left > 1 ? 's' : ''}` : 'Abonnement mensuel'}</b>
      <div class="muted">${active ? 'Tes avantages sont actifs.' : `${fmt(PRICE)} crédits pour 30 jours.`}</div>
      <div class="btnrow">${active ? '<button class="ghost" onclick="__epAct.clSalon()">Entrer dans le salon</button>' : '<button class="go" onclick="__epAct.clJoin()">Rejoindre le Club</button>'}</div></div>
    <h4>Avantages</h4>
    <div class="card"><b>Mission sur mesure quotidienne</b><div class="muted">Un cas écrit pour ton niveau, une fois par jour.</div>
      <div class="btnrow"><button class="ghost" onclick="__epAct.clMission()" ${active ? '' : 'disabled'}>Ouvrir la mission du jour</button></div></div>
    <div class="card"><b>Revenus d’absence doublés</b><div class="muted">Appartements, filiales et entreprise produisent deux fois plus pendant tes absences.</div></div>
    <div class="card"><b>Salon du Club</b><div class="muted">Un espace réservé aux membres, avec les tenues et le mobilier exclusifs.</div></div>
    <div class="card"><b>Ce que le Club n’achète jamais</b><div class="muted">L’XP, les promotions et les certificats restent gagnés uniquement par le travail. Aucun tirage au sort payant n’existe.</div></div>`
  );
}

function openClubMission() {
  if (!isClub()) {
    toast('Réservé aux membres du Club');
    return;
  }
  const st = g().clubMission || {};
  if (st.day === dayKey()) {
    toast('Mission du Club déjà jouée aujourd’hui');
    return;
  }
  const m = MISSIONS[Math.floor(Math.random() * MISSIONS.length)];
  bind('clPick', (i) => {
    const opt = m.o[Number(i)];
    if (!opt) return;
    const s = S();
    if (s) {
      s.cr = Math.round((s.cr || 0) + opt[1]);
      save();
    }
    setG({ clubMission: { day: dayKey() } });
    toast(`${opt[2]} +${fmt(opt[1])} crédits`);
    if (typeof window.hideSheet === 'function') window.hideSheet();
  });
  sheet(
    'Mission du Club',
    `<div class="card"><b>${esc(m.t)}</b><div class="muted">${esc(m.s)}</div></div>
    ${m.o.map((o, i) => `<div class="card" style="cursor:pointer" onclick="__epAct.clPick(${i})"><b>${esc(o[0])}</b><div class="muted">+${fmt(o[1])} crédits</div></div>`).join('')}`
  );
}

function openSalon() {
  if (!isClub()) {
    toast('Réservé aux membres du Club');
    return;
  }
  const gifts = (g().clubGifts || []).map((x) => `<div class="card"><b>${esc(x)}</b><div class="muted">Débloqué avec ton abonnement.</div></div>`).join('');
  sheet(
    'Salon du Club',
    `<div class="card"><b>Le salon des membres</b><div class="muted">Un étage calme, réservé aux abonnés, où se croisent les fondateurs des quatre tours.</div></div>
    <h4>Objets exclusifs</h4>${gifts || '<div class="muted">Aucun objet pour le moment.</div>'}
    <div class="muted">Les tenues exclusives s’équipent depuis la garde-robe.</div>`
  );
}

function unlockCosmetics() {
  const gifts = ['Tenue « Soirée du Club »', 'Fauteuil cuir du salon', 'Badge doré du Club'];
  setG({ clubGifts: gifts });
  try {
    const pal = window.HXLOOK && window.HXLOOK.OUTFITS;
    if (Array.isArray(pal)) {
      ['#1f2a44', '#c9a24a'].forEach((c) => {
        if (pal.indexOf(c) < 0) pal.push(c);
      });
    }
  } catch (e) {}
}

export function clubTag() {
  return isClub() ? '★' : '';
}