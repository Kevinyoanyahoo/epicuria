import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mat } from './props.js';
import { canvas2d, toTexture, bubbleTexture } from './textures.js';

// Avatar 3D stylisé « adulte » : proportions humaines (environ 8 têtes), membres
// fuselés, épaules et taille dessinées, visage détaillé. Même modèle pour le joueur,
// les autres joueurs et les PNJ.
const SHOE = '#1d1922';

// Modèle humain riggé, chargé s'il a été déposé dans public/game-assets/models.
// Sans ce fichier, l'avatar dessiné ci-dessous reste utilisé.
const CHARACTER_URL = '/game-assets/models/pedestrian.glb';
let characterPromise = null;
function loadCharacterGLB() {
  if (!characterPromise) {
    characterPromise = new Promise((resolve) => {
      new GLTFLoader().load(CHARACTER_URL, (g) => resolve(g), undefined, () => resolve(null));
    });
  }
  return characterPromise;
}

// Applique les choix de la création (teint, coiffure, tenue) aux matériaux
// nommés du modèle ; les matières non reconnues gardent leur texture.
function applyLook(root, look) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const out = list.map((m) => {
      const tag = `${m.name || ''} ${o.name || ''}`.toLowerCase();
      let col = null;
      if (/skin|body|head|face|hand|arm/.test(tag)) col = look.skin;
      else if (/hair|beard|brow/.test(tag)) col = look.hair;
      else if (/pant|trouser|jean|leg|skirt/.test(tag)) col = look.pants;
      else if (/shirt|top|jacket|suit|cloth|torso|dress/.test(tag)) col = look.outfit;
      if (!col) return m;
      const c = m.clone();
      c.color = new THREE.Color(col);
      return c;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
}
// Taille de la tête par rapport à l'ancienne tête « jouet » (rayon 0.15).
const HEAD_SCALE = 0.68;

function fitName(g, text, maxW, size) {
  let s = size;
  const width = () => {
    try {
      const m = g.measureText(text);
      return m && typeof m.width === 'number' ? m.width : 0;
    } catch (e) {
      return 0;
    }
  };
  g.font = `700 ${s}px Outfit, Arial, sans-serif`;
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
  const x = (320 - w) / 2;
  const r = 18;
  g.fillStyle = 'rgba(18,13,29,0.72)';
  g.beginPath();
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

const mesh = (geo, m) => new THREE.Mesh(geo, m);

// Profil de révolution : donne des membres et un buste fuselés au lieu de cylindres.
function lathe(profile, material, seg = 14) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  return new THREE.Mesh(new THREE.LatheGeometry(pts, seg), material);
}

function shadeColor(hex, k) {
  return '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
}

function mixColor(a, b, t) {
  return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

export function createAvatar({ name, level, look = {}, isSelf }) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const skin = look.skin || '#c98c5c';
  const hairCol = look.hair || '#1c1410';
  const outfit = look.outfit || '#2a5bd7';
  const outfit2 = look.outfit2 || '#efe7d6';
  const pants = look.pants || '#2a3046';
  const female = !!look.female;
  const skirt = !!look.skirt;
  const style = look.style || 'short';
  const top = look.top || 'suit';
  const accs = Array.isArray(look.accs) ? look.accs : [];
  const has = (id) => accs.indexOf(id) >= 0;

  const skinMat = mat(skin, { roughness: 0.54, metalness: 0 });
  const hairMat = mat(hairCol, { roughness: 0.7 });
  const topMat = mat(outfit, { roughness: 0.74 });
  const lapelMat = mat(shadeColor(outfit, 0.82), { roughness: 0.7 });
  const tieMat = mat(shadeColor(outfit, 0.48), { roughness: 0.58 });
  const secondMat = mat(outfit2, { roughness: 0.7 });
  const pantMat = mat(pants, { roughness: 0.84 });
  const shoeMat = mat(SHOE, { roughness: 0.4, metalness: 0.08 });
  const soleMat = mat('#14121a', { roughness: 0.92 });
  const darkMat = mat('#2a2233', { roughness: 0.8 });
  const metalMat = mat('#d9c48a', { roughness: 0.26, metalness: 0.72 });
  const eyeWhiteMat = mat('#f4ece0', { roughness: 0.22 });
  const eyeMat = mat('#2a1d2b', { roughness: 0.24 });
  const lipMat = mat(mixColor(skin, '#8a3f42', 0.42), { roughness: 0.5 });

  const wide = top === 'boubou' || top === 'trench';
  const sz = wide ? 0.74 : 0.66;

  // Bandeau de tissu qui épouse le buste (chemise, revers, cravate).
  const panel = (yTop, yBot, rTop, rBot, start, len, material, off = 0.004) => {
    const g = new THREE.CylinderGeometry(rTop + off, rBot + off, yTop - yBot, 18, 1, true, start, len);
    const m = new THREE.Mesh(g, material);
    m.position.y = (yTop + yBot) / 2;
    m.scale.z = sz;
    return m;
  };

  /* ---------- jambes ---------- */
  const HIP = 0.92;
  const legs = [];
  const shoeKind = look.shoes || 0;
  [-1, 1].forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.084, HIP, 0);
    const legMat = skirt ? skinMat : pantMat;
    const thigh = lathe([[0.066, -0.46], [0.076, -0.38], [0.088, -0.26], [0.094, -0.14], [0.09, -0.04], [0.074, 0.02]], legMat, 14);
    thigh.scale.z = 0.94;
    pivot.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.46;
    knee.rotation.x = 0.05;
    pivot.add(knee);

    const kneecap = mesh(new THREE.SphereGeometry(0.062, 14, 12), legMat);
    kneecap.scale.z = 0.94;
    knee.add(kneecap);
    const shin = lathe([[0.042, -0.38], [0.05, -0.3], [0.058, -0.19], [0.05, -0.08], [0.057, 0.01]], legMat, 14);
    shin.scale.z = 0.94;
    knee.add(shin);

    const sole = mesh(new THREE.BoxGeometry(0.098, 0.032, 0.265), shoeKind === 1 ? mat('#e8e2d6', { roughness: 0.78 }) : soleMat);
    sole.position.set(0, -0.444, 0.032);
    knee.add(sole);
    const upper = mesh(new THREE.SphereGeometry(0.056, 14, 11), shoeKind === 1 ? mat('#f2ece0', { roughness: 0.6 }) : shoeMat);
    upper.position.set(0, -0.412, 0.038);
    upper.scale.set(0.9, 0.82, 1.95);
    knee.add(upper);
    if (shoeKind === 2) {
      const heel = mesh(new THREE.BoxGeometry(0.044, 0.07, 0.05), shoeMat);
      heel.position.set(0, -0.432, -0.072);
      knee.add(heel);
    }
    body.add(pivot);
    legs.push({ pivot, knee });
  });

  /* ---------- bassin / jupe ---------- */
  if (skirt) {
    const sk = lathe([[0.2, 0.58], [0.214, 0.7], [0.202, 0.82], [0.178, 0.92], [0.152, 1.0], [0.142, 1.07]], topMat, 20);
    sk.scale.z = 0.86;
    body.add(sk);
    const hem = lathe([[0.199, 0.572], [0.206, 0.6]], secondMat, 20);
    hem.scale.z = 0.86;
    body.add(hem);
  } else {
    const hips = mesh(new THREE.SphereGeometry(0.152, 14, 12), pantMat);
    hips.position.set(0, 0.95, 0);
    hips.scale.set(1.04, 0.72, 0.78);
    body.add(hips);
  }

  /* ---------- buste ---------- */
  const torso = lathe(
    [
      [0.148, 0.9],
      [0.142, 1.0],
      [0.132, 1.1],
      [0.146, 1.2],
      [0.16, 1.3],
      [0.166, 1.38],
      [0.16, 1.44],
      [0.132, 1.49],
      [0.092, 1.525],
      [0.04, 1.545],
    ],
    topMat,
    22
  );
  torso.scale.set(wide ? 1.1 : 1, 1, sz);
  body.add(torso);

  [-1, 1].forEach((side) => {
    const d = mesh(new THREE.SphereGeometry(0.076, 14, 12), topMat);
    d.position.set(side * (wide ? 0.178 : 0.172), 1.452, 0);
    d.scale.set(1.02, 0.92, 0.94);
    body.add(d);
  });

  /* ---------- encolure et vêtements ---------- */
  const isShirt = top === 'shirt' || top === 'blouse' || top === 'polo';
  if (isShirt) {
    body.add(panel(1.45, 1.02, 0.161, 0.128, -0.66, 1.32, secondMat, 0.004));
    [1.42, 1.3, 1.18].forEach((y) => {
      const b = mesh(new THREE.SphereGeometry(0.0085, 8, 6), lapelMat);
      b.position.set(0, y, 0.112);
      body.add(b);
    });
    const collar = lathe([[0.068, 1.5], [0.078, 1.55], [0.072, 1.6]], secondMat, 14);
    body.add(collar);
  } else if (top === 'turtleneck') {
    body.add(panel(1.46, 1.04, 0.16, 0.128, -0.6, 1.2, topMat, 0.004));
    body.add(lathe([[0.05, 1.44], [0.062, 1.5], [0.066, 1.57], [0.06, 1.62]], topMat, 14));
  } else {
    body.add(panel(1.46, 1.04, 0.16, 0.128, -0.42, 0.84, secondMat, 0.004));
    const lm = top === 'smoking' ? secondMat : lapelMat;
    body.add(panel(1.45, 1.1, 0.16, 0.134, 0.2, 0.54, lm, 0.013));
    body.add(panel(1.45, 1.1, 0.16, 0.134, -0.74, 0.54, lm, 0.013));
    if (!has('tie') && !has('bowtie') && (top === 'suit' || top === 'blazer' || top === 'smoking')) {
      body.add(panel(1.42, 1.06, 0.163, 0.136, -0.075, 0.15, tieMat, 0.018));
    }
  }

  if (top === 'boubou') {
    const sash = mesh(new THREE.BoxGeometry(0.34, 0.06, 0.235), secondMat);
    sash.position.y = 1.12;
    body.add(sash);
  }
  if (top === 'trench') {
    const belt = mesh(new THREE.BoxGeometry(0.33, 0.055, 0.225), darkMat);
    belt.position.y = 1.11;
    body.add(belt);
  }
  if (top === 'evening' || top === 'dress') {
    const trim = lathe([[0.138, 1.1], [0.146, 1.13], [0.138, 1.16]], secondMat, 22);
    trim.scale.z = sz;
    body.add(trim);
    [-1, 1].forEach((s) => {
      const strap = mesh(new THREE.BoxGeometry(0.026, 0.19, 0.018), secondMat);
      strap.position.set(s * 0.082, 1.44, 0.062);
      strap.rotation.z = s * 0.14;
      body.add(strap);
    });
  }

  const neck = lathe([[0.054, 1.42], [0.061, 1.5], [0.06, 1.57], [0.052, 1.62]], skinMat, 14);
  body.add(neck);

  /* ---------- bras ---------- */
  const arms = [];
  [-1, 1].forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (wide ? 0.192 : 0.186), 1.45, 0);
    const upper = lathe([[0.05, -0.3], [0.054, -0.24], [0.062, -0.1], [0.067, -0.02], [0.06, 0.02]], topMat, 12);
    upper.scale.z = 0.96;
    pivot.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    elbow.rotation.x = 0.15;
    pivot.add(elbow);
    const elbowBall = mesh(new THREE.SphereGeometry(0.052, 12, 10), topMat);
    elbowBall.scale.z = 0.96;
    elbow.add(elbowBall);
    const fore = lathe([[0.033, -0.28], [0.039, -0.2], [0.046, -0.1], [0.05, 0.01]], isShirt ? skinMat : topMat, 12);
    fore.scale.z = 0.96;
    elbow.add(fore);
    if (isShirt) {
      const cuff = mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.028, 12), secondMat);
      cuff.position.y = -0.004;
      elbow.add(cuff);
    }
    const wrist = mesh(new THREE.SphereGeometry(0.033, 10, 8), skinMat);
    wrist.position.y = -0.282;
    wrist.scale.set(0.95, 0.78, 0.8);
    elbow.add(wrist);
    const hand = mesh(new THREE.SphereGeometry(0.044, 12, 10), skinMat);
    hand.position.set(0, -0.318, 0.004);
    hand.scale.set(0.9, 1.06, 0.58);
    elbow.add(hand);
    const thumb = mesh(new THREE.SphereGeometry(0.015, 8, 6), skinMat);
    thumb.position.set(side * -0.028, -0.3, 0.022);
    elbow.add(thumb);
    if (side > 0 && has('watch')) {
      const w = mesh(new THREE.BoxGeometry(0.06, 0.028, 0.06), metalMat);
      w.position.y = -0.262;
      elbow.add(w);
    }
    pivot.rotation.z = side * 0.1;
    body.add(pivot);
    arms.push({ pivot, side, elbow });
  });

  /* ---------- tête ---------- */
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.73;
  body.add(headGroup);

  // Toutes les traits du visage gardent leurs anciennes coordonnées, ramenées à
  // l'échelle de la nouvelle tête : un seul facteur pour un rendu cohérent.
  const face = new THREE.Group();
  face.scale.setScalar(HEAD_SCALE);
  headGroup.add(face);

  const faceShape = look.face || 0;
  const skull = mesh(new THREE.SphereGeometry(0.15, 20, 18), skinMat);
  skull.scale.set(faceShape === 1 ? 1.05 : 1, faceShape === 1 ? 0.97 : 1.07, faceShape === 2 ? 0.9 : 0.97);
  face.add(skull);

  const jaw = mesh(new THREE.SphereGeometry(0.115, 16, 14), skinMat);
  jaw.position.set(0, -0.062, 0.012);
  jaw.scale.set(faceShape === 2 ? 1 : 0.94, 0.78, 0.9);
  face.add(jaw);
  const chin = mesh(new THREE.SphereGeometry(0.044, 12, 10), skinMat);
  chin.position.set(0, -0.108, 0.055);
  chin.scale.set(1.1, 0.7, 0.9);
  face.add(chin);

  [-1, 1].forEach((s) => {
    const cheek = mesh(new THREE.SphereGeometry(0.046, 12, 10), skinMat);
    cheek.position.set(s * 0.072, -0.028, 0.076);
    cheek.scale.set(0.92, 0.62, 0.62);
    face.add(cheek);
    const ear = mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
    ear.position.set(s * 0.148, -0.004, -0.004);
    ear.scale.set(0.42, 1, 0.72);
    face.add(ear);
  });

  // yeux : blanc, iris, paupière
  const eyes = look.eyes || 0;
  [-1, 1].forEach((s) => {
    const white = mesh(new THREE.SphereGeometry(0.026, 14, 12), eyeWhiteMat);
    white.position.set(s * 0.052, 0.012, 0.118);
    white.scale.set(1, eyes === 0 ? 0.78 : 0.92, 0.62);
    face.add(white);
    const iris = mesh(new THREE.SphereGeometry(0.0135, 12, 10), eyeMat);
    iris.position.set(s * 0.052, 0.01, 0.129);
    iris.scale.set(1, 1, 0.5);
    face.add(iris);
    const lid = mesh(new THREE.SphereGeometry(0.03, 12, 10), skinMat);
    lid.position.set(s * 0.052, 0.032, 0.114);
    lid.scale.set(1.05, 0.45, 0.55);
    face.add(lid);
  });

  // sourcils
  const brows = look.brows || 0;
  [-1, 1].forEach((s) => {
    const b = mesh(new THREE.BoxGeometry(0.056, brows === 1 ? 0.009 : brows === 2 ? 0.022 : 0.014, 0.014), hairMat);
    b.position.set(s * 0.052, brows === 2 ? 0.07 : 0.064, 0.133);
    b.rotation.z = s * -0.12;
    face.add(b);
  });

  // nez : arête et bout
  const bridge = mesh(new THREE.BoxGeometry(0.026, 0.078, 0.03), skinMat);
  bridge.position.set(0, 0.012, 0.136);
  bridge.rotation.x = 0.1;
  face.add(bridge);
  const tip = mesh(new THREE.SphereGeometry(0.023, 12, 10), skinMat);
  tip.position.set(0, -0.024, 0.146);
  tip.scale.set(0.95, 0.85, 0.95);
  face.add(tip);

  // lèvres
  const upperLip = mesh(new THREE.BoxGeometry(0.052, 0.011, 0.016), lipMat);
  upperLip.position.set(0, -0.062, 0.132);
  face.add(upperLip);
  const lowerLip = mesh(new THREE.SphereGeometry(0.026, 12, 10), lipMat);
  lowerLip.position.set(0, -0.074, 0.126);
  lowerLip.scale.set(1, 0.5, 0.55);
  face.add(lowerLip);

  if (look.freckles) {
    const fMat = mat(shadeColor(skin, 0.72), { roughness: 0.9 });
    [-0.075, -0.05, -0.025, 0.025, 0.05, 0.075].forEach((x, i) => {
      const d = mesh(new THREE.SphereGeometry(0.008, 6, 5), fMat);
      d.position.set(x, -0.028 + (i % 2) * 0.018, 0.128);
      face.add(d);
    });
  }

  // barbe / moustache
  const facial = look.facial || 'none';
  if (facial !== 'none' && !female) {
    const fMat = mat(hairCol, { roughness: 0.92 });
    if (facial === 'stache') {
      const m = mesh(new THREE.BoxGeometry(0.07, 0.018, 0.02), fMat);
      m.position.set(0, -0.046, 0.136);
      face.add(m);
    } else if (facial === 'goatee') {
      const m = mesh(new THREE.BoxGeometry(0.07, 0.018, 0.02), fMat);
      m.position.set(0, -0.046, 0.136);
      face.add(m);
      const c = mesh(new THREE.BoxGeometry(0.056, 0.06, 0.03), fMat);
      c.position.set(0, -0.108, 0.12);
      face.add(c);
    } else {
      const b = mesh(new THREE.SphereGeometry(0.136, 14, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), fMat);
      b.position.set(0, -0.016, 0.006);
      b.scale.set(1, 1.06, 1);
      face.add(b);
      const m = mesh(new THREE.BoxGeometry(0.072, 0.018, 0.02), fMat);
      m.position.set(0, -0.046, 0.138);
      face.add(m);
    }
  }

  /* ---------- cheveux ---------- */
  const hair = new THREE.Group();
  face.add(hair);
  const cap = (r, scaleY) => {
    const m = mesh(new THREE.SphereGeometry(r, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.68), hairMat);
    m.position.y = 0.012;
    if (scaleY) m.scale.y = scaleY;
    hair.add(m);
    return m;
  };
  if (style === 'short') {
    cap(0.163);
    const fringe = mesh(new THREE.BoxGeometry(0.21, 0.05, 0.06), hairMat);
    fringe.position.set(0, 0.088, 0.113);
    hair.add(fringe);
  } else if (style === 'fade') {
    cap(0.159, 0.86);
    const top = mesh(new THREE.BoxGeometry(0.19, 0.05, 0.17), hairMat);
    top.position.set(0, 0.105, 0.01);
    hair.add(top);
  } else if (style === 'afro') {
    const a = mesh(new THREE.SphereGeometry(0.225, 16, 14), hairMat);
    a.position.y = 0.06;
    a.scale.set(1.05, 0.95, 1);
    hair.add(a);
  } else if (style === 'bald') {
    const shadow = mesh(new THREE.SphereGeometry(0.152, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(hairCol, { roughness: 1 }));
    shadow.position.y = 0.02;
    shadow.scale.y = 0.6;
    hair.add(shadow);
  } else if (style === 'bun') {
    cap(0.16);
    const bun = mesh(new THREE.SphereGeometry(0.085, 12, 10), hairMat);
    bun.position.set(0, 0.02, -0.17);
    hair.add(bun);
  } else if (style === 'bob') {
    cap(0.165);
    const back = mesh(new THREE.BoxGeometry(0.27, 0.24, 0.13), hairMat);
    back.position.set(0, -0.09, -0.04);
    hair.add(back);
  } else if (style === 'long') {
    cap(0.165);
    const long = mesh(new THREE.BoxGeometry(0.26, 0.42, 0.1), hairMat);
    long.position.set(0, -0.2, -0.09);
    hair.add(long);
  } else if (style === 'ponytail') {
    cap(0.162);
    const tail = mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.34, 8), hairMat);
    tail.position.set(0, -0.1, -0.19);
    tail.rotation.x = 0.35;
    hair.add(tail);
  } else if (style === 'locks' || style === 'braids') {
    cap(0.163);
    const n = style === 'locks' ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const lock = mesh(new THREE.CylinderGeometry(0.021, 0.016, style === 'locks' ? 0.36 : 0.3, 6), hairMat);
      lock.position.set(Math.cos(a) * 0.125, -0.13, Math.sin(a) * 0.11 - 0.02);
      hair.add(lock);
    }
  } else if (style === 'wrap') {
    const wrap = mesh(new THREE.CylinderGeometry(0.168, 0.175, 0.2, 14), secondMat);
    wrap.position.y = 0.055;
    hair.add(wrap);
    const knot = mesh(new THREE.SphereGeometry(0.07, 10, 8), secondMat);
    knot.position.set(0.12, 0.14, -0.06);
    hair.add(knot);
  }

  /* ---------- accessoires ---------- */
  if (has('glasses')) {
    const gm = mat('#20202a', { roughness: 0.3, metalness: 0.4 });
    [-0.055, 0.055].forEach((x) => {
      const lens = mesh(new THREE.TorusGeometry(0.037, 0.007, 6, 14), gm);
      lens.position.set(x, 0.012, 0.144);
      face.add(lens);
    });
    const bridgeBar = mesh(new THREE.BoxGeometry(0.05, 0.008, 0.008), gm);
    bridgeBar.position.set(0, 0.014, 0.146);
    face.add(bridgeBar);
  }
  if (has('earrings')) {
    [-1, 1].forEach((s) => {
      const e = mesh(new THREE.SphereGeometry(0.014, 8, 6), metalMat);
      e.position.set(s * 0.148, -0.038, 0.02);
      face.add(e);
    });
  }
  if (has('tie')) {
    const tie = mesh(new THREE.BoxGeometry(0.048, 0.24, 0.014), tieMat);
    tie.position.set(0, 1.3, 0.115);
    body.add(tie);
    const kn = mesh(new THREE.BoxGeometry(0.042, 0.04, 0.024), tieMat);
    kn.position.set(0, 1.455, 0.112);
    body.add(kn);
  }
  if (has('bowtie')) {
    const b1 = mesh(new THREE.BoxGeometry(0.05, 0.032, 0.022), tieMat);
    b1.position.set(-0.032, 1.45, 0.108);
    b1.rotation.z = 0.28;
    const b2 = b1.clone();
    b2.position.x = 0.032;
    b2.rotation.z = -0.28;
    body.add(b1, b2);
  }
  if (has('scarf')) {
    const sc = mesh(new THREE.TorusGeometry(0.072, 0.03, 8, 18), secondMat);
    sc.position.set(0, 1.54, 0);
    sc.rotation.x = Math.PI / 2;
    sc.scale.z = 0.78;
    body.add(sc);
  }
  if (has('necklace') || has('jewel')) {
    [-1, 1].forEach((s) => {
      const chain = mesh(new THREE.BoxGeometry(0.011, 0.12, 0.009), metalMat);
      chain.position.set(s * 0.03, 1.39, 0.112);
      chain.rotation.z = s * 0.3;
      body.add(chain);
    });
    const pendant = mesh(new THREE.SphereGeometry(0.014, 10, 8), metalMat);
    pendant.position.set(0, 1.325, 0.112);
    body.add(pendant);
  }
  if (has('earrings')) {
    [-1, 1].forEach((s) => {
      const e = mesh(new THREE.SphereGeometry(0.014, 8, 6), metalMat);
      e.position.set(s * 0.145, -0.038, 0.02);
      face.add(e);
    });
  }
  if (has('glasses')) {
    const gm = mat('#20202a', { roughness: 0.3, metalness: 0.45 });
    [-0.052, 0.052].forEach((x) => {
      const lens = mesh(new THREE.TorusGeometry(0.036, 0.0075, 6, 14), gm);
      lens.position.set(x, 0.012, 0.14);
      face.add(lens);
    });
    const br = mesh(new THREE.BoxGeometry(0.05, 0.008, 0.008), gm);
    br.position.set(0, 0.014, 0.142);
    face.add(br);
  }
  if (has('bag')) {
    const strap = mesh(new THREE.BoxGeometry(0.018, 0.5, 0.018), darkMat);
    strap.position.set(0.1, 1.24, 0.1);
    strap.rotation.z = 0.16;
    body.add(strap);
    const bag = mesh(new THREE.BoxGeometry(0.13, 0.15, 0.055), darkMat);
    bag.position.set(0.175, 1.02, 0.055);
    body.add(bag);
  }

  /* ---------- modèle riggé, s'il est disponible ---------- */
  let mixer = null;
  let actions = {};
  let currentAction = '';
  const setAction = (name) => {
    if (!mixer || !actions[name] || currentAction === name) return;
    const next = actions[name];
    next.reset().fadeIn(0.18).play();
    if (actions[currentAction]) actions[currentAction].fadeOut(0.18);
    currentAction = name;
  };

  loadCharacterGLB().then((gltf) => {
    if (!gltf || !gltf.scene) return;
    try {
      const model = cloneRig(gltf.scene);
      model.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          o.frustumCulled = false;
        }
      });
      applyLook(model, { skin, hair: hairCol, outfit, pants });
      // Mise à l'échelle du modèle puis appui exact au sol.
      const box = new THREE.Box3().setFromObject(model);
      const k = 1.85 / Math.max(0.001, box.max.y - box.min.y);
      model.scale.setScalar(k);
      model.position.y = -box.min.y * k;
      body.visible = false;
      group.add(model);
      mixer = new THREE.AnimationMixer(model);
      gltf.animations.forEach((clip) => {
        const n = clip.name.toLowerCase();
        const a = mixer.clipAction(clip);
        if (/run|cour/.test(n)) actions.run = a;
        else if (/walk|marche|jog/.test(n)) actions.walk = a;
        else if (/talk|parl|speak|gest/.test(n)) actions.talk = a;
        else if (/idle|attente|breath|stand/.test(n)) actions.idle = a;
        else if (!actions.idle) actions.idle = a;
      });
      setAction('idle');
    } catch (e) {
      mixer = null;
      actions = {};
      body.visible = true;
    }
  });

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  // Les détails du visage ne pèsent pas dans la carte d'ombres.
  face.traverse((o) => {
    if (o.isMesh && o !== skull) o.castShadow = false;
  });

  /* ---------- étiquette ---------- */
  const plate = new THREE.Sprite(new THREE.SpriteMaterial({ map: plateTexture(name, level, isSelf), transparent: true, depthWrite: false }));
  plate.scale.set(2.3, 0.52, 1);
  plate.position.y = 2.04;
  group.add(plate);

  // Attitude d'attente propre à chaque personnage (montre, bras croisés, téléphone).
  const hash = (s) => {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  };
  const idleKind = ['watch', 'arms', 'phone', 'none'][hash(String(name || 'x') + (level || 1)) % 4];

  let bubble = null;
  let bubbleUntil = 0;
  let phase = 0;
  let waveUntil = 0;
  let idleT = Math.random() * 6;

  return {
    group,
    height: 1.85,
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
      bubble.position.y = 2.5;
      group.add(bubble);
      bubbleUntil = performance.now() + Math.max(4200, Math.min(9000, 2200 + String(text).length * 55));
    },
    wave() {
      waveUntil = performance.now() + 1700;
    },
    update(dt, moving, speed = 1) {
      idleT += dt;
      phase += dt * (moving ? 8.4 * speed : 4);
      const swing = moving ? Math.sin(phase) * 0.58 : 0;
      legs.forEach((leg, i) => {
        const a = i === 0 ? swing : -swing;
        leg.pivot.rotation.x = a;
        // Le genou se plie seulement quand la jambe part vers l'avant.
        leg.knee.rotation.x = 0.05 + Math.max(0, -a) * 1.15;
      });
      const waving = performance.now() < waveUntil;
      if (mixer) {
        mixer.update(dt);
        setAction(waving ? 'talk' : moving ? (speed > 1.2 ? 'run' : 'walk') : 'idle');
      }
      const doing = !moving && idleT % 9 > 5.4;
      arms.forEach(({ pivot, side }) => {
        if (waving && side > 0) {
          pivot.rotation.x = 0;
          pivot.rotation.z = -2.15 + Math.sin(idleT * 16) * 0.16;
          return;
        }
        if (doing && idleKind === 'arms') {
          pivot.rotation.x = 0.92;
          pivot.rotation.z = side * 0.62;
          return;
        }
        if (doing && idleKind === 'watch' && side < 0) {
          pivot.rotation.x = 1.12;
          pivot.rotation.z = -0.28;
          return;
        }
        if (doing && idleKind === 'phone') {
          pivot.rotation.x = 0.82;
          pivot.rotation.z = -side * 0.3;
          return;
        }
        pivot.rotation.x = -swing * 0.72 * (side > 0 ? 1 : -1);
        pivot.rotation.z = side * 0.1 + Math.sin(idleT * 1.6) * 0.015;
      });
      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.042 : Math.sin(idleT * 1.7) * 0.011;
      torso.rotation.x = moving ? 0.06 : Math.sin(idleT * 1.5) * 0.012;
      headGroup.rotation.y = moving ? Math.sin(phase * 0.5) * 0.06 : Math.sin(idleT * 0.8) * 0.08;
      headGroup.rotation.x = moving ? 0.03 : doing && (idleKind === 'watch' || idleKind === 'phone') ? 0.24 : 0;
      if (moving && speed > 1.2) body.rotation.x = 0.05;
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

// (helpers ci-dessus)