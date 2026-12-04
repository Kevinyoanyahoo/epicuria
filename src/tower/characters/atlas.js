// Atlas de textures peint par code pour le personnage : peau, visage et ses
// expressions, vêtements (revers, boutons, cravate, wax, plis), chaussures,
// cheveux, cuir et métal. Une seule texture par personnage, donc un seul
// matériau et un seul appel de rendu pour tout le corps.

export const ATLAS = 768;

export const RECT = {
  head: [0, 0, 384, 384],
  torso: [384, 0, 384, 384],
  arms: [0, 384, 192, 96],
  legs: [192, 384, 192, 96],
  cloth: [384, 384, 192, 96],
  skin: [576, 384, 192, 96],
  hands: [0, 480, 96, 96],
  shoes: [96, 480, 192, 96],
  hair: [288, 480, 96, 96],
  dark: [384, 480, 96, 96],
  metal: [480, 480, 96, 96],
  free: [576, 480, 96, 96],
  tie: [672, 480, 96, 96],
};

// Zone du visage dans le rectangle de la tête (projection équirectangulaire).
export const FACE = [138, 131, 108, 138];

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function shade(hex, k) {
  const n = parseInt(String(hex || '#000000').replace('#', ''), 16);
  if (Number.isNaN(n)) return hex;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const f = (v) => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function alpha(hex, a) {
  const n = parseInt(String(hex || '#000000').replace('#', ''), 16);
  if (Number.isNaN(n)) return `rgba(0,0,0,${a})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const DRESSES = ['dress', 'evening'];
const SHIRTS = ['shirt', 'blouse', 'polo', 'turtleneck'];

function grain(g, x, y, w, h, n, col, rnd) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

function rng(seed) {
  let s = (Math.floor(seed) || 1) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ------------------------------------------------------------------ visage */

export function faceCanvas(look, expr = 'neutral') {
  const W = FACE[2];
  const H = FACE[3];
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const skin = look.skin || '#c98c5c';
  const hair = look.hair || '#1c1410';

  g.fillStyle = skin;
  g.fillRect(0, 0, W, H);
  // Modelé du visage : front éclairé, tempes et mâchoire dans l'ombre.
  const rg = g.createRadialGradient(W * 0.5, H * 0.42, H * 0.12, W * 0.5, H * 0.5, H * 0.82);
  rg.addColorStop(0, 'rgba(255,244,228,0.13)');
  rg.addColorStop(0.6, 'rgba(60,30,16,0.05)');
  rg.addColorStop(1, 'rgba(40,18,8,0.17)');
  g.fillStyle = rg;
  g.fillRect(0, 0, W, H);

  const cx = W / 2;
  const eyeY = H * 0.44;
  const eyeDx = W * 0.185;
  const ew = W * 0.155;
  const eh = H * 0.055;
  const irisCol = look.eyes === 1 ? '#4a6b3a' : look.eyes === 2 ? '#6b4423' : '#241610';

  // Joues : un peu de sang sous la peau.
  [-1, 1].forEach((s) => {
    const cg = g.createRadialGradient(cx + s * W * 0.26, H * 0.6, 1, cx + s * W * 0.26, H * 0.6, W * 0.16);
    cg.addColorStop(0, 'rgba(190,90,70,0.16)');
    cg.addColorStop(1, 'rgba(190,90,70,0)');
    g.fillStyle = cg;
    g.fillRect(0, 0, W, H);
  });

  // Sourcils : fins, épais ou arqués.
  const browThick = look.brows === 1 ? H * 0.028 : look.brows === 2 ? H * 0.05 : H * 0.038;
  [-1, 1].forEach((s) => {
    const bx = cx + s * eyeDx;
    const by = eyeY - H * 0.11;
    g.fillStyle = alpha(hair, 0.92);
    g.beginPath();
    if (expr === 'serious') {
      g.moveTo(bx - s * ew, by + browThick * 0.6);
      g.lineTo(bx + s * ew, by - browThick * 0.2);
      g.lineTo(bx + s * ew, by + browThick * 0.9);
      g.lineTo(bx - s * ew, by + browThick * 1.5);
    } else {
      g.moveTo(bx - s * ew, by + browThick * 0.7);
      g.quadraticCurveTo(bx, by - browThick * (look.brows === 1 ? 0.5 : 1.1), bx + s * ew, by + browThick * 0.5);
      g.lineTo(bx + s * ew, by + browThick * 1.4);
      g.quadraticCurveTo(bx, by + browThick * 0.1, bx - s * ew, by + browThick * 1.5);
    }
    g.closePath();
    g.fill();
  });

  // Yeux : blanc, iris, pupille, reflet, paupière.
  [-1, 1].forEach((s) => {
    const ex = cx + s * eyeDx;
    const open = expr === 'smile' ? 0.72 : expr === 'serious' ? 0.8 : 1;
    g.save();
    g.beginPath();
    g.ellipse(ex, eyeY, ew, eh * open, 0, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = '#f4ece0';
    g.fillRect(ex - ew, eyeY - eh, ew * 2, eh * 2);
    g.fillStyle = irisCol;
    g.beginPath();
    g.arc(ex + s * W * 0.012, eyeY + H * 0.004, ew * 0.42, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0e0906';
    g.beginPath();
    g.arc(ex + s * W * 0.012, eyeY + H * 0.004, ew * 0.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath();
    g.arc(ex + s * W * 0.012 - ew * 0.16, eyeY - eh * 0.22, ew * 0.09, 0, Math.PI * 2);
    g.fill();
    g.restore();
    // Paupière supérieure et cils.
    g.strokeStyle = 'rgba(26,14,8,0.82)';
    g.lineWidth = Math.max(1.2, H * 0.017);
    g.beginPath();
    g.ellipse(ex, eyeY, ew, eh * open, 0, Math.PI * 1.02, Math.PI * 1.98);
    g.stroke();
    if (!look.female) {
      g.strokeStyle = 'rgba(26,14,8,0.5)';
      g.lineWidth = Math.max(1, H * 0.012);
      g.beginPath();
      g.ellipse(ex, eyeY + H * 0.006, ew * 0.95, eh * open, 0, Math.PI * 0.1, Math.PI * 0.9);
      g.stroke();
    }
  });

  // Lunettes peintes, si l'accessoire est porté.
  if ((look.accs || []).indexOf('glasses') >= 0) {
    g.strokeStyle = 'rgba(28,26,34,0.92)';
    g.lineWidth = Math.max(1.6, H * 0.022);
    [-1, 1].forEach((s) => {
      g.beginPath();
      g.ellipse(cx + s * eyeDx, eyeY, ew * 1.15, eh * 1.4, 0, 0, Math.PI * 2);
      g.stroke();
    });
    g.beginPath();
    g.moveTo(cx - W * 0.028, eyeY);
    g.lineTo(cx + W * 0.028, eyeY);
    g.stroke();
  }

  // Nez : arête claire, ailes ombrées, narines.
  g.strokeStyle = 'rgba(255,240,222,0.35)';
  g.lineWidth = Math.max(1, W * 0.016);
  g.beginPath();
  g.moveTo(cx - W * 0.012, eyeY + H * 0.06);
  g.lineTo(cx - W * 0.02, H * 0.6);
  g.stroke();
  g.fillStyle = 'rgba(70,34,18,0.22)';
  g.beginPath();
  g.ellipse(cx + W * 0.03, H * 0.6, W * 0.045, H * 0.032, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(46,20,10,0.62)';
  [-1, 1].forEach((s) => {
    g.beginPath();
    g.ellipse(cx + s * W * 0.036, H * 0.622, W * 0.017, H * 0.011, 0, 0, Math.PI * 2);
    g.fill();
  });

  // Bouche : neutre, sourire ou sérieuse.
  const my = H * 0.735;
  const mw = W * 0.145;
  g.lineWidth = Math.max(1.4, H * 0.02);
  g.strokeStyle = 'rgba(88,34,30,0.85)';
  g.beginPath();
  if (expr === 'smile') {
    g.moveTo(cx - mw, my);
    g.quadraticCurveTo(cx, my + H * 0.075, cx + mw, my);
  } else if (expr === 'serious') {
    g.moveTo(cx - mw, my + H * 0.012);
    g.quadraticCurveTo(cx, my - H * 0.012, cx + mw, my + H * 0.012);
  } else {
    g.moveTo(cx - mw, my);
    g.quadraticCurveTo(cx, my + H * 0.028, cx + mw, my);
  }
  g.stroke();
  // Lèvre inférieure et menton.
  g.fillStyle = 'rgba(150,74,66,0.28)';
  g.beginPath();
  g.ellipse(cx, my + H * 0.045, mw * 0.72, H * 0.028, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,236,214,0.18)';
  g.beginPath();
  g.ellipse(cx, H * 0.87, W * 0.07, H * 0.035, 0, 0, Math.PI * 2);
  g.fill();

  // Barbe, moustache, goatee.
  const facial = look.facial || 'none';
  if (facial !== 'none' && !look.female) {
    g.fillStyle = alpha(hair, 0.9);
    if (facial === 'stache' || facial === 'goatee' || facial === 'beard') {
      g.beginPath();
      g.ellipse(cx, my - H * 0.03, mw * 0.95, H * 0.026, 0, 0, Math.PI * 2);
      g.fill();
    }
    if (facial === 'goatee') {
      g.beginPath();
      g.ellipse(cx, H * 0.88, W * 0.075, H * 0.075, 0, 0, Math.PI * 2);
      g.fill();
    }
    if (facial === 'beard') {
      g.beginPath();
      g.moveTo(W * 0.13, H * 0.6);
      g.quadraticCurveTo(W * 0.2, H * 1.02, cx, H * 1.0);
      g.quadraticCurveTo(W * 0.8, H * 1.02, W * 0.87, H * 0.6);
      g.quadraticCurveTo(W * 0.7, H * 0.78, cx, H * 0.8);
      g.quadraticCurveTo(W * 0.3, H * 0.78, W * 0.13, H * 0.6);
      g.fill();
    }
  }

  if (look.freckles) {
    const r = rng(17);
    g.fillStyle = 'rgba(96,52,26,0.35)';
    for (let i = 0; i < 26; i++) {
      const fx = W * (0.16 + r() * 0.68);
      const fy = H * (0.5 + r() * 0.16);
      g.beginPath();
      g.arc(fx, fy, 0.8 + r() * 0.9, 0, Math.PI * 2);
      g.fill();
    }
  }

  return c;
}

/* -------------------------------------------------------------- vêtements */

function paintTorso(g, look) {
  const [rx, ry, rw, rh] = RECT.torso;
  const top = look.top || 'suit';
  const outfit = look.outfit || '#2a5bd7';
  const second = look.outfit2 || '#efe7d6';
  const r = rng(31);

  g.fillStyle = outfit;
  g.fillRect(rx, ry, rw, rh);
  // Trame du tissu et ombre des flancs.
  const side = g.createLinearGradient(rx, 0, rx + rw, 0);
  side.addColorStop(0, 'rgba(0,0,0,0.22)');
  side.addColorStop(0.18, 'rgba(0,0,0,0.02)');
  side.addColorStop(0.5, 'rgba(255,255,255,0.07)');
  side.addColorStop(0.82, 'rgba(0,0,0,0.02)');
  side.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = side;
  g.fillRect(rx, ry, rw, rh);
  grain(g, rx, ry, rw, rh, 900, 'rgba(255,255,255,0.035)', r);

  const cx = rx + rw * 0.5;
  const neckY = ry + rh * 0.03;
  const waistY = ry + rh * 0.9;

  if (top === 'boubou' || top === 'trench') {
    // Motifs wax : losanges et pointillés sur toute la surface.
    const accent = second;
    for (let y = ry + rh * 0.08; y < ry + rh; y += rh * 0.12) {
      for (let x = rx + rw * 0.06; x < rx + rw; x += rw * 0.11) {
        g.strokeStyle = alpha(accent, 0.55);
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x, y - rh * 0.035);
        g.lineTo(x + rw * 0.045, y);
        g.lineTo(x, y + rh * 0.035);
        g.lineTo(x - rw * 0.045, y);
        g.closePath();
        g.stroke();
        g.fillStyle = alpha(accent, 0.22);
        g.beginPath();
        g.arc(x, y, rw * 0.008, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Grand col ouvert et ceinture.
    g.fillStyle = shade(outfit, 0.18);
    g.beginPath();
    g.moveTo(cx - rw * 0.13, neckY);
    g.lineTo(cx + rw * 0.13, neckY);
    g.lineTo(cx + rw * 0.06, ry + rh * 0.2);
    g.lineTo(cx - rw * 0.06, ry + rh * 0.2);
    g.closePath();
    g.fill();
    g.fillStyle = alpha(second, 0.85);
    g.fillRect(rx, ry + rh * 0.55, rw, rh * 0.05);
    return;
  }

  if (DRESSES.indexOf(top) >= 0) {
    // Robe : décolleté et drapé.
    g.fillStyle = shade(outfit, 0.16);
    g.beginPath();
    g.moveTo(cx - rw * 0.24, neckY);
    g.quadraticCurveTo(cx, ry + rh * 0.2, cx + rw * 0.24, neckY);
    g.lineTo(cx + rw * 0.18, ry + rh * 0.04);
    g.lineTo(cx - rw * 0.18, ry + rh * 0.04);
    g.closePath();
    g.fill();
    g.strokeStyle = alpha(shade(outfit, -0.4), 0.5);
    g.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.moveTo(cx + i * rw * 0.05, ry + rh * 0.2);
      g.quadraticCurveTo(cx + i * rw * 0.08, ry + rh * 0.6, cx + i * rw * 0.03, waistY);
      g.stroke();
    }
    g.fillStyle = alpha('#ffffff', 0.1);
    g.fillRect(cx - rw * 0.2, ry + rh * 0.24, rw * 0.4, rh * 0.03);
    return;
  }

  // Chemise visible dans l'ouverture de la veste.
  const isShirt = SHIRTS.indexOf(top) >= 0;
  const vTop = neckY;
  const vBottom = ry + (isShirt ? rh * 0.36 : rh * 0.52);
  g.fillStyle = second;
  g.beginPath();
  g.moveTo(cx - rw * 0.1, vTop);
  g.lineTo(cx + rw * 0.1, vTop);
  g.lineTo(cx + rw * 0.035, vBottom);
  g.lineTo(cx - rw * 0.035, vBottom);
  g.closePath();
  g.fill();
  grain(g, cx - rw * 0.1, vTop, rw * 0.2, vBottom - vTop, 120, 'rgba(0,0,0,0.05)', r);

  if (!isShirt) {
    // Revers : deux pans plus clairs qui suivent l'ouverture.
    [-1, 1].forEach((s) => {
      g.fillStyle = shade(outfit, 0.2);
      g.beginPath();
      g.moveTo(cx + s * rw * 0.1, vTop);
      g.lineTo(cx + s * rw * 0.3, ry + rh * 0.14);
      g.lineTo(cx + s * rw * 0.26, vBottom + rh * 0.06);
      g.lineTo(cx + s * rw * 0.035, vBottom);
      g.closePath();
      g.fill();
      g.strokeStyle = alpha(shade(outfit, -0.45), 0.55);
      g.lineWidth = 1.5;
      g.stroke();
    });
    // Boutons.
    g.fillStyle = shade(outfit, -0.5);
    for (let i = 0; i < 4; i++) {
      const by = ry + rh * (0.55 + i * 0.11);
      g.beginPath();
      g.arc(cx, by, rw * 0.011, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath();
      g.arc(cx - rw * 0.003, by - rh * 0.004, rw * 0.004, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = shade(outfit, -0.5);
    }
    // Poches passepoilées.
    g.strokeStyle = alpha(shade(outfit, -0.4), 0.5);
    g.lineWidth = 1.6;
    [-1, 1].forEach((s) => {
      g.beginPath();
      g.moveTo(cx + s * rw * 0.16, ry + rh * 0.62);
      g.lineTo(cx + s * rw * 0.3, ry + rh * 0.58);
      g.stroke();
    });
  } else {
    // Chemise : patte de boutonnage et col.
    g.fillStyle = alpha(shade(second, -0.35), 0.5);
    g.fillRect(cx - rw * 0.008, vTop, rw * 0.016, vBottom - vTop);
    g.fillStyle = shade(second, -0.1);
    [-1, 1].forEach((s) => {
      g.beginPath();
      g.moveTo(cx + s * rw * 0.02, vTop);
      g.lineTo(cx + s * rw * 0.12, vTop);
      g.lineTo(cx + s * rw * 0.05, vTop + rh * 0.09);
      g.closePath();
      g.fill();
    });
  }

  // Ceinture et ombre du pli de la taille.
  g.fillStyle = alpha(shade(outfit, -0.6), top === 'vest' ? 0 : 0.75);
  g.fillRect(rx, waistY - rh * 0.01, rw, rh * 0.05);
  g.fillStyle = 'rgba(0,0,0,0.16)';
  g.fillRect(rx, waistY - rh * 0.035, rw, rh * 0.02);
}

function paintArms(g, look) {
  const [rx, ry, rw, rh] = RECT.arms;
  const top = look.top || 'suit';
  const outfit = look.outfit || '#2a5bd7';
  const second = look.outfit2 || '#efe7d6';
  const sleeveless = ['vest', 'evening', 'dress'].indexOf(top) >= 0;
  g.fillStyle = sleeveless ? look.skin || '#c98c5c' : outfit;
  g.fillRect(rx, ry, rw, rh);
  const grad = g.createLinearGradient(rx, ry, rx + rw, ry);
  grad.addColorStop(0, 'rgba(0,0,0,0.18)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = grad;
  g.fillRect(rx, ry, rw, rh);
  if (!sleeveless) {
    // Manchette et pli du coude.
    g.fillStyle = alpha(second, 0.9);
    g.fillRect(rx, ry + rh * 0.86, rw, rh * 0.14);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(rx, ry + rh * 0.44, rw, rh * 0.03);
  }
}

function paintLegs(g, look) {
  const [rx, ry, rw, rh] = RECT.legs;
  const bare = look.skirt || DRESSES.indexOf(look.top) >= 0;
  const pants = bare ? look.skin || '#c98c5c' : look.pants || '#2a3046';
  g.fillStyle = pants;
  g.fillRect(rx, ry, rw, rh);
  const grad = g.createLinearGradient(rx, ry, rx + rw, ry);
  grad.addColorStop(0, 'rgba(0,0,0,0.2)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.07)');
  grad.addColorStop(1, 'rgba(0,0,0,0.2)');
  g.fillStyle = grad;
  g.fillRect(rx, ry, rw, rh);
  if (!bare) {
    // Plis du pantalon : pli central, genou, ourlet.
    g.strokeStyle = alpha(shade(pants, 0.35), 0.5);
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(rx + rw * 0.5, ry);
    g.lineTo(rx + rw * 0.5, ry + rh);
    g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.16)';
    for (let i = 1; i < 5; i++) {
      g.beginPath();
      g.moveTo(rx + rw * (0.16 + i * 0.02), ry + rh * 0.18 * i);
      g.lineTo(rx + rw * (0.84 - i * 0.02), ry + rh * 0.18 * i + rh * 0.02);
      g.stroke();
    }
    g.fillStyle = alpha(shade(pants, -0.5), 0.7);
    g.fillRect(rx, ry + rh * 0.92, rw, rh * 0.08);
  }
}

function paintShoes(g, look) {
  const [rx, ry, rw, rh] = RECT.shoes;
  const light = look.shoes === 1;
  const leather = light ? '#efe7d6' : '#221c26';
  g.fillStyle = leather;
  g.fillRect(rx, ry, rw, rh);
  // Reflet du cuir et bout rapporté.
  const grad = g.createLinearGradient(rx, ry, rx + rw, ry + rh);
  grad.addColorStop(0, 'rgba(255,255,255,0.22)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.04)');
  grad.addColorStop(1, 'rgba(0,0,0,0.25)');
  g.fillStyle = grad;
  g.fillRect(rx, ry, rw, rh);
  g.strokeStyle = alpha(shade(leather, light ? -0.35 : 0.35), 0.6);
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(rx, ry + rh * 0.34);
  g.lineTo(rx + rw, ry + rh * 0.34);
  g.stroke();
  // Semelle.
  g.fillStyle = '#15121a';
  g.fillRect(rx, ry + rh * 0.82, rw, rh * 0.18);
}

function paintHair(g, look) {
  const [rx, ry, rw, rh] = RECT.hair;
  const hair = look.hair || '#1c1410';
  g.fillStyle = hair;
  g.fillRect(rx, ry, rw, rh);
  const grad = g.createLinearGradient(rx, ry, rx, ry + rh);
  grad.addColorStop(0, 'rgba(255,255,255,0.22)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  grad.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = grad;
  g.fillRect(rx, ry, rw, rh);
  // Mèches : traits verticaux plus clairs.
  const r = rng(53);
  g.lineWidth = 1.2;
  for (let i = 0; i < 60; i++) {
    const x = rx + r() * rw;
    g.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.12})`;
    g.beginPath();
    g.moveTo(x, ry + r() * rh * 0.3);
    g.quadraticCurveTo(x + (r() - 0.5) * 8, ry + rh * 0.6, x + (r() - 0.5) * 12, ry + rh);
    g.stroke();
  }
}

