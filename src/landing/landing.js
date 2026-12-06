import { createBackdrop } from './backdrop.js';
import { level, state } from '../tower/game.js';
import { FLOORS } from '../tower/config.js';
import { openNewGame } from './newGame.js';

// Nouvel accueil plein écran : la tour vue de l'extérieur, puis la promesse du jeu.
const CSS = `
#epLanding{position:fixed;inset:0;z-index:20;display:none;flex-direction:column;overflow-y:auto;overflow-x:hidden;background:#140f20;font-family:var(--ep-font,'Outfit',sans-serif);color:#f6f1e6;scroll-behavior:smooth}
#epLanding.on{display:flex}
#epLanding .bg{position:fixed;inset:0;z-index:0;background:radial-gradient(ellipse at 50% 62%,#5a3350 0%,#2a1c3a 42%,#140f20 78%)}
#epLanding .bg canvas{width:100%;height:100%;display:block}
#epLanding .veil{position:fixed;inset:0;z-index:1;pointer-events:none;background:
  linear-gradient(180deg,rgba(12,8,20,.82) 0%,rgba(12,8,20,.34) 34%,rgba(12,8,20,.5) 66%,rgba(12,8,20,.94) 100%)}
#epLanding .top{position:fixed;top:0;left:0;right:0;z-index:3;display:flex;align-items:center;justify-content:space-between;padding:16px 20px;pointer-events:none}
#epLanding .brand{display:flex;align-items:center;gap:10px;pointer-events:auto}
#epLanding .brand svg{width:30px;height:30px}
#epLanding .brand b{font-size:15px;font-weight:800;letter-spacing:.34em;text-transform:uppercase;color:#F3E3BF}
#epLanding .snd{display:flex;gap:8px;pointer-events:auto}
#epLanding .snd button{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:rgba(18,12,28,.55);color:#e7dcc6;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px);transition:background .15s,border-color .15s}
#epLanding .snd button:hover{background:rgba(233,195,122,.18);border-color:rgba(233,195,122,.5)}
#epLanding .snd button.off{color:#7f7392}
#epLanding .snd svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#epLanding .hero{position:relative;z-index:2;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:96px 22px 64px;gap:14px}
#epLanding h1{margin:0;font-size:clamp(30px,6.4vw,64px);line-height:1.02;font-weight:800;letter-spacing:-.02em;color:#fff;text-shadow:0 6px 40px rgba(0,0,0,.6)}
#epLanding h1 em{font-style:normal;color:#f9e6ba}
#epLanding .kickwrap{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:5px;margin-bottom:-2px;max-width:92vw}
#epLanding .kick{margin:0;font-size:clamp(9.5px,1.5vw,11.5px);font-weight:800;letter-spacing:.3em;text-transform:uppercase;color:#E8C27A;text-align:center;text-shadow:0 2px 14px rgba(0,0,0,.6)}
#epLanding .kick.in{animation:epKickIn .62s ease both}
@keyframes epKickIn{0%{opacity:0;transform:translateY(5px)}55%{opacity:1}100%{opacity:1;transform:none}}
#epLanding .kicksub{display:none;margin:0;font-size:clamp(11px,1.5vw,12.5px);font-weight:600;letter-spacing:.03em;color:#c3b6d4;text-align:center;text-shadow:0 2px 12px rgba(0,0,0,.6)}
#epLanding .lead{margin:0;max-width:620px;font-size:clamp(14px,1.9vw,17px);line-height:1.55;color:#d9cfe6;text-shadow:0 2px 18px rgba(0,0,0,.55)}
#epLanding .cta{margin-top:12px;display:inline-flex;align-items:center;gap:12px;padding:15px 26px;border:0;border-radius:999px;background:linear-gradient(180deg,#fbeecd,#e3b96c);color:#20162c;font-family:inherit;font-size:clamp(15px,2vw,18px);font-weight:800;letter-spacing:.01em;cursor:pointer;box-shadow:0 16px 40px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.18) inset;transition:transform .15s,box-shadow .2s,filter .2s}
#epLanding .cta:hover{transform:translateY(-2px);box-shadow:0 22px 48px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.25) inset;filter:brightness(1.03)}
#epLanding .cta .ava{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(32,22,44,.85);color:#f9e6ba;font-size:14px;font-weight:800}
#epLanding .cta .txt{display:flex;flex-direction:column;align-items:flex-start;line-height:1.15}
#epLanding .cta .txt small{font-size:11.5px;font-weight:600;opacity:.72;letter-spacing:.02em}
#epLanding .sub{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:12px}
#epLanding .sub button{border:1px solid transparent;padding:10px 18px;border-radius:999px;font-family:inherit;font-size:13px;font-weight:700;letter-spacing:.01em;cursor:pointer;transition:transform .15s,filter .15s,background .15s,border-color .15s;white-space:nowrap}
#epLanding .sub button:hover{transform:translateY(-1px);filter:brightness(1.06)}
#epLanding #epNew{background:linear-gradient(180deg,#fbeecd,#e3b96c);color:#20162c;border-color:rgba(255,255,255,.25);box-shadow:0 10px 26px rgba(0,0,0,.4)}
#epLanding #epCode{background:rgba(233,195,122,.14);color:#f9e6ba;border-color:rgba(233,195,122,.55)}
#epLanding #epCode:hover{background:rgba(233,195,122,.24)}
#epLanding #epLogin{background:rgba(122,208,255,.13);color:#cbe8ff;border-color:rgba(122,208,255,.5)}
#epLanding #epLogin:hover{background:rgba(122,208,255,.24)}
@media (max-width:520px){
  #epLanding .sub{gap:8px;width:100%}
  #epLanding .sub button{flex:1 1 100%;font-size:13.5px;padding:11px 16px}
}
#epLanding .disc{margin-top:26px;border:1px solid rgba(255,255,255,.18);background:rgba(18,12,28,.42);color:#d9cfe6;border-radius:999px;padding:9px 18px;font-family:inherit;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;backdrop-filter:blur(6px);display:inline-flex;align-items:center;gap:8px}
#epLanding .disc span{animation:epBob 1.8s ease-in-out infinite}
@keyframes epBob{0%,100%{transform:translateY(-1px)}50%{transform:translateY(3px)}}
#epLanding .block{position:relative;z-index:2;width:min(1080px,92vw);margin:0 auto;padding:26px 0 10px}
#epLanding .block h2{margin:0 0 4px;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#e9c37a;font-weight:700}
#epLanding .block p.sub2{margin:0 0 18px;color:#b3a6c4;font-size:14px}
#epLanding .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
#epLanding .card{background:linear-gradient(180deg,rgba(38,28,54,.86),rgba(20,14,31,.9));border:1px solid rgba(255,255,255,.09);border-radius:18px;padding:18px;backdrop-filter:blur(10px);box-shadow:0 18px 44px rgba(0,0,0,.34)}
#epLanding .card svg{width:26px;height:26px;stroke:#e9c37a;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;margin-bottom:10px}
#epLanding .card b{display:block;font-size:17px;font-weight:700;color:#f6f1e6;margin-bottom:6px}
#epLanding .card span{display:block;font-size:13.5px;line-height:1.55;color:#b3a6c4}
#epLanding .steps{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:8px}
#epLanding .step{display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:16px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07)}
#epLanding .step i{flex:0 0 auto;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;font-size:13px;color:#20162c;background:linear-gradient(180deg,#f9e6ba,#d8ab63)}
#epLanding .step b{display:block;font-size:14.5px;margin-bottom:2px}
#epLanding .step span{font-size:12.5px;color:#a89ab8;line-height:1.45}
#epLanding footer{position:relative;z-index:2;width:min(1080px,92vw);margin:36px auto 0;padding:20px 0 calc(28px + env(safe-area-inset-bottom));border-top:1px solid rgba(255,255,255,.08);display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between;font-size:12px;color:#8b7fa0}
#epLanding footer .brands{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center}
#epLanding footer .brand{display:inline-flex;align-items:center;gap:10px;white-space:nowrap}
#epLanding footer b{color:#d9cfe6;font-weight:700}
#epLanding footer .pill{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:104px;height:26px;padding:0 12px;
  border-radius:999px;border:1px solid rgba(233,195,122,.6);background:rgba(233,195,122,.18);color:#ffffff;
  font-family:inherit;font-size:10.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;transform:none;-webkit-text-stroke:0;text-shadow:none;line-height:1}
#epLanding footer .pill.soon{border-color:rgba(255,255,255,.3);background:rgba(255,255,255,.12);color:#ffffff}
#epLanding footer .links{display:flex;gap:16px}
#epLanding footer button{border:0;background:none;color:#8b7fa0;font-family:inherit;font-size:12px;cursor:pointer;padding:0}
#epLanding footer button:hover{color:#f9e6ba}
@media (max-width:820px){
  #epLanding .cards,#epLanding .steps{grid-template-columns:1fr}
  #epLanding .hero{padding:88px 18px 48px;gap:12px}
  #epLanding .top{padding:12px 14px}
  #epLanding footer{justify-content:center;text-align:center}
}
`;

