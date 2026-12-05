// Canal humain distinct des conseils IA. Les messages ne quittent pas leur étage.
export default function playerChat({ panel, onSend, isAiBusy }) {
  const aiLog = panel.querySelector('#epTeamLog'), input = panel.querySelector('input');
  const send = panel.querySelector('#epTeamSend'), quota = panel.querySelector('#epTeamQuota');
  const note = panel.querySelector('.epNote'), aiNote = note.textContent;
  const tabs = document.createElement('div');
  tabs.className = 'epChatTabs';
  tabs.innerHTML = '<button type="button" class="on" aria-pressed="true">Joueurs de l’étage</button><button type="button" aria-pressed="false">Collègues IA</button>';
  aiLog.before(tabs);
  const log = document.createElement('div');
  log.className = 'epLocalLog'; log.setAttribute('aria-live', 'polite');
  aiLog.before(log);
  const histories = new Map();
  let active = true, room = '', label = '', count = 0, status = 'connecting';
  const update = () => {
    aiLog.hidden = active; aiLog.style.display = active ? 'none' : '';
    log.style.display = active ? 'flex' : 'none'; quota.hidden = active;
    input.placeholder = active ? 'Écris aux joueurs de cet étage…' : 'Pose ta question à l’équipe…';
    input.maxLength = active ? 120 : 240;
    send.disabled = active ? status !== 'ready' : isAiBusy();
    note.textContent = active ? `${label} · ${count} joueur${count > 1 ? 's' : ''} présent${count > 1 ? 's' : ''}. ${status === 'ready' ? 'Messages réservés à cet étage, sans quota IA.' : status === 'connecting' ? 'Connexion en cours…' : 'Connexion interrompue. Reconnexion automatique…'}` : aiNote;
  };
  const render = () => {
    log.replaceChildren();
    const messages = histories.get(room) || [];
    if (!messages.length) { const empty = document.createElement('div'); empty.className = 'epSys'; empty.textContent = 'Aucun message à cet étage. Lance la discussion.'; log.appendChild(empty); }
    messages.forEach((message) => { const row = document.createElement('div'), who = document.createElement('b'), text = document.createElement('p'); row.className = `epMsg${message.mine ? ' mine' : ''}`; who.textContent = `${message.mine ? 'Toi' : message.name} · ${new Date(message.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`; text.textContent = message.text; row.append(who, text); log.appendChild(row); });
    log.scrollTop = log.scrollHeight;
  };
  [...tabs.children].forEach((button, i) => { button.onclick = () => { active = i === 0; [...tabs.children].forEach((item) => { item.classList.toggle('on', item === button); item.setAttribute('aria-pressed', String(item === button)); }); input.value = ''; update(); }; });
  update(); render();
  return {
    get active() { return active; }, update,
    send(text) { const value = String(text || '').trim().slice(0, 120); if (value && status === 'ready' && onSend(value)) input.value = ''; },
    add(name, text, mine = false, ts = Date.now()) { const list = histories.get(room) || []; list.push({ name, text, mine, ts }); histories.set(room, list.slice(-80)); render(); },
    setRoom(key, name) { if (key !== room) { room = key; label = name; input.value = ''; count = 0; render(); } update(); },
    setPresence(total) { count = total; update(); },
    setStatus(value) { status = value; update(); },
  };
}