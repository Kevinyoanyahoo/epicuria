// Contenu de l'entrepreneuriat : secteurs, positionnements, business plan,
// décisions mensuelles, banque de questions et cibles de rachat.
export const START_CAPITAL = 50000;
export const MIN_LEVEL = 40;
export const MIN_RELIABILITY = 60;
export const FLOOR_RENT = [25000, 15000, 15000];

export const SECTORS = [
  { id: 'agritech', name: 'Agritech', base: 42000, margin: 0.34, desc: 'Chaîne du froid, semences, irrigation pour les coopératives.' },
  { id: 'fintech', name: 'Fintech', base: 52000, margin: 0.41, desc: 'Paiement mobile, micro-crédit et épargne pour les PME.' },
  { id: 'energie', name: 'Énergie solaire', base: 48000, margin: 0.3, desc: 'Kits solaires, mini-réseaux et maintenance des sites isolés.' },
  { id: 'sante', name: 'Santé', base: 39000, margin: 0.36, desc: 'Cliniques de quartier, téléconsultation, logistique du médicament.' },
  { id: 'education', name: 'Éducation', base: 33000, margin: 0.44, desc: 'Formation professionnelle, contenus numériques, certification.' },
  { id: 'logistique', name: 'Logistique', base: 56000, margin: 0.24, desc: 'Dernier kilomètre, entrepôts et traçabilité des marchandises.' },
  { id: 'ia', name: 'Intelligence artificielle', base: 46000, margin: 0.47, desc: 'Agents vocaux, prévision de la demande, données pour les États.' },
  { id: 'tourisme', name: 'Tourisme', base: 36000, margin: 0.33, desc: 'Séjours, hôtellerie de charme et expériences culturelles.' },
];

export const POSITIONS = [
  { id: 'premium', name: 'Haut de gamme', mult: 0.72, price: 1.35, desc: 'Peu de clients, forte marge, exigence de qualité.' },
  { id: 'equilibre', name: 'Milieu de gamme', mult: 1, price: 1, desc: 'Le bon compromis volume et marge.' },
  { id: 'volume', name: 'Volume', mult: 1.32, price: 0.78, desc: 'Beaucoup de clients, prix bas, opérations tendues.' },
  { id: 'b2b', name: 'Grands comptes', mult: 1.18, price: 1.08, desc: 'Contrats longs, cycles de vente lents, facturation lourde.' },
];

export const LOGO_COLORS = ['#e9c37a', '#7bd1a8', '#8ab6ff', '#ff9a6b', '#c9a0ff', '#ffd166', '#6ee7d7', '#ff8fb1'];

export const PLAN = [
  {
    id: 'market',
    title: 'Marché visé',
    sub: 'Où tu attaques en premier',
    opts: [
      { id: 'pmE', t: 'Les PME du quartier', eff: { rev: 1.05, payroll: 1, rep: 2 }, why: 'Cycle court, décisions rapides, clients fidèles.' },
      { id: 'grands', t: 'Les grands comptes', eff: { rev: 1.22, payroll: 1.25, rep: 4 }, why: 'Gros contrats mais équipe commerciale lourde.' },
      { id: 'public', t: 'Les marchés publics', eff: { rev: 1.3, payroll: 1.1, rep: -2 }, why: 'Volumes énormes, paiements lents et appels d’offres risqués.' },
      { id: 'particuliers', t: 'Les particuliers', eff: { rev: 0.95, payroll: 0.85, rep: 3 }, why: 'Beaucoup de petits clients, coût d’acquisition élevé.' },
    ],
  },
  {
    id: 'model',
    title: 'Modèle de revenus',
    sub: 'Comment l’argent entre',
    opts: [
      { id: 'abo', t: 'Abonnement', eff: { rev: 1.12, rep: 2 }, why: 'Revenus récurrents, trésorerie prévisible.' },
      { id: 'usage', t: 'À l’usage', eff: { rev: 1.02, rep: 0 }, why: 'Souple pour le client, revenus irréguliers.' },
      { id: 'commission', t: 'Commission', eff: { rev: 1.18, rep: -1 }, why: 'Forte croissance, dépend des volumes des clients.' },
      { id: 'vente', t: 'Vente directe', eff: { rev: 0.9, rep: 1 }, why: 'Encaissement immédiat, pas de récurrence.' },
    ],
  },
  {
    id: 'costs',
    title: 'Structure de coûts',
    sub: 'Ton premier arbitrage',
    opts: [
      { id: 'lean', t: 'Équipe légère', eff: { payroll: 0.7, rev: 0.9 }, why: 'Peu de charges, exécution plus lente.' },
      { id: 'senior', t: 'Équipe senior', eff: { payroll: 1.35, rev: 1.22, rep: 4 }, why: 'Crédibilité immédiate, masse salariale élevée.' },
      { id: 'outsource', t: 'Sous-traitance', eff: { payroll: 0.85, rev: 1.02, rep: -1 }, why: 'Variable et flexible, qualité inégale.' },
    ],
  },
  {
    id: 'ambition',
    title: 'Ambition',
    sub: 'Ce que tu promets',
    opts: [
      { id: 'profit', t: 'Rentabilité rapide', eff: { rev: 0.94, rep: 1 }, why: 'Les investisseurs aiment, la croissance ralentit.' },
      { id: 'growth', t: 'Croissance agressive', eff: { rev: 1.15, payroll: 1.15, rep: 3 }, why: 'Tu vises la taille critique, tu brûles de la trésorerie.' },
      { id: 'impact', t: 'Impact social', eff: { rev: 1.02, rep: 6 }, why: 'Belle réputation, contrats publics et partenaires attentifs.' },
    ],
  },
];

