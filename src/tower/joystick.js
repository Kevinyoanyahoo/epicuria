// Une seule base tactile, partagée entre la tour, le quartier et les missions.
let element;
const owners = [];
const SIZE = 112;
const KEY = 'epikuria.joystick';
// Position choisie par le joueur : la base ne se replace plus toute seule.
let custom = false;

function sync() {
  if (element) element.classList.toggle('on', owners.some((o) => o.enabled));
}

function loadPos() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (p && typeof p.x === 'number' && typeof p.y === 'number') return p;
  } catch (e) {}
  return null;
}

function savePos(p) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch (e) {}
}

function place(p) {
  if (!element) return;
  const m = 6;
  const x = Math.max(m, Math.min(window.innerWidth - SIZE - m, Math.round(p.x)));
  const y = Math.max(m, Math.min(window.innerHeight - SIZE - m, Math.round(p.y)));
  element.style.left = x + 'px';
  element.style.top = y + 'px';
  element.style.right = 'auto';
  element.style.bottom = 'auto';
}

// Le panneau de dialogue occupe le bas de l'écran : la base remonte juste
// au-dessus, pour ne jamais recouvrir le portrait ni le texte. Dès que le
// joueur a placé la base lui-même, on ne la déplace plus.
function lift() {
  if (!element || custom) return;
  const d = document.getElementById('dialog');
  let px = 0;
  if (d && d.style.display !== 'none' && d.offsetParent) {
    const r = d.getBoundingClientRect();
    // On remonte au-dessus du panneau, sans jamais sortir de l'écran.
    if (r.height > 0 && r.top > 0) px = Math.min(Math.round(window.innerHeight - 150), Math.max(0, Math.round(window.innerHeight - r.top + 10)));
  }
  element.style.bottom = px ? `calc(${px}px + env(safe-area-inset-bottom))` : '';
}

function watch() {
  lift();
  if (!window.MutationObserver) return;
  ['dialog', 'panel'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) new MutationObserver(lift).observe(el, { attributes: true, attributeFilter: ['style', 'class'] });
  });
}

// La poignée se saisit pour poser la base ailleurs sur l'écran.
function grip(element) {
  const handle = element.querySelector('.epGrip');
  if (!handle) return;
  handle.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const r = element.getBoundingClientRect();
    const dx = event.clientX - r.left;
    const dy = event.clientY - r.top;
    custom = true;
    element.classList.add('drag');
    try {
      handle.setPointerCapture(event.pointerId);
    } catch (e) {}
    const onMove = (ev) => place({ x: ev.clientX - dx, y: ev.clientY - dy });
    const onUp = () => {
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
      element.classList.remove('drag');
      const box = element.getBoundingClientRect();
      savePos({ x: box.left, y: box.top });
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  });
}

export default function createJoystick(onDown) {
  if (!element) {
    const style = document.createElement('style');
    style.textContent = `#epJoystick{position:fixed;left:max(16px,env(safe-area-inset-left));bottom:calc(116px + env(safe-area-inset-bottom));width:${SIZE}px;height:${SIZE}px;z-index:30;border-radius:50%;background:var(--ep-surface);border:1px solid var(--ep-line);display:none;touch-action:none;user-select:none;transition:bottom .18s ease}#epJoystick i{position:absolute;left:50%;top:50%;width:48px;height:48px;border-radius:50%;background:var(--ep-gold);transform:translate(-50%,-50%);pointer-events:none}#epJoystick .epGrip{position:absolute;top:-7px;right:-7px;width:32px;height:32px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(24,18,34,.94);border:1px solid var(--ep-line);color:var(--ep-gold);cursor:grab;touch-action:none;z-index:2}#epJoystick .epGrip svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#epJoystick.drag{transition:none;box-shadow:0 0 0 2px rgba(233,195,122,.55)}#epJoystick.drag .epGrip{cursor:grabbing}@media(hover:none) and (pointer:coarse){#epJoystick.on{display:block}}#epJoystick.away{display:none!important}`;
    document.head.appendChild(style);
    element = document.createElement('div');
    element.id = 'epJoystick';
    element.setAttribute('aria-label', 'Déplacement');
    element.innerHTML =
      '<i></i><button class="epGrip" type="button" aria-label="Déplacer le joystick" title="Déplacer"><svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg></button>';
    element.addEventListener('pointerdown', (event) => {
      // La poignée ne déplace pas le personnage.
      if (event.target && event.target.closest && event.target.closest('.epGrip')) return;
      const owner = [...owners].reverse().find((o) => o.enabled);
      if (owner && event.pointerType === 'touch') owner.onDown(event);
    });
    document.body.appendChild(element);
    const saved = loadPos();
    if (saved) {
      custom = true;
      place(saved);
    }
    grip(element);
    window.addEventListener('resize', () => {
      const p = loadPos();
      if (p) place(p);
    });
    watch();
  }
  const owner = { enabled: false, onDown };
  owners.push(owner);
  return {
    element,
    setEnabled(enabled) { owner.enabled = enabled; sync(); if (enabled) lift(); },
    move(x, y) { element.firstChild.style.transform = `translate(calc(-50% + ${x}px),calc(-50% + ${y}px))`; },
    dispose() { owners.splice(owners.indexOf(owner), 1); sync(); },
  };
}