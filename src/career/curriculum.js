// Programme des formations : un cours court qui donne le contexte et la
// connaissance, puis un quiz de plusieurs questions thématiques. Le certificat
// s'obtient à 70 % de bonnes réponses (4 bonnes réponses sur 5 questions).
export const PASS_RATE = 0.7;

export function passMark(n) {
  return Math.max(1, Math.ceil(n * PASS_RATE));
}

export const CURRICULUM = {
  'analyse-financiere': {
    reminder: 'relis la trésorerie avant la marge : une entreprise rentable peut manquer de cash.',
    lesson: [
      'Trois états racontent la même entreprise sous trois angles : le compte de résultat dit si l’activité gagne de l’argent, le bilan dit ce qu’elle possède et ce qu’elle doit, le tableau de trésorerie dit si l’argent est réellement là.',
      'Les ratios ne valent que comparés : au secteur, à l’année précédente, à un concurrent. Un chiffre seul ne dit rien ; c’est l’écart qui parle.',
    ],
    q: [
      {
        theme: 'Liquidité',
        ctx: 'Le ratio de liquidité générale compare l’actif courant (stocks, créances clients, trésorerie) au passif courant (dettes à moins d’un an).',
        ask: 'Un ratio de liquidité générale inférieur à 1 signifie…',
        opts: ['La trésorerie couvre largement le court terme', 'Le passif courant dépasse l’actif courant', 'La marge nette est négative', 'Le chiffre d’affaires recule'],
        a: 1,
        why: 'Sous 1, l’entreprise ne couvre pas ses dettes à moins d’un an avec ce qu’elle possède à court terme.',
      },
      {
        theme: 'Rentabilité',
        ctx: 'Un chiffre d’affaires qui monte ne dit rien de ce qui reste : c’est la marge qui décide.',
        ask: 'Le chiffre d’affaires progresse de 20 % mais le résultat net baisse. L’explication la plus probable ?',
        opts: ['Les coûts ont augmenté plus vite que les ventes', 'Les clients paient plus tard', 'Les amortissements ont disparu', 'Le nombre de salariés a baissé'],
        a: 0,
        why: 'Si les charges progressent plus vite que les ventes, le résultat recule même quand l’activité grandit.',
      },
      {
        theme: 'Trésorerie',
        ctx: 'La trésorerie mesure les décalages : ce qui est encaissé, ce qui est décaissé, et quand.',
        ask: 'Une entreprise rentable peut manquer de trésorerie parce que…',
        opts: ['Ses amortissements sont trop élevés', 'Son chiffre d’affaires est trop stable', 'Ses clients paient plus tard que ses fournisseurs', 'Elle vend trop vite ses stocks'],
        a: 2,
        why: 'Le décalage entre encaissements et décaissements crée un besoin de financement, même quand l’activité gagne de l’argent.',
      },
      {
        theme: 'Endettement',
        ctx: 'Le ratio dette sur fonds propres compare ce que doivent les créanciers à ce qu’ont apporté les actionnaires.',
        ask: 'Un ratio dette sur fonds propres de 3 signifie que…',
        opts: ['La marge est de 300 %', 'Les actionnaires détiennent 75 % du capital', 'L’entreprise rembourse trois fois par an', 'Les créanciers financent trois fois plus que les actionnaires'],
        a: 3,
        why: 'Plus le ratio est haut, plus l’entreprise dépend de ses créanciers et plus son refinancement devient fragile.',
      },
      {
        theme: 'Bilan',
        ctx: 'Le bilan range ce que l’entreprise possède (actif) et ce qu’elle doit (passif).',
        ask: 'Dans un bilan, les stocks et les créances clients figurent…',
        opts: ['Dans l’actif courant', 'Dans les capitaux propres', 'Dans les dettes financières', 'Dans les produits exceptionnels'],
        a: 0,
        why: 'Ce sont des éléments qui se transformeront en argent dans l’année : ils appartiennent à l’actif courant.',
      },
    ],
  },

  negociation: {
    reminder: 'cherche l’intérêt derrière la position avant de céder un chiffre.',
    lesson: [
      'Une négociation ne se gagne pas en parlant plus fort mais en comprenant plus vite : derrière chaque position affichée (« 20 % de remise ») se cache un intérêt (sécuriser un volume, tenir une date, rassurer un supérieur).',
      'Avant d’entrer dans la salle, écris ta BATNA — la meilleure solution si aucun accord n’est trouvé —, ton objectif et ta limite. Ce qui se prépare avant la table décide de ce qui se signe sur la table.',
    ],
    q: [
      {
        theme: 'Ouverture',
        ctx: 'Les premières minutes donnent le ton et font parler la partie la plus utile : l’autre.',
        ask: 'En négociation, la meilleure première question est…',
        opts: ['Quel est votre dernier prix ?', 'Qu’est-ce qui compte le plus pour vous dans cet accord ?', 'Pouvez-vous baisser de 20 % ?', 'Signez-vous aujourd’hui ?'],
        a: 1,
        why: 'Elle ouvre sur les intérêts, la matière dont dépend tout accord durable.',
      },
      {
        theme: 'BATNA',
        ctx: 'La BATNA est ce que tu fais si la négociation échoue : elle fixe ton pouvoir réel.',
        ask: 'La BATNA, c’est…',
        opts: ['Le prix affiché par le concurrent', 'La meilleure solution de repli si aucun accord n’est trouvé', 'Le dernier prix concédé', 'La clause de sortie du contrat'],
        a: 1,
        why: 'Sans solution de repli claire, on cède par peur ; avec elle, on choisit.',
      },
      {
        theme: 'Intérêts',
        ctx: 'Une position est ce que l’autre annonce ; l’intérêt est ce qu’il cherche à obtenir.',
        ask: 'Derrière la demande « baissez de 20 % », l’intérêt est souvent…',
        opts: ['Humilier le vendeur', 'Faire baisser le prix', 'Tenir un budget ou sécuriser sa direction', 'Allonger le délai de paiement'],
        a: 2,
        why: 'Répondre à l’intérêt (un budget contraint, une justification interne) ouvre des solutions que la position ferme.',
      },
      {
        theme: 'Concession',
        ctx: 'Chaque concession se donne contre quelque chose : sinon elle devient un précédent.',
        ask: 'Une concession doit toujours…',
        opts: ['Être immédiate pour rassurer', 'Venir avec une contrepartie explicite : délai, volume ou garantie', 'Rester secrète', 'Dépasser la limite fixée'],
        a: 1,
        why: 'Une concession sans contrepartie apprend à l’autre qu’il suffit de demander.',
      },
      {
        theme: 'Silence',
        ctx: 'Le silence après une offre est une information, pas un vide à remplir.',
        ask: 'Face à un silence après ton offre, il faut…',
        opts: ['Baisser immédiatement le prix', 'Parler pour remplir le vide', 'Laisser le silence travailler et écouter', 'Reprendre l’offre depuis le début'],
        a: 2,
        why: 'Celui qui parle le premier après une offre concède souvent le plus.',
      },
    ],
  },

  'gestion-projet': {
    reminder: 'vérifie le chemin critique avant de promettre une date.',
    lesson: [
      'Un projet tient sur trois contraintes liées — périmètre, délai, coût. Toucher à l’une déplace toujours les deux autres : c’est le triangle du projet, et personne n’y échappe.',
      'Le chemin critique est la chaîne de tâches qui fixe la durée totale. Un jour de retard dessus, c’est un jour de retard sur la livraison ; ailleurs, il peut se rattraper.',
    ],
    q: [
      {
        theme: 'Chemin critique',
        ctx: 'Toutes les tâches ne pèsent pas pareil sur la date de livraison.',
        ask: 'Le chemin critique d’un projet est…',
        opts: ['La liste des tâches les plus chères', 'La séquence de tâches qui fixe la durée totale', 'Le planning des réunions', 'Les tâches les plus risquées'],
        a: 1,
        why: 'Tout retard sur cette séquence repousse la fin du projet : c’est là qu’on met les moyens.',
      },
      {
        theme: 'Jalon',
        ctx: 'Un jalon n’est pas une tâche : il marque un point de passage daté.',
        ask: 'Un jalon est…',
        opts: ['Une tâche de plusieurs semaines', 'Un point de contrôle daté, sans durée', 'Un budget intermédiaire', 'Un livrable facturé'],
        a: 1,
        why: 'Le jalon se valide à une date : il sert à décider de continuer, d’ajuster ou d’arrêter.',
      },
      {
        theme: 'Triangle',
        ctx: 'On ne peut pas accélérer sans payer quelque part.',
        ask: 'Le triangle du projet, c’est…',
        opts: ['Périmètre, délai, coût : bouger l’un impacte les autres', 'Qualité, marketing, ventes', 'Risques, équipe, budget', 'Plan, réunion, rapport'],
        a: 0,
        why: 'Réduire le délai coûte de l’argent ou du périmètre : le dire tôt évite de le subir tard.',
      },
      {
        theme: 'Risques',
        ctx: 'Un risque non écrit est un risque qui arrivera sans préparation.',
        ask: 'Face à un risque identifié, la première action est…',
        opts: ['L’attendre sans rien dire', 'L’inscrire dans un registre avec un responsable et une parade', 'Le confier au prestataire', 'Le retirer du planning'],
        why: 'Un registre nomme le risque, son responsable et la parade prévue avant qu’il ne se réalise.',
        a: 1,
      },
      {
        theme: 'Rétroplanning',
        ctx: 'La date de livraison est la seule contrainte non négociable du calendrier.',
        ask: 'Un rétroplanning sert à…',
        opts: ['Partir de la date de livraison pour fixer les échéances intermédiaires', 'Lister les tâches par ordre alphabétique', 'Calculer les salaires', 'Remplacer le budget'],
        a: 0,
        why: 'En remontant depuis la date, chaque étape reçoit un terme réaliste et les retards se voient tout de suite.',
      },
    ],
  },

  'ia-generative': {
    reminder: 'vérifie la source et documente-la avant de publier une donnée générée.',
    lesson: [
      'Un modèle génératif ne cherche pas la vérité : il produit la suite la plus plausible. Il peut donc inventer un chiffre, une source ou une citation avec un aplomb parfait. On appelle cela une hallucination.',
      'La règle de travail : tu vérifies ce que tu publies, tu protèges les données personnelles et tu gardes la trace de la source. Le modèle propose, l’humain répond de la décision.',
    ],
    q: [
      {
        theme: 'Fiabilité',
        ctx: 'Un modèle peut se tromper sans hésiter une seconde.',
        ask: 'Un modèle génératif produit une donnée client erronée. Que faire ?',
        opts: ['La publier, elle est plausible', 'La vérifier et documenter sa source avant tout usage', 'La supprimer sans trace', 'Changer de modèle'],
        a: 1,
        why: 'La vérification et la traçabilité sont ce qui distingue un outil utile d’un risque.',
      },
      {
        theme: 'Hallucination',
        ctx: 'Le modèle ne consulte pas une base de vérité : il prolonge un texte.',
        ask: 'Une « hallucination » d’un modèle est…',
        opts: ['Une réponse plausible mais fausse, énoncée avec assurance', 'Une panne du serveur', 'Une réponse trop lente', 'Un refus de répondre'],
        a: 0,
        why: 'C’est justement l’assurance du ton qui trompe : d’où la vérification systématique.',
      },
      {
        theme: 'Données',
        ctx: 'Envoyer une donnée à un outil, c’est la faire circuler hors de l’entreprise.',
        ask: 'Avant d’envoyer des données clients à un outil d’IA, il faut…',
        opts: ['Les envoyer telles quelles, l’outil est privé', 'Remplacer les noms par des chiffres', 'Vérifier la base légale et anonymiser ce qui peut l’être', 'Les envoyer par message'],
        a: 2,
        why: 'Minimiser et anonymiser réduit le risque ; la base légale dit si le traitement est permis.',
      },
      {
        theme: 'Biais',
        ctx: 'Un modèle apprend sur des données qui portent déjà les inégalités du monde.',
        ask: 'Le biais d’un modèle vient surtout…',
        opts: ['De la taille de l’écran', 'Des données d’entraînement et des choix de conception', 'De la langue de l’utilisateur', 'De la marque de l’ordinateur'],
        a: 1,
        why: 'Corriger un biais commence par interroger les données et les critères de conception.',
      },
      {
        theme: 'Responsabilité',
        ctx: 'L’outil produit, la personne décide et signe.',
        ask: 'La validation humaine reste nécessaire parce que…',
        opts: ['Le modèle est trop lent', 'Le modèle ne porte pas la responsabilité de la décision', 'Les modèles sont payants', 'La loi l’interdit partout'],
        a: 1,
        why: 'La responsabilité ne se délègue pas à un modèle : c’est la personne qui engage l’organisation.',
      },
    ],
  },

  'droit-affaires': {
    reminder: 'relis la clause et sa contrepartie avant de signer.',
    lesson: [
      'Un contrat se lit en trois passes : les obligations de chacun, les clauses qui limitent le risque (durée, résiliation, force majeure) et la preuve, c’est-à-dire ce qui restera si un désaccord arrive.',
      'La conformité ne s’arrête pas au droit des contrats : données personnelles, comptabilité et règles professionnelles engagent la direction autant que les équipes.',
    ],
    q: [
      {
        theme: 'Clauses',
        ctx: 'Une clause qui restreint la liberté d’un salarié doit être justifiée et compensée.',
        ask: 'Une clause de non-concurrence sans contrepartie est…',
        opts: ['Valable dès qu’elle est signée', 'Potentiellement nulle', 'Obligatoire', 'Réservée aux cadres'],
        why: 'Une restriction de liberté doit être limitée dans le temps, l’espace et compensée financièrement.',
        a: 1,
      },
      {
        theme: 'Représentation',
        ctx: 'Signer engage l’entreprise seulement si la personne a le pouvoir de le faire.',
        ask: 'Un contrat signé par un salarié sans pouvoir de représentation est…',
        opts: ['Toujours valable', 'Nul automatiquement', 'Potentiellement inopposable à la société', 'Réservé au dirigeant'],
        a: 2,
        why: 'L’entreprise peut le contester : mieux vaut contrôler qui signe et avec quel mandat.',
      },
      {
        theme: 'Force majeure',
        ctx: 'Certaines clauses organisent ce qui se passe quand l’imprévisible survient.',
        ask: 'La clause de force majeure sert à…',
        opts: ['Garantir le paiement', 'Suspendre ou exonérer une obligation en cas d’événement imprévisible', 'Interdire la résiliation', 'Fixer les délais de livraison'],
        a: 1,
        why: 'Elle évite la sanction quand l’exécution devient impossible pour une cause extérieure et imprévisible.',
      },
      {
        theme: 'Preuve',
        ctx: 'En cas de contrôle ou de litige, ce qui n’est pas documenté n’existe pas.',
        ask: 'Conserver les pièces comptables sert d’abord à…',
        opts: ['Prouver la réalité des opérations en cas de contrôle', 'Décorer le bureau', 'Remplir les archives', 'Payer moins d’impôts'],
        a: 0,
        why: 'La preuve se construit avant le problème : factures, contrats et échanges datés.',
      },
      {
        theme: 'Données personnelles',
        ctx: 'Les données personnelles ont un régime propre, distinct des données de l’entreprise.',
        ask: 'Une donnée personnelle est…',
        opts: ['Une donnée chiffrée de l’entreprise', 'Un logiciel', 'Toute information relative à une personne physique identifiée ou identifiable', 'Un fichier client anonymisé'],
        a: 2,
        why: 'Nom, courriel, photo, matricule : dès qu’une personne est identifiable, le régime s’applique.',
      },
    ],
  },

  leadership: {
    reminder: 'commence par comprendre la cause avant de sanctionner.',
    lesson: [
      'Diriger, c’est d’abord créer les conditions : une personne qui comprend le but et se sent en sécurité produit plus qu’une personne surveillée.',
      'Deux gestes font la différence : un feedback factuel et daté, et une délégation qui précise le résultat attendu, les moyens et le niveau d’autonomie.',
    ],
    q: [
      {
        theme: 'Difficulté',
        ctx: 'Une baisse de performance est un symptôme : la sanction ne dit rien de la cause.',
        ask: 'Un collaborateur en difficulté demande d’abord…',
        opts: ['Un avertissement écrit', 'Un entretien pour comprendre la cause', 'Une baisse de salaire', 'Un changement d’équipe'],
        a: 1,
        why: 'Comprendre la cause (charge, outil, sens, santé) permet de corriger au lieu de punir.',
      },
      {
        theme: 'Feedback',
        ctx: 'Un feedback utile porte sur des faits observables, pas sur la personne.',
        ask: 'Un feedback utile est…',
        opts: ['Factuel, daté et centré sur un comportement précis', 'Général et donné devant l’équipe', 'Réservé à l’entretien annuel', 'Formulé par écrit uniquement'],
        a: 0,
        why: 'Un fait daté se discute et se corrige ; un jugement général se subit.',
      },
      {
        theme: 'Délégation',
        ctx: 'Déléguer n’est pas se débarrasser : c’est confier avec un cadre.',
        ask: 'Déléguer, c’est…',
        opts: ['Confier une tâche sans explication', 'Confier une responsabilité avec le résultat attendu, les moyens et l’autonomie', 'Se débarrasser du travail désagréable', 'Contrôler chaque étape'],
        a: 1,
        why: 'Le cadre (résultat, moyens, marge de décision) évite le double écueil : abandon et micro-management.',
      },
      {
        theme: 'Sécurité',
        ctx: 'Une équipe qui cache ses erreurs les répète.',
        ask: 'La sécurité psychologique d’une équipe, c’est…',
        opts: ['L’absence de conflit', 'Pouvoir signaler une erreur sans crainte d’être humilié', 'Un salaire au-dessus du marché', 'Des réunions courtes'],
        a: 1,
        why: 'Signaler tôt réduit le coût de l’erreur : la parole doit être plus sûre que le silence.',
      },
      {
        theme: 'Décision',
        ctx: 'Une décision comprise se met en œuvre ; une décision subie se contourne.',
        ask: 'Une décision impopulaire doit être…',
        opts: ['Imposée sans explication', 'Repoussée jusqu’au consensus', 'Expliquée : le critère du choix et ce qui a été écarté', 'Annoncée par écrit seulement'],
        a: 2,
        why: 'Expliquer le critère donne de la cohérence, même à ceux qui n’approuvent pas.',
      },
    ],
  },

  'prise-de-parole': {
    reminder: 'une idée, un chiffre, une décision demandée.',
    lesson: [
      'Un comité retient une idée, un chiffre et une décision demandée. Tout le reste est du contexte : il se met en annexe, pas au début.',
      'La structure la plus solide : la conclusion d’abord, les raisons ensuite, les détails seulement si on te les demande. Une première phrase sue par cœur fait baisser le trac.',
    ],
    q: [
      {
        theme: 'Message',
        ctx: 'En comité, l’attention se joue dans les premières secondes.',
        ask: 'Un comité de direction retient surtout…',
        opts: ['La densité des chiffres', 'Un message clair et une décision demandée', 'La durée de la présentation', 'Le nombre de slides'],
        a: 1,
        why: 'On retient ce qui est simple et ce qu’on doit décider.',
      },
      {
        theme: 'Structure',
        ctx: 'L’ordre des informations change la mémorisation.',
        ask: 'Pour convaincre en trois minutes, l’ordre le plus efficace est…',
        opts: ['Contexte, méthode, données, conclusion', 'Conclusion, raisons, détails', 'Détails, contexte, conclusion', 'Remerciements, historique, conclusion'],
        a: 1,
        why: 'La conclusion d’abord oriente l’écoute : le public sait quoi faire des raisons qui suivent.',
      },
      {
        theme: 'Pression',
        ctx: 'Une question hostile teste ta maîtrise, pas ton agressivité.',
        ask: 'Face à une question hostile en pleine présentation, il faut…',
        opts: ['Reformuler la question et répondre au fond, calmement', 'Ignorer et continuer', 'Répondre du tac au tac', 'Renvoyer la question sans y revenir'],
        a: 0,
        why: 'Reformuler fait baisser la tension et montre que tu as entendu le fond.',
      },
      {
        theme: 'Support',
        ctx: 'Les diapositives sont un appui, jamais un prompteur.',
        ask: 'Un support de présentation doit…',
        opts: ['Contenir tout le texte du discours', 'Appuyer le propos, pas le remplacer', 'Être le plus dense possible', 'Compter au moins quarante diapositives'],
        a: 1,
        why: 'Une idée par diapositive : le public écoute la personne, pas l’écran.',
      },
      {
        theme: 'Trac',
        ctx: 'Le trac baisse quand le début est déjà su.',
        ask: 'Le trac se réduit d’abord par…',
        opts: ['Une répétition à voix haute et une première phrase sue par cœur', 'Un verre avant de parler', 'L’improvisation totale', 'Un discours plus long'],
        a: 0,
        why: 'Répéter à voix haute installe la mémoire du geste : le début porte le reste.',
      },
    ],
  },

  entretien: {
    reminder: 'un défaut réel et le progrès engagé valent mieux qu’un défaut inventé.',
    lesson: [
      'Un recruteur ne cherche pas le candidat parfait : il vérifie que tu comprends le poste, que tu sais raconter tes résultats et que tu poses les bonnes questions.',
      'La méthode STAR structure tes exemples : Situation, Tâche, Action, Résultat. Un résultat chiffré vaut mieux que trois adjectifs.',
    ],
    q: [
      {
        theme: 'Défauts',
        ctx: 'La question sur les défauts teste la lucidité, pas l’humilité de façade.',
        ask: 'À la question « vos défauts ? », il faut…',
        opts: ['Dire qu’on n’en a pas', 'Citer un défaut réel et le progrès engagé', 'Parler d’un ancien collègue', 'Éviter la question'],
        a: 1,
        why: 'Un défaut réel accompagné d’un progrès montre la capacité à s’évaluer.',
      },
      {
        theme: 'Exemples',
        ctx: 'Un exemple structuré se retient ; une affirmation vague s’oublie.',
        ask: 'La méthode STAR sert à…',
        opts: ['Décrire une situation, la tâche, l’action et le résultat', 'Classer les entreprises', 'Noter le recruteur', 'Préparer un salaire'],
        a: 0,
        why: 'Elle donne un cadre lisible : contexte, responsabilité, geste, effet mesurable.',
      },
      {
        theme: 'Salaire',
        ctx: 'Le salaire se discute avec des repères, pas au hasard.',
        ask: 'À la question sur le salaire, il faut…',
        opts: ['Donner un chiffre au hasard', 'Refuser de répondre', 'Annoncer une fourchette argumentée par le marché et ton expérience', 'Demander le salaire du recruteur'],
        a: 2,
        why: 'Une fourchette argumentée montre que tu connais ta valeur et le marché.',
      },
      {
        theme: 'Questions',
        ctx: 'La fin d’entretien est un moment d’évaluation à double sens.',
        ask: 'Poser des questions au recruteur…',
        opts: ['Est déconseillé', 'Doit être fermé pour conclure', 'Montre l’intérêt et aide à décider', 'Remplace l’entretien'],
        a: 2,
        why: 'Deux ou trois questions précises montrent l’intérêt et éclairent ta décision.',
      },
      {
        theme: 'Suivi',
        ctx: 'Le suivi laisse une trace professionnelle.',
        ask: 'Après l’entretien, il est utile de…',
        opts: ['Attendre sans rien faire', 'Envoyer un message court de remerciement et de confirmation', 'Relancer chaque jour', 'Appeler le recruteur le soir même'],
        a: 1,
        why: 'Un message bref confirme la motivation sans peser sur la décision.',
      },
    ],
  },
};

export function curriculumOf(id) {
  return CURRICULUM[id] || null;
}