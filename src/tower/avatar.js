import * as THREE from 'three';
import { boxGeo, mat } from './props.js';
import { canvas2d, toTexture, bubbleTexture } from './textures.js';

function plateTexture(name, level, isSelf) {
  const [c, g] = canvas2d(256, 64);
  g.clearRect(0, 0, 256, 64);
  g.fillStyle = 'rgba(18,10,32,0.72)';
  g.fillRect(28, 12, 200, 40);
  g.fillStyle = isSelf ? '#ffd84a' : '#8ff0ff';
  g.font = 'bold 24px Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText(`${String(name).slice(0, 14)} · niv ${level}`, 128, 40);
  return toTexture(c);
}

export function createAvatar({ name, level, look, isSelf }) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const skin = look.skin;
  const outfit = look.outfit;
  const hair = look.hair;

  const legL = new THREE.Group();
  const legR = new THREE.Group();
  [legL, legR].forEach((leg, i) => {
    leg.position.set(i ? 0.13 : -0.13, 0.8, 0);
    const mesh = new THREE.Mesh(boxGeo(0.19, 0.8, 0.22), mat('#26304a'));
    mesh.position.y = -0.4;
    leg.add(mesh);
    const shoe = new THREE.Mesh(boxGeo(0.2, 0.1, 0.3), mat('#151b2b'));
    shoe.position.set(0, -0.78, 0.04);
    leg.add(shoe);
    body.add(leg);
  });

  const torso = new THREE.Mesh(boxGeo(0.56, 0.74, 0.32), mat(outfit));
  torso.position.y = 1.17;
  body.add(torso);

  const armL = new THREE.Group();
  const armR = new THREE.Group();
  [armL, armR].forEach((arm, i) => {
    arm.position.set(i ? 0.36 : -0.36, 1.44, 0);
    const mesh = new THREE.Mesh(boxGeo(0.16, 0.68, 0.19), mat(outfit));
    mesh.position.y = -0.3;
    arm.add(mesh);
    const hand = new THREE.Mesh(boxGeo(0.15, 0.14, 0.17), mat(skin));
    hand.position.y = -0.66;
    arm.add(hand);
    body.add(arm);
  });

  const head = new THREE.Mesh(boxGeo(0.38, 0.4, 0.34), mat(skin));
  head.position.y = 1.76;
  body.add(head);
  [-0.09, 0.09].forEach((x) => {
    const eye = new THREE.Mesh(boxGeo(0.07, 0.07, 0.03), mat('#1b1030'));
    eye.position.set(x, 1.8, 0.18);
    body.add(eye);
  });
  const hairMesh = new THREE.Mesh(boxGeo(0.42, 0.15, 0.38), mat(hair));
  hairMesh.position.y = 1.96;
  body.add(hairMesh);
  if (look.female) {
    const back = new THREE.Mesh(boxGeo(0.42, 0.3, 0.12), mat(hair));
    back.position.set(0, 1.82, -0.16);
    body.add(back);
  }

  const plate = new THREE.Sprite(new THREE.SpriteMaterial({ map: plateTexture(name, level, isSelf), transparent: true, depthWrite: false }));
  plate.scale.set(2.1, 0.52, 1);
  plate.position.y = 2.42;
  group.add(plate);

  let bubble = null;
  let bubbleUntil = 0;

  return {
    group,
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
      const tex = bubbleTexture(from || '', text);
      bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      bubble.scale.set(3.4, 1.06, 1);
      bubble.position.y = 2.95;
      group.add(bubble);
      bubbleUntil = performance.now() + 7000;
    },
    update(dt, moving, speed = 1) {
      const t = performance.now() / 1000;
      const amp = moving ? 1 : 0;
      const swing = Math.sin(t * 9 * speed) * 0.55 * amp;
      legL.rotation.x = swing;
      legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.7;
      armR.rotation.x = swing * 0.7;
      body.position.y = moving ? Math.abs(Math.sin(t * 9 * speed)) * 0.05 : Math.sin(t * 2) * 0.015;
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