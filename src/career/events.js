import { city, toast } from './state.js';
import { career } from './state.js';
import { EMPLOYERS } from './data.js';

function api() {
  const b = window.base44;
  if (!b || !b.functions) throw new Error('hors ligne');
  return b;
}

// Événements d'entreprise : tous les joueurs d'une même tour prennent position,
// et leurs choix font le classement des employeurs de la ville.
export async function eventState() {
  const res = await api().functions.invoke('towerEvent', { action: 'current', city: city().id });
  return res && res.data ? res.data : res;
}

export function employerName(id) {
  const e = EMPLOYERS.find((x) => x.id === id);
  return e ? e.name : 'Indépendants';
}

export async function openTowerEvent() {
  const openSheet = window.openSheet;
  if (typeof openSheet !== 'function') return;
  const esc = (s) => String(s == null ? '' : s).replace(/[<>]/g, '');
  openSheet(
    'Événement de la tour',
    '<div class="mut" id="evWait">Chargement de l’événement du jour…</div><div id="evBody"></div>'
  );

  let state = null;
  try {
    state = await eventState();
  } catch (e) {
    const wait = document.getElementById('evWait');
    if (wait) wait.textContent = 'Événement indisponible pour le moment.';
    return;
  }
  const body = document.getElementById('evBody');
  if (!body || !state || !state.event) return;
  const wait = document.getElementById('evWait');
  if (wait) wait.remove();

  const ev = state.event;
  const tally = state.tally || {};
  const ranking = state.ranking || [];
  const opts = (ev.opts || [])
    .map(
      (o) =>
        '<div class="mc"><div style="flex:1"><div class="s">' +
        esc(o.label) +
        '</div><div class="mut">' +
        (tally[o.id] || 0) +
        ' voix</div></div><button class="go" data-ev="' +
        esc(o.id) +
        '"' +
        (state.mine ? ' disabled' : '') +
        '>Prendre position</button></div>'
    )
    .join('');

  body.innerHTML =
    '<div class="info"><b>' +
    esc(ev.title) +
    '</b><br>' +
    esc(ev.brief) +
    '</div>' +
    (state.mine ? '<div class="mut">Ta position est enregistrée pour aujourd’hui.</div>' : '<div class="mut">Ta position engage le classement de ton employeur dans la ville.</div>') +
    opts +
    '<div class="sec">Classement des employeurs · ' +
    esc(city().name) +
    '</div>' +
    (ranking.length
      ? ranking
          .slice(0, 6)
          .map(
            (r, i) =>
              '<div class="mc"><div style="flex:1"><div class="t">' +
              (i + 1) +
              '. ' +
              esc(employerName(r.employer)) +
              '</div><div class="s">' +
              r.votes +
              ' voix · ' +
              r.score +
              ' points</div></div></div>'
          )
          .join('')
      : '<div class="mut">Aucun vote enregistré pour l’instant.</div>');

  body.querySelectorAll('[data-ev]').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        const res = await api().functions.invoke('towerEvent', {
          action: 'vote',
          city: city().id,
          choice: b.getAttribute('data-ev'),
          employer: (career() || {}).employer || '',
        });
        const r = res && res.data ? res.data : res;
        toast(r && r.error ? r.error : 'Position enregistrée pour la tour');
      } catch (e) {
        toast('Vote impossible pour le moment');
      }
      openTowerEvent();
    };
  });
}