const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 58V20" stroke="#237A53" stroke-width="3" stroke-linecap="round" fill="none"/><g fill="#2E9E6B" opacity=".9"><ellipse cx="23" cy="26" rx="8" ry="4" transform="rotate(-35 23 26)"/><ellipse cx="41" cy="26" rx="8" ry="4" transform="rotate(35 41 26)"/><ellipse cx="22" cy="38" rx="9" ry="4.4" transform="rotate(-30 22 38)"/><ellipse cx="42" cy="38" rx="9" ry="4.4" transform="rotate(30 42 38)"/><ellipse cx="23" cy="50" rx="8" ry="4" transform="rotate(-25 23 50)"/><ellipse cx="41" cy="50" rx="8" ry="4" transform="rotate(25 41 50)"/></g><circle cx="32" cy="13" r="7" fill="#5CC88F"/></svg>';

const SOUND_ON = '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l4 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6.5a8 8 0 0 1 0 11"/></svg>';
const SOUND_OFF = '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l4 4V6L7 10z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
const FULL_ICON = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';

let backdrop = null;
let el = null;
let observer = null;
let visible = false;

function unlockedFloor(lv) {
  let best = FLOORS[0];
  FLOORS.forEach((f) => {
    if (lv >= f.req) best = f;
  });
  return best;
}

