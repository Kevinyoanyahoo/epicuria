import { sheet, q, all, toast } from '../growth/ui.js';
import { CITIES } from './data.js';
import { cityInfo, cityName } from './cities.js';
import { S, city, save, level } from './state.js';
import { isBoss } from './boss.js';
import { earn, fmt } from './wallet.js';
import { openBranches } from './branches.js';
import { shareCard } from './cards.js';

// Héliport : carte de l'Afrique, vol au-dessus de la ville, activités sur place.
const DOTS = {
  kinshasa: [0.45, 0.63],
  abidjan: [0.28, 0.55],
  dakar: [0.13, 0.4],
  nairobi: [0.7, 0.57],
  johannesburg: [0.55, 0.83],
  casablanca: [0.22, 0.2],
};

const CSS = `#epFlight{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;overflow:hidden;
  background:linear-gradient(180deg,#2b2440 0%,#7c5a7a 42%,#e9a86a 78%,#f7d9a8 100%);font-family:var(--ep-font,'Outfit',sans-serif)}
#epFlight .cloud{position:absolute;left:-30%;width:60%;height:26%;border-radius:50%;background:rgba(255,255,255,.22);filter:blur(18px);animation:epFly 5.5s linear infinite}
#epFlight .cloud.b{top:22%;animation-duration:7s;animation-delay:-2s;opacity:.7}
#epFlight .cloud.c{top:64%;animation-duration:4.4s;animation-delay:-1s;opacity:.5}
@keyframes epFly{from{transform:translateX(-20%)}to{transform:translateX(240%)}}
#epFlight .box{position:relative;z-index:2;text-align:center;color:#1b1226}
#epFlight .heli{font-size:54px;animation:epBob 1.8s ease-in-out infinite}
@keyframes epBob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-10px) rotate(4deg)}}
#epFlight b{display:block;font-size:30px;letter-spacing:.02em}
#epFlight span{font-size:14px;opacity:.75}
#epFlight .bar{width:220px;height:4px;border-radius:99px;background:rgba(27,18,38,.25);margin:16px auto 0;overflow:hidden}
#epFlight .bar i{display:block;height:100%;width:0;background:#1b1226;animation:epProg 3.2s linear forwards}
@keyframes epProg{to{width:100%}}`;

function visit() {
  const s = S();
  const v = s && s.visit;
  if (v && v.city && (!v.until || v.until > Date.now())) return v;
  return null;
}

export function visitingCity() {
  const v = visit();
  return v ? v.city : null;
}

function closeSheet() {
  const sh = document.getElementById('sheet');
  if (sh) sh.style.display = 'none';
}

function reloadWorld() {
  closeSheet();
  window.__epArriveRoof = true;
  if (typeof window.__epReloadTower === 'function') window.__epReloadTower();
  else window.location.reload();
}

