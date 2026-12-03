import * as THREE from 'three';
import { mat } from './props.js';
import { canvas2d, toTexture, bubbleTexture } from './textures.js';

// Avatar low-poly : même modèle pour le joueur, les autres joueurs et les PNJ.
// `look` accepte la description riche de lookFrom() comme l'ancienne forme simple.
const SHOE = '#241d2c';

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

  const skinMat = mat(skin, { roughness: 0.62 });
  const hairMat = mat(hairCol, { roughness: 0.85 });
  const topMat = mat(outfit, { roughness: 0.6 });
  const secondMat = mat(outfit2, { roughness: 0.58 });
  const pantMat = mat(pants, { roughness: 0.78 });
  const shoeMat = mat(SHOE, { roughness: 0.6 });
  const darkMat = mat('#2a2233', { roughness: 0.8 });
  const metalMat = mat('#d9c48a', { roughness: 0.32, metalness: 0.6 });

  /* ---------- jambes ---------- */
  const legs = [];
  [-0.105, 0.105].forEach((x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.9, 0);
    const leg = mesh(new THREE.CylinderGeometry(0.098, 0.082, 0.8, 8), skirt ? skinMat : pantMat);
    leg.position.y = -0.4;
    pivot.add(leg);
    const shoeKind = look.shoes || 0;
    const shoe = mesh(
      shoeKind === 2 ? new THREE.BoxGeometry(0.14, 0.1, 0.24) : shoeKind === 1 ? new THREE.BoxGeometry(0.16, 0.12, 0.28) : new THREE.BoxGeometry(0.15, 0.1, 0.26),
      shoeKind === 1 ? mat('#f4efe4', { roughness: 0.7 }) : shoeMat
    );
    shoe.position.set(0, shoeKind === 1 ? -0.8 : -0.81, 0.04);
    pivot.add(shoe);
    if (shoeKind === 2) {
      const heel = mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), shoeMat);
      heel.position.set(0, -0.88, -0.08);
      pivot.add(heel);
    }
    body.add(pivot);
    legs.push(pivot);
  });

  /* ---------- bassin / jupe ---------- */
  if (skirt) {
    const sk = mesh(new THREE.CylinderGeometry(0.19, 0.33, 0.46, 10), topMat);
    sk.position.y = 0.71;
    body.add(sk);
  } else {
    const hips = mesh(new THREE.CylinderGeometry(0.218, 0.202, 0.22, 10), pantMat);
    hips.position.y = 0.93;
    body.add(hips);
  }

  /* ---------- buste ---------- */
  // Silhouette d'action-aventure urbaine : épaules larges, taille marquée, membres pleins.
  const wide = top === 'boubou' || top === 'trench';
  const torso = mesh(new THREE.CylinderGeometry(wide ? 0.3 : 0.272, wide ? 0.265 : 0.228, 0.62, 12), topMat);
  torso.position.y = 1.29;
  body.add(torso);
  [-1, 1].forEach((s) => {
    const sh = mesh(new THREE.SphereGeometry(0.098, 10, 8), topMat);
    sh.position.set(s * 0.25, 1.51, 0);
    sh.scale.set(1.12, 0.78, 1);
    body.add(sh);
  });

  const collar = (kind) => {
    if (kind === 'turtleneck') {
      const roll = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 10), topMat);
      roll.position.y = 1.62;
      body.add(roll);
      return;
    }
    if (kind === 'shirt' || kind === 'blouse' || kind === 'polo') {
      const strip = mesh(new THREE.BoxGeometry(0.1, 0.32, 0.04), secondMat);
      strip.position.set(0, 1.36, 0.2);
      body.add(strip);
      const col = mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), secondMat);
      col.position.set(0, 1.57, 0.16);
      body.add(col);
      return;
    }
    if (kind === 'smoking' || kind === 'suit' || kind === 'blazer' || kind === 'vest') {
      const shirt = mesh(new THREE.BoxGeometry(0.1, 0.34, 0.04), secondMat);
      shirt.position.set(0, 1.36, 0.195);
      body.add(shirt);
      const lapelMat = kind === 'smoking' ? secondMat : topMat;
      [-1, 1].forEach((s) => {
        const lap = mesh(new THREE.BoxGeometry(0.09, 0.3, 0.03), lapelMat);
        lap.position.set(s * 0.07, 1.37, 0.2);
        lap.rotation.z = -s * 0.18;
        body.add(lap);
      });
      return;
    }
    const simple = mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), secondMat);
    simple.position.set(0, 1.57, 0.14);
    body.add(simple);
  };
  collar(top);

  if (top === 'boubou') {
    const sash = mesh(new THREE.BoxGeometry(0.5, 0.07, 0.36), secondMat);
    sash.position.y = 1.1;
    body.add(sash);
  }
  if (top === 'trench') {
    const belt = mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), darkMat);
    belt.position.y = 1.06;
    body.add(belt);
  }
  if (top === 'evening' || top === 'dress') {
    const trim = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 10), secondMat);
    trim.position.y = 1.56;
    body.add(trim);
  }

  const neck = mesh(new THREE.CylinderGeometry(0.074, 0.082, 0.11, 8), skinMat);
  neck.position.y = 1.61;
  body.add(neck);

  /* ---------- bras ---------- */
  const arms = [];
  const sleeves = top === 'shirt' || top === 'blouse' || top === 'polo' ? secondMat : topMat;
  [-1, 1].forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.268, 1.5, 0);
    const sleeve = mesh(new THREE.CylinderGeometry(0.074, 0.062, 0.56, 8), sleeves);
    sleeve.position.y = -0.28;
    pivot.add(sleeve);
    const hand = mesh(new THREE.SphereGeometry(0.068, 8, 6), skinMat);
    hand.position.y = -0.6;
    pivot.add(hand);
    if (side > 0 && has('watch')) {
      const w = mesh(new THREE.BoxGeometry(0.07, 0.035, 0.07), metalMat);
      w.position.set(0, -0.5, 0);
      pivot.add(w);
    }
    pivot.rotation.z = side * 0.08;
    body.add(pivot);
    arms.push({ pivot, side });
  });

  /* ---------- tête ---------- */
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.8;
  body.add(headGroup);

  const face = look.face || 0;
  const head = mesh(new THREE.SphereGeometry(0.15, 14, 12), skinMat);
  head.scale.set(face === 1 ? 1.08 : 1, face === 1 ? 0.95 : 1.06, face === 2 ? 0.88 : 0.96);
  headGroup.add(head);
  if (face === 2) {
    const jaw = mesh(new THREE.BoxGeometry(0.22, 0.13, 0.19), skinMat);
    jaw.position.set(0, -0.1, 0.01);
    headGroup.add(jaw);
  }

  // yeux
  const eyeMat = mat('#241a2e', { roughness: 0.4 });
  const eyes = look.eyes || 0;
  [-0.055, 0.055].forEach((x) => {
    const eye = mesh(new THREE.SphereGeometry(eyes === 1 ? 0.023 : 0.019, 8, 6), eyeMat);
    eye.position.set(x, 0.012, 0.132);
    eye.scale.set(1, eyes === 0 ? 0.72 : 1, 1);
    if (eyes === 2) eye.rotation.z = x > 0 ? -0.28 : 0.28;
    headGroup.add(eye);
  });
  // sourcils
  const brows = look.brows || 0;
  [-0.055, 0.055].forEach((x) => {
    const b = mesh(new THREE.BoxGeometry(0.052, brows === 1 ? 0.009 : brows === 2 ? 0.022 : 0.014, 0.012), mat(hairCol, { roughness: 0.9 }));
    b.position.set(x, brows === 2 ? 0.068 : 0.062, 0.135);
    b.rotation.z = x > 0 ? -0.1 : 0.1;
    headGroup.add(b);
  });
  const nose = mesh(new THREE.ConeGeometry(0.018, 0.045, 5), skinMat);
  nose.position.set(0, -0.005, 0.152);
  nose.rotation.x = Math.PI / 2;
  headGroup.add(nose);
  const mouth = mesh(new THREE.BoxGeometry(0.055, 0.013, 0.012), mat('#8a4a44', { roughness: 0.8 }));
  mouth.position.set(0, -0.062, 0.135);
  headGroup.add(mouth);

  if (look.freckles) {
    const fMat = mat('#a8633f', { roughness: 0.9 });
    [-0.075, -0.05, -0.025, 0.025, 0.05, 0.075].forEach((x, i) => {
      const d = mesh(new THREE.SphereGeometry(0.008, 6, 5), fMat);
      d.position.set(x, -0.028 + (i % 2) * 0.018, 0.132);
      headGroup.add(d);
    });
  }

  // barbe / moustache
  const facial = look.facial || 'none';
  if (facial !== 'none' && !female) {
    const fMat = mat(hairCol, { roughness: 0.92 });
    if (facial === 'stache') {
      const m = mesh(new THREE.BoxGeometry(0.07, 0.018, 0.02), fMat);
      m.position.set(0, -0.042, 0.142);
      headGroup.add(m);
    } else if (facial === 'goatee') {
      const m = mesh(new THREE.BoxGeometry(0.07, 0.018, 0.02), fMat);
      m.position.set(0, -0.042, 0.142);
      headGroup.add(m);
      const c = mesh(new THREE.BoxGeometry(0.06, 0.06, 0.03), fMat);
      c.position.set(0, -0.105, 0.125);
      headGroup.add(c);
    } else {
      const b = mesh(new THREE.SphereGeometry(0.135, 12, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48), fMat);
      b.position.set(0, -0.012, 0.008);
      b.scale.set(1, 1.05, 1);
      headGroup.add(b);
      const m = mesh(new THREE.BoxGeometry(0.075, 0.018, 0.02), fMat);
      m.position.set(0, -0.042, 0.145);
      headGroup.add(m);
    }
  }

  /* ---------- cheveux ---------- */
  const hair = new THREE.Group();
  headGroup.add(hair);
  const cap = (r, scaleY) => {
    const m = mesh(new THREE.SphereGeometry(r, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.66), hairMat);
    m.position.y = 0.012;
    if (scaleY) m.scale.y = scaleY;
    hair.add(m);
    return m;
  };
  if (style === 'short') {
    cap(0.163);
    const fringe = mesh(new THREE.BoxGeometry(0.2, 0.05, 0.06), hairMat);
    fringe.position.set(0, 0.085, 0.115);
    hair.add(fringe);
  } else if (style === 'fade') {
    cap(0.16, 0.86);
    const top = mesh(new THREE.BoxGeometry(0.19, 0.05, 0.17), hairMat);
    top.position.set(0, 0.105, 0.01);
    hair.add(top);
  } else if (style === 'afro') {
    const a = mesh(new THREE.SphereGeometry(0.225, 14, 12), hairMat);
    a.position.y = 0.06;
    a.scale.set(1.05, 0.95, 1);
    hair.add(a);
  } else if (style === 'bald') {
    const shadow = mesh(new THREE.SphereGeometry(0.152, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(hairCol, { roughness: 1 }));
    shadow.position.y = 0.02;
    shadow.scale.y = 0.6;
    hair.add(shadow);
  } else if (style === 'bun') {
    cap(0.16);
    const bun = mesh(new THREE.SphereGeometry(0.085, 10, 9), hairMat);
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
    const wrap = mesh(new THREE.CylinderGeometry(0.168, 0.175, 0.2, 12), secondMat);
    wrap.position.y = 0.055;
    hair.add(wrap);
    const knot = mesh(new THREE.SphereGeometry(0.07, 8, 7), secondMat);
    knot.position.set(0.12, 0.14, -0.06);
    hair.add(knot);
  }

  /* ---------- accessoires ---------- */
  if (has('glasses')) {
    const gm = mat('#20202a', { roughness: 0.35, metalness: 0.4 });
    [-0.055, 0.055].forEach((x) => {
      const lens = mesh(new THREE.TorusGeometry(0.037, 0.008, 6, 12), gm);
      lens.position.set(x, 0.012, 0.145);
      headGroup.add(lens);
    });
    const bridge = mesh(new THREE.BoxGeometry(0.05, 0.008, 0.008), gm);
    bridge.position.set(0, 0.014, 0.145);
    headGroup.add(bridge);
  }
  if (has('tie')) {
    const tie = mesh(new THREE.BoxGeometry(0.05, 0.26, 0.02), secondMat);
    tie.position.set(0, 1.36, 0.215);
    body.add(tie);
  }
  if (has('bowtie')) {
    const b1 = mesh(new THREE.BoxGeometry(0.05, 0.035, 0.02), secondMat);
    b1.position.set(-0.035, 1.52, 0.2);
    const b2 = b1.clone();
    b2.position.x = 0.035;
    body.add(b1, b2);
  }
  if (has('scarf')) {
    const sc = mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 14), secondMat);
    sc.position.set(0, 1.58, 0);
    sc.rotation.x = Math.PI / 2;
    body.add(sc);
  }
  if (has('necklace') || has('jewel')) {
    const nc = mesh(new THREE.TorusGeometry(0.085, 0.008, 5, 14), metalMat);
    nc.position.set(0, 1.57, 0.01);
    nc.rotation.x = Math.PI / 2;
    body.add(nc);
  }
  if (has('earrings')) {
    [-1, 1].forEach((s) => {
      const e = mesh(new THREE.SphereGeometry(0.014, 6, 5), metalMat);
      e.position.set(s * 0.145, -0.035, 0.02);
      headGroup.add(e);
    });
  }
  if (has('bag')) {
    const bag = mesh(new THREE.BoxGeometry(0.15, 0.18, 0.07), darkMat);
    bag.position.set(0.26, 1.0, -0.02);
    body.add(bag);
    const strap = mesh(new THREE.BoxGeometry(0.02, 0.42, 0.02), darkMat);
    strap.position.set(0.22, 1.3, 0);
    strap.rotation.z = 0.12;
    body.add(strap);
  }

  /* ---------- étiquette ---------- */
  const plate = new THREE.Sprite(new THREE.SpriteMaterial({ map: plateTexture(name, level, isSelf), transparent: true, depthWrite: false }));
  plate.scale.set(2.3, 0.52, 1);
  plate.position.y = 2.16;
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
      phase += dt * (moving ? 8.4 * speed : 4);
      const swing = moving ? Math.sin(phase) * 0.62 : 0;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      const waving = performance.now() < waveUntil;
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
        pivot.rotation.z = side * 0.08 + Math.sin(idleT * 1.6) * 0.015;
      });
      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.045 : Math.sin(idleT * 1.7) * 0.012;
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