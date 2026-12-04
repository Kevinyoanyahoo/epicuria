import { city, toast } from './state.js';
import { career } from './state.js';

// Missions de fin de parcours : quand les missions fixes sont épuisées, l'IA
// prend le relais. Les missions sont générées et mises en cache côté serveur
// (entité GeneratedMission) puis rejouées dans la même salle 3D.
const hooks = () => window.EPGenHooks || null;

function api() {
  const b = window.base44;
  if (!b || !b.functions) throw new Error('hors ligne');
  return b;
}

function today() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

function shortId(key) {
  let h = 0;
  const s = String(key);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return 'g' + Math.abs(h).toString(36);
}

async function fetchMissions(floorId, kind) {
  const h = hooks();
  if (!h) throw new Error('moteur indisponible');
  const ctx = h.ctx();
  const res = await api().functions.invoke('genMission', {
    kind,
    floor: floorId,
    city: city().id,
    track: ctx.track,
    employer: ctx.employer,
    level: ctx.lv,
    day: today(),
  });
  const data = res && res.data ? res.data : res;
  const list = (data && data.missions) || [];
  const out = [];
  list.forEach((m) => {
    let entry = null;
    try {
      entry = h.san(m.entry);
    } catch (e) {
      entry = null;
    }
    if (!entry) return;
    const id = shortId(m.key || kind + '-' + floorId + '-' + m.slot);
    h.register(id, entry, { kind, xp: m.xp, cr: m.cr, req: 1 });
    out.push({ id, title: entry.title, sub: entry.sub, xp: m.xp || 0, cr: m.cr || 0 });
  });
  return out;
}

// Tableau des missions d'un étage : les dossiers fixes d'abord, puis l'IA.
export function missionBoard(floorId) {
  const h = hooks();
  if (!h) return false;
  if (h.fixedLeft() > 0) {
    h.openMissions();
    return true;
  }
  toast('Dossiers fixes terminés : une nouvelle mission est préparée pour ton profil…');
  fetchMissions(floorId, 'gen')
    .then((list) => {
      if (list[0]) h.play(list[0].id);
      else toast('Aucune mission disponible pour le moment, réessaie plus tard');
    })
    .catch(() => toast('La nouvelle mission n’a pas pu être préparée, réessaie'));
  return true;
}

// Trois dossiers VIP du jour, renouvelés chaque jour.
export async function openVip(floorId) {
  const h = hooks();
  if (!h) return;
  const esc = h.esc;
  h.sheet(
    'Missions VIP du jour',
    '<div class="info">Trois dossiers à haute valeur, renouvelés chaque jour. Récompenses de 5 000 à 100 000 crédits selon ton niveau.</div><div class="mut" id="vipWait">Préparation des dossiers du jour…</div><div id="vipList"></div>'
  );
  let list = [];
  try {
    list = await fetchMissions(floorId, 'vip');
  } catch (e) {
    const wait = document.getElementById('vipWait');
    if (wait) wait.textContent = 'Les dossiers VIP n’ont pas pu être chargés. Réessaie plus tard.';
    return;
  }
  const box = document.getElementById('vipList');
  if (!box) return;
  const wait = document.getElementById('vipWait');
  if (wait) wait.remove();
  box.innerHTML = list.length
    ? list
        .map(
          (m) =>
            '<div class="mc"><div style="flex:1"><span class="k" style="background:#7a3a10;color:#ffe">VIP</span><div class="t">' +
            esc(m.title) +
            '</div><div class="s">' +
            esc(m.sub) +
            '</div><div class="rw">⭐ <b>' +
            h.fmt(m.xp) +
            '</b> XP · 🪙 <b>' +
            h.fmt(m.cr) +
            '</b> crédits</div></div><button class="go" data-vip="' +
            m.id +
            '">Jouer</button></div>'
        )
        .join('')
    : '<div class="mut">Aucun dossier VIP disponible aujourd’hui.</div>';
  box.querySelectorAll('[data-vip]').forEach((b) => {
    b.onclick = () => {
      const id = b.getAttribute('data-vip');
      h.hide();
      h.play(id);
    };
  });
}

export function employerOfPlayer() {
  const c = career();
  return (c && c.employer) || '';
}