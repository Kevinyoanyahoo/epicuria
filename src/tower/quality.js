// Trois profils de qualité choisis automatiquement selon l'appareil.
// Les téléphones récents gardent une image nette : la finesse de rendu (dpr)
// n'est plus bridée à 1, même sur le profil le plus léger.
const PRESETS = {
  low: { level: 'low', dpr: 1.5, buildings: 54, palms: 10, lamps: 0, fogFar: 210, antialias: true, skySegments: 14, citySpan: 280 },
  medium: { level: 'medium', dpr: 1.7, buildings: 84, palms: 16, lamps: 2, fogFar: 250, antialias: true, skySegments: 20, citySpan: 350 },
  high: { level: 'high', dpr: 2, buildings: 126, palms: 22, lamps: 4, fogFar: 300, antialias: true, skySegments: 26, citySpan: 430 },
};

export function detectQuality() {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 4;
  const ua = String(nav.userAgent || '');
  const mobile = /Android|iPhone|iPad|iPod|Mobile|Silk/i.test(ua) || ((nav.maxTouchPoints || 0) > 1 && window.innerWidth < 900);
  const small = Math.min(window.innerWidth || 0, window.innerHeight || 0) < 380;

  // Safari mobile n'expose pas deviceMemory : on se fie au nombre de cœurs,
  // pour ne plus traiter les iPhone récents comme des appareils faibles.
  if (mobile) return cores >= 4 && !small ? PRESETS.medium : PRESETS.low;
  if (cores >= 8 && mem >= 8) return PRESETS.high;
  return PRESETS.medium;
}

export const QUALITY_ORDER = ['low', 'medium', 'high'];

export function preset(name) {
  return PRESETS[name] || PRESETS.medium;
}