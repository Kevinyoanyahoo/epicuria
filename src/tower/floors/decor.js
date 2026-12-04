import * as THREE from 'three';
import { boxGeo, mat, basic, instanced, plant, sofa, roundTable, bookshelf, rug } from '../props.js';
import { glowSprite } from '../lux.js';
import { canvas2d, toTexture } from '../textures.js';

// Éléments de décor des étages 3 à 16 : écrans peints, baies serveurs, salles
// vitrées, amphithéâtre, salons, carte de l'Afrique, murs de notes, bureaux de
// direction. Tout est bâti en géométries simples et en modèles instanciés pour
// rester léger sur téléphone.

function painted(w, h, draw) {
  const [c, g] = canvas2d(w, h);
  draw(g, w, h);
  return toTexture(c);
}

export function chartTexture(accent = '#7ad0ff') {
  return painted(256, 160, (g, w, h) => {
    g.fillStyle = '#0c1220';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,160,200,0.14)';
    g.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y <= h; y += 26) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    [accent, '#ffb45a', '#a8e6c0'].forEach((col, k) => {
      g.strokeStyle = col;
      g.lineWidth = 2.4;
      g.beginPath();
      for (let i = 0; i <= 8; i++) {
        const x = (i / 8) * w;
        const y = h * (0.72 - k * 0.16) - Math.sin(i * 0.9 + k) * h * 0.12 - i * 3;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    });
  });
}

export function codeTexture() {
  const cols = ['#7ad0ff', '#a8e6c0', '#ffb45a', '#c9a8ff'];
  return painted(256, 160, (g, w, h) => {
    g.fillStyle = '#080d16';
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 10) {
      let x = 10;
      const n = 2 + ((y * 7) % 5);
      for (let i = 0; i < n; i++) {
        const len = 14 + ((y * 13 + i * 29) % 46);
        g.fillStyle = cols[(y + i) % 4];
        g.globalAlpha = 0.75;
        g.fillRect(x, y, len, 3);
        x += len + 8;
        if (x > w - 20) break;
      }
    }
    g.globalAlpha = 1;
  });
}

export function tickerTexture() {
  return painted(256, 160, (g, w, h) => {
    g.fillStyle = '#0a1018';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      const y = 12 + i * 21;
      const up = (i * 7) % 3 !== 0;
      g.fillStyle = 'rgba(180,205,230,0.7)';
      g.fillRect(10, y, 46, 6);
      g.fillStyle = up ? '#5ce08a' : '#ff6a5a';
      g.fillRect(66, y, 34, 6);
      g.beginPath();
      g.moveTo(112, y + 3);
      for (let k = 0; k < 12; k++) g.lineTo(112 + k * 9, y + 3 + Math.sin(i + k * 0.7) * 5);
      g.strokeStyle = up ? '#5ce08a' : '#ff6a5a';
      g.lineWidth = 1.8;
      g.stroke();
    }
  });
}

export function alertTexture() {
  return painted(256, 160, (g, w, h) => {
    g.fillStyle = '#1a0a0c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,90,74,0.55)';
    g.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(w * 0.5, h * 0.5, 26 + i * 22, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#ff6a5a';
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.3);
    g.lineTo(w * 0.5 + 18, h * 0.62);
    g.lineTo(w * 0.5 - 18, h * 0.62);
    g.closePath();
    g.fill();
  });
}

// Continent africain stylisé, pour le sol lumineux du pôle Afrique.
export function mapTexture(accent = '#ffcf8a') {
  const pts = [
    [-17, 21], [-9, 30], [10, 37], [32, 31], [43, 12], [51, 11], [40, -5],
    [35, -20], [27, -34], [15, -35], [9, -1], [-8, 5], [-17, 15],
  ];
  const px = (lon) => ((lon + 20) / 75) * 512;
  const py = (lat) => ((40 - lat) / 80) * 512;
  return painted(512, 512, (g) => {
    g.fillStyle = 'rgba(8,14,24,0.92)';
    g.fillRect(0, 0, 512, 512);
    g.beginPath();
    pts.forEach(([lon, lat], i) => {
      const x = px(lon);
      const y = py(lat);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    });
    g.closePath();
    const grd = g.createLinearGradient(0, 0, 512, 512);
    grd.addColorStop(0, 'rgba(255,207,138,0.34)');
    grd.addColorStop(1, 'rgba(84,214,194,0.22)');
    g.fillStyle = grd;
    g.fill();
    g.strokeStyle = accent;
    g.lineWidth = 3;
    g.shadowColor = accent;
    g.shadowBlur = 16;
    g.stroke();
    g.shadowBlur = 0;
    [[3, 9], [18, 4], [-7, 12], [28, -12], [38, 8], [22, 30], [30, -2]].forEach(([lon, lat]) => {
      g.beginPath();
      g.arc(px(lon), py(lat), 5, 0, Math.PI * 2);
      g.fillStyle = accent;
      g.fill();
    });
  });
}

