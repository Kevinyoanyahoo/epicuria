import * as THREE from 'three';
import { instantiate } from './characters/model.js';
import { ONESHOT } from './characters/anim.js';
import { MODEL_IDS, modelsFor } from './characters/gltf.js';
import { canvas2d, toTexture, bubbleTexture } from './textures.js';
import { S } from '../career/state.js';

// Personnage du jeu : modèle unique généré par code, cloné pour chaque joueur
// et chaque PNJ. Expose la même interface qu'avant (group, update, setBubble,
// setLabel, wave, dispose) pour ne rien changer aux scènes.

// Coiffure et tenue déduites du nom quand la création ne les précise pas
// (personnages non joueurs) : chaque PNJ garde toujours la même allure.
const STYLES = ['short', 'fade', 'afro', 'locks', 'braids', 'bun', 'bob', 'long', 'wrap'];
function withDefaults(name, look) {
  const out = { ...look };
  let h = 0;
  const s = String(name || 'pnj');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  h = Math.abs(h);
  if (!out.style) out.style = STYLES[h % STYLES.length];
  if (!out.top) out.top = out.female ? 'blouse' : 'suit';
  // Modèle GLB : celui du joueur, sinon stable pour chaque PNJ, dans son pack.
  if (!out.model) {
    const pool = modelsFor(!!out.female);
    out.model = pool.length ? pool[h % pool.length].id : MODEL_IDS[0];
  }
  return out;
}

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

