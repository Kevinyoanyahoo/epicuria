import { MODELS, HAIRS, BEARDS, stylesFor } from '@/tower/characters/gltf.js';
import { HAIR_COLORS } from '@/tower/characters/headgear.js';

export const isFemale = (look = {}) => (look.gender ? look.gender === 'f' : look.female === true);

// Chaque genre n'a que ses propres coiffures ; afro et locks sont communs.
export const hairsFor = (female) => HAIRS.filter((h) => h.gender === (female ? 'f' : 'h') || h.gender === 'u');
export const beardsFor = () => BEARDS;
export const hairColorsFor = () => HAIR_COLORS;

// Visages : une tête du pack du même genre (squelette identique).
export const facesFor = (female) =>
  MODELS.filter((m) => !!m.female === female).map((m, i) => [m.id, `Visage ${i + 1}`]);

export const shoesFor = (female) =>
  female
    ? [['Escarpins', 2], ['Baskets', 1], ['Bottines', 4]]
    : [['Souliers de ville', 0], ['Baskets', 1], ['Bottines', 3]];

export const accessoriesFor = (female) =>
  female
    ? [
        ['glasses', 'Lunettes'],
        ['scarf', 'Foulard'],
        ['watch', 'Montre'],
        ['bag', 'Sac'],
        ['earrings', 'Boucles d’oreilles'],
        ['necklace', 'Collier'],
        ['jewel', 'Broche'],
        ['casquette', 'Casquette'],
        ['casque', 'Casque de chantier'],
      ]
    : [
        ['glasses', 'Lunettes'],
        ['tie', 'Cravate'],
        ['bowtie', 'Nœud papillon'],
        ['watch', 'Montre'],
        ['scarf', 'Écharpe'],
        ['bag', 'Sacoche'],
        ['casquette', 'Casquette'],
        ['casque', 'Casque de chantier'],
      ];

// Anciennes coiffures enregistrées : ramenées vers les nouvelles du bon genre.
const LEGACY_HAIR = {
  h: { court: 'court', court2: 'court', short: 'court', volume: 'court', degrade: 'fade', fade: 'fade', boucle: 'afro', blond: 'court', casque: 'court', casquette: 'court', ras: 'ras', bald: 'ras', afro: 'afro', locks: 'locks' },
  f: { fa: 'chignon', fb: 'carre', fc: 'carre', fd: 'long', long: 'long', bob: 'carre', bun: 'chignon', braids: 'tresses', wrap: 'foulard', ponytail: 'queue', afro: 'afro', locks: 'locks', tresses: 'tresses', chignon: 'chignon', carre: 'carre', queue: 'queue', foulard: 'foulard' },
};

export function normalizeSelection(look = {}) {
  const female = isFemale(look);
  const styles = stylesFor(female);
  const sourceModel = typeof look.model === 'number' ? MODELS[look.model]?.id : look.model;
  const style = styles.find((s) => s.id === look.style && s.model === sourceModel) || styles.find((s) => s.model === sourceModel) || styles[0];
  const hairs = hairsFor(female);
  const legacyIndex = female ? { 2: 'fb', 3: 'fc', 6: 'long' } : { 0: 'court', 1: 'afro', 2: 'long', 5: 'ras', 9: 'fade' };
  const asked = look.lh || look.hairShape || legacyIndex[look.hs] || 'auto';
  const legacy = LEGACY_HAIR[female ? 'f' : 'h'][asked] || 'auto';
  const lh = hairs.some((h) => h.id === asked) ? asked : hairs.some((h) => h.id === legacy) ? legacy : 'auto';
  const accs = [...new Set([...(Array.isArray(look.accs) ? look.accs : []), look.acc].filter((a) => accessoriesFor(female).some(([id]) => id === a)))].filter(
    // Cravate et nœud papillon ne se portent jamais ensemble.
    (a) => !(a === 'tie' && [].concat(look.accs || [], look.acc || []).indexOf('bowtie') >= 0)
  );
  const shoes = shoesFor(female).some(([, id]) => id === look.shoes) ? look.shoes : female ? 2 : 0;
  // Le choix de visage ne changeait rien : la tête du modèle est conservée.
  const faceSrc = 'auto';
  const facial = !female && BEARDS.some((b) => b.id === look.facial) ? look.facial : 'none';
  const hair = typeof look.hair === 'string' && /^#[0-9a-fA-F]{6}$/.test(look.hair) ? look.hair : '#1c1410';
  return {
    ...look,
    gender: female ? 'f' : 'h',
    female,
    model: style.model,
    style: style.id,
    lh,
    hairShape: lh,
    faceSrc,
    facial,
    hair,
    shoes,
    accs,
    acc: accs[0] || 'none',
  };
}

export function selectionAssets(look) {
  const selected = normalizeSelection(look);
  return [...new Set([selected.model, selected.faceSrc].filter((id) => MODELS.some((m) => m.id === id)))];
}