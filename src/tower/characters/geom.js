import * as THREE from 'three';
import { RECT, ATLAS } from './atlas.js';

// Un seul maillage pour tout le corps : buste, membres, mains, pieds,
// vêtements modelés. Chaque partie est posée dans le même tampon, avec ses
// poids d'os calculés le long de la chaîne, puis fusionnée en une géométrie
// unique (environ 2 500 triangles) et lissée.

const BONE_DEFS = [
  ['hips', null, [0, 0.95, 0]],
  ['spine', 'hips', [0, 0.15, 0]],
  ['chest', 'spine', [0, 0.22, 0]],
  ['neck', 'chest', [0, 0.2, 0]],
  ['head', 'neck', [0, 0.08, 0]],
  ['shoulderL', 'chest', [0.055, 0.13, 0]],
  ['upperArmL', 'shoulderL', [0.135, 0, 0]],
  ['forearmL', 'upperArmL', [0.02, -0.28, 0]],
  ['handL', 'forearmL', [0.015, -0.26, 0]],
  ['fingersL', 'handL', [0, -0.085, 0]],
  ['shoulderR', 'chest', [-0.055, 0.13, 0]],
  ['upperArmR', 'shoulderR', [-0.135, 0, 0]],
  ['forearmR', 'upperArmR', [-0.02, -0.28, 0]],
  ['handR', 'forearmR', [-0.015, -0.26, 0]],
  ['fingersR', 'handR', [0, -0.085, 0]],
  ['thighL', 'hips', [0.095, -0.03, 0]],
  ['shinL', 'thighL', [0, -0.42, 0]],
  ['footL', 'shinL', [0, -0.41, 0]],
  ['toeL', 'footL', [0, 0, 0.09]],
  ['thighR', 'hips', [-0.095, -0.03, 0]],
  ['shinR', 'thighR', [0, -0.42, 0]],
  ['footR', 'shinR', [0, -0.41, 0]],
  ['toeR', 'footR', [0, 0, 0.09]],
];

export function makeSkeleton() {
  const bones = [];
  const index = {};
  const byName = {};
  BONE_DEFS.forEach(([name, parent, p]) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(p[0], p[1], p[2]);
    if (parent) byName[parent].add(b);
    byName[name] = b;
    index[name] = bones.length;
    bones.push(b);
  });
  return { bones, index };
}

const rectUV = (rect, u, v) => {
  const [rx, ry, rw, rh] = rect;
  return [(rx + u * rw) / ATLAS, 1 - (ry + (1 - v) * rh) / ATLAS];
};

const smooth = (t) => t * t * (3 - 2 * t);

// Poids le long d'une chaîne verticale : chaque arrêt nomme l'os qui domine.
function yBlend(stops) {
  return (y) => {
    if (y <= stops[0][0]) return [[stops[0][1], 1]];
    for (let i = 0; i < stops.length - 1; i++) {
      const [y0, b0] = stops[i];
      const [y1, b1] = stops[i + 1];
      if (y <= y1) {
        const t = smooth(Math.max(0, Math.min(1, (y - y0) / Math.max(0.001, y1 - y0))));
        return [[b0, 1 - t], [b1, t]];
      }
    }
    return [[stops[stops.length - 1][1], 1]];
  };
}

class Builder {
  constructor(index) {
    this.index = index;
    this.p = [];
    this.t = [];
    this.si = [];
    this.sw = [];
    this.i = [];
  }

  v(x, y, z, u, vv, w) {
    const n = this.p.length / 3;
    this.p.push(x, y, z);
    this.t.push(u, vv);
    const idx = [0, 0, 0, 0];
    const wts = [0, 0, 0, 0];
    let k = 0;
    let sum = 0;
    for (let j = 0; j < w.length && k < 4; j++) {
      const wt = w[j][1];
      if (!wt || wt < 0.001) continue;
      idx[k] = this.index[w[j][0]] || 0;
      wts[k] = wt;
      sum += wt;
      k++;
    }
    if (sum <= 0) {
      idx[0] = this.index.hips;
      wts[0] = 1;
      sum = 1;
    }
    for (let j = 0; j < 4; j++) wts[j] /= sum;
    this.si.push(idx[0], idx[1], idx[2], idx[3]);
    this.sw.push(wts[0], wts[1], wts[2], wts[3]);
    return n;
  }

