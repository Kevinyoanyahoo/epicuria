// Entrées « Tour 3D » : un bouton flottant en jeu et un accès principal sur l'écran titre.
// Three.js n'est téléchargé qu'au premier clic.
const STYLE = `
#twOpen{position:fixed;left:max(10px,calc(50% - 280px + 10px));bottom:calc(92px + env(safe-area-inset-bottom));z-index:12;border:3px solid #120c1a;border-radius:12px;background:linear-gradient(#ff4fa3,#b3247a);color:#fff;font-family:'Barlow Condensed',system-ui,sans-serif;font-size:14px;font-weight:800;letter-spacing:1px;text-transform:uppercase;padding:10px 13px;cursor:pointer;box-shadow:0 4px 0 #5c1240,0 8px 18px #0008;display:none}
#twOpen:active{transform:translateY(2px);box-shadow:0 2px 0 #5c1240}
#twTitleCta{display:block;width:100%;margin-top:10px;padding:13px 12px;border:3px solid #120c1a;border-radius:12px;background:linear-gradient(#ff6fb8,#b3247a);color:#fff;font-family:'Barlow Condensed',system-ui,sans-serif;font-weight:800;font-size:20px;letter-spacing:1.5px;text-transform:uppercase;cursor:pointer;box-shadow:0 5px 0 #5c1240,0 8px 18px #0007}
#twTitleCta:active{transform:translateY(3px);box-shadow:0 2px 0 #5c1240}
#twTitleCta small{display:block;margin-top:3px;font-family:'Barlow',system-ui,sans-serif;font-size:11.5px;font-weight:600;letter-spacing:.4px;text-transform:none;color:#ffd9ec}
@media(min-width:900px){
  #twOpen{font-size:15px;padding:12px 16px;bottom:24px;left:max(16px,calc(50% - 280px - 168px))}
}
`;

let mounted = null;
let loading = false;

export function installTowerEntry() {
  if (!document.getElementById('twOpenStyles')) {
    const style = document.createElement('style');
    style.id = 'twOpenStyles';
    style.textContent = STYLE;
    document.head.appendChild(style);
  }

  if (!document.getElementById('twOpen')) {
    const btn = document.createElement('button');
    btn.id = 'twOpen';
    btn.type = 'button';
    btn.textContent = '🏙 Tour 3D';
    btn.onclick = () => openTower();
    document.body.appendChild(btn);

    setInterval(() => {
      const game = document.getElementById('sGame');
      const inGame = !!(game && game.classList.contains('on'));
      const open = !!document.getElementById('twRoot');
      btn.style.display = inGame && !open && !loading ? 'block' : 'none';
    }, 700);
  }

  // Refonte : entrer dans le jeu ouvre la tour 3D, plus jamais la vue 2D.
  const start = window.startPlaza;
  if (typeof start === 'function' && !start.__towerWrapped) {
    const wrapped = function (...args) {
      const out = start.apply(this, args);
      setTimeout(() => openTower(), 80);
      return out;
    };
    wrapped.__towerWrapped = true;
    window.startPlaza = wrapped;
  }

  // Accès principal depuis l'écran titre (surtout sur ordinateur, où la tour est l'entrée naturelle).
  const title = document.getElementById('sTitle');
  if (title && !document.getElementById('twTitleCta')) {
    const cta = document.createElement('button');
    cta.id = 'twTitleCta';
    cta.type = 'button';
    cta.innerHTML = '🏙 Entrer dans la tour 3D<small>Vue 3D · ascenseur 22 étages · salon de ta ville</small>';
    cta.onclick = () => openTower();
    const anchor = document.getElementById('bNew');
    if (anchor && anchor.parentNode === title) title.insertBefore(cta, anchor);
    else title.appendChild(cta);
  }
}

export async function openTower() {
  if (mounted || loading) return;
  loading = true;
  const btn = document.getElementById('twOpen');
  if (btn) btn.style.display = 'none';
  try {
    const mod = await import('./TowerApp.js');
    const app = await mod.mountTower();
    mounted = {
      dispose: () => {
        app.dispose();
        mounted = null;
      },
    };
  } catch (e) {
    console.error('Tour 3D', e);
    if (typeof window.toast2 === 'function') window.toast2('La tour 3D n’a pas pu démarrer sur cet appareil');
  } finally {
    loading = false;
  }
}