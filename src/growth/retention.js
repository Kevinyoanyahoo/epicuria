import { g, setG } from './store.js';
import { toast } from './ui.js';
import { dayKey, stampSeen, lastSeen, isNight, weekKey } from './clock.js';
import { point, mark, needPoint, canClaim, openWorkday } from './workday.js';
import { greet, initOffline } from './offline.js';
import { check as rivalCheck, openRival } from './rival.js';
import { debrief } from './coach.js';
import { maybeAward } from './collection.js';
import { spendEnergy, energyFactor, energy } from './energy.js';
import { notify } from './notify.js';
import { init as phoneInit, toggle as phoneToggle } from './phone.js';
import { initBreak, needBirth, askBirth, isAdult } from './adult.js';
import { mentorBonus, creditMentor } from './mentor.js';
import { addScore } from './cabinet.js';
import { snapshot } from './ledger.js';
import { S, save, career, level } from '../career/state.js';
import { openSeason } from './season.js';
import { openCabinet } from './cabinet.js';
import { openClub } from './club.js';
import { openAlbum } from './collection.js';
import { openAgenda } from './agenda.js';
import { openEnergy } from './energy.js';
import { openMentor } from './mentor.js';
import { openAdult } from './adult.js';
import { openCoach } from './coach.js';
import { openOffline } from './offline.js';
import { openWorkday as workdaySheet } from './workday.js';
import { clubTag, isClub } from './club.js';
import { reputation, missionReputation } from '@/career/reputation.js';

// Fidélisation : branche le pointage, les revenus d'absence, le rival, la saison,
// l'album, le coach et le téléphone sur le jeu existant, sans le modifier.
// Attend que le joueur soit réellement dans le jeu avant d'afficher quoi que ce soit.
function whenInGame(fn) {
  let tries = 0;
  const iv = setInterval(() => {
    tries += 1;
    const stage = document.getElementById('sGame');
    const inGame = !!(window.__twTower || window.__epDistrict || (stage && stage.classList.contains('on')));
    if (inGame) {
      clearInterval(iv);
      fn();
    } else if (tries > 90) {
      clearInterval(iv);
    }
  }, 2000);
}

function inbox(title, body) {
  const list = g().inbox || [];
  list.unshift({ t: title, b: body, at: Date.now() });
  setG({ inbox: list.slice(0, 20) });
}

export function afterMission(payload) {
  const s = S();
  if (!s) return;
  const rep = missionReputation(payload);
  if (rep.gained) toast(`+${rep.gained} points de réputation · Total : ${rep.points}`);
  spendEnergy();
  const factor = energyFactor();
  const mentor = mentorBonus();
  const last = Number(g().lastPts);
  const now = Math.round(Number(s.pts) || 0);
  if (typeof last === 'number' && now > last) {
    const gained = now - last;
    const bonus = Math.round(gained * (mentor - 1) + gained * (factor - 1));
    if (bonus > 0) {
      s.pts = now + bonus;
      save();
      toast(`Mentorat et forme : +${bonus} XP`);
    }
  }
  setG({ lastPts: Math.round(Number(s.pts) || 0) });
  snapshot('Mission terminée');
  const card = maybeAward(payload.grade);
  if (card) inbox('Nouvelle carte', `${card.name} rejoint ton album.`);
  addScore(30 + Math.round((payload.score || 0) / 4)).catch(() => {});
  creditMentor().catch(() => {});
  mark('mission');
  if (!payload.failed) setTimeout(() => debrief(payload), 900);
  return rep;
}

function wrap(name, task) {
  const fn = window[name];
  if (typeof fn !== 'function' || fn.__epWrapped) return false;
  const wrapped = function (...args) {
    if (task) mark(task);
    return fn.apply(this, args);
  };
  wrapped.__epWrapped = true;
  window[name] = wrapped;
  return true;
}

