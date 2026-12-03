// Trois profils de qualité choisis automatiquement selon l'appareil.
const PRESETS = {
  low: { level: 'low', dpr: 1, buildings: 46, palms: 8, lamps: 0, fogFar: 190, antialias: false, skySegments: 12, citySpan: 260 },
  medium: { level: 'medium', dpr: 1.25, buildings: 78, palms: 14, lamps: 2, fogFar: 240, antialias: true, skySegments: 18, citySpan: 340 },
  high: { level: 'high', dpr: 1.75, buildings: 120, palms: 20, lamps: 4, fogFar: 300, antialias: true, skySegments: 24, citySpan: 420 },
};

export function detectQuality() {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 4;
  const ua = String(nav.userAgent || '');
  const mobile = /Android|iPhone|iPad|iPod|Mobile|Silk/i.test(ua) || ((nav.maxTouchPoints || 0) > 1 && window.innerWidth < 900);

  if (mobile) return cores >= 8 && mem >= 6 ? PRESETS.medium : PRESETS.low;
  if (cores >= 8 && mem >= 8) return PRESETS.high;
  return PRESETS.medium;
}

export const QUALITY_ORDER = ['low', 'medium', 'high'];

export function preset(name) {
  return PRESETS[name] || PRESETS.medium;
}