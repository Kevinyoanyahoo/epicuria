import * as THREE from 'three';
import { Lensflare, LensflareElement } from 'three/examples/jsm/objects/Lensflare.js';
import { canvas2d, toTexture } from '../../tower/textures.js';

// Reflet du soleil dans l'objectif : halo principal et cercles secondaires.
let mainTex = null;
let ringTex = null;

function halo() {
  if (mainTex) return mainTex;
  const [c, g] = canvas2d(128, 128);
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,250,230,1)');
  gr.addColorStop(0.25, 'rgba(255,214,150,0.6)');
  gr.addColorStop(0.6, 'rgba(255,160,90,0.16)');
  gr.addColorStop(1, 'rgba(255,140,80,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  mainTex = toTexture(c);
  return mainTex;
}

function ring() {
  if (ringTex) return ringTex;
  const [c, g] = canvas2d(128, 128);
  const gr = g.createRadialGradient(64, 64, 26, 64, 64, 60);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.7, 'rgba(255,226,180,0.35)');
  gr.addColorStop(0.92, 'rgba(180,210,255,0.22)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  ringTex = toTexture(c);
  return ringTex;
}

export function createSunFlare(position) {
  const flare = new Lensflare();
  flare.addElement(new LensflareElement(halo(), 620, 0, new THREE.Color(0xffe6b8)));
  flare.addElement(new LensflareElement(ring(), 120, 0.3, new THREE.Color(0xffc98a)));
  flare.addElement(new LensflareElement(ring(), 60, 0.55, new THREE.Color(0x9ec4ff)));
  flare.addElement(new LensflareElement(ring(), 40, 0.8, new THREE.Color(0xffb066)));
  flare.position.copy(position);
  return flare;
}