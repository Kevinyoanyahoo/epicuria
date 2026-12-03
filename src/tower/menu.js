import { openPanel, toast, playerName, level, credits, xp } from './game.js';
import { isMuted, toggleMute } from './audio.js';

// Menu de la tour : panneau latéral sur ordinateur, plein écran sur téléphone.
const ICONS = {
  missions: '<path d="M8 4h8a2 2 0 0 1 2 2v14H6V6a2 2 0 0 1 2-2Z"/><path d="M9.5 3h5v2h-5z"/><path d="M9 11h6M9 15h4"/>',
  tenders: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h6M10 16h4"/>',
  africa: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',
  savoirs: '<path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h7M8 11h7"/>',
  rank: '<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 12v4M9 20h6"/>',
  shop: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  decor: '<path d="M6 11V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3"/><path d="M5 11h14v6H5z"/><path d="M7 17v3M17 17v3"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/>',
  community: '<circle cx="9" cy="9" r="3"/><path d="M3 19c0-3 3-5 6-5s6 2 6 5"/><path d="M16 6a3 3 0 0 1 0 6"/><path d="M17 14c2 .6 4 2.4 4 5"/>',
  sound: '<path d="M4 10v4h3l4 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
  quality: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="17" r="2"/>',
  camera: '<path d="M3 8h4l2-2h6l2 2h4v11H3z"/><circle cx="12" cy="13" r="3"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  logout: '<path d="M10 4H6v16h4"/><path d="M14 8l4 4-4 4"/><path d="M18 12H9"/>',
};

const SECTIONS = [
  {
    title: 'Ma carrière',
    items: [
      { panel: 'panelMissions', icon: 'missions', label: 'Missions', hint: 'Tes dossiers en cours' },
      { panel: 'panelTenders', icon: 'tenders', label: 'Appels d’offres', hint: 'Marchés du continent' },
      { panel: 'panelAfrique', icon: 'africa', label: 'Carte de l’Afrique', hint: 'Villes et enjeux' },
      { act: 'career', icon: 'rank', label: 'Ma carrière', hint: 'Poste, fiabilité, formations' },
      { act: 'jobs', icon: 'tenders', label: 'Offres d’emploi', hint: 'Le quartier des affaires' },
    ],
  },
  {
    title: 'Progresser',
    items: [
      { panel: 'panelSavoirs', icon: 'savoirs', label: 'Savoirs et formations', hint: 'La bibliothèque' },
      { panel: 'panelRank', icon: 'rank', label: 'Classement', hint: 'Les carrières de la tour' },
    ],
  },
  {
    title: 'Ma vie',
    items: [
      { panel: 'panelShop', icon: 'shop', label: 'Boutique', hint: 'Équiper ton bureau' },
      { panel: 'panelDecor', icon: 'decor', label: 'Mon bureau', hint: 'Décorer ton espace' },
      { panel: 'panelProfile', icon: 'profile', label: 'Profil', hint: 'Ta fiche et ton niveau' },
    ],
  },
  {
    title: 'Ensemble',
    items: [
      { panel: 'panelOnline', icon: 'community', label: 'Communauté', hint: 'Joueurs en ligne, messages' },
      { act: 'referral', icon: 'rank', label: 'Parrainage', hint: 'Ton code, tes filleuls, le badge Ambassadeur' },
    ],
  },
  {
    title: 'Réglages',
    items: [
      { act: 'a11y', icon: 'savoirs', label: 'Accessibilité', hint: 'Lecture à voix haute, dictée, langue' },
      { act: 'sound', icon: 'sound', label: 'Son', hint: 'Musique et voix' },
      { act: 'quality', icon: 'quality', label: 'Qualité graphique', hint: 'Automatique' },
      { act: 'camera', icon: 'camera', label: 'Caméra', hint: 'Distance de vue' },
      { act: 'full', icon: 'full', label: 'Plein écran', hint: 'Immersion totale' },
      { act: 'logout', icon: 'logout', label: 'Se déconnecter', hint: 'Quitter ton compte' },
    ],
  },
];

