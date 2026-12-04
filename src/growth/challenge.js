import { employerOf, trackOf, offersFor, CITIES } from '../career/data.js';
import { career, setCity, setTrack, city, track } from '../career/state.js';
import { startInterview } from '../career/interview.js';
import { deviceCode, t } from './store.js';
import { sheet, q, shareRow, wireShare, link, encode, decode, playerName, toast } from './ui.js';

// Défi entre amis : un lien, le même entretien, deux scores comparés.
const KEY = 'defi';

// Le lien de défi vient de l'extérieur : on ne garde que du texte simple et des nombres.
const esc = (v) =>
  String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/["'`]/g, '');
const num = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
// Pseudo : aucun caractère de balisage, pour être sûr aussi dans le titre (textContent).
const cleanName = (v) => String(v == null ? '' : v).replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
const cleanId = (v) => String(v == null ? '' : v).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32);

export function readChallenge() {
  const p = new URLSearchParams(window.location.search);
  const raw = p.get(KEY);
  if (!raw) return null;
  const ch = decode(raw);
  if (!ch || !ch.emp || !ch.tr) return null;
  return {
    v: 1,
    by: cleanName(ch.by),
    code: cleanId(ch.code),
    emp: cleanId(ch.emp),
    tr: cleanId(ch.tr),
    s: num(ch.s, 1000),
    m: num(ch.m, 1000),
  };
}

export function challengeLink(score, max) {
  const payload = {
    v: 1,
    by: playerName(),
    code: deviceCode(),
    emp: (career() && career().employer) || 'cabinet-intl',
    tr: (track() || {}).id || 'finance',
    s: Math.round(score || 0),
    m: Math.round(max || 0),
  };
  return { url: link('/', { [KEY]: encode(payload) }), payload };
}

function offerFor(ch) {
  const emp = employerOf(ch.emp);
  const list = offersFor(emp, ch.tr, 1);
  return list[1] || list[0];
}

export function shareChallenge(score, max) {
  const { url } = challengeLink(score, max);
  const text = t(
    `Je viens de passer l’entretien EpicurIA avec ${num(score, 1000)}/${num(max, 1000)}. Tu fais mieux ?`,
    `I just took the EpicurIA interview and scored ${num(score, 1000)}/${num(max, 1000)}. Can you beat it?`
  );
  sheet(
    t('Défie un ami à l’entretien', 'Challenge a friend'),
    `<div class="card"><b>${text}</b>
       <div class="muted" style="margin-top:6px">${t(
         'Ton ami ouvre le lien, passe le même entretien sans compte, puis voit vos deux scores.',
         'Your friend opens the link, takes the same interview without an account, then sees both scores.'
       )}</div></div>
     ${shareRow(text, url)}
     <div class="btnrow"><button class="ghost" data-copy>${t('Copier le lien', 'Copy link')}</button></div>`
  );
  wireShare(text, url);
}

// Parcours de l'ami : même entretien, sans compte, puis comparaison.
export function openIncoming(ch) {
  const emp = employerOf(ch.emp);
  sheet(
    `${ch.by || t('Un ami', 'A friend')} ${t('te défie', 'challenges you')}`,
    `<div class="card"><b>${t('Entretien chez', 'Interview at')} ${esc(emp.name)}</b>
       <div class="muted" style="margin-top:6px">${t('Poste', 'Role')} : ${esc(offerFor(ch).poste)} · ${esc(trackOf(ch.tr).name)}</div>
       <div class="vs"><div><span class="n">${num(ch.s, 1000)}</span><small>${ch.by || t('Ton ami', 'Your friend')}</small></div>
         <em>VS</em><div><span class="n">?</span><small>${t('Toi', 'You')}</small></div></div>
       <div class="muted">${t(
         'Aucun compte nécessaire : tu passes l’entretien tout de suite. Le même, avec les mêmes questions.',
         'No account needed: take the interview right away. Same questions, same recruiter.'
       )}</div></div>
     <div class="btnrow"><button class="go" id="epChGo" style="flex:1">${t('Passer l’entretien', 'Take the interview')}</button></div>`
  );
  const go = q('#epChGo');
  if (go)
    go.onclick = () => {
      if (!career()) return;
      setCity(CITIES.some((c) => c.id === city().id) ? city().id : 'kinshasa');
      setTrack(ch.tr);
      startInterview(offerFor(ch), { dry: true, onResult: (res) => compare(ch, res) });
    };
}

function compare(ch, res) {
  const mine = num(res.score, 1000);
  const his = num(ch.s, 1000);
  const win = mine > his;
  const tie = mine === his;
  sheet(
    t('Vos scores', 'Your scores'),
    `<div class="vs">
       <div><span class="n">${his}</span><small>${ch.by || t('Ton ami', 'Your friend')}</small></div>
       <em>VS</em>
       <div><span class="n">${mine}</span><small>${t('Toi', 'You')}</small></div>
     </div>
     <div class="card"><b>${tie ? t('Égalité parfaite', 'A perfect tie') : win ? t('Tu remportes le duel', 'You win the duel') : t('Ton ami garde l’avantage', 'Your friend stays ahead')}</b>
       <div class="muted" style="margin-top:6px">${t('Score sur', 'Score out of')} ${num(res.max, 1000)} · ${esc(trackOf(ch.tr).name)}</div></div>
     <div class="btnrow">
       <button class="go" id="epChJoin" style="flex:1">${t('Rejoins-moi dans la tour', 'Join me in the tower')}</button>
     </div>
     <div class="btnrow"><button class="ghost" id="epChAgain">${t('Défier un autre ami', 'Challenge another friend')}</button></div>`
  );
  const join = q('#epChJoin');
  if (join)
    join.onclick = () => {
      if (typeof window.hideSheet === 'function') window.hideSheet();
      if (window.EPGrowth) window.EPGrowth.joinTower(ch.tr);
    };
  const again = q('#epChAgain');
  if (again) again.onclick = () => shareChallenge(mine, res.max);
  if (window.EPGrowth) window.EPGrowth.claim(ch.code);
  toast(t('Comparaison prête', 'Comparison ready'));
}