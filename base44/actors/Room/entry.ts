import { Actor } from "base44:runtime/actors";

// Salle temps réel d'EpicurIA : présence des joueurs (position, salle, émote, message de bulle)
// et événements. Les étages utilisent chacun une instance ; le lobby garde les invitations.
const TOPICS = ["chat", "dm", "inv"];
// Seuls ces champs sont publics. Un message privé ou une invitation ne voyage jamais dans la présence.
const PUBLIC_PRESENCE = ["nm", "pl", "rm", "loc", "ci", "cj", "dir", "lv", "mt", "lk", "em", "et", "ms", "tx", "tz", "tr", "fl"];
// `identity` vient de la connexion (compte authentifié) ou, pour un visiteur,
// de son identifiant de pair : jamais d'un champ fourni par le client.
function publicPresence(raw, identity) {
  const out = {};
  for (const k of PUBLIC_PRESENCE) if (raw[k] !== undefined) out[k] = raw[k];
  out.uid = identity;
  return out;
}

export default class Room extends Actor {
  peers = new Map(); // clé : conn.id (jamais diffusée)
  lastSave = 0;

  async handleStart() {
    const saved = await this.storage.get("peers");
    this.peers = new Map(saved ?? []);
    const live = new Set(this.getConnections().map((c) => c.id));
    for (const k of [...this.peers.keys()]) if (!live.has(k)) this.peers.delete(k);
    for (const p of this.peers.values()) p.presence = publicPresence(p.presence || {}, p.by || p.peer);
  }

  persist(force = false) {
    const now = Date.now();
    if (!force && now - this.lastSave < 2000) return;
    this.lastSave = now;
    this.storage.put("peers", [...this.peers.entries()]);
  }

  list() {
    return [...this.peers.values()];
  }

  async handleConnect(conn) {
    const id = conn.identity;
    const by = id?.type === "authenticated" ? String(id.userId) : null;
    let p = this.peers.get(conn.id);
    if (!p) {
      p = { peer: crypto.randomUUID().replace(/-/g, "").slice(0, 12), by, presence: {} };
      this.peers.set(conn.id, p);
    } else p.by = by;
    conn.send({ type: "you", peer: p.peer, by });
    // L'identifiant de compte (`by`) reste interne à la salle : les autres
    // joueurs ne reçoivent que le pair et sa présence publique.
    conn.send({ type: "peers", peers: this.list().map((q) => ({ peer: q.peer, presence: q.presence || {} })) });
    this.persist(true);
  }

  async handleMessage(conn, msg) {
    if (!msg || typeof msg !== "object") return;
    const p = this.peers.get(conn.id);
    if (!p) return;
    if (msg.type === "presence") {
      const pr = msg.p && typeof msg.p === "object" && !Array.isArray(msg.p) ? msg.p : {};
      if (JSON.stringify(pr).length > 4000) return;
      p.presence = publicPresence(pr, p.by || p.peer);
      this.broadcast({ type: "pr", peer: p.peer, presence: p.presence });
      this.persist();
      return;
    }
    if (msg.type === "ev") {
      if (!TOPICS.includes(msg.topic)) return;
      if (JSON.stringify(msg.data ?? null).length > 2000) return;
      const out = { type: "ev", topic: msg.topic, peer: p.peer, data: msg.data };
      if (msg.topic === "chat") {
        const room = typeof p.presence.rm === 'string' ? p.presence.rm.slice(0, 96) : '';
        const loc = typeof p.presence.loc === 'string' ? p.presence.loc.slice(0, 48) : '';
        const text = typeof msg.data?.t === 'string' ? msg.data.t.trim().replace(/[\u0000-\u001f]/g, ' ').slice(0, 120) : '';
        const now = Date.now();
        if (!text || now - (p.lastChat || 0) < 600) return;
        p.lastChat = now;
        // Le chat est celui de la ville : il atteint tout le monde, y compris
        // les joueurs qui se trouvent dans un autre bâtiment.
        const city = typeof p.presence.ci === 'string' ? p.presence.ci.slice(0, 24) : '';
        const data = { rm: room, loc, ci: city, t: text, nm: String(p.presence.nm || 'Joueur').slice(0, 24), ts: now };
        for (const recipient of this.getConnections()) recipient.send({ type: 'ev', topic: 'chat', peer: p.peer, data });
        return;
      }
      // Message privé ou invitation : envoyé seulement au destinataire (et à l'expéditeur).
      const to = msg.data && typeof msg.data.to === "string" ? msg.data.to : "";
      for (const c of this.getConnections()) {
        const q = this.peers.get(c.id);
        if (!q) continue;
        if (c.id === conn.id || q.peer === to || (q.by && q.by === to)) c.send(out);
      }
    }
  }

  async handleClose(conn) {
    const p = this.peers.get(conn.id);
    if (!p) return;
    this.peers.delete(conn.id);
    this.broadcast({ type: "left", peer: p.peer });
    this.persist(true);
  }

  handleTick() {}
}