import { api, me } from '../career/cloud.js';
import { S, save, city } from '../career/state.js';
import { employerOf } from '../career/data.js';
import { sheet, toast } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { weekKey, weekNumber } from './clock.js';
import { mark } from './workday.js';

// Saison en épisodes : chaque employeur a son histoire, un épisode par semaine,
// avec une décision votée par les joueurs de la tour et une fin à suspense.
const STORIES = {
  'cabinet-intl': {
    title: 'Sterling & Partners · la maison mère vacille',
    episodes: [
      {
        t: 'Épisode 1 · L’audit de Londres',
        b: 'La maison mère britannique envoie un auditeur. Le bureau de Kinshasa est le plus rentable, mais deux dossiers sont fragiles.',
        o: [
          { l: 'Ouvrir les dossiers fragiles au comité', c: 'transparence', tw: 'L’auditeur note la maîtrise, pas la perfection.' },
          { l: 'Nettoyer les dossiers avant sa visite', c: 'arrangement', tw: 'Un associé a gardé une copie. La fuite arrive en épisode 3.' },
          { l: 'Confier l’audit au plus jeune associé', c: 'confiance', tw: 'Le jeune associé révèle une faille que personne n’avait vue.' },
        ],
      },
      {
        t: 'Épisode 2 · Le client qui pèse 30 %',
        b: 'Un groupe minier menace de partir si ses tarifs ne baissent pas. Le bureau perdrait un tiers de son chiffre.',
        o: [
          { l: 'Renégocier le périmètre, pas le prix', c: 'negociation', tw: 'Le client accepte, mais exige un associé dédié.' },
          { l: 'Baisser les tarifs pour le garder', c: 'prix', tw: 'La marge s’effondre et Londres s’en aperçoit.' },
          { l: 'Le laisser partir', c: 'courage', tw: 'Le bureau se réorganise autour de clients plus sains.' },
        ],
      },
      {
        t: 'Épisode 3 · La fuite',
        b: 'Un document interne circule dans la presse économique. L’auditeur de Londres revient, cette fois avec un avocat.',
        o: [
          { l: 'Assumer et publier un plan de conformité', c: 'responsabilite', tw: 'La presse salue la clarté, Londres maintient le bureau.' },
          { l: 'Chercher le coupable', c: 'bouc', tw: 'Deux talents démissionnent pendant l’enquête.' },
          { l: 'Nier et communiquer sur les résultats', c: 'deni', tw: 'Le contrat public est gelé le mois suivant.' },
        ],
      },
    ],
  },
  panafricain: {
    title: 'Baobab Advisory · la conquête de l’Est',
    episodes: [
      {
        t: 'Épisode 1 · Nairobi appelle',
        b: 'Un bailleur veut confier au cabinet trois études régionales. Il faut ouvrir un bureau à Nairobi en six semaines.',
        o: [
          { l: 'Ouvrir avec deux consultants locaux', c: 'ancrage', tw: 'Le bureau trouve un contrat dès le deuxième mois.' },
          { l: 'Détacher trois seniors de Kinshasa', c: 'transfert', tw: 'Kinshasa perd deux clients pendant le détachement.' },
          { l: 'Refuser et consolider l’existant', c: 'prudence', tw: 'Le bailleur confie le mandat à un concurrent.' },
        ],
      },
      {
        t: 'Épisode 2 · Le scandale du rapport',
        b: 'Un rapport financé par un ministère est accusé de complaisance. Deux journalistes demandent les sources.',
        o: [
          { l: 'Publier la méthodologie complète', c: 'rigueur', tw: 'La méthodologie devient une référence sectorielle.' },
          { l: 'Opposer la confidentialité du client', c: 'opacite', tw: 'Le bailleur exige un audit externe.' },
          { l: 'Retirer le rapport', c: 'retrait', tw: 'Le retrait est lu comme un aveu.' },
        ],
      },
      {
        t: 'Épisode 3 · Le rachat',
        b: 'Un cabinet international propose de racheter Baobab. Le nom, l’équipe et la mission africaine sont en jeu.',
        o: [
          { l: 'Accepter en gardant la marque et l’équipe', c: 'pragmatisme', tw: 'Le réseau mondial ouvre dix pays, la marque tient.' },
          { l: 'Refuser et lever des fonds propres', c: 'independance', tw: 'La levée réussit, la croissance ralentit.' },
          { l: 'Vendre et partir', c: 'sortie', tw: 'L’équipe fondatrice quitte le cabinet en six mois.' },
        ],
      },
    ],
  },
  scaleup: {
    title: 'Kora Labs · la plateforme qui grandit trop vite',
    episodes: [
      {
        t: 'Épisode 1 · La panne',
        b: 'La plateforme tombe un lundi de paie. Trois cents entreprises clientes sont bloquées.',
        o: [
          { l: 'Tout arrêter pour corriger la cause', c: 'fiabilite', tw: 'Deux jours de perte, zéro client parti.' },
          { l: 'Redémarrer sans diagnostic', c: 'rustine', tw: 'La panne revient en pleine démonstration investisseur.' },
          { l: 'Communiquer avant de corriger', c: 'transparence', tw: 'Les clients apprécient, la presse aussi.' },
        ],
      },
      {
        t: 'Épisode 2 · Le modèle économique',
        b: 'Les clients paient au siège, pas à l’usage. La croissance coûte plus qu’elle ne rapporte.',
        o: [
          { l: 'Passer à un tarif à l’usage', c: 'modele', tw: 'Le revenu par client double en un trimestre.' },
          { l: 'Augmenter les prix de 20 %', c: 'prix', tw: 'Un tiers des petits clients partent.' },
          { l: 'Lever pour financer la croissance', c: 'levee', tw: 'La levée masque le problème pendant six mois.' },
        ],
      },
      {
        t: 'Épisode 3 · L’IA maison',
        b: 'Un modèle concurrent arrive gratuitement. Kora doit choisir sa réponse technologique.',
        o: [
          { l: 'Construire une IA spécialisée métier', c: 'differenciation', tw: 'La précision devient l’argument de vente.' },
          { l: 'S’adosser au modèle gratuit', c: 'dependance', tw: 'Le fournisseur change ses conditions.' },
          { l: 'Ignorer et vendre du service', c: 'service', tw: 'Le service sauve la marge, pas l’image.' },
        ],
      },
    ],
  },
  institution: {
    title: 'Banque de développement · Mission 300',
    episodes: [
      {
        t: 'Épisode 1 · L’électrification',
        b: 'Un programme veut raccorder 300 millions de personnes. Le premier appel d’offres est contesté.',
        o: [
          { l: 'Publier les critères et rouvrir le dépôt', c: 'equite', tw: 'Deux consortiums se retirent, la procédure tient.' },
          { l: 'Attribuer au mieux-disant historique', c: 'habitude', tw: 'La contestation devient politique.' },
          { l: 'Scinder le lot en trois pays', c: 'pragmatisme', tw: 'Le calendrier glisse, la concurrence s’ouvre.' },
        ],
      },
      {
        t: 'Épisode 2 · La dette',
        b: 'Trois États demandent un rééchelonnement. La banque doit choisir entre rigueur et mission.',
        o: [
          { l: 'Rééchelonner contre un plan de réforme', c: 'conditionnalite', tw: 'Les réformes avancent, lentement.' },
          { l: 'Accorder un moratoire simple', c: 'soutien', tw: 'La confiance revient, la notation baisse.' },
          { l: 'Refuser', c: 'rigueur', tw: 'Un État se tourne vers un prêteur non coopératif.' },
        ],
      },
      {
        t: 'Épisode 3 · Le sommet',
        b: 'Le sommet annuel doit trancher : financer l’adaptation climatique ou l’industrialisation.',
        o: [
          { l: 'Un fonds mixte avec indicateurs', c: 'compromis', tw: 'Les deux camps signent, à moitié convaincus.' },
          { l: 'Priorité climat', c: 'climat', tw: 'Les industriels dénoncent un abandon.' },
          { l: 'Priorité industrie', c: 'industrie', tw: 'Les bailleurs verts suspendent deux lignes.' },
        ],
      },
    ],
  },
};

