// Compatibilité des articles déjà possédés avec le catalogue 3D commun.
export function wardrobeStyle(look, garment) {
  const female = look.gender === 'f';
  const styles = female
    ? { 0: 'blazer', 1: 'blazer', 2: 'casual-ville', 3: 'casual-urbain', 4: 'robe-claire', 5: 'robe-soiree', 6: 'debardeur-pro', 7: 'casual-ville', 8: 'debardeur-sable', 9: 'veste-coloree', 10: 'blazer' }
    : { 0: 'costume-nuit', 1: 'costume-cintre', 2: 'chemise', 3: 'sweat', 7: 'decontracte', 8: 'chemise', 9: 'costume-cintre', 10: 'decontracte', 11: 'smoking' };
  return styles[garment];
}
export function wardrobeHair(look, hair) {
  const hairs = look.gender === 'f'
    ? { 0: 'fb', 1: 'fd', 2: 'fa', 3: 'fb', 4: 'fc', 5: 'ras', 6: 'fc', 7: 'fd', 8: 'fa', 9: 'fb', 10: 'fd' }
    : { 0: 'court', 1: 'volume', 2: 'long', 4: 'boucle', 5: 'ras', 7: 'volume', 9: 'degrade' };
  return hairs[hair];
}