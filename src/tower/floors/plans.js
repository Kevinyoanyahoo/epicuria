// Contenu des étages 3 à 16 : palette (de plus en plus luxueuse), ambiance et
// trois personnages à qui parler sur chaque étage. Les textes sont des conseils
// et des pistes de missions reliés au jeu existant.

const LOOKS = {
  awa: { skin: '#7a4a28', hair: '#1c1410', outfit: '#2f6f7a', outfit2: '#efe7d6', pants: '#2a3046', female: true, style: 'braids', top: 'blouse' },
  theo: { skin: '#c98c5c', hair: '#3a2416', outfit: '#2a5bd7', outfit2: '#e8e2d4', pants: '#232838', female: false, style: 'fade', top: 'shirt' },
  nadia: { skin: '#8d5a34', hair: '#241a14', outfit: '#b8446a', pants: '#2a3046', female: true, style: 'bun', top: 'suit' },
  sam: { skin: '#6f4426', hair: '#1c1410', outfit: '#2f7a4a', pants: '#2a3046', female: false, style: 'afro', top: 'turtleneck' },
  ines: { skin: '#e0b088', hair: '#6b3a1e', outfit: '#c96a2e', pants: '#2a3046', female: true, style: 'long', top: 'blazer' },
  koffi: { skin: '#6f4426', hair: '#1c1410', outfit: '#d98a3a', pants: '#2a3046', female: false, style: 'locks', top: 'boubou' },
  mireille: { skin: '#a86b42', hair: '#2a1a12', outfit: '#8a3a5a', pants: '#2a3046', female: true, style: 'bob', top: 'suit' },
  leo: { skin: '#a86b42', hair: '#241a14', outfit: '#3f7fa8', pants: '#2a3046', female: false, style: 'short', top: 'polo' },
  fatou: { skin: '#7a4a28', hair: '#1c1410', outfit: '#6a4bb8', pants: '#2a3046', female: true, style: 'wrap', top: 'boubou' },
  jo: { skin: '#8d5a34', hair: '#241a14', outfit: '#c9a24a', pants: '#2a3046', female: false, style: 'short', top: 'vest' },
  duval: { skin: '#e0b088', hair: '#5a5a5a', outfit: '#22303a', pants: '#1d2430', female: true, style: 'chignon', top: 'smoking' },
  yeboah: { skin: '#5e3a1e', hair: '#1a1210', outfit: '#3a2a4a', pants: '#22283a', female: true, style: 'wrap', top: 'dress' },
  mamadou: { skin: '#5e3a1e', hair: '#241a14', outfit: '#2f4a6a', pants: '#232838', female: false, style: 'bald', top: 'trench' },
};

const npc = (name, role, look, at, face, lines) => ({ name, role, look: LOOKS[look] || LOOKS.theo, at, face, lines });

