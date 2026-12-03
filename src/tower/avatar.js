import * as THREE from 'three';
import { mat } from './props.js';
import { canvas2d, toTexture, bubbleTexture } from './textures.js';

// Avatar low-poly soigné : mêmes volumes pour le joueur, les autres joueurs et les PNJ.
const DARK = '#2a2233';
const SHOE = '#241d2c';

function fitName(g, text, maxW, size) {
  let s = size;
  g.font = `700 ${s}px Outfit, Arial, sans-serif`;
  const width = () => {
    try {
      const m = g.measureText(text);
      return m && typeof m.width === 'number' ? m.width : 0;
    } catch (e) {
      return 0;
    }
  };
  while (width() > maxW && s > 11) {
    s -= 1;
    g.font = `700 ${s}px Outfit, Arial, sans-serif`;
  }
  return s;
}

function plateTexture(name, level, isSelf) {
  const [c, g] = canvas2d(320, 72);
  const label = level ? `${String(name).slice(0, 16)} · niv ${level}` : String(name || '').slice(0, 16);
  const w = Math.min(300, 40 + label.length * 9);
  g.fillStyle = 'rgba(18,13,29,0.72)';
  g.beginPath();
  const x = (320 - w) / 2;
  const r = 18;
  g.moveTo(x + r, 14);
  g.arcTo(x + w, 14, x + w, 58, r);
  g.arcTo(x + w, 58, x, 58, r);
  g.arcTo(x, 58, x, 14, r);
  g.arcTo(x, 14, x + w, 14, r);
  g.closePath();
  g.fill();
  g.strokeStyle = isSelf ? 'rgba(233,195,122,.85)' : 'rgba(255,255,255,.28)';
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = isSelf ? '#f9e6ba' : '#e7e0ee';
  const size = fitName(g, label, w - 24, 26);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${size}px Outfit, Arial, sans-serif`;
  g.fillText(label, 160, 37);
  return toTexture(c);
}

export function createAvatar({ name, level, look, isSelf }) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const skin = look.skin || '#c98c5c';
  const hairCol = look.hair || '#1c1410';
  const outfit = look.outfit || '#2a5bd7';
  const pants = look.pants || DARK;
  const female = !!look.female;

  const skinMat = mat(skin, { roughness: 0.72 });
  const hairMat = mat(hairCol, { roughness: 0.85 });
  const topMat = mat(outfit, { roughness: 0.8 });
  const pantMat = mat(pants, { roughness: 0.86 });
  const shoeMat = mat(SHOE, { roughness: 0.7 });

  /* ---------- jambes ---------- */
  const legs = [];
  [-0.105, 0.105].forEach((x, i) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.9, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.07, 0.78, 7), female && look.skirt ? skinMat : pantMat);
    leg.position.y = -0.39;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.26), shoeMat);
    shoe.position.set(0, -0.81, 0.04);
    pivot.add(shoe);
    body.add(pivot);
    legs.push(pivot);
  });

  /* ---------- bassin et buste ---------- */
  if (female && look.skirt) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.31, 0.42, 9), topMat);
    skirt.position.y = 0.72;
    body.add(skirt);
  } else {
    const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.185, 0.2, 9), pantMat);
    hips.position.y = 0.92;
    body.add(hips);
  }

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.195, 0.6, 10), topMat);
  torso.position.y = 1.28;
  body.add(torso);

  // Chemise et revers : détails clairs, pas de grandes surfaces noires.
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.04), mat('#f4eee2', { roughness: 0.9 }));
  shirt.position.set(0, 1.36, 0.195);
  body.add(shirt);
  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.03), mat(outfit, { roughness: 0.75 }));
  lapelL.position.set(-0.07, 1.37, 0.2);
  lapelL.rotation.z = 0.18;
  body.add(lapelL);
  const lapelR = lapelL.clone();
  lapelR.position.x = 0.07;
  lapelR.rotation.z = -0.18;
  body.add(lapelR);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.1, 8), skinMat);
  neck.position.y = 1.6;
  body.add(neck);

  /* ---------- bras ---------- */
  const arms = [];
  [-1, 1].forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.245, 1.5, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.56, 7), topMat);
    sleeve.position.y = -0.28;
    pivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), skinMat);
    hand.position.y = -0.6;
    pivot.add(hand);
    pivot.rotation.z = side * 0.08;
    body.add(pivot);
    arms.push({ pivot, side });
  });

  /* ---------- tête ---------- */
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.78;
  body.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), skinMat);
  head.scale.set(1, 1.06, 0.96);
  headGroup.add(head);

  const eyeMat = mat('#241a2e', { roughness: 0.4 });
  [-0.055, 0.055].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), eyeMat);
    eye.position.set(x, 0.012, 0.132);
    headGroup.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.012), mat(hairCol, { roughness: 0.9 }));
    brow.position.set(x, 0.062, 0.135);
    headGroup.add(brow);
  });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 5), skinMat);
  nose.position.set(0, -0.005, 0.152);
  nose.rotation.x = Math.PI / 2;
  headGroup.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.013, 0.012), mat('#8a4a44', { roughness: 0.8 }));
  mouth.position.set(0, -0.062, 0.135);
  headGroup.add(mouth);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.163, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.66), hairMat);
  hairCap.position.y = 0.012;
  headGroup.add(hairCap);
  const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.06), hairMat);
  fringe.position.set(0, 0.085, 0.115);
  headGroup.add(fringe);
  if (female) {
    const longHair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.09), hairMat);
    longHair.position.set(0, -0.16, -0.08);
    headGroup.add(longHair);
  }

  /* ---------- étiquette ---------- */
  const plate = new THREE.Sprite(new THREE.SpriteMaterial({ map: plateTexture(name, level, isSelf), transparent: true, depthWrite: false }));
  plate.scale.set(2.3, 0.52, 1);
  plate.position.y = 2.16;
  group.add(plate);

  let bubble = null;
  let bubbleUntil = 0;
  let phase = 0;
  let waveUntil = 0;
  let idleT = Math.random() * 6;

  return {
    group,
    height: 1.95,
    setLabel(nextName, nextLevel) {
      plate.material.map.dispose();
      plate.material.map = plateTexture(nextName, nextLevel, isSelf);
      plate.material.needsUpdate = true;
    },
    setBubble(text, from) {
      if (bubble) {
        group.remove(bubble);
        bubble.material.map.dispose();
        bubble.material.dispose();
        bubble = null;
      }
      bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTexture(from || '', text), transparent: true, depthWrite: false }));
      bubble.scale.set(3.6, 1.12, 1);
      bubble.position.y = 2.62;
      group.add(bubble);
      bubbleUntil = performance.now() + Math.max(4200, Math.min(9000, 2200 + String(text).length * 55));
    },
    wave() {
      waveUntil = performance.now() + 1700;
    },
    update(dt, moving, speed = 1) {
      idleT += dt;
      const running = moving ? speed : 0;
      phase += dt * (moving ? 8.4 * speed : 4);
      const swing = moving ? Math.sin(phase) * 0.62 : 0;

      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;

      const waving = performance.now() < waveUntil;
      arms.forEach(({ pivot, side }) => {
        if (waving && side > 0) {
          pivot.rotation.x = 0;
          pivot.rotation.z = -2.15 + Math.sin(idleT * 16) * 0.16;
        } else {
          pivot.rotation.x = -swing * 0.72 * (side > 0 ? 1 : -1);
          pivot.rotation.z = side * 0.08 + Math.sin(idleT * 1.6) * 0.015;
        }
      });

      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.045 : Math.sin(idleT * 1.7) * 0.012;
      torso.rotation.x = moving ? 0.06 : Math.sin(idleT * 1.5) * 0.012;
      headGroup.rotation.y = moving ? Math.sin(phase * 0.5) * 0.06 : Math.sin(idleT * 0.8) * 0.08;
      headGroup.rotation.x = moving ? 0.03 : 0;
      if (running > 1.2) body.rotation.x = 0.05;
      else body.rotation.x *= 0.9;

      if (bubble && performance.now() > bubbleUntil) {
        group.remove(bubble);
        bubble.material.map.dispose();
        bubble.material.dispose();
        bubble = null;
      }
    },
    dispose() {
      if (bubble) {
        bubble.material.map.dispose();
        bubble.material.dispose();
      }
      plate.material.map.dispose();
      plate.material.dispose();
    },
  };
}