function flyOver(id, done) {
  if (!document.getElementById('epFlightCss')) {
    const st = document.createElement('style');
    st.id = 'epFlightCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  const info = cityInfo(id);
  const el = document.createElement('div');
  el.id = 'epFlight';
  el.innerHTML = `<div class="cloud"></div><div class="cloud b"></div><div class="cloud c"></div>
    <div class="box"><div class="heli">🚁</div><b>${cityName(id)}</b><span>${info.country} · ${info.waterName}</span><div class="bar"><i></i></div></div>`;
  document.body.appendChild(el);
  setTimeout(() => {
    el.remove();
    if (typeof done === 'function') done();
  }, 3300);
}

export function travelTo(id) {
  const s = S();
  if (!s) return;
  if (!isBoss()) {
    toast('Réservé aux Boss de la ville');
    return;
  }
  if (id === city().id) {
    toast('Tu es déjà dans cette ville');
    return;
  }
  const from = visit() ? visit().from : s.city || 'kinshasa';
  s.visit = { city: id, from, until: Date.now() + 6 * 3600 * 1000 };
  save();
  closeSheet();
  flyOver(id, reloadWorld);
}

export function returnHome() {
  const s = S();
  if (!s) return;
  const from = (visit() && visit().from) || s.city || 'kinshasa';
  delete s.visit;
  save();
  flyOver(from, reloadWorld);
}

/* ---------- carte de l'Afrique ---------- */
function mapCanvas() {
  const cv = document.createElement('canvas');
  cv.width = 460;
  cv.height = 420;
  cv.style.cssText = 'width:100%;max-width:340px;display:block;margin:0 auto;border-radius:16px;background:radial-gradient(120% 100% at 50% 0%,rgba(233,195,122,.14),rgba(12,8,20,.5))';
  const g = cv.getContext('2d');
  const W = cv.width;
  const H = cv.height;
  // Silhouette stylisée du continent.
  const pts = [
    [0.3, 0.12], [0.52, 0.1], [0.6, 0.2], [0.56, 0.3], [0.66, 0.34], [0.72, 0.46],
    [0.66, 0.6], [0.6, 0.72], [0.56, 0.86], [0.48, 0.92], [0.42, 0.8], [0.36, 0.66],
    [0.26, 0.56], [0.18, 0.44], [0.22, 0.3], [0.26, 0.2],
  ];
  g.beginPath();
  pts.forEach(([x, y], i) => {
    const px = x * W;
    const py = y * H;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  });
  g.closePath();
  g.fillStyle = 'rgba(233,195,122,.16)';
  g.fill();
  g.strokeStyle = 'rgba(233,195,122,.65)';
  g.lineWidth = 2;
  g.stroke();

  const here = city().id;
  CITIES.forEach((c) => {
    const d = DOTS[c.id] || [0.5, 0.5];
    const x = d[0] * W;
    const y = d[1] * H;
    const isHere = c.id === here;
    g.beginPath();
    g.arc(x, y, isHere ? 7 : 5, 0, Math.PI * 2);
    g.fillStyle = isHere ? '#f9e6ba' : '#c8bcd6';
    g.fill();
    g.strokeStyle = 'rgba(18,12,26,.8)';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = isHere ? '#f9e6ba' : '#ded4ea';
    g.font = '600 13px Outfit, Arial, sans-serif';
    g.fillText(c.name, x + 10, y + 4);
  });
  return cv;
}

/* ---------- activités sur place ---------- */
const MEETINGS = [
  {
    q: 'Ton client local veut signer demain, mais la conformité manque une pièce.',
    o: [
      'Signer avec une clause suspensive et un calendrier de mise en conformité.',
      'Signer sans clause : le client est pressé.',
      'Repousser de deux mois sans explication.',
    ],
    a: 0,
    why: 'Une clause suspensive protège la relation et la conformité.',
  },
  {
    q: 'Le partenaire propose un tarif préférentiel contre un référencement exclusif.',
    o: ['Refuser tout net.', 'Accepter l’exclusivité sur un seul segment, réversible.', 'Accepter sans limite de durée.'],
    a: 1,
    why: 'Une exclusivité limitée et réversible garde la main.',
  },
  {
    q: 'La réunion de lancement tombe le même jour qu’un comité de groupe.',
    o: ['Déléguer la réunion avec un mandat écrit clair.', 'Annuler le comité.', 'Assister aux deux en visio sans préparer.'],
    a: 0,
    why: 'Un mandat écrit permet de déléguer sans perdre le contrôle.',
  },
];

function meeting() {
  const info = cityInfo(city().id);
  sheet(
    `Rendez-vous d’affaires · ${cityName(city().id)}`,
    `<div class="card"><b>Client local · ${info.markets[0]}</b><div class="muted" style="margin-top:4px">Mission ponctuelle, récompense élevée, retour automatique.</div></div>
     <div class="card"><b>${MEETINGS[0].q}</b>
       <div class="btnrow" style="margin-top:8px;flex-direction:column;gap:6px">
         ${MEETINGS[0].o.map((t, i) => `<button class="${i === 0 ? 'go' : 'ghost'}" data-meet="${i}" style="text-align:left;width:100%">${t}</button>`).join('')}
       </div>
     </div>`
  );
  all('[data-meet]').forEach((b) => {
    b.onclick = () => {
      const i = Number(b.getAttribute('data-meet'));
      if (i !== MEETINGS[0].a) {
        toast(MEETINGS[0].why);
        return;
      }
      const gain = 8000 + level() * 400;
      earn(gain);
      const s = S();
      if (s) {
        s.pts = Math.max(0, (s.pts || 0) + 60);
        save();
      }
      toast(`Contrat signé · ${fmt(gain)} crédits`);
      shareCard({
        badge: 'Rendez-vous d’affaires',
        name: String((s && s.name) || 'Boss'),
        lines: [cityName(city().id), info.country, `${fmt(gain)} crédits`],
        text: `Rendez-vous d’affaires conclu à ${cityName(city().id)} sur EpicurIA : ${fmt(gain)} crédits et un nouveau client local. https://epicuria.base44.app`,
      });
      setTimeout(returnHome, 600);
    };
  });
}

function weekKey() {
  const d = new Date();
  const one = new Date(d.getFullYear(), 0, 1);
  return d.getFullYear() + '-S' + Math.ceil(((d - one) / 86400000 + one.getDay() + 1) / 7);
}

function summit() {
  const s = S() || {};
  if (s.summitWeek === weekKey()) {
    toast('Sommet déjà joué cette semaine');
    return;
  }
  sheet(
    'Sommet continental',
    `<div class="card"><b>Appel d’offres international · en équipe</b>
      <div class="muted" style="margin-top:4px">Les Boss connectés de plusieurs villes répondent ensemble. Une seule décision d’équipe cette semaine.</div></div>
     <div class="card"><b>Quelle stratégie d’équipe retiens-tu ?</b>
       <div class="btnrow" style="margin-top:8px;flex-direction:column;gap:6px">
         <button class="go" data-sum="0" style="text-align:left;width:100%">Un chef de file unique, les autres apportent une expertise ciblée.</button>
         <button class="ghost" data-sum="1" style="text-align:left;width:100%">Une gouvernance tournante par lot technique.</button>
         <button class="ghost" data-sum="2" style="text-align:left;width:100%">Chacun répond séparément, on verra qui gagne.</button>
       </div>
     </div>`
  );
  all('[data-sum]').forEach((b) => {
    b.onclick = () => {
      const i = Number(b.getAttribute('data-sum'));
      if (i !== 0) {
        toast('Un appel international se gagne avec un chef de file et des expertises ciblées.');
        return;
      }
      const gain = 40000 + level() * 1500;
      earn(gain);
      const st = S();
      if (st) {
        st.summitWeek = weekKey();
        st.pts = Math.max(0, (st.pts || 0) + 180);
        save();
      }
      toast(`Sommet gagné · ${fmt(gain)} crédits`);
      shareCard({
        badge: 'Sommet continental',
        name: String((st && st.name) || 'Boss'),
        lines: ['Appel d’offres international', `${fmt(gain)} crédits`, `niveau ${level()}`],
        text: `Sommet continental remporté sur EpicurIA avec d’autres Boss : ${fmt(gain)} crédits et un contrat international. https://epicuria.base44.app`,
      });
    };
  });
}

function activities() {
  const info = cityInfo(city().id);
  sheet(
    `En visite · ${cityName(city().id)}`,
    `<div class="card" style="border-color:rgba(233,195,122,.55)">
       <div class="pill">Boss international</div>
       <div class="big" style="margin-top:6px">${cityName(city().id)}</div>
       <div class="muted">${info.country} · ${info.waterName} · ${info.markets.join(' · ')}</div>
     </div>
     <div class="btnrow" style="flex-direction:column;gap:7px">
       <button class="go" id="epTravelMeet" style="width:100%">Rendez-vous d’affaires</button>
       <button class="ghost" id="epTravelBranch" style="width:100%">Ouvrir une filiale</button>
       <button class="ghost" id="epTravelSummit" style="width:100%">Sommet continental (hebdomadaire)</button>
       <button class="ghost" id="epTravelBack" style="width:100%">Rentrer à ${cityName((visit() || {}).from || 'kinshasa')}</button>
     </div>`
  );
  const a = q('#epTravelMeet');
  if (a) a.onclick = meeting;
  const b = q('#epTravelBranch');
  if (b) b.onclick = () => openBranches(city().id);
  const c = q('#epTravelSummit');
  if (c) c.onclick = summit;
  const d = q('#epTravelBack');
  if (d) d.onclick = returnHome;
}

function mapSheet() {
  sheet('Hélicoptère · carte de l’Afrique', '<div id="epMapHost"></div>');
  const host = document.getElementById('epMapHost');
  if (!host) return;
  host.appendChild(mapCanvas());
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="btnrow" style="flex-direction:column;gap:7px;margin-top:12px">
      ${CITIES.filter((c) => c.id !== city().id)
        .map((c) => {
          const info = cityInfo(c.id);
          return `<button class="ghost" data-dest="${c.id}" style="text-align:left;width:100%"><b>${c.name}</b><br><span class="muted" style="font-size:11.5px">${info.country} · ${info.markets[0]}</span></button>`;
        })
        .join('')}
    </div>`;
  host.appendChild(wrap);
  host.querySelectorAll('[data-dest]').forEach((btn) => {
    btn.onclick = () => travelTo(btn.getAttribute('data-dest'));
  });
}

export function openHeliport() {
  if (!isBoss()) {
    toast('L’hélicoptère est réservé aux Boss de la ville');
    return;
  }
  if (visit()) activities();
  else mapSheet();
}