function paintCloth(g, look) {
  const [rx, ry, rw, rh] = RECT.cloth;
  const second = look.outfit2 || '#efe7d6';
  g.fillStyle = second;
  g.fillRect(rx, ry, rw, rh);
  const grad = g.createLinearGradient(rx, ry, rx, ry + rh);
  grad.addColorStop(0, 'rgba(255,255,255,0.14)');
  grad.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = grad;
  g.fillRect(rx, ry, rw, rh);
  // Tissu wax pour les tenues traditionnelles.
  if (look.top === 'boubou' || look.style === 'wrap') {
    g.strokeStyle = alpha(shade(second, -0.55), 0.5);
    g.lineWidth = 1.4;
    for (let y = ry + rh * 0.1; y < ry + rh; y += rh * 0.22) {
      for (let x = rx + rw * 0.08; x < rx + rw; x += rw * 0.2) {
        g.beginPath();
        g.arc(x, y, rw * 0.05, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }
}

export function paintAtlas(canvas, look) {
  const g = canvas.getContext('2d');
  const [hx, hy, hw, hh] = RECT.head;
  const skin = look.skin || '#c98c5c';

  // Tête : peau, modelé du crâne, puis visage peint.
  g.fillStyle = skin;
  g.fillRect(hx, hy, hw, hh);
  const skull = g.createLinearGradient(hx, hy, hx, hy + hh);
  skull.addColorStop(0, 'rgba(0,0,0,0.3)');
  skull.addColorStop(0.3, 'rgba(0,0,0,0.02)');
  skull.addColorStop(0.75, 'rgba(0,0,0,0.05)');
  skull.addColorStop(1, 'rgba(0,0,0,0.34)');
  g.fillStyle = skull;
  g.fillRect(hx, hy, hw, hh);
  g.drawImage(faceCanvas(look, 'neutral'), FACE[0], FACE[1], FACE[2], FACE[3]);

  paintTorso(g, look);
  paintArms(g, look);
  paintLegs(g, look);
  paintShoes(g, look);
  paintHair(g, look);
  paintCloth(g, look);

  // Peau nue (mains, nuque, jambes découvertes) et matières.
  const tieCol = shade(look.outfit || '#2a5bd7', -0.42);
  [[RECT.hands, skin], [RECT.skin, skin], [RECT.dark, '#221c26'], [RECT.metal, '#c9a44a'], [RECT.free, shade(skin, -0.15)], [RECT.tie, tieCol]].forEach(([rect, col]) => {
    g.fillStyle = col;
    g.fillRect(rect[0], rect[1], rect[2], rect[3]);
  });
  // Modelé des mains : articulation des doigts.
  const [qx, qy, qw, qh] = RECT.hands;
  g.strokeStyle = 'rgba(0,0,0,0.18)';
  g.lineWidth = 1.4;
  for (let i = 1; i < 4; i++) {
    g.beginPath();
    g.moveTo(qx, qy + (qh * i) / 4);
    g.lineTo(qx + qw, qy + (qh * i) / 4);
    g.stroke();
  }
}

export function blitFace(canvas, face) {
  const g = canvas.getContext('2d');
  g.drawImage(face, FACE[0], FACE[1], FACE[2], FACE[3]);
}