const CSS = `
#twMenu{position:fixed;inset:0;z-index:16;display:none;justify-content:flex-end;background:rgba(9,6,16,.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-family:var(--ep-font,'Outfit',sans-serif)}
#twMenu.on{display:flex;animation:twFade .18s ease}
@keyframes twFade{from{opacity:0}to{opacity:1}}
#twMenu .epPanel{width:min(400px,100%);height:100%;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(31,24,45,.97),rgba(17,12,27,.99));border-left:1px solid rgba(233,195,122,.22);box-shadow:-20px 0 60px rgba(0,0,0,.5);animation:twSlide .24s cubic-bezier(.2,.9,.3,1)}
@keyframes twSlide{from{transform:translateX(30px);opacity:.6}to{transform:none;opacity:1}}
#twMenu header{display:flex;align-items:center;gap:12px;padding:18px 16px 16px;border-bottom:1px solid rgba(255,255,255,.08)}
#twMenu .ava{width:54px;height:54px;flex:0 0 auto;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;color:#1b1226;background:linear-gradient(160deg,#f9e6ba,#d8ab63);box-shadow:0 0 0 2px rgba(233,195,122,.35),0 8px 20px rgba(0,0,0,.4)}
#twMenu .id{flex:1;min-width:0}
#twMenu .id b{display:block;font-size:17px;font-weight:700;color:#f6f1e6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#twMenu .id small{display:block;font-size:12px;color:#a89ab8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#twMenu .xp{height:6px;border-radius:999px;background:rgba(255,255,255,.12);margin-top:8px;overflow:hidden}
#twMenu .xp i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#b78d43,#f9e6ba);transition:width .4s ease}
#twMenu .meta{display:flex;gap:10px;margin-top:6px;font-size:11.5px;color:#c8bcd6;letter-spacing:.02em}
#twMenu .meta em{font-style:normal;color:#e9c37a;font-weight:700}
#twMenu .x{width:36px;height:36px;flex:0 0 auto;border-radius:11px;border:1px solid rgba(233,195,122,.28);background:rgba(255,255,255,.06);color:#f4efe4;font-size:15px;cursor:pointer}
#twMenu .x:hover{background:rgba(233,195,122,.16)}
#twMenu .body{flex:1;overflow-y:auto;padding:14px 14px 26px}
#twMenu section{margin-bottom:16px}
#twMenu h3{margin:0 0 8px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#e9c37a;font-weight:700}
#twMenu .item{width:100%;display:flex;align-items:center;gap:11px;padding:11px 12px;margin-bottom:6px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.045);color:#f4efe4;cursor:pointer;text-align:left;transition:background .15s,border-color .15s,transform .1s}
#twMenu .item:hover{background:rgba(233,195,122,.13);border-color:rgba(233,195,122,.42)}
#twMenu .item:active{transform:translateY(1px)}
#twMenu .item svg{width:21px;height:21px;flex:0 0 auto;stroke:#e9c37a;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#twMenu .item .tx{flex:1;min-width:0}
#twMenu .item .tx b{display:block;font-size:14.5px;font-weight:600}
#twMenu .item .tx small{display:block;font-size:11.5px;color:#a89ab8;margin-top:1px}
#twMenu .item .val{font-size:11.5px;color:#e9c37a;font-weight:700;white-space:nowrap}
#twMenu .ft{padding:0 16px calc(16px + env(safe-area-inset-bottom));font-size:11px;color:#7f7392;text-align:center}
@media (max-width:760px){
  #twMenu{justify-content:center;align-items:flex-end}
  #twMenu .epPanel{width:100%;height:94%;border-left:0;border-top:1px solid rgba(233,195,122,.24);border-radius:22px 22px 0 0;animation:twUp .24s cubic-bezier(.2,.9,.3,1)}
  @keyframes twUp{from{transform:translateY(26px);opacity:.7}to{transform:none;opacity:1}}
}
`;

