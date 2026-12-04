import { MODELS, HAIRS, stylesFor } from '@/tower/characters/gltf.js';

export const isFemale = (look = {}) => look.gender ? look.gender === 'f' : look.female === true;
export const hairsFor = (female) => HAIRS.filter((h) => !h.from || MODELS.some((m) => m.id === h.from && !!m.female === female));
export const shoesFor = (female) => female
  ? [['Baskets', 1], ['Escarpins', 2], ['Bottines', 4]]
  : [['Derbies', 0], ['Baskets', 1], ['Bottines', 3]];
export const accessoriesFor = (female) => female
  ? [['glasses', 'Lunettes'], ['scarf', 'Foulard'], ['watch', 'Montre'], ['bag', 'Sac'], ['earrings', 'Boucles d’oreilles'], ['necklace', 'Collier'], ['jewel', 'Broche']]
  : [['glasses', 'Lunettes'], ['tie', 'Cravate'], ['bowtie', 'Nœud papillon'], ['watch', 'Montre'], ['scarf', 'Écharpe'], ['bag', 'Sacoche']];

export function normalizeSelection(look = {}) {
  const female = isFemale(look);
  const styles = stylesFor(female);
  const sourceModel = typeof look.model === 'number' ? MODELS[look.model]?.id : look.model;
  const style = styles.find((s) => s.id === look.style && s.model === sourceModel) || styles.find((s) => s.model === sourceModel) || styles[0];
  const hairs = hairsFor(female);
  const legacyHair = female ? { 2: 'fa', 3: 'fb', 6: 'fc', 7: 'fd' } : { 0: 'court', 1: 'volume', 2: 'long', 5: 'ras', 9: 'degrade' };
  const requestedHair = look.lh || look.hairShape || legacyHair[look.hs] || 'auto';
  const lh = hairs.some((h) => h.id === requestedHair) ? requestedHair : 'auto';
  const accs = [...new Set([...(Array.isArray(look.accs) ? look.accs : []), look.acc].filter((a) => accessoriesFor(female).some(([id]) => id === a)))];
  const shoes = shoesFor(female).some(([, id]) => id === look.shoes) ? look.shoes : female ? 2 : 0;
  const faceSrc = MODELS.some((m) => m.id === look.faceSrc && !!m.female === female) ? look.faceSrc : 'auto';
  return { ...look, gender: female ? 'f' : 'h', female, model: style.model, style: style.id, lh, hairShape: lh, faceSrc, shoes, accs, acc: accs[0] || 'none' };
}

export function selectionAssets(look) {
  const selected = normalizeSelection(look);
  return [...new Set([selected.model, HAIRS.find((h) => h.id === selected.lh)?.from, selected.faceSrc].filter((id) => MODELS.some((m) => m.id === id)))];
}