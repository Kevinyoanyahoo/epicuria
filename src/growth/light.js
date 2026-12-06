import { setG, t } from './store.js';
import { installStyles, sheet, q, toast } from './ui.js';

// Mode léger : petits téléphones et connexions lentes passent en qualité Basse,
// avec un indicateur de consommation de données et l'installation sur l'écran d'accueil.
const CSS = `
#epLight{position:fixed;left:12px;bottom:calc(130px + env(safe-area-inset-bottom));z-index:14;display:none;align-items:center;gap:6px;
  padding:6px 10px;border-radius:999px;border:1px solid rgba(233,195,122,.32);background:rgba(18,13,29,.78);color:#e9c37a;
  font-family:var(--ep-font,'Outfit',sans-serif);font-size:11px;font-weight:700;backdrop-filter:blur(6px);cursor:pointer}
#epLight.on{display:flex}
#epLight i{width:6px;height:6px;border-radius:50%;background:#7dffa8;display:block}
#epPwa{position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:27;display:none;align-items:center;gap:10px;
  padding:12px 14px;border-radius:16px;border:1px solid rgba(233,195,122,.34);background:linear-gradient(180deg,rgba(41,31,58,.98),rgba(20,14,31,.98));
  color:#f4efe4;font-family:var(--ep-font,'Outfit',sans-serif);box-shadow:0 18px 44px rgba(0,0,0,.5)}
#epPwa.on{display:flex}
#epPwa b{display:block;font-size:13.5px}
#epPwa small{display:block;font-size:11.5px;color:#a89ab8;margin-top:2px}
#epPwa button{border-radius:11px;border:0;padding:9px 12px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
#epPwa .go{background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226}
#epPwa .no{background:transparent;border:1px solid rgba(255,255,255,.18);color:#f4efe4;font-weight:600}
@media (max-width:760px){#epLight{bottom:calc(212px + env(safe-area-inset-bottom))}}
`;

function connection() {
  return navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
}

function isSlow() {
  const c = connection();
  return !!(c.saveData || /2g/.test(c.effectiveType || '') || (typeof c.downlink === 'number' && c.downlink > 0 && c.downlink < 1.2));
}

function isSmall() {
  return window.matchMedia('(max-width: 700px)').matches || (navigator.deviceMemory || 8) <= 3;
}

function mbUsed() {
  let bytes = 0;
  try {
    performance.getEntriesByType('resource').forEach((r) => {
      bytes += r.transferSize || 0;
    });
  } catch (e) {}
  return Math.max(0, bytes / 1048576);
}

let chip = null;
let pwa = null;
let deferred = null;

function showChip() {
  if (!chip) return;
  const game = document.getElementById('sGame');
  const tower = !!document.getElementById('twRoot');
  chip.classList.toggle('on', !!(game && game.classList.contains('on')) || tower);
  chip.textContent = '';
  const dot = document.createElement('i');
  const label = document.createElement('span');
  const used = mbUsed();
  label.textContent = `${t('Léger', 'Light')} · ${used < 0.1 ? '< 0,1' : used.toFixed(1).replace('.', ',')} ${t('Mo', 'MB')}`;
  chip.append(dot, label);
}

function openLightSheet() {
  const used = mbUsed();
  const c = connection();
  const quality = localStorage.getItem('epicuria.quality') || 'auto';
  sheet(
    t('Mode léger et données', 'Light mode and data'),
    `<div class="card"><b>${t('Environ', 'About')} ${used < 0.1 ? '< 0,1' : used.toFixed(1).replace('.', ',')} ${t('Mo consommés', 'MB used')}</b>
       <div class="muted" style="margin-top:6px">${t(
         'Depuis l’ouverture de cette page. Les scènes 3D sont allégées automatiquement sur les petits appareils et les connexions lentes.',
         'Since this page opened. 3D scenes are automatically lightened on small devices and slow connections.'
       )}</div>
       <div class="muted" style="margin-top:6px">${t('Connexion', 'Connection')} : ${c.effectiveType || 'inconnue'}${c.saveData ? ' · économiseur de données' : ''} · ${t('qualité', 'quality')} ${quality}</div>
     </div>
     <div class="seg" id="epQLight">
       <button data-q="low" class="${quality === 'low' ? 'on' : ''}">${t('Basse', 'Low')}</button>
       <button data-q="medium" class="${quality === 'medium' ? 'on' : ''}">${t('Moyenne', 'Medium')}</button>
       <button data-q="auto" class="${quality === 'auto' ? 'on' : ''}">Auto</button>
     </div>`
  );
  Array.from(document.querySelectorAll('.epG [data-q]')).forEach((b) => {
    b.onclick = () => {
      try {
        localStorage.setItem('epicuria.quality', b.dataset.q);
      } catch (e) {}
      toast(t('Qualité enregistrée, elle s’applique à la prochaine scène', 'Quality saved, it applies to the next scene'));
      if (typeof window.hideSheet === 'function') window.hideSheet();
    };
  });
}

function showPwa() {
  if (!pwa) return;
  pwa.classList.add('on');
}

function installPwaHead() {
  if (document.querySelector('link[rel="manifest"]')) return;
  const add = (tag, attrs) => {
    const el = document.createElement(tag);
    Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
    document.head.appendChild(el);
  };
  add('link', { rel: 'manifest', href: '/manifest.webmanifest' });
  add('link', { rel: 'apple-touch-icon', href: '/icon-192.png' });
  add('meta', { name: 'theme-color', content: '#140f20' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'EpikurIA' });
}

export function installLight() {
  if (window.__epLightInstalled) return;
  window.__epLightInstalled = true;
  installStyles('epLightStyles', CSS);
  installPwaHead();

  const auto = isSlow() || isSmall();
  let stored = null;
  try {
    stored = localStorage.getItem('epicuria.quality');
  } catch (e) {}
  if (auto) {
    setG({ light: true });
    if (!stored) {
      try {
        localStorage.setItem('epicuria.quality', 'low');
      } catch (e) {}
    }
  }

  chip = document.createElement('button');
  chip.id = 'epLight';
  chip.type = 'button';
  chip.onclick = openLightSheet;
  document.body.appendChild(chip);

  pwa = document.createElement('div');
  pwa.id = 'epPwa';
  pwa.innerHTML = `<div style="flex:1"><b>${t('Installer EpikurIA', 'Install EpikurIA')}</b>
    <small>${t('Sur ton écran d’accueil, en plein écran, comme une app.', 'On your home screen, full screen, like an app.')}</small></div>
    <button class="go" id="epPwaGo">${t('Installer', 'Install')}</button>
    <button class="no" id="epPwaNo">${t('Non', 'No')}</button>`;
  document.body.appendChild(pwa);
  const no = pwa.querySelector('#epPwaNo');
  if (no) no.onclick = () => pwa.classList.remove('on');
  const go = pwa.querySelector('#epPwaGo');
  if (go)
    go.onclick = async () => {
      pwa.classList.remove('on');
      if (!deferred) return;
      try {
        deferred.prompt();
        await deferred.userChoice;
      } catch (e) {}
      deferred = null;
    };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    showPwa();
  });

  setInterval(showChip, 5000);
  setTimeout(showChip, 2500);

  try {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      });
    }
  } catch (e) {}
}