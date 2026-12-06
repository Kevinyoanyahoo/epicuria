// Une seule base tactile, partagée entre la tour, le quartier et les missions.
let element;
const owners = [];
function sync() {
  if (element) element.classList.toggle('on', owners.some((o) => o.enabled));
}
// Le panneau de dialogue occupe le bas de l'écran : la base remonte juste
// au-dessus, pour ne jamais recouvrir le portrait ni le texte.
function lift() {
  if (!element) return;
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
export default function createJoystick(onDown) {
  if (!element) {
    const style = document.createElement('style');
    style.textContent = `#epJoystick{position:fixed;left:max(16px,env(safe-area-inset-left));bottom:calc(116px + env(safe-area-inset-bottom));width:112px;height:112px;z-index:30;border-radius:50%;background:var(--ep-surface);border:1px solid var(--ep-line);display:none;touch-action:none;user-select:none;transition:bottom .18s ease}#epJoystick i{position:absolute;left:50%;top:50%;width:48px;height:48px;border-radius:50%;background:var(--ep-gold);transform:translate(-50%,-50%);pointer-events:none}@media(hover:none) and (pointer:coarse){#epJoystick.on{display:block}}#epJoystick.away{display:none!important}`;
    document.head.appendChild(style);
    element = document.createElement('div');
    element.id = 'epJoystick';
    element.setAttribute('aria-label', 'Déplacement');
    element.innerHTML = '<i></i>';
    element.addEventListener('pointerdown', (event) => {
      const owner = [...owners].reverse().find((o) => o.enabled);
      if (owner && event.pointerType === 'touch') owner.onDown(event);
    });
    document.body.appendChild(element);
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