import { reputation } from '@/career/reputation.js';

const CSS = `
#twRoot{position:fixed;inset:0;z-index:15;background:#171122;overflow:hidden;font-family:var(--ep-font,'Outfit',sans-serif);color:#f4efe4}
#twCanvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#twVignette{position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) 52%,rgba(14,8,22,.38) 100%)}
#twHud{position:absolute;inset:0;pointer-events:none;z-index:2}
#twTopLeft{position:absolute;left:12px;top:12px;max-width:min(58vw,420px);padding:9px 14px;border-radius:14px;background:rgba(20,15,31,.72);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 10px 26px rgba(0,0,0,.35)}
#twTopLeft b{display:block;font-size:14px;font-weight:700;letter-spacing:.02em;color:#f9e6ba;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#twTopLeft small{display:block;font-size:11px;color:#a89ab8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#twTopRight{position:absolute;right:12px;top:12px;display:flex;align-items:center;gap:10px;padding:9px 13px;border-radius:14px;background:rgba(20,15,31,.72);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 10px 26px rgba(0,0,0,.35)}
#twTopRight .lv{font-size:13px;font-weight:700;color:#f9e6ba;white-space:nowrap}
#twTopRight .bar{width:74px;height:5px;border-radius:999px;background:rgba(255,255,255,.16);overflow:hidden}
#twTopRight .bar i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#b78d43,#f9e6ba);transition:width .4s ease}
#twTopRight .cr{font-size:12.5px;font-weight:600;color:#e7dcc6;white-space:nowrap}
#twBtns{position:absolute;right:12px;top:70px;display:flex;flex-direction:column;gap:7px;align-items:flex-end}
#twBtns button{pointer-events:auto;display:flex;align-items:center;gap:7px;border:1px solid rgba(255,255,255,.12);background:rgba(20,15,31,.74);color:#f4efe4;border-radius:13px;padding:9px 12px;font-family:inherit;font-size:12.5px;font-weight:600;letter-spacing:.02em;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);min-height:40px;transition:background .15s,border-color .15s,transform .1s}
#twBtns button:hover{background:rgba(233,195,122,.16);border-color:rgba(233,195,122,.45)}
#twBtns button:active{transform:translateY(1px)}
#twBtns button.on{background:linear-gradient(180deg,#f9e6ba,#e9c37a);border-color:transparent;color:#1b1226}
#twBtns button svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#twHint{position:absolute;left:50%;bottom:calc(104px + env(safe-area-inset-bottom));transform:translateX(-50%);pointer-events:auto;display:none;border:1px solid rgba(233,195,122,.5);background:rgba(20,15,31,.9);color:#f4efe4;border-radius:14px;padding:10px 16px;font-size:14px;font-weight:600;box-shadow:0 14px 30px rgba(0,0,0,.45);cursor:pointer;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;backdrop-filter:blur(8px)}
#twHint small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#e9c37a;margin-top:3px}
#twBottom{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(580px,94vw);pointer-events:auto;display:flex;flex-direction:column;gap:6px}
#twEmotes{display:flex;gap:6px;justify-content:flex-end}
#twEmotes button{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.12);background:rgba(20,15,31,.72);font-size:17px;line-height:1;cursor:pointer;backdrop-filter:blur(8px);transition:transform .12s,background .15s}
#twEmotes button:hover{background:rgba(233,195,122,.2);transform:translateY(-2px)}
#twChat #chatbar{display:flex;gap:6px;padding:6px;background:rgba(20,15,31,.82);border:1px solid rgba(255,255,255,.12);border-radius:15px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#twChat #chatbar input{flex:1;min-width:0;background:rgba(0,0,0,.32);color:#f4efe4;border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:10px 12px;font-family:inherit;font-size:14px}
#twChat #chatbar input::placeholder{color:#8b7fa0}
#twChat #chatbar button{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.07);color:#f4efe4;border-radius:10px;padding:0 12px;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer}
#twChat #chatbar #cbSend{background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;border-color:transparent}
#twDoors{position:absolute;inset:0;display:flex;pointer-events:none;z-index:3}
#twDoors i{flex:1;background:linear-gradient(180deg,#241a35,#120c1c 55%,#241a35);box-shadow:inset 0 0 80px #000;transform:translateX(-101%);transition:transform .42s cubic-bezier(.4,0,.2,1)}
#twDoors i:last-child{transform:translateX(101%)}
#twDoors.closed i{transform:none}
#twLift{position:fixed;inset:0;z-index:17;display:none;align-items:center;justify-content:center;background:rgba(8,5,15,.6);padding:16px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-family:var(--ep-font,'Outfit',sans-serif)}
#twLift.on{display:flex}
.liftbox{width:min(600px,96vw);max-height:88vh;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(31,24,45,.97),rgba(17,12,27,.99));border:1px solid rgba(233,195,122,.22);border-radius:20px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6);animation:twFade2 .2s ease}
@keyframes twFade2{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.lifthd{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08)}
.lifthd b{flex:1;font-size:16px;letter-spacing:.06em;text-transform:uppercase;color:#e9c37a;font-weight:700}
.lifthd em{font-style:normal;font-size:12px;color:#a89ab8;font-weight:600}
.lifthd button{border:1px solid rgba(233,195,122,.28);background:rgba(255,255,255,.06);color:#f4efe4;border-radius:11px;width:36px;height:36px;cursor:pointer;font-size:15px}
.liftbody{overflow-y:auto;padding:12px 14px 20px}
.liftbody .tier{margin-bottom:14px}
.liftbody .th{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin-bottom:7px}
.liftbody .th span{font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#e9c37a}
.liftbody .th em{font-style:normal;font-size:11px;color:#8b7fa0}
.liftbody .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
.liftbody .lift{display:flex;flex-direction:column;gap:2px;align-items:flex-start;padding:9px 10px;border-radius:12px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.045);color:#f4efe4;cursor:pointer;text-align:left;min-height:56px;font-family:inherit;transition:background .15s,border-color .15s}
.liftbody .lift:hover{background:rgba(233,195,122,.14);border-color:rgba(233,195,122,.45)}
.liftbody .lift b{font-size:15px;line-height:1;color:#f9e6ba;font-weight:700}
.liftbody .lift small{font-size:10.5px;color:#a89ab8;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.liftbody .lift.here{border-color:rgba(233,195,122,.75);background:rgba(233,195,122,.16)}
.liftbody .lift.lock{opacity:.55;cursor:not-allowed}
.liftbody .lift.lock small{color:#e0a0a0}
.liftbody .lift.shake{animation:twShake .35s}
@keyframes twShake{0%,100%{transform:none}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
@media (min-width:900px){
  .liftbox{width:min(820px,92vw)}
  .liftbody .grid{grid-template-columns:repeat(6,1fr)}
  #twBottom{width:min(680px,72vw)}
  #twTopLeft b{font-size:15px}
}
@media (max-width:560px){
  #twBtns button span{display:none}
  #twBtns button{padding:9px 11px}
  #twBtns{top:64px}
  #twTopLeft{max-width:46vw;padding:8px 11px}
  #twTopLeft b{font-size:12.5px}
  #twTopLeft small{font-size:10px}
  #twTopRight{padding:8px 10px;gap:7px}
  #twTopRight .bar{width:52px}
  #twTopRight .cr{font-size:11px}
  /* L'indication se place à droite du joystick, jamais dessous. */
  #twHint{left:auto;right:10px;bottom:calc(120px + env(safe-area-inset-bottom));transform:none;
    max-width:calc(100vw - 160px);white-space:normal;text-align:center;font-size:13px;padding:9px 12px}
}
`;

