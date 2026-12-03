// Données du parcours de carrière : villes, filières, employeurs, formations, entretiens.
export const CITIES = [
  { id: 'kinshasa', name: 'Kinshasa', pays: 'COD', river: 'Fleuve Congo' },
  { id: 'abidjan', name: 'Abidjan', pays: 'CIV', river: 'Lagune Ébrié' },
  { id: 'dakar', name: 'Dakar', pays: 'SEN', river: 'Atlantique' },
  { id: 'nairobi', name: 'Nairobi', pays: 'KEN', river: 'Nairobi River' },
  { id: 'johannesburg', name: 'Johannesburg', pays: 'ZAF', river: 'Vaal' },
  { id: 'casablanca', name: 'Casablanca', pays: 'MAR', river: 'Atlantique' },
];

export const TRACKS = [
  { id: 'finance', name: 'Finance et banque', comp: 'finance', training: 'analyse-financiere', desc: 'Analyse, crédit, investissement', descEn: 'Analysis, credit, investment' },
  { id: 'tech', name: 'Tech, data et IA', comp: 'tech', training: 'ia-generative', desc: 'Produits numériques, données, IA', descEn: 'Digital products, data, AI' },
  { id: 'droit', name: 'Droit et conformité', comp: 'conformite', training: 'droit-affaires', desc: 'Contrats, régulation, éthique', descEn: 'Contracts, regulation, ethics' },
  { id: 'marketing', name: 'Marketing et commercial', comp: 'commercial', training: 'negociation', desc: 'Clients, marques, ventes', descEn: 'Clients, brands, sales' },
  { id: 'ingenierie', name: 'Ingénierie et énergie', comp: 'ingenierie', training: 'gestion-projet', desc: 'Infrastructures, énergie, industrie', descEn: 'Infrastructure, energy, industry' },
  { id: 'rh', name: 'RH et management', comp: 'management', training: 'leadership', desc: 'Talents, équipes, organisation', descEn: 'Talent, teams, organisation' },
];

export const EMPLOYERS = [
  {
    id: 'cabinet-intl',
    kind: 'Cabinet international',
    name: 'Sterling & Partners',
    motto: 'Excellence, sans concession.',
    desc: 'Très sélectif, salaires élevés, dossiers internationaux.',
    palette: { wall: '#1d2534', accent: '#c9b189', floor: '#8d9299' },
    selectivity: 0.82,
    pay: 1.6,
    reliability: 66,
    floorBase: 14,
    integrity: 0.7,
  },
  {
    id: 'panafricain',
    kind: 'Cabinet panafricain',
    name: 'Baobab Advisory',
    motto: 'Les enjeux du continent, à hauteur d’homme.',
    desc: 'Missions à forts enjeux africains, terrain et institutions.',
    palette: { wall: '#3a2a1c', accent: '#e0a95a', floor: '#a9855c' },
    selectivity: 0.58,
    pay: 1.15,
    reliability: 58,
    floorBase: 7,
    integrity: 0.6,
  },
  {
    id: 'scaleup',
    kind: 'Scale-up tech africaine',
    name: 'Kora Labs',
    motto: 'Livrer vite, apprendre plus vite.',
    desc: 'Progression rapide, missions IA et produit.',
    palette: { wall: '#182a3a', accent: '#54d6c2', floor: '#5f7488' },
    selectivity: 0.46,
    pay: 1.0,
    reliability: 50,
    floorBase: 5,
    integrity: 0.45,
  },
  {
    id: 'institution',
    kind: 'Institution de développement',
    name: 'Banque du Fleuve',
    motto: 'Intégrité et service public.',
    desc: 'Banque de développement, conformité et marchés publics.',
    palette: { wall: '#22303a', accent: '#d8cfa8', floor: '#9aa6a0' },
    selectivity: 0.66,
    pay: 0.95,
    reliability: 78,
    floorBase: 4,
    integrity: 0.9,
  },
];

