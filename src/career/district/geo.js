import * as THREE from 'three';
import { canvas2d } from '../../tower/textures.js';

// Briques géométriques partagées par les tours et la ville : UV à l'échelle
// réelle, fenêtres vitrées avec cadres, occlusion ambiante au pied des murs.

export function rng(seed) {
  let s = Math.max(1, Math.floor(seed) || 1) % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const boxCache = new Map();

// Boîte dont les UV sont mises à l'échelle par face : une texture de 4 m couvre
// toujours 4 m au sol, quelle que soit la dimension du bâtiment.
export function tiledBox(w, h, d, tile = 4) {
  const key = `${w.toFixed(2)}|${h.toFixed(2)}|${d.toFixed(2)}|${tile}`;
  if (boxCache.has(key)) return boxCache.get(key);
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    const [u, v] = dims[f];
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * (u / tile), uv.getY(k) * (v / tile));
    }
  }
  uv.needsUpdate = true;
  if (boxCache.size < 400) boxCache.set(key, g);
  return g;
}

let sharedMats = null;
export function windowMaterials() {
  if (!sharedMats) {
    sharedMats = {
      frame: new THREE.MeshStandardMaterial({ color: '#3a342c', roughness: 0.58, metalness: 0.34 }),
      glass: new THREE.MeshStandardMaterial({ color: '#2c4453', roughness: 0.05, metalness: 0.6, envMapIntensity: 1.25 }),
      lit: new THREE.MeshBasicMaterial({ color: '#ffd9a0' }),
    };
  }
  return sharedMats;
}

const FRAME_GEO = new THREE.BoxGeometry(1, 1, 0.18);
const PANE_GEO = new THREE.PlaneGeometry(1, 1);
const UP = new THREE.Vector3(0, 1, 0);
const NORMALS = [
  [0, 0, 1],
  [0, 0, -1],
  [1, 0, 0],
  [-1, 0, 0],
];

// Grille de fenêtres sur les quatre faces : cadre de menuiserie, vitrage qui
// reflète le ciel, et une part d'allumées à la tombée du jour.
export function addWindowGrid(g, { w, d, y0, y1, cols, rows, seed = 1, lit = 0.4 }) {
  if (y1 <= y0 || cols < 1 || rows < 1) return;
  const r = rng(seed);
  const mats = windowMaterials();
  const rowH = (y1 - y0) / rows;
  const frames = [];
  const panes = [];
  const lights = [];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();

  for (let f = 0; f < 4; f++) {
    const faceW = f % 2 === 0 ? w : d;
    const cw = faceW / cols;
    const ww = Math.min(cw * 0.66, 2.9);
    const wh = Math.min(rowH * 0.6, 2.1);
    if (ww < 0.4 || wh < 0.3) continue;
    const n = NORMALS[f];
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const along = -faceW / 2 + cw * (i + 0.5);
        const y = y0 + rowH * (j + 0.5);
        if (f === 0) p.set(along, y, d / 2 + 0.05);
        else if (f === 1) p.set(along, y, -d / 2 - 0.05);
        else if (f === 2) p.set(w / 2 + 0.05, y, along);
        else p.set(-w / 2 - 0.05, y, along);
        q.setFromAxisAngle(UP, Math.atan2(n[0], n[2]));
        s.set(ww + 0.3, wh + 0.3, 1);
        frames.push(m4.clone().compose(p, q, s));
        p.set(p.x + n[0] * 0.1, y, p.z + n[2] * 0.1);
        s.set(ww, wh, 1);
        (r() < lit ? lights : panes).push(m4.clone().compose(p, q, s));
      }
    }
  }

  const push = (list, geo, mat) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((mm, i) => im.setMatrixAt(i, mm));
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    g.add(im);
  };
  push(frames, FRAME_GEO, mats.frame);
  push(panes, PANE_GEO, mats.glass);
  push(lights, PANE_GEO, mats.lit);
}

let aoTex = null;
function aoTexture() {
  if (aoTex) return aoTex;
  const [c, g] = canvas2d(128, 128);
  const gr = g.createRadialGradient(64, 64, 16, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.62)');
  gr.addColorStop(0.55, 'rgba(0,0,0,0.3)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  aoTex = new THREE.CanvasTexture(c);
  aoTex.colorSpace = THREE.SRGBColorSpace;
  return aoTex;
}

// Ombre de contact au pied d'un mur : l'occlusion ambiante que l'ombre du soleil
// ne donne pas (coin d'ombre, base des façades).
export function contactShadow(w, d, opacity = 0.7) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.4, d * 1.4),
    new THREE.MeshBasicMaterial({ map: aoTexture(), transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.04;
  m.renderOrder = 2;
  return m;
}