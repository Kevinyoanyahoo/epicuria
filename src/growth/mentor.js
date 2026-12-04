import { cityPlayers, me, api } from '../career/cloud.js';
import { S, save, city, level } from '../career/state.js';
import { g, setG } from './store.js';
import { sheet, toast } from './ui.js';
import { bind, esc, fmt } from './act.js';
import { syncProfile } from '../career/cloud.js';

// Mentorat : un joueur senior parraine un junior de sa ville. Le junior gagne de
// l'XP en plus, le mentor gagne en réputation et en visibilité.
const XP_BONUS = 0.12;

export function myMentor() {
  return g().mentor || null;
}

export function mentorBonus() {
  return myMentor() ? 1 + XP_BONUS : 1;
}

export function openMentor() {
  bind('mnAsk', async (uid, name) => {
    setG({ mentor: { uid, name, since: Date.now() } });
    toast(`${name} accepte de te parrainer`);
    const b = api();
    const user = await me();
    if (b && user) {
      try {
        await b.entities.CityPost.create({
          city: city().id,
          authorUid: user.id,
          authorName: 'Mentorat',
          text: `${name} parraine un nouveau talent de ${city().name}.`,
          type: 'annonce',
          createdAt: Date.now(),
        });
      } catch (e) {}
    }
    openMentor();
  });
  bind('mnStop', () => {
    setG({ mentor: null });
    toast('Mentorat terminé');
    openMentor();
  });
  (async () => {
    const user = await me();
    const mine = myMentor();
    if (mine) {
      const lv = level();
      sheet(
        'Mentorat',
        `<div class="card"><b>${esc(mine.name)}</b><div class="muted">Ton mentor depuis le ${new Date(mine.since).toLocaleDateString('fr-FR')}.</div>
          <div class="pill" style="margin-top:8px">XP de mission +${Math.round(XP_BONUS * 100)} %</div></div>
        <div class="card"><b>Ce que le mentorat apporte</b><div class="muted">Tu progresses plus vite, et chaque mission terminée fait vivre la réputation de ton mentor dans le fil de la ville.</div></div>
        <div class="btnrow"><button class="ghost" onclick="__epAct.mnStop()">Mettre fin au mentorat</button></div>
        <div class="muted">Niveau ${lv} · les juniors peuvent te choisir comme mentor dès que tu as vingt niveaux d’avance.</div>`
      );
      return;
    }
    if (!user) {
      sheet('Mentorat', '<div class="card"><b>Connexion requise</b><div class="muted">Le mentorat relie deux joueurs de la même ville : connecte-toi pour trouver un mentor.</div></div>');
      return;
    }
    const players = await cityPlayers(city().id, 12);
    const lv = level();
    const candidates = players.filter((p) => p && p.uid !== user.id && Number(p.xp || 0) > (S() && S().pts ? S().pts + 1500 : 0));
    const rows = candidates
      .slice(0, 5)
      .map((p) => `<div class="card" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><div><b>${esc(p.name || 'Joueur')}</b><div class="muted">${fmt(p.xp || 0)} XP${p.isBoss ? ' · Boss de la ville' : ''}</div></div>
        <button class="ghost" onclick="__epAct.mnAsk('${p.uid}','${esc(String(p.name || 'Joueur').replace(/'/g, ' '))}')">Demander</button></div>`)
      .join('');
    sheet(
      'Mentorat',
      `<div class="card"><b>Trouver un mentor</b><div class="muted">Un joueur plus avancé de ${esc(city().name)} peut te parrainer : +${Math.round(XP_BONUS * 100)} % d’XP sur chaque mission.</div></div>
      ${rows || '<div class="muted">Aucun senior disponible pour l’instant. Progresse encore un peu, ou propose-toi comme mentor une fois vingt niveaux au-dessus des nouveaux.</div>'}`
    );
  })();
}

// Appelé à chaque mission terminée par un mentoré : réputation du mentor.
export async function creditMentor() {
  const m = myMentor();
  if (!m) return;
  try {
    const b = api();
    const user = await me();
    if (!b || !user) return;
    const list = await b.entities.Player.filter({ uid: m.uid }, { limit: 1 });
    const rows = Array.isArray(list) ? list : list.items || [];
    const p = rows[0];
    if (!p) return;
    const data = Object.assign({}, p.data || {});
    data.mentorScore = (Number(data.mentorScore) || 0) + 1;
    await b.entities.Player.update(p.id, { data });
    await syncProfile({});
  } catch (e) {}
}

export function setMentorLocal(uid, name) {
  setG({ mentor: { uid, name, since: Date.now() } });
}

export function mentorName() {
  const m = myMentor();
  return m ? m.name : '';
}