export function notesTexture(accent = '#ffb45a') {
  const cols = [accent, '#a8e6c0', '#7ad0ff', '#f2e6c8', '#c9a8ff'];
  return painted(256, 160, (g, w, h) => {
    g.fillStyle = '#1b2230';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      g.fillStyle = cols[i % 5];
      g.globalAlpha = 0.8;
      g.fillRect(8 + (i % 8) * 31, 8 + Math.floor(i / 8) * 38, 24, 28);
    }
    g.globalAlpha = 1;
  });
}

// Écran encadré, posé debout.
export function screen(w, h, texture) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(boxGeo(w + 0.12, h + 0.12, 0.09), mat('#11161f', { roughness: 0.6, metalness: 0.2 }));
  g.add(frame);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
  face.position.z = 0.052;
  g.add(face);
  return g;
}

// Mur d'écrans accroché en fond de salle.
export function wallScreens(kind, accent, { w = 7, n = 3 } = {}) {
  const g = new THREE.Group();
  const panel = new THREE.Mesh(boxGeo(w + 0.5, 2.5, 0.14), mat('#1a1f2b', { roughness: 0.7 }));
  panel.position.y = 2.15;
  g.add(panel);
  for (let i = 0; i < n; i++) {
    const tex =
      kind === 'code' ? codeTexture() : kind === 'ticker' ? tickerTexture() : kind === 'alert' ? alertTexture() : kind === 'notes' ? notesTexture(accent) : chartTexture(accent);
    const s = screen(w / n - 0.28, 1.45, tex);
    s.position.set(-w / 2 + (i + 0.5) * (w / n), 2.15, 0.11);
    g.add(s);
  }
  const glow = glowSprite(accent, w * 1.05, 0.14);
  glow.position.set(0, 2.0, 0.85);
  g.add(glow);
  return g;
}

// Baie de serveurs : un seul appel de dessin pour toute la rangée.
export function serverRacks(n, accent) {
  const g = new THREE.Group();
  const parts = [
    { geo: boxGeo(0.86, 2.05, 0.72), mat: mat('#1a2130', { roughness: 0.62, metalness: 0.28 }), y: 1.02 },
    { geo: boxGeo(0.7, 0.05, 0.05), mat: basic(accent), y: 1.55, z: 0.37 },
    { geo: boxGeo(0.7, 0.05, 0.05), mat: basic(accent), y: 1.2, z: 0.37 },
    { geo: boxGeo(0.7, 0.05, 0.05), mat: basic('#ffb45a'), y: 0.85, z: 0.37 },
    { geo: boxGeo(0.9, 0.08, 0.76), mat: mat('#0f141d'), y: 2.09 },
  ];
  const places = [];
  for (let i = 0; i < n; i++) places.push({ x: (i - (n - 1) / 2) * 1.0, z: 0 });
  g.add(instanced(parts, places));
  const glow = glowSprite(accent, n * 1.5, 0.2);
  glow.position.set(0, 1.4, 0.7);
  g.add(glow);
  return g;
}