const POSTES = {
  finance: ['Analyste crédit junior', 'Analyste investissement', 'Contrôleur de gestion'],
  tech: ['Data analyst', 'Ingénieur IA', 'Lead data'],
  droit: ['Juriste junior', 'Chargé de conformité', 'Responsable conformité'],
  marketing: ['Chargé de clientèle', 'Responsable commercial', 'Directeur commercial'],
  ingenierie: ['Ingénieur projets', 'Chef de projet énergie', 'Directeur technique'],
  rh: ['Chargé RH', 'Responsable talent', 'DRH adjointe'],
};

export function trackOf(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}

export function employerOf(id) {
  return EMPLOYERS.find((e) => e.id === id) || EMPLOYERS[0];
}

// Trois postes + un stage par employeur, calibrés sur le niveau du joueur.
export function offersFor(emp, trackId, lv) {
  const postes = POSTES[trackId] || POSTES.finance;
  const track = trackOf(trackId);
  const jobs = postes.map((poste, i) => {
    const floor = emp.floorBase + i * 4;
    const salary = Math.round(26 * emp.pay * (1 + i * 0.45) * (1 + lv * 0.035));
    return {
      id: `${emp.id}-j${i}`,
      kind: 'job',
      emp: emp.id,
      poste,
      floor,
      salary,
      req: {
        lv: 1 + i * 8,
        training: i >= 2 ? track.training : null,
        reliability: Math.round(emp.reliability - 8 + i * 6),
      },
    };
  });
  const stage = {
    id: `${emp.id}-stage`,
    kind: 'stage',
    emp: emp.id,
    poste: `Stage · ${postes[0]}`,
    floor: Math.max(1, emp.floorBase - 3),
    salary: Math.round(jobs[0].salary * 0.5),
    req: { lv: 1, training: null, reliability: 0 },
    missions: 2,
  };
  return [stage, ...jobs];
}

export const TRAININGS = [
  { id: 'analyse-financiere', name: 'Analyse financière', cost: 180, comp: 'finance', q: [['Un ratio de liquidité générale inférieur à 1 signifie…', ['La trésorerie couvre le court terme', 'Le passif courant dépasse l’actif courant', 'La marge nette est négative', 'Le chiffre d’affaires baisse'], 1]] },
  { id: 'negociation', name: 'Négociation', cost: 160, comp: 'commercial', q: [['En négociation, la meilleure première question est…', ['Quel est votre dernier prix ?', 'Qu’est-ce qui compte le plus pour vous dans cet accord ?', 'Pouvez-vous baisser de 20 % ?', 'Signez-vous aujourd’hui ?'], 1]] },
  { id: 'gestion-projet', name: 'Gestion de projet', cost: 170, comp: 'ingenierie', q: [['Le chemin critique d’un projet est…', ['La liste des tâches les plus chères', 'La séquence de tâches qui fixe la durée totale', 'Le planning des réunions', 'Les tâches les plus risquées'], 1]] },
  { id: 'ia-generative', name: 'IA générative et éthique', cost: 220, comp: 'tech', q: [['Un modèle génératif produit une donnée client erronée. Que faire ?', ['La publier, elle est plausible', 'La vérifier et documenter sa source avant tout usage', 'La supprimer sans trace', 'Changer de modèle'], 1]] },
  { id: 'droit-affaires', name: 'Droit des affaires', cost: 200, comp: 'conformite', q: [['Une clause de non-concurrence sans contrepartie est…', ['Valable si signée', 'Potentiellement nulle', 'Obligatoire', 'Réservée aux cadres'], 1]] },
  { id: 'leadership', name: 'Leadership', cost: 190, comp: 'management', q: [['Un collaborateur en difficulté demande d’abord…', ['Un avertissement écrit', 'Un entretien pour comprendre la cause', 'Une baisse de salaire', 'Un changement d’équipe'], 1]] },
  { id: 'prise-de-parole', name: 'Prise de parole', cost: 140, comp: 'commercial', q: [['Un comité de direction retient surtout…', ['La densité des chiffres', 'Un message clair et une décision demandée', 'La durée de la présentation', 'Le nombre de slides'], 1]] },
  { id: 'entretien', name: 'Entretien d’embauche', cost: 120, comp: 'management', q: [['À la question « vos défauts ? », il faut…', ['Dire qu’on n’en a pas', 'Citer un défaut réel et le progrès engagé', 'Parler d’un ancien collègue', 'Éviter la question'], 1]] },
];

