import { base44 } from '@/api/base44Client';

// Un seul salon par ville : chacun y annonce où il se trouve (étage, quartier).
// On voit ainsi qui est en ligne, même dans un bâtiment où l'on n'a pas accès,
// et le chat atteint tous les joueurs de la ville.
export function createNet({ self, onPeers, onChat, onStatus }) {
  let connection = null, subscription = null, timer = 0, current = '', myPeer = '';
  let active = true, ready = false, last = 0, lastChat = 0;
  const peers = new Map();
  let id = sessionStorage.getItem('epicuria.cityConnection');
  if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('epicuria.cityConnection', id); }
  const notify = () => onPeers([...peers.values()].map((peer) => ({ ...peer, isMe: peer.peer === myPeer })));
  const status = (value) => onStatus?.(value);
  function disconnect() {
    clearTimeout(timer);
    subscription?.unsubscribe(); subscription = null;
    const previous = connection; connection = null;
    previous?.close(); ready = false; current = ''; myPeer = '';
    const had = peers.size;
    peers.clear();
    if (had) notify();
  }
  function presence() {
    const p = self();
    if (!ready || !p || !p.city) return;
    connection.send({ type: 'presence', p: { pl: 1, rm: p.rm, loc: p.loc, nm: p.nm, lv: p.lv, lk: p.lk, tag: p.tag, tx: Math.round(p.x * 100) / 100, tz: Math.round(p.z * 100) / 100, tr: Math.round(p.rot * 100) / 100, fl: p.floor } });
  }
  function join(key) {
    disconnect(); current = key; status('connecting');
    const conn = base44.actors.Room(`city:${key}`).connect({ id });
    connection = conn;
    timer = setTimeout(() => { if (!ready) status('offline'); }, 8000);
    subscription = conn.subscribe((message) => {
      if (connection !== conn || !message || typeof message !== 'object') return;
      if (message.type === 'you') { myPeer = message.peer; ready = true; clearTimeout(timer); status('ready'); presence(); }
      else if (message.type === 'peers') { peers.clear(); (message.peers || []).forEach((peer) => peers.set(peer.peer, peer)); notify(); }
      else if (message.type === 'pr') { peers.set(message.peer, { peer: message.peer, presence: message.presence }); notify(); }
      else if (message.type === 'left') { peers.delete(message.peer); notify(); }
      else if (message.type === 'ev' && message.topic === 'chat' && typeof message.data?.t === 'string') {
        onChat({
          peer: message.peer,
          isMe: message.peer === myPeer,
          rm: message.data.rm || '',
          loc: message.data.loc || '',
          text: message.data.t,
          name: message.data.nm,
          ts: message.data.ts,
        });
      }
    });
  }
  return {
    tick(force) {
      if (!active) return;
      const p = self();
      if (!p || !p.city) return;
      if (p.city !== current) join(p.city);
      const now = performance.now();
      if (!force && now - last < 100) return;
      last = now; presence();
    },
    sendChat(text) {
      const p = self(), value = String(text || '').trim().slice(0, 120), now = Date.now();
      if (!value || !active || !ready || !p || !p.city || now - lastChat < 750) return false;
      lastChat = now;
      connection.send({ type: 'ev', topic: 'chat', data: { t: value } });
      return true;
    },
    setActive(value) { if (active === value) return; active = value; if (!active) { disconnect(); status('offline'); } },
    dispose() { active = false; disconnect(); },
  };
}