  quad(a, b, c, d) {
    this.i.push(a, b, d, b, c, d);
  }

  // Tore de section elliptique le long de l'axe y (ou z pour les chaussures).
  tube({ rings, seg = 12, rect, weights, axis = 'y', arc = null, caps = false }) {
    const base = this.p.length / 3;
    const n = rings.length;
    const closed = !arc;
    const cols = closed ? seg : seg + 1;
    const a0 = arc ? arc[0] : Math.PI / 2;
    const aw = arc ? arc[1] : Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const r = rings[i];
      const vv = i / (n - 1);
      for (let j = 0; j < cols; j++) {
        const t = closed ? j / seg : j / seg;
        const ang = a0 + t * aw;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const ex = 2 / (r.exp || 2);
        const dx = Math.sign(ca) * Math.pow(Math.abs(ca), ex) * r.rx;
        const dz = Math.sign(sa) * Math.pow(Math.abs(sa), ex) * (r.rz || r.ry || r.rx);
        const u = (((ang - Math.PI / 2) / (Math.PI * 2) + 0.5) % 1 + 1) % 1;
        const [tu, tv] = rectUV(rect, u, vv);
        if (axis === 'y') this.v((r.cx || 0) + dx, r.y, (r.cz || 0) + dz, tu, tv, weights(r));
        else this.v((r.cx || 0) + dx, (r.cy || 0) + dz, r.z, tu, tv, weights(r));
      }
    }
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < seg; j++) {
        const j2 = closed ? (j + 1) % cols : j + 1;
        this.quad(base + i * cols + j, base + (i + 1) * cols + j, base + (i + 1) * cols + j2, base + i * cols + j2);
      }
    }
    if (caps) {
      [0, n - 1].forEach((ri) => {
        const r = rings[ri];
        const cxx = r.cx || 0;
        const cyy = axis === 'y' ? r.y : r.cy || 0;
        const czz = axis === 'y' ? r.cz || 0 : r.z;
        const [cu, cv] = rectUV(rect, 0.5, ri === 0 ? 0 : 1);
        const center = this.v(cxx, cyy, czz, cu, cv, weights(r));
        for (let j = 0; j < seg; j++) {
          const j2 = closed ? (j + 1) % cols : j + 1;
          const a = base + ri * cols + j;
          const b = base + ri * cols + j2;
          if (ri === 0) this.i.push(center, b, a);
          else this.i.push(center, a, b);
        }
      });
    }
  }

  // Sphère déformable : tête, crâne, articulations, volumes de cheveux.
  sphere({ cx = 0, cy = 1.665, cz = 0, R = 0.108, seg = 16, rows = 10, rect, weights, sx = 1, sy = 1, sz = 1, phiMax = Math.PI, shape }) {
    const base = this.p.length / 3;
    for (let i = 0; i <= rows; i++) {
      const phi = (i / rows) * phiMax;
      const vv = 1 - phi / Math.PI;
      for (let j = 0; j < seg; j++) {
        const th = (j / seg) * Math.PI * 2;
        const sp = Math.sin(phi);
        let x = sp * Math.cos(th) * R * sx;
        let z = sp * Math.sin(th) * R * sz;
        let y = Math.cos(phi) * R * sy;
        if (shape) {
          const s = shape(x, y, z, phi, th);
          x = s.x;
          y = s.y;
          z = s.z;
        }
        const u = ((th / (Math.PI * 2) + 0.25) % 1 + 1) % 1;
        const [tu, tv] = rectUV(rect, u, vv);
        this.v(cx + x, cy + y, cz + z, tu, tv, weights(cy + y, phi, th));
      }
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < seg; j++) {
        const j2 = (j + 1) % seg;
        this.quad(base + i * seg + j, base + (i + 1) * seg + j, base + (i + 1) * seg + j2, base + i * seg + j2);
      }
    }
  }

  box({ cx, cy, cz, w, h, d, rect, weights }) {
    const hx = w / 2;
    const hy = h / 2;
    const hz = d / 2;
    const w0 = weights(cy);
    const corner = [
      [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz],
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
    ];
    const idx = [];
    corner.forEach((c) => {
      const [u, v] = rectUV(rect, 0.5, 0.5);
      idx.push(this.v(cx + c[0], cy + c[1], cz + c[2], u, v, w0));
    });
    const faces = [
      [0, 1, 2, 3], [5, 4, 7, 6], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0],
    ];
    faces.forEach((f) => this.quad(idx[f[0]], idx[f[1]], idx[f[2]], idx[f[3]]));
  }
}

