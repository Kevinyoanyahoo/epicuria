import * as THREE from 'three';
import { ROOM } from './config.js';

// Montée en gamme visuelle : lumière de fin d'après-midi, reflets et paliers de luxe.
export const TIERS = [
  {
    key: 'standard',
    name: 'Open space',
    exposure: 1.32,
    sun: '#ffd3a4',
    sunGain: 1.0,
    hemiSky: '#ffd2a6',
    hemiGround: '#8a7154',
    amb: 1.0,
    lamp: '#ffe0b8',
    floorRough: 0.94,
    floorMetal: 0.03,
    accent: '#c9a06a',
    glow: 0.3,
    reflect: 0.04,
  },
  {
    key: 'business',
    name: 'Bois & laiton',
    exposure: 1.36,
    sun: '#ffc78c',
    sunGain: 1.08,
    hemiSky: '#ffc694',
    hemiGround: '#7d5f3e',
    amb: 0.94,
    lamp: '#ffd79c',
    floorRough: 0.66,
    floorMetal: 0.1,
    accent: '#d9a94f',
    glow: 0.45,
    reflect: 0.12,
  },
  {
    key: 'prestige',
    name: 'Marbre & verre',
    exposure: 1.4,
    sun: '#ffbf82',
    sunGain: 1.14,
    hemiSky: '#ffc494',
    hemiGround: '#6f5b46',
    amb: 0.9,
    lamp: '#ffe6c2',
    floorRough: 0.22,
    floorMetal: 0.28,
    accent: '#e8c887',
    glow: 0.6,
    reflect: 0.35,
  },
  {
    key: 'comex',
    name: 'COMEX · or & verre',
    exposure: 1.44,
    sun: '#ffb974',
    sunGain: 1.2,
    hemiSky: '#ffbf8c',
    hemiGround: '#6b5642',
    amb: 0.86,
    lamp: '#ffeccd',
    floorRough: 0.14,
    floorMetal: 0.42,
    accent: '#f3d79b',
    glow: 0.75,
    reflect: 0.5,
  },
];

export function tierFor(floorId) {
  const id = Number(floorId) || 0;
  if (id >= 18) return TIERS[3];
  if (id >= 12) return TIERS[2];
  if (id >= 5) return TIERS[1];
  return TIERS[0];
}

let envTex = null;
// Carte d'environnement minimale : elle donne aux sols en marbre et au laiton
// un reflet chaud, sans coût de rendu supplémentaire une fois calculée.
export function envMap(renderer) {
  if (envTex || !renderer) return envTex;
  try {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#ffe2b8');
    grd.addColorStop(0.42, '#ffa96b');
    grd.addColorStop(0.53, '#5a4460');
    grd.addColorStop(1, '#20182b');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    envTex = pmrem.fromEquirectangular(tex).texture;
    pmrem.dispose();
    tex.dispose();
  } catch (e) {
    envTex = null;
  }
  return envTex;
}

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,238,206,1)');
  grd.addColorStop(0.35, 'rgba(255,206,142,0.55)');
  grd.addColorStop(1, 'rgba(255,180,110,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

export function glowSprite(color, size, opacity) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      color: color || '#ffd9a4',
      transparent: true,
      opacity: opacity == null ? 0.5 : opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  s.scale.set(size, size, 1);
  return s;
}

// Éclairage de la tour : soleil rasant par les baies, plafonniers chauds, ombres douces.
export function createRig(scene, quality, renderer) {
  const shadows = quality.level !== 'low';
  const amb = new THREE.AmbientLight(0xffe7cc, 1.0);
  const hemi = new THREE.HemisphereLight(0xffd0a0, 0x8a7154, 1.05);
  const sun = new THREE.DirectionalLight(0xffd3a4, 1.45);
  sun.position.set(28, 34, 40);
  if (shadows) {
    sun.castShadow = true;
    const size = quality.level === 'high' ? 2048 : 1024;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.camera.left = -26;
    sun.shadow.camera.right = 26;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -24;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 3;
    sun.shadow.camera.updateProjectionMatrix();
  }
  const lamps = [];
  const spots = [
    [0, ROOM.h - 0.55, 0, 62],
    [9.5, ROOM.h - 0.55, -6, 44],
    [-9.5, ROOM.h - 0.55, 6, 44],
  ];
  spots.forEach(([x, y, z, dist]) => {
    const l = new THREE.PointLight(0xffdcaa, 0.95, dist, 2);
    l.position.set(x, y, z);
    scene.add(l);
    lamps.push(l);
  });
  scene.add(amb, hemi, sun);

  let tier = TIERS[0];
  const glows = [];
  const state = {
    amb,
    hemi,
    sun,
    lamps,
    get tier() {
      return tier;
    },
    setTier(next) {
      tier = next || TIERS[0];
      if (renderer) renderer.toneMappingExposure = tier.exposure;
      amb.color.set('#ffe7cc');
      hemi.color.set(tier.hemiSky);
      hemi.groundColor.set(tier.hemiGround);
      sun.color.set(tier.sun);
      lamps.forEach((l) => l.color.set(tier.lamp));
      if (renderer && scene) {
        const map = envMap(renderer);
        if (map) scene.environment = map;
      }
      glows.forEach((g) => g.material.color.set(tier.accent));
    },
    // Halos additifs : un « bloom » léger, sans passe de post-traitement.
    addGlow(parent, x, y, z, size, color) {
      if (quality.level === 'low') return null;
      const s = glowSprite(color || tier.accent, size, 0.32 + tier.glow * 0.35);
      s.position.set(x, y, z);
      parent.add(s);
      glows.push(s);
      return s;
    },
    clearGlows() {
      glows.forEach((g) => {
        if (g.parent) g.parent.remove(g);
        g.material.dispose();
      });
      glows.length = 0;
    },
    tick(sky) {
      const light = sky && typeof sky.light === 'number' ? sky.light : 0.6;
      const warm = sky && typeof sky.warm === 'number' ? sky.warm : 0.5;
      sun.intensity = (0.85 + light * 0.85) * tier.sunGain;
      sun.position.set(24 + warm * 10, 26 + light * 18, 34 + warm * 8);
      amb.intensity = 0.86 + light * 0.24 + (tier.key === 'standard' ? 0.06 : 0);
      hemi.intensity = 0.8 + light * 0.3;
      lamps.forEach((l, i) => {
        l.intensity = (0.75 + (1 - light) * 0.55) * (1 - i * 0.08);
      });
    },
  };
  return state;
}

// Fondu entre deux scènes (étages, missions, comité).
export function createFade(parent) {
  const el = document.createElement('div');
  el.id = 'twFade';
  el.style.cssText =
    'position:fixed;inset:0;z-index:44;pointer-events:none;opacity:0;transition:opacity .22s ease;background:radial-gradient(120% 90% at 50% 40%,#1d1428,#0d0913)';
  parent.appendChild(el);
  let busy = false;
  return {
    el,
    async to(cb, ms = 240) {
      if (busy) {
        if (cb) cb();
        return;
      }
      busy = true;
      el.style.opacity = '1';
      await new Promise((r) => setTimeout(r, ms));
      try {
        if (cb) await cb();
      } finally {
        el.style.opacity = '0';
        await new Promise((r) => setTimeout(r, ms));
        busy = false;
      }
    },
  };
}