// Décisions mensuelles : trois tirées par mois, dont les options « faute d'intégrité ».
export const DECISIONS = [
  {
    id: 'prix',
    title: 'Politique de prix',
    sub: 'Un concurrent baisse ses tarifs de 15 %.',
    opts: [
      { t: 'Tenir les prix et défendre la valeur', s: 'top', eff: { rep: 2, rev: -0.03 }, why: 'La marge tient, la croissance ralentit un peu.' },
      { t: 'Baisser de 10 % pour garder les clients', s: 'ok', eff: { rev: 0.04, rep: -1 }, why: 'Volume préservé, marge entamée.' },
      { t: 'Vendre à perte pour les écraser', s: 'bad', eff: { cash: -18000, rep: -4 }, why: 'Trésorerie brûlée pour un gain de court terme.' },
    ],
  },
  {
    id: 'recrutement',
    title: 'Recrutement',
    sub: 'Deux profils pour un seul poste clé.',
    opts: [
      { t: 'Le profil expérimenté, plus cher', s: 'top', eff: { payroll: 1.12, rev: 0.07 }, why: 'Tu paies la compétence, la production suit.' },
      { t: 'Le junior que tu formes', s: 'ok', eff: { payroll: 1.04, rev: 0.02, rep: 1 }, why: 'Moins cher, montée en compétence lente.' },
      { t: 'Prendre les deux sans budget validé', s: 'bad', eff: { cash: -12000, payroll: 1.18 }, why: 'La masse salariale dérape.' },
    ],
  },
  {
    id: 'investissement',
    title: 'Investissement',
    sub: 'La production sature.',
    opts: [
      { t: 'Investir dans un outil mesuré', s: 'top', eff: { cash: -22000, rev: 0.1 }, why: 'Capacité gagnée sans excès.' },
      { t: 'Reporter à la trésorerie meilleure', s: 'ok', eff: { rev: -0.02 }, why: 'Prudent, la croissance attend.' },
      { t: 'Tout acheter d’un coup', s: 'bad', eff: { cash: -45000, rev: 0.06 }, why: 'Surcapacité et dettes fournisseurs.' },
    ],
  },
  {
    id: 'marketing',
    title: 'Marketing',
    sub: 'La notoriété plafonne.',
    opts: [
      { t: 'Campagne ciblée et mesurée', s: 'top', eff: { cash: -10000, rev: 0.06, rep: 2 }, why: 'Coût maîtrisé, retour mesurable.' },
      { t: 'Bouche-à-oreille et clients actuels', s: 'ok', eff: { rep: 3 }, why: 'Gratuit, croissance plus lente.' },
      { t: 'Acheter des abonnés et de faux avis', s: 'fault', eff: { cash: -8000, rep: 5, integrity: -1 }, why: 'Ça se voit, la réputation s’effondre ensuite.' },
    ],
  },
  {
    id: 'impots',
    title: 'Fiscalité',
    sub: 'Le comptable signale un trou de 30 000 crédits.',
    opts: [
      { t: 'Payer et provisionner', s: 'top', eff: { cash: -30000, rep: 3 }, why: 'Dossier propre, banque rassurée.' },
      { t: 'Négocier un échéancier', s: 'ok', eff: { cash: -12000, rep: -1 }, why: 'Trésorerie préservée, pénalités plus tard.' },
      { t: 'Maquiller les comptes (fraude fiscale)', s: 'fault', eff: { cash: 30000, integrity: -1, rep: -6 }, why: 'Contrôle fiscal probable, faute d’intégrité.' },
    ],
  },
  {
    id: 'marche',
    title: 'Marché public',
    sub: 'Un appel d’offres de 120 000 crédits se présente.',
    opts: [
      { t: 'Répondre normalement, dossier complet', s: 'top', eff: { cash: -6000, rev: 0.08, rep: 3 }, why: 'Peut-être gagné, certainement crédible.' },
      { t: 'S’allier à un partenaire local', s: 'ok', eff: { rev: 0.04, rep: 1 }, why: 'Marge partagée, chances augmentées.' },
      { t: 'Corrompre le fonctionnaire', s: 'fault', eff: { cash: -25000, rev: 0.14, integrity: -2, rep: -8 }, why: 'Marché obtenu, enquête ouverte.' },
    ],
  },
  {
    id: 'equipe',
    title: 'Climat interne',
    sub: 'Deux salariés se plaignent du management.',
    opts: [
      { t: 'Écouter et réorganiser', s: 'top', eff: { payroll: 1.03, rep: 3 }, why: 'Équipe stable, rotation faible.' },
      { t: 'Ignorer, ça passera', s: 'ok', eff: { rep: -2 }, why: 'Départs à prévoir.' },
      { t: 'Licencier les deux sans motif', s: 'bad', eff: { rep: -6, cash: -8000 }, why: 'Conflit prud’hommal et réputation.' },
    ],
  },
  {
    id: 'client',
    title: 'Gros client',
    sub: 'Il demande 40 % de remise pour signer.',
    opts: [
      { t: 'Refuser et proposer un palier', s: 'top', eff: { rev: 0.03, rep: 2 }, why: 'Marge défendue, relation claire.' },
      { t: 'Accorder 20 %', s: 'ok', eff: { rev: 0.05, rep: -1 }, why: 'Contrat signé, précédent créé.' },
      { t: 'Accorder les 40 % et facturer des extras cachés', s: 'fault', eff: { rev: 0.08, integrity: -1, rep: -5 }, why: 'Pratique commerciale trompeuse.' },
    ],
  },
];

