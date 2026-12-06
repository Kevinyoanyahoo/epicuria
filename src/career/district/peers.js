import { createAvatar } from '../../tower/avatar.js';
import { lookFrom } from '../../tower/stage/look.js';

// Les autres joueurs présents dans le quartier : on les croise sur l'esplanade,
// leur nom s'affiche au-dessus d'eux et ils marchent comme dans la tour.
export function createDistrictPeers(scene, foot = 0.055) {
  const map = new Map();
  const read = () => (typeof window.__epCityPeers === 'function' ? window.__epCityPeers() : []);
  let last = 0;

  function sync() {
    const now = performance.now();
    if (now - last < 220) return;
    last = now;
    const keep = new Set();
    read().forEach((p) => {
      if (!p || typeof p.x !== 'number' || typeof p.z !== 'number') return;
      keep.add(p.uid);
      let e = map.get(p.uid);
      if (!e) {
        const av = createAvatar({ name: String(p.nm || 'Joueur').slice(0, 14), level: Math.max(1, Math.round(p.lv || 1)), look: lookFrom(p.lk), isSelf: false });
        av.group.position.set(p.x, foot, p.z);
        av.group.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        scene.add(av.group);
        e = { av, x: p.x, z: p.z, rot: p.rot || 0, tx: p.x, tz: p.z, trot: p.rot || 0 };
        map.set(p.uid, e);
      }
      e.tx = p.x;
      e.tz = p.z;
      e.trot = p.rot || 0;
    });
    map.forEach((e, k) => {
      if (keep.has(k)) return;
      scene.remove(e.av.group);
      e.av.dispose();
      map.delete(k);
    });
  }

  function update(dt) {
    map.forEach((e) => {
      const k = 1 - Math.exp(-dt * 8);
      e.x += (e.tx - e.x) * k;
      e.z += (e.tz - e.z) * k;
      let d = ((e.trot - e.rot + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (d < -Math.PI) d += Math.PI * 2;
      e.rot += d * k;
      const moving = Math.hypot(e.tx - e.x, e.tz - e.z) > 0.05;
      e.av.group.position.set(e.x, foot, e.z);
      e.av.group.rotation.y = e.rot;
      e.av.update(dt, moving, 1);
    });
  }

  function dispose() {
    map.forEach((e) => {
      scene.remove(e.av.group);
      e.av.dispose();
    });
    map.clear();
  }

  return { sync, update, dispose };
}