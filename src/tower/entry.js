// Bouton d'entrée « Tour 3D » : Three.js n'est téléchargé qu'au premier clic.
const STYLE = `
#twOpen{position:fixed;left:10px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:12;border:3px solid #120c1a;border-radius:12px;background:linear-gradient(#ff4fa3,#b3247a);color:#fff;font-family:'Barlow Condensed',system-ui,sans-serif;font-size:14px;font-weight:800;letter-spacing:1px;text-transform:uppercase;padding:10px 13px;cursor:pointer;box-shadow:0 4px 0 #5c1240,0 8px 18px #0008;display:none}
#twOpen:active{transform:translateY(2px);box-shadow:0 2px 0 #5c1240}
`;

let mounted = null;
let loading = false;

export function installTowerEntry() {
  if (document.getElementById('twOpen')) return;
  if (!document.getElementById('twOpenStyles')) {
    const style = document.createElement('style');
    style.id = 'twOpenStyles';
    style.textContent = STYLE;
    document.head.appendChild(style);
  }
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