function installTaskHooks() {
  let tries = 0;
  const iv = setInterval(() => {
    tries += 1;
    const city = window.EPCity;
    const car = window.EPCareer;
    if (city) {
      ['open', 'jobs', 'startup'].forEach((k) => {
        if (typeof city[k] === 'function' && !city[k].__epWrapped) {
          const fn = city[k];
          const task = k === 'open' ? 'ville' : k === 'jobs' ? 'offres' : 'entreprise';
          city[k] = function (...a) {
            mark(task);
            return fn.apply(this, a);
          };
          city[k].__epWrapped = true;
        }
      });
    }
    if (car) {
      ['district', 'trainings'].forEach((k) => {
        if (typeof car[k] === 'function' && !car[k].__epWrapped) {
          const fn = car[k];
          const task = k === 'district' ? 'district' : 'formation';
          car[k] = function (...a) {
            mark(task);
            return fn.apply(this, a);
          };
          car[k].__epWrapped = true;
        }
      });
    }
    if (tries > 40 || (city && car)) clearInterval(iv);
  }, 500);
}

function daily() {
  const today = dayKey();
  const d = g().daily || {};
  if (d.day === today) return;
  setG({ daily: { day: today, greeted: false } });
  setG({ lastPts: Math.round(Number((S() || {}).pts) || 0) });

  if (needPoint()) {
    setTimeout(() => {
      toast('Ta journée de travail t’attend · touche 📱 pour pointer');
      inbox('Journée de travail', 'Pointe ta journée, trois tâches courtes et une prime de présence.');
    }, 4200);
  }

  const season = g().seasonSeen || '';
  if (season !== weekKey()) {
    setG({ seasonSeen: weekKey() });
    notify('Nouvel épisode disponible', 'L’histoire de ton employeur avance cette semaine.');
    inbox('Nouvel épisode', 'La saison de ton employeur avance. Vote la décision de la tour.');
  }

  if (isClub()) {
    inbox('Club Epikuria', 'Ta mission sur mesure du jour est disponible.');
  }
}

function cabinetPing() {
  const cab = g().cabinet;
  if (!cab) return;
  const st = g().cabinetPing || {};
  const today = dayKey();
  if (st.day === today) return;
  setG({ cabinetPing: { day: today } });
  notify('Ton cabinet a besoin de toi', 'Une mission de coopération attend ton rôle cette semaine.');
  inbox('Cabinet', 'Ton cabinet a besoin de toi pour l’objectif hebdomadaire.');
}

export function installRetention() {
  if (window.EPRetention) return;
  window.__epAfterMission = afterMission;
  window.__epReputation = reputation;
  initOffline();
  phoneInit();
  initBreak();
  installTaskHooks();
  setG({ lastPts: Math.round(Number((S() || {}).pts) || 0) });

  window.EPRetention = {
    phone: phoneToggle,
    workday: openWorkday,
    point,
    offline: openOffline,
    cabinet: openCabinet,
    season: openSeason,
    agenda: openAgenda,
    club: openClub,
    album: openAlbum,
    rival: openRival,
    coach: openCoach,
    mentor: openMentor,
    energy: openEnergy,
    adult: openAdult,
    isAdult,
    needBirth,
    clubTag,
    state: () => ({ energy: energy(), streak: (g().work || {}).streak || 0, club: isClub() }),
  };

  // Au retour : ce qui s'est produit pendant l'absence, une fois dans le jeu.
  whenInGame(() => {
    greet()
      .then(() => {
        daily();
        rivalCheck();
        cabinetPing();
      })
      .catch(() => {});
  });

  // Date de naissance : demandée une fois, avant les fonctions payantes.
  whenInGame(() => {
    const asked = g().birthAsked || '';
    if (needBirth() && asked !== dayKey()) {
      setG({ birthAsked: dayKey() });
      askBirth();
    }
    window.__epClubTag = clubTag();
  });

  // Le temps passé est mémorisé pour le calcul des revenus d'absence.
  setInterval(() => {
    if (!document.hidden) stampSeen();
  }, 120000);
  stampSeen();
}

export function openInbox() {
  const list = g().inbox || [];
  return list;
}

export { lastSeen, isNight, canClaim, workdaySheet, level, career };