const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.profile}</svg>`;

export function createMenu(handlers = {}) {
  if (!document.getElementById('twMenuStyles')) {
    const style = document.createElement('style');
    style.id = 'twMenuStyles';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  const el = document.createElement('div');
  el.id = 'twMenu';
  el.innerHTML = `
    <div class="epPanel">
      <header>
        <div class="ava" id="twMenuAva">?</div>
        <div class="id">
          <b id="twMenuName">Joueur</b>
          <small id="twMenuSub">Niveau 1 · Hall d’accueil</small>
          <div class="xp"><i id="twMenuXp" style="width:0%"></i></div>
          <div class="meta"><span><em id="twMenuPts">0</em> XP</span><span><em id="twMenuCr">0</em> crédits</span></div>
        </div>
        <button class="x" id="twMenuX" aria-label="Fermer">✕</button>
      </header>
      <div class="body">
        ${SECTIONS.map(
          (s) => `<section><h3>${s.title}</h3>${s.items
            .map((it) =>
              it.panel
                ? `<button class="item" data-p="${it.panel}">${icon(it.icon)}<span class="tx"><b>${it.label}</b><small>${it.hint}</small></span></button>`
                : `<button class="item" data-act="${it.act}">${icon(it.icon)}<span class="tx"><b>${it.label}</b><small>${it.hint}</small></span><span class="val" id="twVal_${it.act}"></span></button>`
            )
            .join('')}</section>`
        ).join('')}
      </div>
      <div class="ft">EpicurIA Corp · la carrière se joue dans la tour</div>
    </div>`;
  (document.getElementById('twRoot') || document.body).appendChild(el);

  const q = (s) => el.querySelector(s);
  let floorLabel = 'Hall d’accueil';

  const soundOn = () => {
    const b = document.getElementById('tMusic');
    return !b || b.classList.contains('on');
  };

  function refresh() {
    const name = playerName();
    q('#twMenuAva').textContent = (name || '?').slice(0, 1).toUpperCase();
    q('#twMenuName').textContent = name;
    const lv = level();
    const prog = xp();
    q('#twMenuSub').textContent = `Niveau ${lv} · ${floorLabel}`;
    q('#twMenuXp').style.width = `${Math.round(prog.pct * 100)}%`;
    q('#twMenuPts').textContent = prog.pts.toLocaleString('fr-FR');
    q('#twMenuCr').textContent = credits().toLocaleString('fr-FR');
    const s = q('#twVal_sound');
    if (s) s.textContent = isMuted() ? 'Coupé' : 'Activé';
    const qq = q('#twVal_quality');
    if (qq) qq.textContent = (handlers.qualityLabel && handlers.qualityLabel()) || 'Auto';
    const c = q('#twVal_camera');
    if (c) c.textContent = (handlers.cameraLabel && handlers.cameraLabel()) || 'Standard';
    const f = q('#twVal_full');
    if (f) f.textContent = document.fullscreenElement ? 'Oui' : 'Non';
  }

  const close = () => el.classList.remove('on');

  el.addEventListener('click', (e) => {
    if (e.target === el) {
      close();
      return;
    }
    const panelBtn = e.target.closest('button[data-p]');
    if (panelBtn) {
      close();
      if (!openPanel(panelBtn.dataset.p)) toast('Ce panneau n’est pas disponible pour l’instant');
      return;
    }
    const actBtn = e.target.closest('button[data-act]');
    if (!actBtn) return;
    const act = actBtn.dataset.act;
    if (act === 'career') {
      close();
      if (window.EPCareer) window.EPCareer.career();
      else toast('Carrière indisponible pour cette session');
    } else if (act === 'jobs') {
      close();
      if (window.EPCareer) window.EPCareer.district();
      else toast('Offres indisponibles pour cette session');
    } else if (act === 'referral') {
      close();
      if (window.EPGrowth) window.EPGrowth.share();
      else toast('Parrainage indisponible pour cette session');
    } else if (act === 'a11y') {
      close();
      if (window.EPGrowth) window.EPGrowth.a11y();
      else toast('Accessibilité indisponible pour cette session');
    } else if (act === 'sound') {
      toggleMute();
      refresh();
    } else if (act === 'quality' && handlers.onQuality) {
      handlers.onQuality();
      refresh();
    } else if (act === 'camera' && handlers.onCamera) {
      handlers.onCamera();
      refresh();
    } else if (act === 'full' && handlers.onFull) {
      handlers.onFull();
      setTimeout(refresh, 250);
    } else if (act === 'logout') {
      close();
      if (typeof window.EPZ_LOGOUT === 'function') window.EPZ_LOGOUT();
      else toast('Déconnexion indisponible pour cette session');
    }
  });
  q('#twMenuX').onclick = close;

  return {
    open() {
      refresh();
      el.classList.add('on');
    },
    close,
    setFloor(label) {
      floorLabel = label || floorLabel;
    },
    refresh,
    dispose() {
      el.remove();
    },
  };
}