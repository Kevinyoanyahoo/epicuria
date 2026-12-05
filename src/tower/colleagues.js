// Les collègues non joueurs du chat d'étage : chacun a un métier, une
// personnalité et un domaine d'expertise. Ils sont reconnaissables au badge
// « Collègue » et répondent depuis leur point de vue.
export const COLLEAGUES = [
  {
    id: 'awa',
    name: 'Awa Diallo',
    role: 'Analyste finance',
    trait: 'précise, factuelle, un peu sèche',
    expertise: 'chiffres, marges, scénarios, priorisation',
  },
  {
    id: 'theo',
    name: 'Théo Mbarga',
    role: 'Juriste conformité',
    trait: 'prudent, méthodique',
    expertise: 'règles, risques, contrats, données personnelles',
  },
  {
    id: 'nadia',
    name: 'Nadia Kabeya',
    role: 'Manager RH',
    trait: 'bienveillante, directe sur la posture',
    expertise: 'entretiens, évaluations, carrière, relations',
  },
  {
    id: 'koffi',
    name: 'Koffi Mensah',
    role: 'Vétéran du cabinet',
    trait: 'franc, expérimenté',
    expertise: 'politique interne, historique des dossiers, arbitrages',
  },
  {
    id: 'leo',
    name: 'Léo Tshibanda',
    role: 'Stagiaire curieux',
    trait: 'enthousiaste, questions naïves mais utiles',
    expertise: 'outils, actualité, vulgarisation',
  },
  {
    id: 'fatou',
    name: 'Fatou Sow',
    role: 'Experte IA',
    trait: 'rationnelle, calme',
    expertise: 'données, modèles, éthique, usage responsable',
  },
];

export const colleagueById = (id) => COLLEAGUES.find((c) => c.id === id) || COLLEAGUES[0];

// Interventions spontanées : jamais plus d'une par mission, jamais de réponse
// toute faite à une mission.
export const SPONTANEOUS = {
  awa: [
    'Tu as vu le dossier Budget ? Vérifie le sponsor avant de valider.',
    'Sur ce type de dossier, la marge se joue sur une seule hypothèse.',
    'Si un chiffre te surprend, note-le : c’est souvent la vraie question.',
  ],
  theo: [
    'Avant de t’engager, demande-toi ce que tu écris noir sur blanc.',
    'Un engagement verbal reste un engagement : relis le périmètre.',
    'Les données des clients ne se partagent pas sans cadre.',
  ],
  nadia: [
    'Tu as préparé ta réponse, mais as-tu préparé ta question ?',
    'Un entretien se gagne sur deux exemples concrets, pas sur dix adjectifs.',
    'Prends trente secondes avant de répondre : ça se voit, et ça rassure.',
  ],
  koffi: [
    'Ce dossier est passé deux fois par ce cabinet. La première fois, personne ne l’avait relu.',
    'Le comité ne juge pas ton idée, il juge ta capacité à la tenir.',
    'Ne confonds pas vitesse et précipitation.',
  ],
  leo: [
    'J’ai relu les notes du dossier, il y a une pièce jointe que personne n’ouvre.',
    'Question bête : qui paie, et quand ?',
    'Tu veux que je te montre où sont les chiffres dans l’outil ?',
  ],
  fatou: [
    'Un modèle sans données propres ne raconte que nos habitudes.',
    'Si tu peux expliquer ton choix à voix haute, il tient.',
    'Attention à l’échantillon : il est peut-être trop petit pour conclure.',
  ],
};