import { sectorOf } from './startup/data.js';
import { city } from './state.js';

// Réponses proposées par le jeu : le joueur choisit, il n'écrit plus.
// Chaque écran (entretien, pitch, candidature) reçoit trois propositions
// mélangées : une solide, une correcte, une qui ne convainc personne.

const STYLE_ID = 'epSugStyles';

export function installSuggestionStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
.epSug{display:block;width:100%;text-align:left;margin-top:8px;padding:11px 13px;border-radius:12px;cursor:pointer;
  border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#f4efe4;font-family:inherit;
  font-size:13.5px;line-height:1.45}
.epSug:hover{border-color:rgba(233,195,122,.55);background:rgba(233,195,122,.1)}
.epSug.top{border-color:rgba(120,200,150,.6);background:rgba(120,200,150,.14)}
.epSug.ok{border-color:rgba(233,195,122,.55);background:rgba(233,195,122,.12)}
.epSug.bad{border-color:rgba(217,115,107,.6);background:rgba(217,115,107,.14)}
.epSug[disabled]{opacity:.6;cursor:default}
.epSugNote{margin-top:8px;font-size:12.5px;color:#a89ab8;line-height:1.5}
`;
  document.head.appendChild(s);
}

const esc = (v) =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const seed = (v) => {
  const s = String(v || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

// Ordre stable mais différent d'une question à l'autre : la bonne réponse ne
// tombe pas toujours en premier.
const rotated = (list, key) => {
  const k = seed(key) % list.length;
  return list.slice(k).concat(list.slice(0, k));
};

export function suggestionButtons(items) {
  return items.map((o, i) => `<button type="button" class="epSug" data-sug="${i}">${esc(o.t)}</button>`).join('');
}

/* ---------- entretien d'embauche : question ouverte ---------- */
const OPEN = [
  {
    t: 'J’ai repris un dossier bloqué depuis un mois : j’ai réuni l’équipe, découpé le travail en trois étapes et livré en deux semaines. Le client a renouvelé son contrat et la méthode sert encore aujourd’hui.',
    s: 'top',
    score: 3,
    note: 'Réponse solide : situation, décision et conséquence mesurable.',
  },
  {
    t: 'J’ai organisé le travail de l’équipe pour tenir un délai serré. On a livré à temps, le client est resté et personne n’a eu à refaire le travail.',
    s: 'ok',
    score: 2,
    note: 'Bonne réponse : une situation et un résultat apparaissent.',
  },
  {
    t: 'Je fais mon travail sérieusement chaque jour et je suis toujours à l’heure. Je n’ai pas de décision précise en tête.',
    s: 'bad',
    score: 0,
    note: 'Réponse trop courte : le recruteur n’a rien à se mettre sous la dent.',
  },
];

/* ---------- entretien d'embauche : question ouverte ---------- */
export function interviewAnswers(question) {
  return rotated(OPEN, question || '');
}

/* ---------- levée de fonds : questions des investisseurs ---------- */
function pitchBank(company) {
  const name = (company && company.name) || 'Notre entreprise';
  const sec = sectorOf(company && company.sector).name.toLowerCase();
  const town = city().name;
  return {
    p1: [
      { t: `Les petites entreprises de ${town} perdent des heures chaque semaine sur ${sec} : ${name} leur vend un service simple, facturé au mois, et nos douze premiers clients paient déjà.`, s: 'top' },
      { t: `Nous aidons les entreprises de ${town} à travailler plus vite sur ${sec}, avec une offre plus simple que ce qui existe aujourd’hui.`, s: 'ok' },
      { t: 'Le marché est énorme : tout le monde a besoin de notre produit, il suffit de se faire connaître.', s: 'bad' },
    ],
    p2: [
      { t: 'Acquérir un client nous coûte 40 000 crédits et il en rapporte 180 000 sur douze mois : l’acquisition est remboursée en quatre mois.', s: 'top' },
      { t: 'Le coût d’acquisition reste raisonnable, et un client reste en moyenne un an chez nous.', s: 'ok' },
      { t: 'On n’a pas encore mesuré, mais le bouche-à-oreille fonctionne très bien.', s: 'bad' },
    ],
    p3: [
      { t: `Trois personnes, dix ans d’expérience cumulée dans ${sec} : nous avons livré ensemble chez deux concurrents avant de nous lancer.`, s: 'top' },
      { t: 'Nous formons une petite équipe complémentaire, très motivée, et nous apprenons vite.', s: 'ok' },
      { t: 'Je suis seul pour l’instant, mais je compte recruter des gens brillants dès la levée.', s: 'bad' },
    ],
    p4: [
      { t: 'Un opérateur télécom peut intégrer la même brique : nous gardons deux ans d’avance grâce à nos données clients et à nos contrats annuels.', s: 'top' },
      { t: 'Un concurrent peut copier l’offre, mais notre base clients et notre service nous protègent un peu.', s: 'ok' },
      { t: 'Il n’y a pas vraiment de risque : notre produit est meilleur que celui des autres.', s: 'bad' },
    ],
    p5: [
      { t: 'Deux tiers en acquisition ciblée, un tiers en recrutement : deux commerciaux et un développeur, pour doubler le revenu en neuf mois.', s: 'top' },
      { t: 'Nous investirons dans l’équipe et dans la visibilité pour accélérer la croissance.', s: 'ok' },
      { t: 'On va surtout améliorer le produit et voir venir, sans objectif chiffré.', s: 'bad' },
    ],
  };
}

export function pitchAnswers(company, item) {
  const bank = pitchBank(company);
  const list = bank[(item && item.id) || ''] || bank.p1;
  return rotated(list, (item && item.q) || '');
}

/* ---------- entretien chez une entreprise de joueur ---------- */
function jobBank(job) {
  const town = city().name;
  const post = (job && job.title) || 'ce poste';
  return {
    q1: [
      { t: 'J’ai arrêté un projet qui coûtait cher et ne marchait pas : j’ai prévenu le client le jour même et proposé une alternative. On a gardé le contrat, et j’ai appris à décider vite.', s: 'top' },
      { t: 'J’ai dû choisir entre deux clients sur le même créneau : j’ai expliqué la situation et proposé un planning aux deux.', s: 'ok' },
      { t: 'Je ne vois pas de décision vraiment difficile, je fais ce qu’on me demande.', s: 'bad' },
    ],
    q2: [
      { t: 'Je liste tout, je trie par impact client et je bloque deux heures sans réunion le matin. Le reste attend ou se délègue, et je préviens par écrit.', s: 'top' },
      { t: 'Je fais une liste par ordre d’urgence et je traite les demandes clients en premier.', s: 'ok' },
      { t: 'Je traite ce qui arrive et je reste plus tard quand il le faut.', s: 'bad' },
    ],
    q3: [
      { t: 'J’appelle le client, je comprends la cause, puis je propose un échéancier écrit en trois fois. Si ça bloque, je remonte au responsable et je suspends les livraisons non payées.', s: 'top' },
      { t: 'Je relance le client par téléphone et je propose un paiement en plusieurs fois.', s: 'ok' },
      { t: 'J’attends un peu : ce genre de situation finit toujours par se régler.', s: 'bad' },
    ],
    q4: [
      { t: 'La négociation commerciale : je suis déjà une formation courte et je m’entraîne sur les dossiers de l’équipe.', s: 'top' },
      { t: 'Je veux progresser sur les outils de suivi et sur la gestion de mon temps.', s: 'ok' },
      { t: 'Je ne sais pas encore, je m’adapte à ce qu’on me demande.', s: 'bad' },
    ],
    q5: [
      { t: 'Je ne corrige pas devant le client : je recadre la réponse en douceur, puis je reprends le collègue en privé, avec les faits.', s: 'top' },
      { t: 'J’attends la fin de la réunion et je lui en parle après, calmement.', s: 'ok' },
      { t: 'Je le corrige tout de suite devant le client, pour éviter que le problème grossisse.', s: 'bad' },
    ],
    q6: [
      { t: 'On m’a demandé de signer une facture sans bon de commande : j’ai refusé, expliqué le risque et proposé de régulariser. La direction m’a donné raison.', s: 'top' },
      { t: 'J’ai refusé de valider un dossier incomplet et je l’ai renvoyé à l’équipe pour le compléter.', s: 'ok' },
      { t: 'Je ne me souviens pas d’une situation comme celle-là.', s: 'bad' },
    ],
    q7: [
      { t: 'Je regarde trois chiffres : les délais tenus, la satisfaction client et le nombre de dossiers repris. Je les relève chaque semaine.', s: 'top' },
      { t: 'Je compare ce que j’avais prévu avec ce que j’ai livré en fin de semaine.', s: 'ok' },
      { t: 'Je fais au mieux, c’est difficile à mesurer.', s: 'bad' },
    ],
    q8: [
      { t: `Parce que votre activité correspond à ce que je sais faire, et que le poste de ${post} demande exactement ce niveau de rigueur et de contact client.`, s: 'top' },
      { t: `Votre entreprise grandit à ${town} et je veux participer à cette étape.`, s: 'ok' },
      { t: 'Parce que je cherche un travail et que votre offre me convient.', s: 'bad' },
    ],
  };
}

export function jobAnswers(job, item) {
  const bank = jobBank(job);
  const list = bank[(item && item.id) || ''] || bank.q1;
  return rotated(list, (item && item.q) || '');
}