function hasSave() {
  const b = document.getElementById('bContinue');
  return !!(b && b.style.display !== 'none');
}

// Sur-titre : « Bienvenue » défile en fondu dans quelques langues du continent,
// puis se fixe. Une seule fois par visite (session du navigateur).
let kickState = 'idle';
const KICK_FINAL = 'Bienvenue à Epikuria';

function playWelcome(k) {
  let seen = false;
  try {
    seen = sessionStorage.getItem('epikuria.welcomed') === '1';
  } catch (e) {}
  if (seen) {
    k.textContent = KICK_FINAL;
    kickState = 'done';
    return;
  }
  try {
    sessionStorage.setItem('epikuria.welcomed', '1');
  } catch (e) {}
  const words = ['Akwaba', 'Karibu', 'Mbote', 'Bienvenue'];
  let i = 0;
  const step = () => {
    if (!k.isConnected) return;
    if (i < words.length) {
      k.textContent = words[i++];
      k.classList.remove('in');
      void k.offsetWidth;
      k.classList.add('in');
      setTimeout(step, 640);
      return;
    }
    k.textContent = KICK_FINAL;
    k.classList.remove('in');
    void k.offsetWidth;
    k.classList.add('in');
    kickState = 'done';
  };
  step();
}

function setKicker(returning, name, lv) {
  const k = el.querySelector('#epKick');
  const sub = el.querySelector('#epKickSub');
  if (!k) return;
  if (returning) {
    kickState = 'done';
    k.classList.remove('in');
    k.textContent = name ? `Bon retour, ${name}` : 'Bon retour';
    if (sub) {
      const floor = unlockedFloor(lv);
      const s = state();
      const c = (s && s.career) || {};
      const job = typeof c.employer === 'string' ? c.employer.trim() : '';
      sub.textContent = `Niveau ${lv} · ${floor.id === 0 ? 'RDC' : 'Étage ' + floor.short}${job ? ' · ' + job : ''}`;
      sub.style.display = 'block';
    }
    return;
  }
  if (sub) sub.style.display = 'none';
  if (kickState === 'idle') {
    kickState = 'anim';
    playWelcome(k);
  } else if (kickState === 'done') {
    k.textContent = KICK_FINAL;
  }
}

function refresh() {
  if (!el) return;
  const cta = el.querySelector('#epCta');
  const lv = level();
  // Un nouveau visiteur n'a ni nom de personnage ni partie enregistrée.
  const s = state();
  const real = String((s && s.name) || '').trim();
  const returning = hasSave() || !!real;
  setKicker(returning, real, lv);
  if (returning) {
    cta.innerHTML = `<span class="ava">${(real || '?').slice(0, 1).toUpperCase()}</span>
      <span class="txt">Continuer ma carrière</span>`;
    cta.dataset.mode = 'continue';
  } else {
    cta.innerHTML = '<span class="txt">Commencer ma carrière</span>';
    cta.dataset.mode = 'new';
  }
}

