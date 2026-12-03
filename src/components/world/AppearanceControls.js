// Les anciennes options « pixel » (Visage Alternative/Affirmé, Haut indépendant, Veste
// indépendante…) sont retirées : la création de personnage se fait sur l'avatar 3D,
// en onglets (Identité, Visage, Cheveux, Tenue, Accessoires).
export default function AppearanceControls() {
  const old = document.getElementById('pixelAppearance');
  if (old) old.remove();
}