export const PLANS = {
  3: {
    accent: '#7ad0ff',
    lux: 0,
    cast: [
      npc('Awa', 'Analyste senior', 'awa', [-8.5, -8], 0, [
        'Un graphique sans question de départ ne prouve rien.',
        'Commence par les missions d’analyse, elles paient vite.',
        'Le client veut un chiffre : donne-lui le raisonnement avec.',
      ]),
      npc('Théo', 'Junior data', 'theo', [8.5, -8], 0, [
        'Je nettoie les tableaux avant qu’on me les demande.',
        'Les séries du mois sont affichées sur les écrans du fond.',
      ]),
      npc('Nadia', 'Contrôleuse de gestion', 'nadia', [-13, 1], Math.PI / 2, [
        'Une marge se vérifie deux fois.',
        'Si un chiffre surprend, il cache une hypothèse.',
      ]),
    ],
  },
  4: {
    accent: '#54d6c2',
    lux: 0,
    cast: [
      npc('Sam', 'Ingénieur ML', 'sam', [7.5, -8], 0, [
        'Les serveurs tournent cette nuit, on entraîne un modèle.',
        'Une formation IA débloque les missions techniques de l’étage.',
        'Teste sur des données que le modèle n’a jamais vues.',
      ]),
      npc('Inès', 'Responsable produit', 'ines', [-7.5, -8], 0, [
        'Le code n’est pas la réponse, l’usage l’est.',
        'Pose la question du consentement avant de collecter.',
      ]),
      npc('Koffi', 'DevOps', 'koffi', [12.5, 2], -Math.PI / 2, [
        'Le cluster est stable, la production respire.',
        'Un incident se documente pendant, pas après.',
      ]),
    ],
  },
  5: {
    accent: '#9fb4c8',
    lux: 1,
    cast: [
      npc('Mireille', 'Directrice de programme', 'mireille', [0, -8.5], 0, [
        'Les îlots se remplissent à 9 h, arrive tôt.',
        'Une réunion sans décision est un café déguisé.',
      ]),
      npc('Léo', 'Consultant', 'leo', [-8, -8], 0, [
        'Je suis sur deux dossiers, je note tout.',
        'La salle vitrée se réserve depuis le tableau.',
      ]),
      npc('Fatou', 'Consultante data', 'fatou', [9, 5], Math.PI, [
        'Un tableau de bord vaut mieux qu’un long mémo.',
        'Les missions Desk se prennent sur le plateau.',
      ]),
    ],
  },
  6: {
    accent: '#ffb45a',
    lux: 1,
    cast: [
      npc('Mme Yeboah', 'Animatrice de l’Agora', 'yeboah', [-7, -2], Math.PI / 2, [
        'Deux candidats, un contrat : le meilleur gagne.',
        'Un appel d’offres se joue sur la preuve, pas sur l’adjectif.',
        'Prépare ton prix avant d’entrer dans la salle.',
      ]),
      npc('Mme Duval', 'Jurée', 'duval', [6, 3], -Math.PI / 2, [
        'On note la clarté avant la technique.',
        'Un dossier incomplet ne se rattrape pas.',
      ]),
      npc('Koffi', 'Candidat', 'koffi', [-6, 3], Math.PI / 2, ['Je tente ma chance sur ce marché.']),
    ],
  },
  7: {
    accent: '#e0a95a',
    lux: 1,
    cast: [
      npc('Inès', 'Chargée de compte', 'ines', [0, -8], 0, [
        'Un client se reçoit assis, jamais debout.',
        'Écoute plus que tu ne parles, tu vendras mieux.',
      ]),
      npc('Jo', 'Responsable partenariats', 'jo', [9, 5], Math.PI, [
        'Le salon deux est libre pour ton rendez-vous.',
        'Apporte une seule idée, bien tenue.',
      ]),
      npc('Awa', 'Analyste', 'awa', [-9, 5], Math.PI, ['Je prépare les chiffres avant chaque rendez-vous.']),
    ],
  },
  8: {
    accent: '#ffcf8a',
    lux: 2,
    cast: [
      npc('Mamadou', 'Directeur Afrique', 'mamadou', [0, -9], 0, [
        'La carte dit où sont les enjeux, pas où est l’argent.',
        'Chaque pays a sa temporalité : ne les traite pas en bloc.',
      ]),
      npc('Awa', 'Analyste pays', 'awa', [-8, 2], Math.PI / 2, [
        'Le fleuve structure une bonne partie de l’économie.',
        'Croise les données locales, pas seulement nationales.',
      ]),
      npc('Fatou', 'Chargée d’investissement', 'fatou', [8, 2], -Math.PI / 2, [
        'Un enjeu sans partie prenante identifiée n’avance pas.',
        'Les missions par enjeu se prennent sur la carte.',
      ]),
    ],
  },
  9: {
    accent: '#c9b189',
    lux: 2,
    cast: [
      npc('Mireille', 'Directrice', 'mireille', [0, -8.5], 0, [
        'Un blueprint se tient en une page.',
        'Ton équipe lit ce que tu fais, pas ce que tu dis.',
      ]),
      npc('Théo', 'Manager adjoint', 'theo', [-9, 4], Math.PI / 2, [
        'Les bureaux individuels se méritent.',
        'Quinze minutes de point d’équipe suffisent souvent.',
      ]),
      npc('Sam', 'Chef de projet', 'sam', [9, 4], -Math.PI / 2, ['J’ai trois livrables cette semaine.']),
    ],
  },
  10: {
    accent: '#e0a95a',
    lux: 2,
    cast: [
      npc('Inès', 'Directrice de projets', 'ines', [0, -8.5], 0, [
        'Un programme, c’est une somme de dépendances.',
        'Le mur de planification ne ment jamais.',
      ]),
      npc('Koffi', 'PMO', 'koffi', [-9, 4], Math.PI / 2, [
        'Je mets à jour les jalons le lundi.',
        'Un retard annoncé tôt coûte trois fois moins.',
      ]),
      npc('Léo', 'Chef de chantier', 'leo', [9, 4], -Math.PI / 2, ['Le planning tient si les livraisons tiennent.']),
    ],
  },
  11: {
    accent: '#ff6a5a',
    lux: 2,
    cast: [
      npc('Cne Yeboah', 'Cellule de crise', 'yeboah', [0, -8.5], 0, [
        'On qualifie, on confine, on communique. Dans cet ordre.',
        'Une cyberattaque se raconte en heures, pas en semaines.',
      ]),
      npc('Sam', 'Analyste SOC', 'sam', [-8, 3], Math.PI / 2, ['Les journaux d’accès pointent vers un compte de service.']),
      npc('Mme Duval', 'Communication', 'duval', [8, 3], -Math.PI / 2, [
        'Le silence nourrit la rumeur.',
        'Une phrase claire vaut mieux qu’un communiqué long.',
      ]),
    ],
  },
  12: {
    accent: '#a8e6c0',
    lux: 3,
    cast: [
      npc('Fatou', 'DRH', 'fatou', [0, -8.5], 0, [
        'Recrute sur la façon de raisonner, pas sur le CV.',
        'Une question ouverte vaut dix questions fermées.',
        'Les candidatures sont ouvertes sur le bureau.',
      ]),
      npc('Nadia', 'Chargée de recrutement', 'nadia', [-9, 4], Math.PI / 2, ['Je prépare les entretiens de la semaine.']),
      npc('Théo', 'Manager', 'theo', [9, 4], -Math.PI / 2, ['Je cherche quelqu’un qui documente ce qu’il fait.']),
    ],
  },
  13: {
    accent: '#d8cfa8',
    lux: 3,
    cast: [
      npc('Mireille', 'Directrice associée', 'mireille', [0, -8.5], 0, [
        'La vue se mérite, mais elle ne décide pas à ta place.',
        'Un directeur tranche avec trois chiffres.',
      ]),
      npc('Koffi', 'Directeur des opérations', 'koffi', [-9, 4], Math.PI / 2, ['Mon bureau est au bout du couloir.']),
      npc('Awa', 'Directrice financière', 'awa', [9, 4], -Math.PI / 2, ['Chaque engagement a un coût complet.']),
    ],
  },
  14: {
    accent: '#5ce08a',
    lux: 3,
    cast: [
      npc('Awa', 'Directrice financière', 'awa', [0, -8.5], 0, [
        'Sans la formation Analyse financière, les missions de marché restent fermées.',
        'Un ratio raconte une histoire, pas une vérité.',
      ]),
      npc('Jo', 'Trader', 'jo', [-8, 3], Math.PI / 2, ['Le marché ouvre à 9 h, les écarts se lisent vite.']),
      npc('Sam', 'Analyste crédit', 'sam', [8, 3], -Math.PI / 2, ['Le risque se mesure avant de se prendre.']),
    ],
  },
  15: {
    accent: '#c9a44a',
    lux: 4,
    cast: [
      npc('Mme Duval', 'Partner', 'duval', [0, -8.5], 0, [
        'Un bon partner écoute deux fois plus qu’il ne parle.',
        'Les missions Partners paient mieux, elles se méritent.',
      ]),
      npc('Jo', 'Partner associé', 'jo', [-9, 4], Math.PI / 2, ['Le lounge est fait pour les accords longs.']),
      npc('Mireille', 'Partner', 'mireille', [9, 4], -Math.PI / 2, ['On ne signe pas un mandat sans périmètre.']),
    ],
  },
  16: {
    accent: '#e9c37a',
    lux: 4,
    cast: [
      npc('Mme Yeboah', 'Directrice générale', 'yeboah', [0, -8.5], 0, [
        'Ici on décide pour cinq ans, pas pour vendredi.',
        'Trois options, une recommandation, aucune excuse.',
      ]),
      npc('M. Sterling', 'Président', 'duval', [-9, 4], Math.PI / 2, ['Le conseil écoute la cohérence avant la prudence.']),
      npc('Koffi', 'Secrétaire général', 'koffi', [9, 4], -Math.PI / 2, ['Le bureau d’angle est prêt.']),
    ],
  },
};

export function floorPlan(id) {
  return PLANS[id] || null;
}

export function floorCast(id) {
  const p = PLANS[id];
  return p ? p.cast : null;
}