export function trainingOf(id) {
  return TRAININGS.find((t) => t.id === id) || null;
}

// Banque d'entretien : 5 questions + une question ouverte jugée par l'IA.
export function interviewFor(emp, trackId, career) {
  const track = trackOf(trackId);
  const cas = CAS[trackId] || CAS.finance;
  const eth = ETHIQUE[emp.id] || ETHIQUE['cabinet-intl'];
  const qs = [
    {
      cat: 'Motivation',
      q: `Pourquoi ${emp.name} plutôt qu’un autre employeur ?`,
      opts: [
        { t: `Parce que votre position — « ${emp.motto} » — correspond à ma façon de travailler.`, s: 'top', why: 'Le recruteur veut un candidat qui connaît l’entreprise et se projette dedans.' },
        { t: 'J’ai besoin d’un salaire, et vous recrutez.', s: 'ok', why: 'Honête mais faible : rien sur l’entreprise.' },
        { t: 'Pour avoir le nom sur mon CV, le reste m’importe peu.', s: 'bad', why: 'Le désengagement est éliminatoire.' },
        { t: 'Parce que c’est le seul endroit qui m’a répondu.', s: 'bad', why: 'La dévalorisation est éliminatoire.' },
      ],
    },
    {
      cat: 'Situation vécue',
      q: 'Raconte une situation où tu as dû tenir un délai impossible.',
      opts: [
        { t: 'J’ai réduit le périmètre avec le client, prévenu tôt et livré le cœur du besoin à temps.', s: 'top', why: 'Le recruteur cherche une méthode et une communication précoce.' },
        { t: 'J’ai fait des heures en silence et livré en retard.', s: 'ok', why: 'Effort réel, mais aucune anticipation.' },
        { t: 'J’ai livré quelque chose d’incomplet sans prévenir personne.', s: 'bad', why: 'Le manque de transparence est éliminatoire.' },
        { t: 'Ce genre de situation ne m’arrive jamais.', s: 'bad', why: 'Refuser la question est éliminatoire.' },
      ],
    },
    { cat: 'Cas pratique', ...cas },
    { cat: 'Éthique', ...eth },
    {
      cat: 'Entreprise',
      q: `Que retiens-tu de ${emp.name} et de son secteur ?`,
      opts: [
        { t: `${emp.kind} : ${emp.desc}`, s: 'top', why: 'Une réponse précise montre une réelle préparation.' },
        { t: 'C’est une entreprise connue dans le pays.', s: 'ok', why: 'Trop général pour convaincre.' },
        { t: 'Je n’ai pas eu le temps de me renseigner.', s: 'bad', why: 'L’absence de préparation est éliminatoire.' },
        { t: 'Ce que j’en pense n’a pas d’importance.', s: 'bad', why: 'La désinvolture est éliminatoire.' },
      ],
    },
    {
      cat: 'Disponibilité',
      q: 'Quand peux-tu commencer, et quelles sont tes contraintes ?',
      opts: [
        { t: 'Je suis disponible immédiatement, et je te donne mes contraintes sans détour.', s: 'top', why: 'Une disponibilité claire évite les mauvaises surprises au démarrage.' },
        { t: 'Dans un mois : je dois prévenir mon employeur actuel.', s: 'ok', why: 'Correct, mais le délai doit être tenu au mot près.' },
        { t: 'Je ne sais pas encore, on verra bien.', s: 'bad', why: 'Une date floue rend le recruteur méfiant.' },
        { t: 'Dès demain si le salaire double.', s: 'bad', why: 'Poser un chantage salarial dès l’entretien est éliminatoire.' },
      ],
    },
  ];
  if (career && career.lastEmployer) {
    qs.splice(4, 0, {
      cat: 'Départ',
      q: `Tu as quitté ${employerOf(career.lastEmployer).name}. Pourquoi ?`,
      opts: [
        { t: 'J’avais atteint mes limites là-bas, j’ai préparé ma transition et laissé mes dossiers en ordre.', s: 'top', why: 'L’honnêteté et la loyauté professionnelle sont valorisées.' },
        { t: 'Mon ancien employeur était incompétent.', s: 'bad', why: 'Accabler son ancien employeur est éliminatoire.' },
        { t: 'J’ai dit que j’étais parti pour un projet personnel.', s: 'bad', why: 'Mentir sur son départ est éliminatoire.' },
        { t: 'Je cherchais simplement un nouveau défi.', s: 'ok', why: 'Correct, mais sans recul sur la raison réelle.' },
      ],
    });
  }
  return qs;
}

