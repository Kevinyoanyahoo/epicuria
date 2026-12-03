import { openPanel, toast } from './game.js';

// Menu de la tour : toutes les activités du jeu s'ouvrent par-dessus la 3D.
const ITEMS = [
  { panel: 'panelMissions', icon: '📋', label: 'Missions', hint: 'Dossiers et affectations' },
  { panel: 'panelSavoirs', icon: '📚', label: 'Savoirs', hint: 'La bibliothèque' },
  { panel: 'panelShop', icon: '🛍️', label: 'Boutique', hint: 'Équiper ton bureau' },
  { panel: 'panelTenders', icon: '📑', label: 'Appels d’offres', hint: 'Marchés du continent' },
  { panel: 'panelAfrique', icon: '🌍', label: 'Mode Afrique', hint: 'Villes et enjeux' },
  { panel: 'panelProfile', icon: '🪪', label: 'Profil', hint: 'Ta fiche et ton niveau' },
  { panel: 'panelRank', icon: '🏆', label: 'Classement', hint: 'Les carrières de la tour' },
  { panel: 'panelOnline', icon: '👥', label: 'Joueurs', hint: 'Qui est dans la tour' },
  { panel: 'panelDecor', icon: '🪑', label: 'Décor', hint: 'Ton bureau' },
];

const CSS = `
#twMenu{position:fixed;inset:0;z-index:16;display:none;align-items:center;justify-content:center;background:rgba(10,6,20,.74);backdrop-filter:blur(4px);padding:16px}
#twMenu.on{display:flex}
#twMenu .box{width:min(680px,96vw);max-height:86vh;overflow:auto;background:linear-gradient(180deg,#241735,#150d24);border:2px solid #4a3a6e;border-radius:18px;box-shadow:0 24px 60px #000c}
#twMenu .hd{display:flex;align-items:center;gap:10px;padding:13px 15px;border-bottom:2px solid #3a2b58}
#twMenu .hd b{flex:1;font-family:'Barlow Condensed',system-ui,sans-serif;font-size:19px;letter-spacing:1.5px;text-transform:uppercase;color:#ffd84a}
#twMenu .hd button{border:0;background:#3a2b58;color:#fff;border-radius:9px;width:32px;height:32px;cursor:pointer;font-size:15px}
#twMenu .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;padding:14px}
#twMenu .item{display:flex;flex-direction:column;gap:2px;align-items:flex-start;padding:12px;border-radius:12px;border:2px solid #4a3a6e;background:#1e1430;color:#f4ecff;cursor:pointer;text-align:left;transition:transform .12s ease,border-color .12s ease}
#twMenu .item:hover{border-color:#ff4fa3;transform:translateY(-2px)}
#twMenu .item .i{font-size:19px}
#twMenu .item b{font-family:'Barlow Condensed',system-ui,sans-serif;font-size:16px;letter-spacing:.8px;text-transform:uppercase;color:#ffe0a8}
#twMenu .item small{font-size:11.5px;color:#b9aed4;line-height:1.25}
#twMenu .ft{padding:0 15px 14px;font-size:11.5px;color:#8f85aa}
`;

export function createMenu() {
  if (!document.getElementById('twMenuStyles')) {
    const style = document.createElement('style');
    style.id = 'twMenuStyles';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  const el = document.createElement('div');
  el.id = 'twMenu';
  el.innerHTML = `<div class="box">
    <div class="hd"><b>Menu de la tour</b><button id="twMenuX" aria-label="Fermer">✕</button></div>
    <div class="grid">${ITEMS.map(
      (it) => `<button class="item" data-p="${it.panel}"><span class="i">${it.icon}</span><b>${it.label}</b><small>${it.hint}</small></button>`
    ).join('')}</div>
    <div class="ft">Toute la carrière se joue dans la tour : monte par l’ascenseur, parle aux joueurs de ton étage, ouvre tes dossiers ici.</div>
  </div>`;
  document.getElementById('twRoot').appendChild(el);

  const close = () => el.classList.remove('on');
  el.addEventListener('click', (e) => {
    if (e.target === el) {
      close();
      return;
    }
    const btn = e.target.closest('button[data-p]');
    if (!btn) return;
    close();
    if (!openPanel(btn.dataset.p)) toast('Ce panneau n’est pas disponible pour l’instant');
  });
  el.querySelector('#twMenuX').onclick = close;

  return {
    open: () => el.classList.add('on'),
    close,
    dispose() {
      el.remove();
    },
  };
}