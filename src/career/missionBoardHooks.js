import { career, track } from './state.js';

// Tableau des missions : pont entre la tour 3D et le moteur de missions du jeu.
// Disponible à chaque étage et à chaque niveau, depuis le bouton « Mission »
// comme depuis le tableau posé dans la salle.
const entries = new Map();

// Les fonctions du jeu vivent dans le script de la page : on les lit à l'appel.
const G = (expr) => {
  try {
    return (0, eval)(expr);
  } catch (e) {
    return undefined;
  }
};
const fn = (name) => {
  const f = G(name);
  return typeof f === 'function' ? f : null;
};

const esc = (v) =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function playMission(id) {
  const audio = fn('initAudio');
  if (audio) audio();
  const sfx = G('SFX');
  if (sfx && typeof sfx.sel === 'function') sfx.sel();
  const start = fn('startMission');
  if (start) start(id);
}

export function installMissionBoardHooks() {
  window.EPGenHooks = {
    esc,
    fixedLeft() {
      const missions = G('MISSIONS');
      if (!Array.isArray(missions)) return 0;
      const access = fn('mAccess');
      return missions.filter((m) => !m.hidden && (!access || access(m))).length;
    },
    openMissions() {
      const board = fn('panelMissions');
      if (board) board();
    },
    sheet(title, html) {
      const sheet = fn('openSheet');
      if (sheet) sheet(title, html);
    },
    ctx() {
      const c = career() || {};
      const lv = fn('myLv');
      return {
        track: (track() && track().name) || '',
        employer: c.employer || '',
        lv: lv ? lv() : 1,
      };
    },
    register(id, entry, meta) {
      entries.set(id, { entry, meta: meta || {} });
    },
    play(id) {
      const it = entries.get(id);
      if (!it) {
        playMission(id);
        return;
      }
      // Mission préparée par l'IA : elle prend la place de la mission sur mesure.
      window.__epCustomEntry = it.entry;
      try {
        (0, eval)('CUSTOM_E = window.__epCustomEntry');
      } catch (e) {}
      const mi = fn('MI');
      const m = mi ? mi('cx') : null;
      if (m) {
        if (Number(it.meta.xp)) m.xp = Number(it.meta.xp);
        if (Number(it.meta.cr)) m.cr = Number(it.meta.cr);
      }
      const s = G('S');
      if (s && s.done) delete s.done.cx;
      playMission('cx');
    },
    san(entry) {
      const clean = fn('sanCustom');
      if (!clean) return null;
      try {
        return clean(entry);
      } catch (e) {
        return null;
      }
    },
  };
}