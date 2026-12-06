import * as THREE from 'three';
import { canvas2d, toTexture } from '../../tower/textures.js';
import { employerName } from '../events.js';

// Panneau du classement des employeurs, planté sur l'esplanade : il affiche
// l'événement du jour et les points gagnés par chaque employeur de la ville.
export function createRankBoard() {
  const [canvas, g] = canvas2d(512, 320);
  const tex = toTexture(canvas);
  const group = new THREE.Group();

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(9.7, 6.3, 0.3),
    new THREE.MeshStandardMaterial({ color: '#191322', roughness: 0.62, metalness: 0.35 })
  );
  frame.position.set(0, 3.5, -0.16);
  group.add(frame);

  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 5.6),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  panel.position.set(0, 3.5, 0);
  group.add(panel);

  [-3.4, 3.4].forEach((x) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, 0.9, 6),
      new THREE.MeshStandardMaterial({ color: '#2b2436', roughness: 0.7, metalness: 0.4 })
    );
    post.position.set(x, 0.45, -0.1);
    group.add(post);
  });

  function draw(state, cityLabel) {
    const rows = (state && state.ranking) || [];
    const event = state && state.event ? state.event.title : 'Aucun événement en cours';
    g.clearRect(0, 0, 512, 320);
    g.fillStyle = '#141020';
    g.fillRect(0, 0, 512, 320);
    g.strokeStyle = '#e9c37a';
    g.lineWidth = 6;
    g.strokeRect(5, 5, 502, 310);
    g.textAlign = 'left';
    g.fillStyle = '#e9c37a';
    g.font = '700 26px Outfit, Arial, sans-serif';
    g.fillText('CLASSEMENT DES EMPLOYEURS', 24, 50);
    g.fillStyle = '#a89ab8';
    g.font = '500 17px Outfit, Arial, sans-serif';
    g.fillText(String(cityLabel || '').slice(0, 22) + ' · ' + String(event).slice(0, 30), 24, 78);

    if (!rows.length) {
      g.fillStyle = '#f6f1e6';
      g.font = '500 20px Outfit, Arial, sans-serif';
      g.fillText('Aucun vote pour l’instant.', 24, 140);
      g.fillStyle = '#a89ab8';
      g.font = '500 18px Outfit, Arial, sans-serif';
      g.fillText('Prends position sur le panneau voisin.', 24, 172);
    } else {
      const max = rows.reduce((m, r) => Math.max(m, r.score || 0), 1);
      rows.slice(0, 4).forEach((r, i) => {
        const y = 116 + i * 52;
        g.fillStyle = '#f6f1e6';
        g.font = '600 20px Outfit, Arial, sans-serif';
        g.fillText(i + 1 + '. ' + String(employerName(r.employer)).slice(0, 20), 24, y);
        g.fillStyle = 'rgba(233,195,122,0.18)';
        g.fillRect(296, y - 15, 172, 16);
        g.fillStyle = '#e9c37a';
        g.fillRect(296, y - 15, Math.max(6, Math.round(172 * ((r.score || 0) / max))), 16);
        g.fillStyle = '#a89ab8';
        g.font = '500 15px Outfit, Arial, sans-serif';
        g.fillText(r.score + ' pts', 474, y);
      });
    }
    tex.needsUpdate = true;
  }

  draw(null, '');

  return {
    group,
    set(state, cityLabel) {
      try {
        draw(state, cityLabel);
      } catch (e) {}
    },
    dispose() {
      tex.dispose();
      panel.material.dispose();
      panel.geometry.dispose();
    },
  };
}