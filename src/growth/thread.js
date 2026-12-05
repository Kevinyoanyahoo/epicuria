import { S, career, promoPending, level } from '../career/state.js';
import { t } from './store.js';
import { installStyles } from './ui.js';

// Fil rouge : un bandeau discret indique toujours la prochaine action utile,
// et une flèche dorée la désigne dans la tour 3D (window.__epArrow).
const CSS = `
#epThread{position:fixed;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top));z-index:15;display:none;align-items:center;gap:8px;
  padding:8px 14px;border-radius:999px;border:1px solid rgba(233,195,122,.42);background:linear-gradient(180deg,rgba(41,31,58,.95),rgba(20,14,31,.95));
  color:#f4efe4;font-family:var(--ep-font,'Outfit',sans-serif);font-size:12.5px;font-weight:600;backdrop-filter:blur(8px);cursor:pointer;
  box-shadow:0 12px 30px rgba(0,0,0,.45);max-width:92vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#epThread.on{display:flex}
#epThread b{color:#f9e6ba;font-weight:800;overflow:hidden;text-overflow:ellipsis}
#epThread em{font-style:normal;color:#e9c37a;font-size:15px;line-height:1}
@media (max-width:760px){#epThread{font-size:12px;padding:7px 12px;max-width:88vw}}
`;

let el = null;
let lastLabel = '';

function openPanel(id) {
  if (typeof window.openPanel === 'function') window.openPanel(id);
}

function blocked() {
  // Jamais de bandeau par-dessus l'écran de création de personnage.
  const create = document.getElementById('sCreate');
  if (create && create.classList.contains('on')) return true;
  const sh = document.getElementById('sheet');
  const dlg = document.getElementById('dialog');
  const tuto = document.getElementById('twStageTuto');
  if (sh && sh.style.display === 'flex') return true;
  if (dlg && dlg.style.display && dlg.style.display !== 'none') return true;
  if (tuto && tuto.classList.contains('on')) return true;
  return false;
}

function next() {
  const s = S();
  if (!s || !s.name) return null;
  const c = career();
  if (!s.city) {
    return { label: t('Choisis ta ville et ta filière', 'Choose your city and track'), act: () => window.EPCareer && window.EPCareer.onboarding(), arrow: null };
  }
  if (!c || !c.employer) {
    return {
      label: t('Passe ton entretien', 'Take your interview'),
      act: () => window.EPCareer && window.EPCareer.district(),
      arrow: { x: 0, z: 4.2 },
    };
  }
  if (level() < 3) {
    return { label: t('Termine ta 1re mission', 'Finish your first mission'), act: () => openPanel('panelMissions'), arrow: { x: -6.5, z: -6.6 } };
  }
  if (promoPending()) {
    return { label: t('Passe ton évaluation', 'Take your review'), act: () => window.EPCareer && window.EPCareer.career(), arrow: null };
  }
  return { label: t('Formations et savoirs', 'Training and knowledge'), act: () => openPanel('panelSavoirs'), arrow: null };
}

function tick() {
  if (!el) return;
  const n = next();
  const show = !!n && !blocked();
  el.classList.toggle('on', show);
  if (!n) {
    window.__epArrow = null;
    return;
  }
  if (n.label !== lastLabel) {
    lastLabel = n.label;
    el.innerHTML = `<em>➜</em><b>${n.label}</b>`;
  }
  el.onclick = n.act;
  window.__epArrow = n.arrow ? () => n.arrow : null;
}

export function installThread() {
  if (window.__epThreadInstalled) return;
  window.__epThreadInstalled = true;
  installStyles('epThreadStyles', CSS);
  el = document.createElement('button');
  el.id = 'epThread';
  el.type = 'button';
  document.body.appendChild(el);
  setInterval(tick, 3000);
  setTimeout(tick, 1500);
}