const ICONS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  mission: '<path d="M9 4h6v3H9z"/><path d="M6 6h12v14H6z"/><path d="M9 12.5l2 2 4-4"/>',
  lift: '<path d="M6 3h12v18H6z"/><path d="M12 3v18"/><path d="M9 8l1.5-2L12 8M15 16l-1.5 2L12 16"/>',
  top: '<path d="M4 6h16v12H4z"/><path d="M8 10h8M8 14h5"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  exit: '<path d="M10 4H6v16h4"/><path d="M14 8l4 4-4 4"/><path d="M18 12H9"/>',
  city: '<path d="M4 20V10l4-3 4 3v10"/><path d="M12 20v-6h8v6"/><path d="M2 20h20"/>',
};

export function createHud(handlers) {
  if (!document.getElementById('twStyles')) {
    const style = document.createElement('style');
    style.id = 'twStyles';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  const root = document.createElement('div');
  root.id = 'twRoot';
  root.innerHTML = `
    <canvas id="twCanvas"></canvas>
    <div id="twHud">
      <div id="twTopLeft"><b id="twFloor">Hall d’accueil</b><small id="twRoom"></small><small id="twReputation"></small></div>
      <div id="twTopRight">
        <span class="lv" id="twLv">Niv. 1</span>
        <span class="bar"><i id="twXp"></i></span>
        <span class="cr" id="twCr">0 crédits</span>
      </div>
      <div id="twBtns">
        <button id="twMissionBtn" title="Mission de l’étage"><svg viewBox="0 0 24 24">${ICONS.mission}</svg><span>Mission</span></button>
        <button id="twMenuBtn" title="Menu"><svg viewBox="0 0 24 24">${ICONS.menu}</svg><span>Menu</span></button>
        <button id="twLiftBtn" title="Ascenseur"><svg viewBox="0 0 24 24">${ICONS.lift}</svg><span>Ascenseur</span></button>
        <button id="twCityBtn" title="Ma ville"><svg viewBox="0 0 24 24">${ICONS.city}</svg><span>Ma ville</span></button>
        <button id="twTopBtn" title="Vue du dessus"><svg viewBox="0 0 24 24">${ICONS.top}</svg><span>Dessus</span></button>
        <button id="twFullBtn" title="Plein écran"><svg viewBox="0 0 24 24">${ICONS.full}</svg></button>
        <button id="twExitBtn" title="Retour à l’accueil"><svg viewBox="0 0 24 24">${ICONS.exit}</svg></button>
      </div>
      <div id="twHint"></div>
      <div id="twBottom">
        <div id="twEmotes">
          <button data-emote="Bonjour !" title="Saluer">👋</button>
          <button data-emote="Bien joué !" title="Encourager">👍</button>
          <button data-emote="Merci !" title="Remercier">🙏</button>
        </div>
        <div id="twChat"></div>
      </div>
    </div>
    <div id="twVignette"></div>
    <div id="twDoors"><i></i><i></i></div>`;
  document.body.appendChild(root);

  const q = (s) => root.querySelector(s);
  const hint = q('#twHint');
  hint.onclick = () => handlers.onInteract && handlers.onInteract();
  q('#twMissionBtn').onclick = () => handlers.onMission && handlers.onMission();
  q('#twMenuBtn').onclick = () => handlers.onMenu && handlers.onMenu();
  q('#twLiftBtn').onclick = () => handlers.onElevator && handlers.onElevator();
  const cityBtn = q('#twCityBtn');
  if (cityBtn) cityBtn.onclick = () => handlers.onCity && handlers.onCity();
  q('#twTopBtn').onclick = () => handlers.onTop && handlers.onTop();
  q('#twFullBtn').onclick = () => handlers.onFull && handlers.onFull();
  q('#twExitBtn').onclick = () => handlers.onExit && handlers.onExit();
  root.querySelectorAll('#twEmotes button').forEach((b) => {
    b.onclick = () => handlers.onEmote && handlers.onEmote(b.dataset.emote);
  });

  return {
    root,
    canvas: q('#twCanvas'),
    chatHost: q('#twChat'),
    setStats({ floor, lv, cr, room, xpPct }) {
      q('#twFloor').textContent = `${floor.id === 0 ? 'RDC' : 'Étage ' + floor.short} · ${floor.label}`;
      q('#twRoom').textContent = room ? room.replace(/-/g, ' · ') : '';
      q('#twReputation').textContent = `Réputation : ${reputation().points.toLocaleString('fr-FR')} points`;
      q('#twLv').textContent = `Niv. ${lv}`;
      q('#twCr').textContent = `${cr.toLocaleString('fr-FR')} crédits`;
      if (typeof xpPct === 'number') q('#twXp').style.width = `${Math.round(xpPct * 100)}%`;
    },
    setHint(label, touch) {
      if (!label) {
        hint.style.display = 'none';
        return;
      }
      hint.innerHTML = `${label}<small>${touch ? 'Touche pour ouvrir' : 'Appuie sur E'}</small>`;
      hint.style.display = 'block';
    },
    setTop(on) {
      q('#twTopBtn').classList.toggle('on', !!on);
    },
    closeDoors() {
      q('#twDoors').classList.add('closed');
    },
    openDoors() {
      q('#twDoors').classList.remove('closed');
    },
    hideLoading() {
      const l = q('#twLoading');
      if (l) l.remove();
    },
    dispose() {
      root.remove();
    },
  };
}