const DEFAULT = 'panafricain';

export function story(empId) {
  return STORIES[empId] || STORIES[DEFAULT];
}

export function episode(empId) {
  const st = story(empId);
  const idx = (weekNumber() - 1) % st.episodes.length;
  return { story: st, index: idx, ep: st.episodes[idx], next: st.episodes[(idx + 1) % st.episodes.length] };
}

function rows(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return res.items || [];
}

async function votes(key) {
  const b = api();
  if (!b) return [];
  try {
    return rows(await b.entities.SeasonVote.filter({ key }, { limit: 200 }));
  } catch (e) {
    return [];
  }
}

export async function openSeason(empId) {
  const id = empId || (S() && S().career && S().career.employer) || DEFAULT;
  const emp = employerOf(id) || { name: story(id).title };
  const { story: st, index, ep, next } = episode(id);
  const key = `${id}:${weekKey()}`;
  const list = await votes(key);
  const user = await me();
  const mine = user ? list.find((v) => v.uid === user.id) : null;
  const counts = ep.o.map((o) => list.filter((v) => v.choice === o.c).length);
  const total = counts.reduce((a, b) => a + b, 0);
  const leader = counts.indexOf(Math.max(...counts));

  bind('snVote', async (i) => {
    const b = api();
    const u = await me();
    if (!b || !u) {
      toast('Connecte-toi pour voter avec les joueurs de ta tour');
      return;
    }
    const choice = ep.o[Number(i)];
    if (!choice) return;
    try {
      await b.entities.SeasonVote.create({ key, city: city().id, employer: id, uid: u.id, choice: choice.c, week: weekKey() });
      const s = S();
      if (s) {
        s.cr = Math.round((s.cr || 0) + 60);
        save();
      }
      mark('season');
      toast('Vote enregistré · +60 crédits');
      openSeason(id);
    } catch (e) {
      toast('Vote impossible pour le moment');
    }
  });

  const opts = ep.o
    .map((o, i) => {
      const pct = total ? Math.round((counts[i] / total) * 100) : 0;
      return `<div class="card" style="cursor:pointer;${mine && mine.choice === o.c ? 'border-color:rgba(233,195,122,.6)' : ''}" onclick="__epAct.snVote(${i})">
        <b>${esc(o.l)}</b>
        <div class="bar" style="margin-top:6px"><i style="width:${pct}%"></i></div>
        <div class="muted">${total ? `${pct} % des voix` : 'Aucun vote pour l’instant'}${mine && mine.choice === o.c ? ' · ton choix' : ''}</div></div>`;
    })
    .join('');

  sheet(
    `Saison · ${emp.name}`,
    `<div class="card"><div class="muted">Épisode ${index + 1} sur ${st.episodes.length} · semaine ${weekKey().slice(6)}</div><b>${esc(ep.t)}</b><div class="muted" style="margin-top:6px">${esc(ep.b)}</div></div>
    <h4>La décision de la tour</h4>${opts}
    <div class="card"><b>${total ? (leader >= 0 ? 'Tendance des votes' : '') : 'Le vote ouvre la semaine'}</b>
      <div class="muted">${total ? `La tour penche pour « ${esc(ep.o[leader].l)} ». Résultat définitif dimanche soir.` : 'Les joueurs de la tour votent toute la semaine. Le résultat s’applique au prochain épisode.'}</div></div>
    <div class="card"><b>À suivre</b><div class="muted">${esc(next.t)} · ${esc(next.b.slice(0, 120))}…</div></div>`
  );
}