import * as THREE from 'three';
import { canvas2d, toTexture } from './textures.js';
import { mat } from './props.js';

// Identité africaine : motifs wax dessinés dans un canvas, tapis et œuvres murales.
const cache = new Map();

export function waxTexture(seed = 1) {
  if (cache.has(seed)) return cache.get(seed);
  const [c, g] = canvas2d(256, 256);
  const pal = [
    ['#7d2a38', '#e9c37a'],
    ['#1f4d5c', '#e2b45a'],
    ['#3b2a5a', '#d9a94f'],
    ['#5d3a1f', '#f0d29a'],
  ][Math.abs(seed) % 4];
  g.fillStyle = pal[0];
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = pal[1];
  g.lineWidth = 2.5;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const cx = 32 + x * 64;
      const cy = 32 + y * 64;
      g.beginPath();
      g.moveTo(cx, cy - 21);
      g.lineTo(cx + 21, cy);
      g.lineTo(cx, cy + 21);
      g.lineTo(cx - 21, cy);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, 6, 0, Math.PI * 2);
      g.stroke();
    }
  }
  g.beginPath();
  for (let x = 0; x <= 256; x += 12) g.lineTo(x, 128 + Math.sin(x / 22) * 9);
  g.stroke();
  g.globalAlpha = 0.35;
  g.beginPath();
  for (let x = 0; x <= 256; x += 12) g.lineTo(x, 64 + Math.sin(x / 18) * 6);
  g.stroke();
  g.globalAlpha = 1;
  const tex = toTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cache.set(seed, tex);
  return tex;
}

export function waxRug(w, d, seed = 1) {
  const t = waxTexture(seed).clone();
  t.needsUpdate = true;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(Math.max(1, w / 3.2), Math.max(1, d / 3.2));
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.93, metalness: 0.02 })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.028;
  return m;
}

export function wallArt(w = 1.6, h = 1.1, seed = 2) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.07),
    mat('#8a5a36', { roughness: 0.45, metalness: 0.25 })
  );
  g.add(frame);
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: waxTexture(seed), roughness: 0.78 })
  );
  art.position.z = 0.045;
  g.add(art);
  return g;
}

export function waxCushion(color, seed = 3) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.42), mat(color || '#7d2a38', { roughness: 0.95 }));
  g.add(base);
  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.36),
    new THREE.MeshStandardMaterial({ map: waxTexture(seed), roughness: 0.9 })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.085;
  g.add(top);
  return g;
}