function syncSound() {
  if (!el || !el.classList.contains('on')) return;
  const on = !document.getElementById('tMusic') || document.getElementById('tMusic').classList.contains('on');
  const b = el.querySelector('#epMusic');
  if (!b) return;
  b.innerHTML = on ? SOUND_ON : SOUND_OFF;
  b.classList.toggle('off', !on);
}

// L'écran de chargement statique d'index.html s'efface dès que l'accueil est prêt.
export function dismissBoot() {
  const boot = document.getElementById('epBoot');
  if (!boot || boot.classList.contains('gone')) return;
  boot.classList.add('gone');
  setTimeout(() => boot.remove(), 600);
}

function show(on) {
  if (!el || on === visible) return;
  visible = on;
  el.classList.toggle('on', on);
  if (on) dismissBoot();
  if (!on) {
    if (backdrop) backdrop.stop();
    return;
  }
  refresh();
  syncSound();
  if (!backdrop) {
    const box = el.querySelector('#epBg');
    const small = window.matchMedia('(max-width: 760px)').matches && window.matchMedia('(pointer: coarse)').matches;
    const stored = localStorage.getItem('epicuria.quality');
    backdrop = createBackdrop(box, { quality: stored === 'low' || small ? 'low' : 'medium' });
    // Petit téléphone : une seule image fixe du même rendu.
    if (small) backdrop.still();
  }
  if (!(window.matchMedia('(max-width: 760px)').matches && window.matchMedia('(pointer: coarse)').matches)) {
    backdrop.start();
  }
}

function observe() {
  const targets = ['sTitle', 'sCreate', 'sGame', 'sCareer'].map((id) => document.getElementById(id)).filter(Boolean);
  if (!targets.length) return;
  observer = new MutationObserver(() => {
    const titleOn = !!document.getElementById('sTitle')?.classList.contains('on');
    const towerOpen = !!document.getElementById('twRoot');
    const otherOn = ['sCreate', 'sGame', 'sCareer'].some((id) => document.getElementById(id)?.classList.contains('on'));
    show(titleOn && !towerOpen && !otherOn);
  });
  targets.forEach((t) => observer.observe(t, { attributes: true, attributeFilter: ['class'] }));
  // La tour apparaît/disparaît sans changer les écrans : on surveille aussi le body.
  observer.observe(document.body, { childList: true });
  show(!!document.getElementById('sTitle')?.classList.contains('on'));
}