// Salle de réunion vitrée.
export function glassRoom(w, d, accent) {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: '#bfe6f5', transparent: true, opacity: 0.15, roughness: 0.08, metalness: 0.12 });
  const frame = mat('#2b3440', { roughness: 0.45, metalness: 0.45 });
  const h = 2.6;
  [
    [0, -d / 2, w, 0.07],
    [0, d / 2, w, 0.07],
    [-w / 2, 0, 0.07, d],
    [w / 2, 0, 0.07, d],
  ].forEach(([x, z, ww, dd]) => {
    const pane = new THREE.Mesh(boxGeo(ww, h, dd), glass);
    pane.position.set(x, h / 2, z);
    g.add(pane);
    const cap = new THREE.Mesh(boxGeo(ww + 0.08, 0.09, dd + 0.08), frame);
    cap.position.set(x, h, z);
    g.add(cap);
    const sill = new THREE.Mesh(boxGeo(ww + 0.08, 0.08, dd + 0.08), frame);
    sill.position.set(x, 0.04, z);
    g.add(sill);
  });
  const table = new THREE.Mesh(boxGeo(w * 0.56, 0.1, d * 0.42), mat('#e9e2d2', { roughness: 0.5 }));
  table.position.y = 0.75;
  g.add(table);
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 3; i++) {
      const ch = new THREE.Mesh(boxGeo(0.46, 0.07, 0.46), mat('#2c3142'));
      ch.position.set((i - 1) * 0.72, 0.46, s * d * 0.19);
      g.add(ch);
      const back = new THREE.Mesh(boxGeo(0.46, 0.44, 0.07), mat('#2c3142'));
      back.position.set((i - 1) * 0.72, 0.68, s * d * 0.19 + s * 0.2);
      g.add(back);
    }
  });
  const glow = glowSprite(accent, w * 0.9, 0.12);
  glow.position.y = 2.2;
  g.add(glow);
  return g;
}

// Amphithéâtre : gradins et pupitres face à un écran.
export function amphi(rows, width, accent) {
  const g = new THREE.Group();
  const stepMat = mat('#2a3340', { roughness: 0.85 });
  const deskMat = mat('#e6dcc6', { roughness: 0.6 });
  const seats = [];
  for (let r = 0; r < rows; r++) {
    const z = r * 1.5;
    const step = new THREE.Mesh(boxGeo(width, 0.26 + r * 0.26, 1.5), stepMat);
    step.position.set(0, (0.26 + r * 0.26) / 2, z);
    g.add(step);
    const desk = new THREE.Mesh(boxGeo(width * 0.92, 0.08, 0.6), deskMat);
    desk.position.set(0, 0.3 + r * 0.26 + 0.66, z + 0.35);
    g.add(desk);
    for (let i = 0; i < 4; i++) {
      seats.push({ x: (i - 1.5) * (width * 0.92) / 4, z: z - 0.2, y: 0.3 + r * 0.26 });
    }
  }
  const seatParts = [
    { geo: boxGeo(0.44, 0.06, 0.42), mat: mat('#333a4c'), y: 0.44 },
    { geo: boxGeo(0.44, 0.42, 0.06), mat: mat('#333a4c'), y: 0.66, z: -0.18 },
    { geo: boxGeo(0.44, 0.42, 0.06), mat: mat('#333a4c'), y: 0.22, z: 0 },
  ];
  g.add(instanced(seatParts, seats));
  const glow = glowSprite(accent, width * 0.7, 0.12);
  glow.position.set(0, 1.8, -1.4);
  g.add(glow);
  return g;
}

// Salon feutré : canapés face à face, table basse, tapis.
export function loungeSet(accent, w = 6) {
  const g = new THREE.Group();
  g.add(rug(w, 4.4, '#3a2f2a'));
  const a = sofa(accent);
  a.position.set(0, 0, -1.7);
  g.add(a);
  const b = sofa(accent);
  b.position.set(0, 0, 1.7);
  b.rotation.y = Math.PI;
  g.add(b);
  const table = roundTable('#3a2a22');
  table.position.y = 0.02;
  g.add(table);
  const lamp = glowSprite('#ffd9a0', 3.4, 0.24);
  lamp.position.set(0, 1.9, 0);
  g.add(lamp);
  return g;
}

// Carte de l'Afrique lumineuse au sol.
export function africaMap(accent, size = 9) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CircleGeometry(size * 0.62, 48), mat('#101826', { roughness: 0.6 }));
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.03;
  g.add(base);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: mapTexture(accent), transparent: true }));
  map.rotation.x = -Math.PI / 2;
  map.position.y = 0.05;
  g.add(map);
  const halo = glowSprite(accent, size * 1.3, 0.22);
  halo.position.y = 0.5;
  g.add(halo);
  return g;
}