/* ------------------------------------------------------------------- corps */

export function buildBody(index) {
  const b = new Builder(index);
  const torsoW = yBlend([[0.84, 'hips'], [1.06, 'spine'], [1.3, 'chest'], [1.49, 'neck']]);
  const neckW = yBlend([[1.44, 'neck'], [1.56, 'head']]);
  const headW = () => [['head', 1]];
  const limbW = (side, stops) => yBlend(stops.map(([y, bone]) => [y, bone + side]));

  /* buste : hanches, taille, poitrine, épaules */
  b.tube({
    rect: RECT.torso,
    seg: 20,
    caps: true,
    rings: [
      { y: 0.84, rx: 0.142, rz: 0.098 },
      { y: 0.93, rx: 0.154, rz: 0.104 },
      { y: 1.01, rx: 0.142, rz: 0.098 },
      { y: 1.09, rx: 0.128, rz: 0.09 },
      { y: 1.17, rx: 0.137, rz: 0.096 },
      { y: 1.25, rx: 0.157, rz: 0.104, exp: 2.3 },
      { y: 1.33, rx: 0.172, rz: 0.107, exp: 2.4 },
      { y: 1.4, rx: 0.178, rz: 0.104, exp: 2.6 },
      { y: 1.45, rx: 0.166, rz: 0.098, exp: 2.6 },
      { y: 1.49, rx: 0.118, rz: 0.082, exp: 2.4 },
    ],
    weights: (r) => torsoW(r.y),
  });

  /* cou */
  b.tube({
    rect: RECT.skin,
    seg: 12,
    rings: [
      { y: 1.44, rx: 0.062, rz: 0.058 },
      { y: 1.52, rx: 0.052, rz: 0.05 },
      { y: 1.58, rx: 0.05, rz: 0.048 },
    ],
    weights: (r) => neckW(r.y),
  });

  /* tête : crâne, mâchoire, arcade, nez */
  b.sphere({
    rect: RECT.head,
    seg: 18,
    rows: 12,
    cy: 1.665,
    R: 0.108,
    sx: 0.76,
    sz: 0.96,
    weights: (wy) => (wy < 1.6 ? [['head', 1 - (1.6 - wy) * 4], ['neck', (1.6 - wy) * 4]] : [['head', 1]]),
    shape: (x, y, z, phi, th) => {
      const t = Math.max(0, (phi - Math.PI * 0.5) / (Math.PI * 0.5));
      const jaw = 1 - 0.36 * t * t;
      let nx = x * jaw;
      let nz = z * jaw;
      let ny = y;
      const front = Math.max(0, Math.sin(th));
      // Menton qui avance, arcade sourcilière, arête du nez.
      nz += t * t * 0.014 * front;
      const brow = Math.exp(-Math.pow((y - 0.028) / 0.022, 2)) * Math.exp(-Math.pow((th - Math.PI / 2) / 0.5, 2));
      nz += brow * 0.008 * front;
      const nose = Math.exp(-Math.pow((y + 0.016) / 0.03, 2)) * Math.exp(-Math.pow((th - Math.PI / 2) / 0.3, 2));
      nz += nose * 0.024 * front;
      if (nz < 0) nz *= 0.9;
      return { x: nx, y: ny, z: nz };
    },
  });

  /* bras, mains, jambes, pieds */
  [-1, 1].forEach((s) => {
    const side = s > 0 ? 'L' : 'R';
    const armW = limbW(side, [[0.9, 'hand'], [0.97, 'hand'], [1.04, 'forearm'], [1.12, 'forearm'], [1.19, 'upperArm'], [1.45, 'upperArm']]);
    b.tube({
      rect: RECT.arms,
      seg: 10,
      rings: [
        { y: 1.45, cx: s * 0.19, rx: 0.052, rz: 0.055 },
        { y: 1.38, cx: s * 0.196, rx: 0.05, rz: 0.052 },
        { y: 1.3, cx: s * 0.202, rx: 0.045, rz: 0.047 },
        { y: 1.22, cx: s * 0.208, rx: 0.041, rz: 0.043 },
        { y: 1.16, cx: s * 0.212, rx: 0.039, rz: 0.041 },
        { y: 1.09, cx: s * 0.216, rx: 0.037, rz: 0.039 },
        { y: 1.02, cx: s * 0.22, rx: 0.033, rz: 0.035 },
        { y: 0.96, cx: s * 0.224, rx: 0.029, rz: 0.031 },
      ],
      weights: (r) => armW(r.y),
    });
    // Épaule et coude : volumes qui ferment l'articulation quand elle plie.
    b.sphere({ rect: RECT.arms, seg: 10, rows: 6, cx: s * 0.186, cy: 1.445, R: 0.056, sz: 1.05, weights: () => [['upperArm' + side, 1]] });
    b.sphere({ rect: RECT.arms, seg: 10, rows: 6, cx: s * 0.212, cy: 1.16, R: 0.043, weights: () => [['forearm' + side, 1]] });

    // main : paume, doigts groupés, pouce
    b.tube({
      rect: RECT.hands,
      seg: 8,
      caps: true,
      rings: [
        { y: 0.955, cx: s * 0.224, rx: 0.028, rz: 0.019 },
        { y: 0.915, cx: s * 0.226, rx: 0.033, rz: 0.019 },
        { y: 0.88, cx: s * 0.228, rx: 0.033, rz: 0.017 },
      ],
      weights: () => [['hand' + side, 1]],
    });
    b.tube({
      rect: RECT.hands,
      seg: 8,
      caps: true,
      rings: [
        { y: 0.882, cx: s * 0.228, rx: 0.031, rz: 0.016 },
        { y: 0.84, cx: s * 0.229, rx: 0.03, rz: 0.015 },
        { y: 0.8, cx: s * 0.23, rx: 0.025, rz: 0.013 },
      ],
      weights: (r) => [['hand' + side, 0.25], ['fingers' + side, 0.75]],
    });
    b.tube({
      rect: RECT.hands,
      seg: 6,
      caps: true,
      rings: [
        { y: 0.925, cx: s * 0.205, cz: 0.012, rx: 0.016, rz: 0.014 },
        { y: 0.895, cx: s * 0.196, cz: 0.026, rx: 0.014, rz: 0.013 },
        { y: 0.868, cx: s * 0.19, cz: 0.032, rx: 0.011, rz: 0.011 },
      ],
      weights: () => [['hand' + side, 1]],
    });

    const legW = limbW(side, [[0.1, 'foot'], [0.2, 'shin'], [0.44, 'shin'], [0.6, 'thigh'], [0.96, 'thigh']]);
    b.tube({
      rect: RECT.legs,
      seg: 12,
      caps: true,
      rings: [
        { y: 0.95, cx: s * 0.088, rx: 0.062, rz: 0.075 },
        { y: 0.86, cx: s * 0.094, rx: 0.074, rz: 0.08 },
        { y: 0.74, cx: s * 0.097, rx: 0.068, rz: 0.072 },
        { y: 0.62, cx: s * 0.099, rx: 0.059, rz: 0.063 },
        { y: 0.5, cx: s * 0.1, rx: 0.053, rz: 0.057 },
        { y: 0.4, cx: s * 0.1, rx: 0.049, rz: 0.053 },
        { y: 0.28, cx: s * 0.1, rx: 0.042, rz: 0.046 },
        { y: 0.17, cx: s * 0.1, rx: 0.034, rz: 0.038 },
        { y: 0.09, cx: s * 0.1, rx: 0.032, rz: 0.036 },
      ],
      weights: (r) => legW(r.y),
    });
    b.sphere({ rect: RECT.legs, seg: 10, rows: 6, cx: s * 0.1, cy: 0.5, R: 0.056, weights: () => [['shin' + side, 0.35], ['thigh' + side, 0.65]] });

    // chaussure : talon, cou-de-pied, bout
    const toeW = (r) => (r.z > 0.1 ? [['toe' + side, 0.55], ['foot' + side, 0.45]] : [['foot' + side, 1]]);
    b.tube({
      rect: RECT.shoes,
      seg: 10,
      axis: 'z',
      caps: true,
      rings: [
        { z: -0.08, cx: s * 0.1, cy: 0.048, rx: 0.042, ry: 0.048 },
        { z: -0.03, cx: s * 0.1, cy: 0.056, rx: 0.05, ry: 0.056 },
        { z: 0.03, cx: s * 0.1, cy: 0.05, rx: 0.052, ry: 0.05 },
        { z: 0.1, cx: s * 0.1, cy: 0.042, rx: 0.05, ry: 0.042 },
        { z: 0.16, cx: s * 0.1, cy: 0.034, rx: 0.043, ry: 0.034 },
        { z: 0.205, cx: s * 0.1, cy: 0.028, rx: 0.03, ry: 0.028 },
      ],
      weights: toeW,
    });
  });

  /* col de veste : un bandeau qui suit la base du cou */
  b.tube({
    rect: RECT.cloth,
    seg: 14,
    rings: [
      { y: 1.475, rx: 0.086, rz: 0.08 },
      { y: 1.535, rx: 0.098, rz: 0.092 },
    ],
    weights: () => [['chest', 0.35], ['neck', 0.65]],
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.t, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(b.si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(b.sw, 4));
  g.setIndex(b.i);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ cheveux */

// Cheveux en volume, dans l'espace local de l'os de la tête (centre à y 0.065).
export function buildHair(style, index) {
  const b = new Builder(index);
  const headW = () => [['head', 1]];
  const cap = (R = 0.117, phiMax = Math.PI * 0.45) =>
    b.sphere({ rect: RECT.hair, seg: 16, rows: 7, cy: 0.065, R, phiMax, sx: 1.02, sz: 1.02, weights: headW });
  const panel = (yTop, yBot, rTop, rBot, arc, seg = 10) =>
    b.tube({
      rect: RECT.hair,
      seg,
      arc,
      rings: [
        { y: yTop, rx: rTop, rz: rTop * 1.02 },
        { y: (yTop + yBot) / 2, rx: (rTop + rBot) / 2, rz: ((rTop + rBot) / 2) * 1.02 },
        { y: yBot, rx: rBot, rz: rBot * 1.02 },
      ],
      weights: headW,
    });
  const BACK = [Math.PI * 0.85, Math.PI * 1.3];
  const strand = (x, z, len, r, drop = 0) =>
    b.tube({
      rect: RECT.hair,
      seg: 6,
      caps: true,
      rings: [
        { y: 0.03 + drop, cx: x * 0.92, cz: z * 0.92, rx: r, rz: r },
        { y: -len * 0.5, cx: x, cz: z, rx: r * 0.9, rz: r * 0.9 },
        { y: -len, cx: x * 1.05, cz: z * 1.05, rx: r * 0.55, rz: r * 0.55 },
      ],
      weights: headW,
    });

  if (style === 'bald') {
    b.sphere({ rect: RECT.hair, seg: 14, rows: 5, cy: 0.065, R: 0.1085, phiMax: Math.PI * 0.3, weights: headW });
  } else if (style === 'afro') {
    b.sphere({ rect: RECT.hair, seg: 18, rows: 10, cy: 0.085, R: 0.168, phiMax: Math.PI * 0.78, weights: headW });
    b.sphere({ rect: RECT.hair, seg: 12, rows: 6, cy: 0.02, cz: -0.05, R: 0.12, weights: headW });
  } else if (style === 'bun') {
    cap();
    b.sphere({ rect: RECT.hair, seg: 12, rows: 7, cy: 0.02, cz: -0.12, R: 0.062, weights: headW });
    panel(0.03, -0.01, 0.116, 0.112, BACK);
  } else if (style === 'bob') {
    cap();
    panel(0.05, -0.09, 0.118, 0.128, BACK, 12);
    panel(0.05, -0.02, 0.117, 0.12, [Math.PI * 0.55, Math.PI * 0.42], 6);
    panel(0.05, -0.02, 0.117, 0.12, [Math.PI * 1.03, Math.PI * 0.42], 6);
  } else if (style === 'long') {
    cap();
    panel(0.05, -0.42, 0.12, 0.15, BACK, 12);
    panel(0.05, -0.16, 0.118, 0.125, [Math.PI * 0.6, Math.PI * 0.34], 6);
    panel(0.05, -0.16, 0.118, 0.125, [Math.PI * 1.06, Math.PI * 0.34], 6);
  } else if (style === 'ponytail') {
    cap();
    panel(0.04, -0.01, 0.116, 0.112, BACK);
    strand(0, -0.13, 0.36, 0.045, 0.02);
  } else if (style === 'locks') {
    cap();
    panel(0.04, -0.03, 0.116, 0.114, BACK);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.85 + (i / 6) * 1.3);
      strand(Math.cos(a) * 0.108, Math.sin(a) * 0.108, 0.3 + (i % 3) * 0.05, 0.021);
    }
  } else if (style === 'braids') {
    cap();
    panel(0.04, -0.02, 0.116, 0.114, BACK);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.9 + (i / 5) * 1.2);
      strand(Math.cos(a) * 0.104, Math.sin(a) * 0.104, 0.34 + (i % 2) * 0.06, 0.016);
    }
    for (let i = 0; i < 3; i++) {
      b.tube({
        rect: RECT.hair,
        seg: 5,
        caps: true,
        rings: [
          { y: 0.14, cx: (i - 1) * 0.05, cz: 0.06, rx: 0.014, rz: 0.014 },
          { y: 0.1, cx: (i - 1) * 0.062, cz: 0.09, rx: 0.013, rz: 0.013 },
          { y: 0.055, cx: (i - 1) * 0.07, cz: 0.11, rx: 0.011, rz: 0.011 },
        ],
        weights: headW,
      });
    }
  } else if (style === 'wrap') {
    b.tube({
      rect: RECT.cloth,
      seg: 14,
      rings: [
        { y: 0.16, rx: 0.06, rz: 0.06 },
        { y: 0.12, rx: 0.112, rz: 0.114 },
        { y: 0.05, rx: 0.122, rz: 0.124 },
        { y: 0.0, rx: 0.12, rz: 0.122 },
      ],
      weights: headW,
    });
    b.sphere({ rect: RECT.cloth, seg: 10, rows: 6, cx: 0.1, cy: 0.12, cz: -0.04, R: 0.045, weights: headW });
  } else if (style === 'fade') {
    b.sphere({ rect: RECT.hair, seg: 16, rows: 7, cy: 0.062, R: 0.115, phiMax: Math.PI * 0.42, sy: 0.86, weights: headW });
    panel(0.02, -0.02, 0.11, 0.108, BACK);
  } else {
    // court : calotte + nuque dégagée + mèche sur le front
    cap(0.116, Math.PI * 0.44);
    panel(0.03, -0.03, 0.115, 0.112, BACK);
    b.sphere({ rect: RECT.hair, seg: 10, rows: 5, cy: 0.118, cz: 0.07, R: 0.052, sz: 1.3, weights: headW });
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.t, 2));
  g.setIndex(b.i);
  // La chevelure épouse l'ellipsoïde du crâne (plus large que profond).
  g.scale(0.78, 1, 0.97);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------- jupe */