export function installLanding() {
  if (document.getElementById('epLanding')) return;
  const style = document.createElement('style');
  style.id = 'epLandingStyles';
  style.textContent = CSS;
  document.head.appendChild(style);

  el = document.createElement('div');
  el.id = 'epLanding';
  el.innerHTML = `
    <div class="bg" id="epBg"></div>
    <div class="veil"></div>
    <div class="top">
      <div class="brand">${LOGO}<b>EpikurIA</b></div>
      <div class="snd">
        <button id="epMusic" title="Son" aria-label="Son"></button>
        <button id="epFS" title="Plein écran" aria-label="Plein écran">${FULL_ICON}</button>
      </div>
    </div>
    <main class="hero">
      <div class="kickwrap">
        <p class="kick" id="epKick">Bienvenue à Epikuria</p>
        <p class="kicksub" id="epKickSub"></p>
      </div>
      <h1>Deviens qui tu dois <em>être</em></h1>
      <p class="lead">Entre stagiaire, deviens dirigeant. Une carrière complète dans une tour d’entreprise africaine, avec l’IA et de vrais joueurs.</p>
      <button class="cta" id="epCta"><span class="txt">Commencer ma carrière</span></button>
      <div class="sub">
        <button id="epNew">Nouvelle partie</button>
        <button id="epCode">Reprendre avec un code</button>
        <button id="epLogin">Se connecter</button>
      </div>
      <button class="disc" id="epScroll">Découvrir <span>↓</span></button>
    </main>

    <section class="block" id="epCards">
      <h2>Le jeu</h2>
      <p class="sub2">Trois promesses, une seule tour.</p>
      <div class="cards">
        <div class="card">
          <svg viewBox="0 0 24 24"><path d="M6 21V7l6-4 6 4v14"/><path d="M6 21h12"/><path d="M10 21v-5h4v5"/><path d="M9.5 9.5h1M13.5 9.5h1M9.5 12.5h1M13.5 12.5h1"/></svg>
          <b>Ta carrière</b>
          <span>De stagiaire au COMEX, 20 étages à gravir. Chaque mission validée ouvre l’étage suivant.</span>
        </div>
        <div class="card">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/></svg>
          <b>L’Afrique</b>
          <span>Villes africaines, entreprises, régulateurs et enjeux du continent : les décisions se prennent ici.</span>
        </div>
        <div class="card">
          <svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="3"/><path d="M3 19c0-3 3-5 6-5s6 2 6 5"/><path d="M16 6a3 3 0 0 1 0 6"/><path d="M17 14c2 .6 4 2.4 4 5"/></svg>
          <b>Ensemble</b>
          <span>Joueurs en ligne dans la tour, chat d’étage et appels d’offres en duel.</span>
        </div>
      </div>
    </section>

    <section class="block">
      <h2>Comment ça marche</h2>
      <p class="sub2">Trois étapes avant ton premier dossier.</p>
      <div class="steps">
        <div class="step"><i>1</i><div><b>Choisis ta ville et ta filière</b><span>Un métier, un secteur, une expérience de départ.</span></div></div>
        <div class="step"><i>2</i><div><b>Passe ton entretien</b><span>Le premier comité juge ton raisonnement, pas tes slogans.</span></div></div>
        <div class="step"><i>3</i><div><b>Monte dans la tour</b><span>Missions, savoirs, appels d’offres : chaque étage se mérite.</span></div></div>
      </div>
    </section>

    <footer>
      <div class="brands"><span class="brand"><b>EpikurIA Corp</b><span class="pill">Disponible</span></span><span class="brand"><b>EpikurIA Gouv</b><span class="pill soon">Bientôt</span></span></div>
      <div class="links"><button id="epLegal">Mentions légales</button><button id="epContact">Contact</button></div>
    </footer>`;
  document.body.appendChild(el);

  const q = (s) => el.querySelector(s);

  q('#epCta').onclick = () => {
    if (!hasSave()) {
      openNewGame();
      return;
    }
    const target = document.getElementById('bContinue');
    if (target) target.click();
  };
  q('#epNew').onclick = () => openNewGame();
  q('#epCode').onclick = () => {
    const b = document.getElementById('bRestore');
    if (b) b.click();
    else if (typeof window.toast2 === 'function') window.toast2('Le code de sauvegarde est dans ton profil');
  };
  q('#epLogin').onclick = () => {
    if (typeof window.EPZ_LOGIN === 'function') window.EPZ_LOGIN();
    else window.location.reload();
  };
  q('#epScroll').onclick = () => {
    const cards = q('#epCards');
    if (cards) cards.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  q('#epMusic').onclick = () => {
    const b = document.getElementById('tMusic');
    if (b) b.click();
    syncSound();
  };
  q('#epFS').onclick = () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch (e) {}
  };

  const legal = (title, html) => {
    if (typeof window.openSheet === 'function') window.openSheet(title, html);
  };
  q('#epLegal').onclick = () =>
    legal(
      'Mentions légales',
      `<div class="card"><div class="t">Éditeur</div><div class="mut">EpikurIA Corp, jeu de gestion de carrière. Application éditée sur la plateforme Base44.</div></div>
       <div class="card" style="margin-top:10px"><div class="t">Données</div><div class="mut">Progression, profil et messages sont liés à ton compte. Aucune donnée n’est revendue.</div></div>
       <div class="card" style="margin-top:10px"><div class="t">Contenus</div><div class="mut">Les scénarios, entreprises et personnages sont fictifs. Toute ressemblance serait fortuite.</div></div>`
    );
  q('#epContact').onclick = () =>
    legal(
      'Contact',
      `<div class="card"><div class="t">Une question sur le jeu ?</div><div class="mut">Écris à l’équipe depuis la page du jeu ; les retours sur les missions et les scénarios sont lus.</div></div>`
    );

  // La musique se reflète aussi quand on la coupe depuis le jeu.
  document.addEventListener('click', () => setTimeout(syncSound, 60), true);

  observe();
  // Premier affichage : le bridge peut révéler la sauvegarde un peu plus tard.
  setTimeout(refresh, 900);
  setTimeout(refresh, 2200);

  document.addEventListener('visibilitychange', () => {
    if (!backdrop || !el.classList.contains('on')) return;
    if (document.hidden) backdrop.stop();
    else backdrop.start();
  });
}