function plateTexture(name, level, isSelf, tag) {
  const [c, g] = canvas2d(320, 72);
  // Boss de la ville : plaque dorée avec une étoile.
  const boss = !!(S() && S().boss);
  const base = level ? `${String(name).slice(0, 16)} · niv ${level}` : String(name || '').slice(0, 16);
  const label = tag ? `${tag} ${base}`.slice(0, 22) : base;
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
  g.strokeStyle = boss ? 'rgba(255,206,84,.95)' : isSelf ? 'rgba(233,195,122,.85)' : 'rgba(255,255,255,.28)';
  g.lineWidth = boss ? 3 : 2;
  g.stroke();
  g.fillStyle = boss ? '#ffe9a8' : isSelf ? '#f9e6ba' : '#e7e0ee';
  const size = fitName(g, label, w - 24, 26);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${size}px Outfit, Arial, sans-serif`;
  g.fillText(label, 160, 37);
  return toTexture(c);
}

export function createAvatar({ name, level, look = {}, isSelf }) {
  const group = new THREE.Group();
  const inst = instantiate(withDefaults(name, look));
  group.add(inst.model);

  const mixer = new THREE.AnimationMixer(inst.model);
  const actions = {};
  inst.clips.forEach((clip) => {
    const a = mixer.clipAction(clip);
    if (ONESHOT.indexOf(clip.name) >= 0) {
      a.setLoop(THREE.LoopOnce, 1);
      a.clampWhenFinished = true;
    }
    actions[clip.name] = a;
  });

  let current = '';
  let oneShotUntil = 0;
  let idleTimer = 5 + Math.random() * 7;
  let expressionUntil = 0;
  let seated = null;
  let gestureKind = '';
  let gestureUntil = 0;
  let clock = 0;

  // Cycles de locomotion : on garde la phase d'un cycle à l'autre.
  const LOCO = { walk: true, run: true };

  function play(next, fade = 0.18) {
    const action = actions[next];
    if (!action || current === next) return;
    const prev = actions[current];
    const keepPhase = !!(prev && LOCO[next] && LOCO[current]);
    action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
    // Marche ↔ course : la nouvelle pose reprend la phase de l'ancienne, sinon
    // les jambes et les pieds s'allongent pendant le fondu (deux cycles décalés).
    if (keepPhase) {
      const pd = prev.getClip().duration || 1;
      const nd = action.getClip().duration || 1;
      action.time = ((prev.time % pd) / pd) * nd;
    }
    action.fadeIn(fade).play();
    if (prev && prev !== action) prev.fadeOut(fade);
    current = next;
  }

  function once(next) {
    const action = actions[next];
    if (!action) return;
    play(next, 0.12);
    oneShotUntil = performance.now() + action.getClip().duration * 1000 - 80;
  }

  const tag = (look && look.tag) || '';
  const plate = new THREE.Sprite(new THREE.SpriteMaterial({ map: plateTexture(name, level, isSelf, tag), transparent: true, depthWrite: false }));
  plate.scale.set(2.3, 0.52, 1);
  plate.position.y = 2.06;
  group.add(plate);

  let bubble = null;
  let bubbleUntil = 0;

  function clearBubble() {
    if (!bubble) return;
    group.remove(bubble);
    bubble.material.map.dispose();
    bubble.material.dispose();
    bubble = null;
  }

  return {
    group,
    height: inst.height,
    setLabel(nextName, nextLevel) {
      plate.material.map.dispose();
      plate.material.map = plateTexture(nextName, nextLevel, isSelf, tag);
      plate.material.needsUpdate = true;
    },
    setBubble(text, from) {
      clearBubble();
      bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTexture(from || '', text), transparent: true, depthWrite: false }));
      bubble.scale.set(3.6, 1.12, 1);
      bubble.position.y = 2.5;
      group.add(bubble);
      bubbleUntil = performance.now() + Math.max(4200, Math.min(9000, 2200 + String(text).length * 55));
      // Pendant un dialogue : gestes de parole et visage souriant.
      once('talk');
      inst.setExpression('smile');
      expressionUntil = performance.now() + 3200;
    },
    setExpression(expr) {
      inst.setExpression(expr);
      expressionUntil = 0;
    },
    wave() {
      once('wave');
      inst.setExpression('smile');
      expressionUntil = performance.now() + 1800;
    },
    // Assis : la pose est dessinée sur le squelette (le pack n'a pas d'assise).
    sit(kind) {
      seated = kind || 'desk';
      Object.keys(actions).forEach((k) => actions[k].stop());
      current = '';
      oneShotUntil = 0;
      if (inst.seat) inst.seat(seated);
    },
    stand() {
      if (!seated) return;
      seated = null;
      if (inst.unseat) inst.unseat();
      current = '';
      play('idle', 0.2);
    },
    // Geste bref debout : téléphone, café.
    gesture(kind) {
      if (seated) return;
      gestureKind = kind;
      gestureUntil = performance.now() + 2600;
    },
    update(dt, moving, speed = 1) {
      clock += dt;
      const now = performance.now();
      if (seated) {
        if (inst.poseSeat) inst.poseSeat(seated, clock);
        if (bubble && now > bubbleUntil) clearBubble();
        return;
      }
      mixer.update(dt);
      // Un fondu terminé ne laisse jamais deux animations actives : les pieds
      // gardent leur forme au lieu de mélanger deux poses.
      Object.keys(actions).forEach((k) => {
        const a = actions[k];
        if (k !== current && a.isRunning() && a.getEffectiveWeight() < 0.002) a.stop();
      });
      if (inst.updateAccessories) inst.updateAccessories();
      if (inst.updateShoes) inst.updateShoes();
      if (gestureKind && now < gestureUntil && inst.overlay) {
        const left = gestureUntil - now;
        const k = Math.min(1, (2600 - left) / 320, left / 420);
        inst.overlay(gestureKind, Math.max(0, k));
      }
      if (moving) {
        oneShotUntil = 0;
        play(speed > 1.2 ? 'run' : 'walk', 0.14);
      } else if (now > oneShotUntil) {
        play('idle', 0.26);
        idleTimer -= dt;
        if (idleTimer <= 0) {
          idleTimer = 9 + Math.random() * 10;
          const kind = ['watch', 'nod', 'disagree'][Math.floor(Math.random() * 3)];
          once(kind);
          if (kind === 'nod') inst.setExpression('smile');
          else if (kind === 'disagree') inst.setExpression('serious');
          expressionUntil = performance.now() + 1400;
        }
      }
      if (expressionUntil && now > expressionUntil) {
        expressionUntil = 0;
        inst.setExpression('neutral');
      }
      if (bubble && now > bubbleUntil) clearBubble();
    },
    dispose() {
      clearBubble();
      plate.material.map.dispose();
      plate.material.dispose();
      // Les têtes greffées partagent la géométrie du pack : jamais libérée ici.
      inst.extra.forEach((o) => {
        if (o.geometry && !(o.userData && o.userData.sharedGeo)) o.geometry.dispose();
      });
      if (inst.texture) inst.texture.dispose();
      if (inst.material) inst.material.dispose();
      if (inst.dispose) inst.dispose();
    },
  };
}