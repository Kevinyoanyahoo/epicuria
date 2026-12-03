// Réseau : un salon par ville et par étage (« kinshasa-3 ») via l'actor Room existant.
// Position envoyée 10 fois par seconde, pseudo/niveau lus dans la présence.
export function createNet({ room, self, onPeers, onChat }) {
  if (!room) {
    return { tick() {}, sendChat() {}, dispose() {} };
  }

  const offPeers = room.onPeers((ch) => {
    onPeers(ch && ch.peers ? ch.peers : []);
  });

  room.on('chat', (m) => {
    const d = (m && m.data) || {};
    if (typeof d.t !== 'string') return;
    onChat({
      peer: m.peer,
      isMe: !!m.isMe,
      rm: String(d.rm || ''),
      text: d.t.slice(0, 120),
      ts: +d.ts || Date.now(),
    });
  });

  let last = 0;

  return {
    tick(force) {
      const now = performance.now();
      if (!force && now - last < 100) return;
      last = now;
      const p = self();
      if (!p) return;
      try {
        room.presence({
          pl: 1,
          rm: p.rm,
          nm: p.nm,
          lv: p.lv,
          lk: p.lk,
          uid: p.uid,
          tx: Math.round(p.x * 100) / 100,
          tz: Math.round(p.z * 100) / 100,
          tr: Math.round(p.rot * 100) / 100,
          fl: p.floor,
        });
      } catch (e) {}
    },
    sendChat(text) {
      const p = self();
      if (!p) return;
      try {
        room.emit('chat', { rm: p.rm, t: text, ts: Date.now() }).catch(() => {});
      } catch (e) {}
    },
    dispose() {
      if (typeof offPeers === 'function') offPeers();
    },
  };
}