export function buildSkirt(long, index) {
  const b = new Builder(index);
  const hem = long ? 0.36 : 0.56;
  const w = (y) => {
    const t = Math.max(0, Math.min(1, (1.02 - y) / (1.02 - hem)));
    const k = Math.max(0, (t - 0.25) / 0.75);
    return [['hips', 1 - k * 0.7], ['thighL', k * 0.35], ['thighR', k * 0.35]];
  };
  b.tube({
    rect: RECT.cloth,
    seg: 18,
    rings: [
      { y: 1.02, rx: 0.15, rz: 0.104 },
      { y: 0.92, rx: 0.164, rz: 0.112 },
      { y: 0.82, rx: 0.18, rz: 0.124 },
      { y: 0.7, rx: 0.2, rz: 0.14 },
      { y: hem, rx: 0.225, rz: 0.158 },
    ],
    weights: (r) => w(r.y),
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.t, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(b.si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(b.sw, 4));
  g.setIndex(b.i);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------- accessoires */

const ACC = {
  earrings: { bone: 'head', rect: RECT.metal },
  tie: { bone: 'chest', rect: RECT.tie },
  bowtie: { bone: 'chest', rect: RECT.cloth },
  scarf: { bone: 'neck', rect: RECT.cloth },
  necklace: { bone: 'chest', rect: RECT.metal },
  jewel: { bone: 'chest', rect: RECT.metal },
  watch: { bone: 'handL', rect: RECT.metal },
  bag: { bone: 'hips', rect: RECT.dark },
};

export function accessoryBone(kind) {
  return (ACC[kind] && ACC[kind].bone) || null;
}

// Géométrie dans l'espace local de l'os porteur.
export function buildAccessory(kind, index) {
  const conf = ACC[kind];
  if (!conf) return null;
  const b = new Builder(index);
  const w = () => [[conf.bone, 1]];
  const rect = conf.rect;
  if (kind === 'glasses') {
    [-1, 1].forEach((s) => {
      b.box({ cx: s * 0.038, cy: 0.082, cz: 0.092, w: 0.052, h: 0.032, d: 0.006, rect, weights: w });
    });
    b.box({ cx: 0, cy: 0.086, cz: 0.096, w: 0.026, h: 0.007, d: 0.005, rect, weights: w });
  } else if (kind === 'earrings') {
    [-1, 1].forEach((s) => b.box({ cx: s * 0.084, cy: 0.045, cz: 0.005, w: 0.012, h: 0.022, d: 0.012, rect, weights: w }));
  } else if (kind === 'tie') {
    b.box({ cx: 0, cy: 0.055, cz: 0.108, w: 0.044, h: 0.2, d: 0.014, rect, weights: w });
    b.box({ cx: 0, cy: 0.16, cz: 0.106, w: 0.03, h: 0.036, d: 0.018, rect, weights: w });
  } else if (kind === 'bowtie') {
    [-1, 1].forEach((s) => b.box({ cx: s * 0.028, cy: 0.15, cz: 0.1, w: 0.05, h: 0.032, d: 0.016, rect, weights: w }));
  } else if (kind === 'scarf') {
    b.tube({
      rect,
      seg: 12,
      rings: [
        { y: -0.03, rx: 0.062, rz: 0.058 },
        { y: 0.02, rx: 0.068, rz: 0.062 },
        { y: 0.06, rx: 0.062, rz: 0.058 },
      ],
      weights: w,
    });
  } else if (kind === 'necklace' || kind === 'jewel') {
    b.box({ cx: 0, cy: 0.06, cz: 0.1, w: 0.06, h: 0.09, d: 0.01, rect, weights: w });
    b.box({ cx: 0, cy: 0.005, cz: 0.104, w: 0.022, h: 0.022, d: 0.012, rect, weights: w });
  } else if (kind === 'watch') {
    b.box({ cx: 0, cy: -0.03, cz: 0, w: 0.062, h: 0.026, d: 0.062, rect, weights: w });
  } else if (kind === 'bag') {
    b.box({ cx: 0.1, cy: -0.06, cz: 0.02, w: 0.13, h: 0.16, d: 0.06, rect, weights: w });
    b.box({ cx: 0.05, cy: 0.12, cz: 0.02, w: 0.02, h: 0.34, d: 0.02, rect, weights: w });
  } else {
    return null;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.t, 2));
  g.setIndex(b.i);
  g.computeVertexNormals();
  return g;
}