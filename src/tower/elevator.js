import { TIERS, floorById, floorUnlocked, BOSS_LEVEL } from './config.js';
import { click } from './sound.js';

// Panneau de l'ascenseur : RDC, étages 1 à 20, Toit, groupés en paliers.
export function createElevator({ onGo }) {
  const el = document.createElement('div');
  el.id = 'twLift';
  el.innerHTML = '<div class="liftbox"><div class="lifthd"><b>Ascenseur</b><em id="twLiftLv"></em><button id="twLiftX" aria-label="Fermer">✕</button></div><div class="liftbody" id="twLiftBody"></div></div>';
  document.getElementById('twRoot').appendChild(el);

  const body = el.querySelector('#twLiftBody');
  const lvLabel = el.querySelector('#twLiftLv');

  function button(floor, lv, current) {
    const unlocked = floorUnlocked(floor, lv);
    const here = floor.id === current;
    const hint = unlocked ? (here ? 'ici' : floor.label) : floor.boss ? `Boss niv. ${BOSS_LEVEL}` : `niv. ${floor.req}`;
    return `<button class="lift${unlocked ? '' : ' lock'}${here ? ' here' : ''}" data-f="${floor.id}" ${unlocked ? '' : 'aria-disabled="true"'}>
      <b>${floor.short}</b><small>${hint}</small></button>`;
  }

  function render(current, lv) {
    lvLabel.textContent = `niveau ${lv}`;
    const accueil = `<div class="tier"><div class="th"><span>Accueil</span><em>toujours ouvert</em></div>
      <div class="grid">${button(floorById(0), lv, current)}</div></div>`;
    const tiers = TIERS.map((t) => {
      const grid = t.floors.map((id) => button(floorById(id), lv, current)).join('');
      return `<div class="tier"><div class="th"><span>${t.label}</span><em>${t.range}</em></div><div class="grid">${grid}</div></div>`;
    }).join('');
    body.innerHTML = accueil + tiers;
  }

  body.addEventListener('click', (e) => {
    const btn = e.target.closest('button.lift');
    if (!btn) return;
    const id = Number(btn.dataset.f);
    const floor = floorById(id);
    if (!floorUnlocked(floor, window.__twLevel ? window.__twLevel() : 1)) {
      click();
      btn.classList.add('shake');
      setTimeout(() => btn.classList.remove('shake'), 400);
      return;
    }
    click();
    close();
    onGo(id);
  });
  el.querySelector('#twLiftX').onclick = close;

  function open(current, lv) {
    render(current, lv);
    el.classList.add('on');
  }
  function close() {
    el.classList.remove('on');
  }

  return {
    open,
    close,
    dispose() {
      el.remove();
    },
  };
}