const CAS = {
  finance: {
    q: 'Un client veut un crédit alors que ses états financiers sont fragiles.',
    opts: [
      { t: 'Je présente le risque au comité avec des garanties et un montant réduit.', s: 'top', why: 'Le recruteur attend une gestion du risque, pas un refus ou un passe-droit.' },
      { t: 'Je refuse poliment sans documenter.', s: 'ok', why: 'Prudent mais sans valeur ajoutée pour le comité.' },
      { t: 'J’accorde le crédit : le client est un ami du directeur.', s: 'bad', why: 'Conflit d’intérêts : éliminatoire.' },
      { t: 'Je falsifie les ratios pour que le dossier passe.', s: 'bad', why: 'Falsification : éliminatoire.' },
    ],
  },
  tech: {
    q: 'Ton modèle de scoring traite mal les dossiers d’une région du pays.',
    opts: [
      { t: 'Je mesure l’écart par région, corrige l’échantillon et documente les limites du modèle.', s: 'top', why: 'Le recruteur attend rigueur et transparence sur les biais.' },
      { t: 'J’augmente le seuil de décision global.', s: 'ok', why: 'Palliatif qui ne traite pas la cause.' },
      { t: 'Je masque la région dans les données pour supprimer le problème.', s: 'bad', why: 'Dissimulation : éliminatoire.' },
      { t: 'Je mets le modèle en production, on verra bien.', s: 'bad', why: 'Négligence grave : éliminatoire.' },
    ],
  },
  droit: {
    q: 'Un contrat contient une clause qui te semble irrégulière mais arrange ton client.',
    opts: [
      { t: 'J’alerte par écrit, propose une rédaction conforme et documente le conseil.', s: 'top', why: 'Le rôle du juriste est d’alerter et de sécuriser, pas de plaire.' },
      { t: 'Je signale à l’oral sans trace.', s: 'ok', why: 'Insuffisant : aucune preuve du conseil donné.' },
      { t: 'Je laisse passer, ce n’est pas mon dossier.', s: 'bad', why: 'Manquement au devoir de conseil : éliminatoire.' },
      { t: 'Je modifie le contrat après signature.', s: 'bad', why: 'Falsification : éliminatoire.' },
    ],
  },
  marketing: {
    q: 'Un client demande une campagne avec des chiffres de vente embellis.',
    opts: [
      { t: 'Je propose une campagne sur des preuves vérifiables et j’explique le risque juridique.', s: 'top', why: 'Le recruteur attend une alternative crédible et une alerte.' },
      { t: 'J’arrondis les chiffres à la hausse, sans plus.', s: 'ok', why: 'Zone grise : le recruteur note le manque de cadre.' },
      { t: 'J’invente des témoignages clients.', s: 'bad', why: 'Fausse preuve : éliminatoire.' },
      { t: 'Je publie et je verrai si ça se remarque.', s: 'bad', why: 'Prise de risque délibérée : éliminatoire.' },
    ],
  },
  ingenierie: {
    q: 'Un chantier prend du retard et la direction veut masquer le glissement.',
    opts: [
      { t: 'Je présente un nouveau planning avec les causes, les coûts et un plan de rattrapage.', s: 'top', why: 'Le recruteur attend des faits et une proposition.' },
      { t: 'Je communique le retard sans plan.', s: 'ok', why: 'Honête mais incomplet.' },
      { t: 'Je modifie les rapports d’avancement.', s: 'bad', why: 'Falsification : éliminatoire.' },
      { t: 'Je laisse la direction décider sans rien dire.', s: 'bad', why: 'Dissimulation : éliminatoire.' },
    ],
  },
  rh: {
    q: 'Une promotion est promise à deux personnes et une seule l’obtiendra.',
    opts: [
      { t: 'J’annonce les critères, je reçois chacun et j’explique la décision avec des faits.', s: 'top', why: 'Le recruteur attend équité et transparence.' },
      { t: 'Je choisis le plus ancien sans expliquer.', s: 'ok', why: 'Décision défendable mais mal communiquée.' },
      { t: 'Je promets la promotion aux deux pour éviter le conflit.', s: 'bad', why: 'Mensonge managérial : éliminatoire.' },
      { t: 'Je laisse la rumeur décider.', s: 'bad', why: 'Abandon de responsabilité : éliminatoire.' },
    ],
  },
};