// Mur de planification : notes colorées instanciées.
export function stickyWall(w, h, accent) {
  const g = new THREE.Group();
  const board = new THREE.Mesh(boxGeo(w, h, 0.1), mat('#1c2430', { roughness: 0.9 }));
  board.position.y = h / 2 + 0.6;
  g.add(board);
  const cols = [accent, '#a8e6c0', '#7ad0ff', '#f2e6c8'];
  const parts = cols.map((c) => ({ geo: boxGeo(0.3, 0.24, 0.03), mat: basic(c) }));
  const places = [];
  for (let i = 0; i < 24; i++) {
    places.push({
      x: -w / 2 + 0.5 + (i % 6) * ((w - 1) / 6),
      y: 0.9 + Math.floor(i / 6) * 0.4,
      z: 0.07,
      ry: (i % 3 - 1) * 0.04,
    });
  }
  g.add(instanced(parts, places));
  return g;
}

// Bureau personnel : grandit et se décore à chaque palier (0 à 4).
export function personalOffice(tier, accent) {
  const g = new THREE.Group();
  const t = Math.max(0, Math.min(4, tier));
  const w = 2.2 + t * 0.45;
  const d = 1.1 + t * 0.16;
  const top = new THREE.Mesh(boxGeo(w, 0.1, d), mat(t >= 3 ? '#3a2a1e' : '#ece5d6', { roughness: 0.45 }));
  top.position.y = 0.76;
  g.add(top);
  [-1, 1].forEach((s) => {
    const leg = new THREE.Mesh(boxGeo(0.12, 0.74, d * 0.86), mat(t >= 3 ? '#241a12' : '#2a3142'));
    leg.position.set(s * (w / 2 - 0.14), 0.37, 0);
    g.add(leg);
  });
  const screenMesh = screen(0.78, 0.46, chartTexture(accent));
  screenMesh.position.set(0, 1.12, -d * 0.22);
  g.add(screenMesh);
  const chairMesh = new THREE.Mesh(boxGeo(0.5, 0.07, 0.5), mat('#2c3142'));
  chairMesh.position.set(0, 0.46, d * 0.62);
  g.add(chairMesh);
  const back = new THREE.Mesh(boxGeo(0.5, 0.5, 0.07), mat('#2c3142'));
  back.position.set(0, 0.72, d * 0.62 + 0.22);
  g.add(back);
  if (t >= 1) {
    const r = rug(3.4 + t * 0.6, 2.6 + t * 0.5, t >= 3 ? '#3a2a1e' : '#2f3a4c');
    r.position.y = 0.02;
    g.add(r);
  }
  if (t >= 2) {
    const s = sofa(t >= 3 ? '#4a3226' : accent);
    s.position.set(0, 0, d * 0.62 + 2.1);
    s.rotation.y = Math.PI;
    g.add(s);
  }
  if (t >= 3) {
    const shelf = bookshelf();
    shelf.position.set(-w / 2 - 1.2, 0, 0.2);
    g.add(shelf);
  }
  if (t >= 4) {
    // Bureau d'angle : vue sur la ville et plante haute.
    const view = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.4),
      new THREE.MeshBasicMaterial({ map: painted(320, 140, (g2, ww, hh) => {
        const grd = g2.createLinearGradient(0, 0, 0, hh);
        grd.addColorStop(0, '#2b3f63');
        grd.addColorStop(0.55, '#c96a3c');
        grd.addColorStop(1, '#1a2030');
        g2.fillStyle = grd;
        g2.fillRect(0, 0, ww, hh);
        for (let i = 0; i < 26; i++) {
          const bw = 8 + (i % 4) * 6;
          const bh = 20 + ((i * 37) % 60);
          g2.fillStyle = 'rgba(12,16,26,0.82)';
          g2.fillRect(i * 12, hh - bh, bw, bh);
        }
      }) })
    );
    view.position.set(0, 1.6, -2.6);
    g.add(view);
    const p = plant(1.3);
    p.position.set(w / 2 + 1.1, 0, -0.6);
    g.add(p);
  }
  return { group: g, w: w + 0.8, d: d + 1.6 };
}

// Rangée de plantes le long d'un mur.
export function plantRow(n, spacing = 1.6) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const p = plant(0.9 + (i % 2) * 0.25);
    p.position.set((i - (n - 1) / 2) * spacing, 0, 0);
    g.add(p);
  }
  return g;
}