export const QUESTIONS = [
  { id: 'q1', q: 'Raconte une décision difficile et ce que tu en as appris.' },
  { id: 'q2', q: 'Comment organises-tu ta semaine quand tout est urgent ?' },
  { id: 'q3', q: 'Un client paie en retard depuis trois mois : que fais-tu ?' },
  { id: 'q4', q: 'Quelle compétence veux-tu acquérir dans les six prochains mois ?' },
  { id: 'q5', q: 'Comment réagis-tu quand un collègue se trompe devant un client ?' },
  { id: 'q6', q: 'Décris une fois où tu as refusé de contourner une règle.' },
  { id: 'q7', q: 'Comment mesures-tu ton propre travail ?' },
  { id: 'q8', q: 'Pourquoi notre entreprise plutôt qu’une autre ?' },
];

export const PITCH = [
  { id: 'p1', q: 'Quel problème précis tu résous, et pour qui ?' },
  { id: 'p2', q: 'Combien coûte l’acquisition d’un client et combien rapporte-t-il ?' },
  { id: 'p3', q: 'Pourquoi ton équipe est-elle la bonne ?' },
  { id: 'p4', q: 'Quel est le risque principal de ton modèle ?' },
  { id: 'p5', q: 'Que feras-tu des fonds levés, concrètement ?' },
];

export const BANK = { name: 'Banque du Fleuve', rate: 0.09, months: 6, amount: 80000 };

export const LBO_TARGETS = [
  { id: 't1', name: 'Transports Mokili', city: 'kinshasa', sector: 'logistique', price: 420000, ebitda: 62000 },
  { id: 't2', name: 'Clinique Ngaliema', city: 'kinshasa', sector: 'sante', price: 680000, ebitda: 96000 },
  { id: 't3', name: 'École Numérique Lagune', city: 'abidjan', sector: 'education', price: 540000, ebitda: 74000 },
  { id: 't4', name: 'Solaris Sahel', city: 'dakar', sector: 'energie', price: 760000, ebitda: 105000 },
];

export const LBO_MIN_VALUATION = 500000;

export const sectorOf = (id) => SECTORS.find((s) => s.id === id) || SECTORS[0];
export const positionOf = (id) => POSITIONS.find((p) => p.id === id) || POSITIONS[1];
export const questionOf = (id) => QUESTIONS.find((q) => q.id === id) || QUESTIONS[0];