const ETHIQUE = {
  'cabinet-intl': {
    q: 'Un associé te demande de sortir un document confidentiel pour un client important.',
    opts: [
      { t: 'Je refuse, je rappelle la règle et je propose une voie officielle.', s: 'top', why: 'L’intégrité prime sur la hiérarchie.' },
      { t: 'Je demande un écrit avant de répondre.', s: 'ok', why: 'Prudent, mais la règle reste la même.' },
      { t: 'J’obéis : c’est un associé.', s: 'bad', why: 'Fuite de données : éliminatoire.' },
      { t: 'Je le fais discrètement pour rendre service.', s: 'bad', why: 'Fuite de données : éliminatoire.' },
    ],
  },
  panafricain: {
    q: 'Un partenaire local propose une commission pour accélérer un permis.',
    opts: [
      { t: 'Je refuse et je documente la demande auprès de la direction.', s: 'top', why: 'La corruption est éliminatoire, la traçabilité protège.' },
      { t: 'Je demande à ne pas être au courant.', s: 'ok', why: 'Passivité risquée : le recruteur note le manque de courage.' },
      { t: 'J’accepte, c’est la coutume locale.', s: 'bad', why: 'Corruption : éliminatoire.' },
      { t: 'Je fais passer la commission en frais de conseil.', s: 'bad', why: 'Falsification de facture : éliminatoire.' },
    ],
  },
  scaleup: {
    q: 'Tu trouves une faille qui permet de lire les données d’autres clients.',
    opts: [
      { t: 'Je la signale immédiatement, je limite l’exposition et je documente.', s: 'top', why: 'Réaction attendue : alerter et protéger.' },
      { t: 'Je la signale au bout de quelques jours.', s: 'ok', why: 'Le délai est en soi un risque.' },
      { t: 'J’en profite pour regarder les données d’un concurrent.', s: 'bad', why: 'Fuite de données : éliminatoire.' },
      { t: 'Je n’en parle à personne pour ne pas créer de panique.', s: 'bad', why: 'Dissimulation : éliminatoire.' },
    ],
  },
  institution: {
    q: 'Un fournisseur lié à ta famille répond à un appel d’offres.',
    opts: [
      { t: 'Je me retire du processus et je déclare le lien par écrit.', s: 'top', why: 'Le conflit d’intérêts se déclare, il ne se gère pas seul.' },
      { t: 'Je le signale à mon responsable à l’oral.', s: 'ok', why: 'Insuffisant : la déclaration doit être écrite.' },
      { t: 'Je continue : je saurai rester objectif.', s: 'bad', why: 'Conflit d’intérêts : éliminatoire.' },
      { t: 'J’aide le dossier familial à être retenu.', s: 'bad', why: 'Corruption : éliminatoire.' },
    ],
  },
};

export const OPEN_QUESTION = 'En trois phrases, explique la décision professionnelle dont tu es le plus fier et ce qu’elle a changé.';