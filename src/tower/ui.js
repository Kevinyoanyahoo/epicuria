const CSS = `
#twRoot{position:fixed;inset:0;z-index:15;background:#140c22;overflow:hidden;font-family:'Barlow',system-ui,sans-serif;color:#f4ecff}
#twCanvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;filter:saturate(1.08) contrast(1.05)}
#twVignette{position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 45%,rgba(12,4,22,.42) 100%)}
#twHud{position:absolute;inset:0;pointer-events:none;z-index:2}
#twStats{position:absolute;left:10px;top:10px;display:flex;align-items:center;gap:7px;flex-wrap:wrap;max-width:min(62vw,420px)}
#twStats b{font-family:'Barlow Condensed',system-ui,sans-serif;font-size:15px;letter-spacing:1.1px;text-transform:uppercase;background:linear-gradient(#ffd84a,#ff9a1f);color:#1b0d2a;padding:5px 10px;border-radius:9px;border:2px solid #1b0d2a}
#twStats span{font-size:12.5px;font-weight:700;background:rgba(20,10,34,.68);border:1px solid rgba(255,255,255,.16);padding:5px 9px;border-radius:9px;color:#8ff0ff}
#twBtns{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:6px;align-items:flex-end}
#twBtns button{pointer-events:auto;display:flex;align-items:center;gap:6px;border:2px solid rgba(255,255,255,.18);background:rgba(20,10,34,.72);color:#f4ecff;border-radius:11px;padding:8px 11px;font-family:'Barlow Condensed',system-ui,sans-serif;font-size:13.5px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;cursor:pointer;backdrop-filter:blur(6px);min-height:38px}
#twBtns button:active{transform:translateY(1px)}
#twBtns button.on{background:linear-gradient(#ff4fa3,#b3247a);border-color:#1b0d2a;color:#fff}
#twHint{position:absolute;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);pointer-events:auto;display:none;border:2px solid #35e0ff;background:rgba(16,8,30,.9);color:#f4ecff;border-radius:14px;padding:10px 16px;font-size:14.5px;font-weight:700;box-shadow:0 10px 24px #000a;cursor:pointer;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}
#twHint small{display:block;font-size:11.5px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#35e0ff;margin-top:2px}
#twChat{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(560px,94vw);pointer-events:auto}
#twChat #chatbar{display:flex;padding:6px 8px;background:rgba(18,10,32,.78);border:2px solid rgba(255,255,255,.14);border-radius:14px;backdrop-filter:blur(8px)}
#twChat #chatbar input{flex:1;min-width:0;background:#1b1030;color:#fff;border:2px solid #3a2b58;border-radius:10px;padding:9px 11px;font-size:15px}
#twDoors{position:absolute;inset:0;display:flex;pointer-events:none;z-index:3}
#twDoors i{flex:1;background:linear-gradient(180deg,#2a1a3f,#120a1e 55%,#2a1a3f);box-shadow:inset 0 0 80px #000;transform:translateX(-101%);transition:transform .42s cubic-bezier(.4,0,.2,1)}
#twDoors i:last-child{transform:translateX(101%)}
#twDoors.closed i{transform:none}
#twJoy{position:fixed;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;border:2px solid rgba(255,255,255,.3);background:rgba(20,10,34,.35);display:none;z-index:18;pointer-events:none}
#twJoyKnob{position:absolute;left:50%;top:50%;width:44px;height:44px;border-radius:50%;background:rgba(255,79,163,.85);transform:translate(-50%,-50%)}
#twLift{position:fixed;inset:0;z-index:17;display:none;align-items:center;justify-content:center;background:rgba(8,4,16,.72);padding:14px;backdrop-filter:blur(3px)}
#twLift.on{display:flex}
.liftbox{width:min(560px,96vw);max-height:88vh;display:flex;flex-direction:column;background:linear-gradient(180deg,#241735,#150d24);border:2px solid #4a3a6e;border-radius:18px;overflow:hidden;box-shadow:0 24px 60px #000c}
.lifthd{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:2px solid #3a2b58}
.lifthd b{flex:1;font-family:'Barlow Condensed',system-ui,sans-serif;font-size:18px;letter-spacing:1.4px;text-transform:uppercase;color:#ffd84a}
.lifthd em{font-style:normal;font-size:12px;color:#8ff0ff;font-weight:700}
.lifthd button{border:0;background:#3a2b58;color:#fff;border-radius:9px;width:30px;height:30px;cursor:pointer;font-size:14px}
.liftbody{overflow-y:auto;padding:10px 12px 16px}
.liftbody .tier{margin-bottom:12px}
.liftbody .th{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin-bottom:6px}
.liftbody .th span{font-family:'Barlow Condensed',system-ui,sans-serif;font-size:13.5px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#ff4fa3}
.liftbody .th em{font-style:normal;font-size:11px;color:#a99ec4}
.liftbody .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.liftbody .lift{display:flex;flex-direction:column;gap:1px;align-items:flex-start;padding:8px 9px;border-radius:11px;border:2px solid #4a3a6e;background:#1e1430;color:#f4ecff;cursor:pointer;text-align:left;min-height:52px}
.liftbody .lift b{font-family:'Barlow Condensed',system-ui,sans-serif;font-size:16px;line-height:1;color:#ffd84a}
.liftbody .lift small{font-size:10.5px;color:#b9aed4;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.liftbody .lift.here{border-color:#35e0ff;background:#10303a}
.liftbody .lift.lock{opacity:.5;filter:grayscale(.6);cursor:not-allowed}
.liftbody .lift.lock small{color:#ff9a9a}
.liftbody .lift.shake{animation:twShake .35s}
@keyframes twShake{0%,100%{transform:none}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
#twLoading{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-family:'Barlow Condensed',system-ui,sans-serif;font-size:16px;letter-spacing:1.6px;text-transform:uppercase;color:#ffd84a}
@media (min-width:900px){
  .liftbox{width:min(780px,92vw)}
  .liftbody .grid{grid-template-columns:repeat(6,1fr)}
  .liftbody .lift{min-height:56px}
  #twChat{width:min(680px,74vw)}
  #twStats b{font-size:17px}
  #twStats span{font-size:13px}
  #twHint{font-size:16px;padding:12px 20px}
}
@media (max-width:520px){
  #twBtns button span{display:none}
  #twBtns button{padding:8px 10px;font-size:15px}
  #twStats b{font-size:13px;padding:4px 8px}
  #twStats span{font-size:11px;padding:4px 7px}
}
`;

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
      <div id="twStats"><b id="twFloor">Hall d’accueil</b><span id="twLv">niv. 1</span><span id="twCr">0 crédits</span></div>
      <div id="twBtns">
        <button id="twMenuBtn" title="Menu">☰<span>Menu</span></button>
        <button id="twLiftBtn" title="Ascenseur">🛗<span>Ascenseur</span></button>
        <button id="twTopBtn" title="Vue du dessus">🗺<span>Dessus</span></button>
        <button id="twFullBtn" title="Plein écran">⛶</button>
        <button id="twExitBtn" title="Quitter la tour">↩<span>Quitter</span></button>
      </div>
      <div id="twHint"></div>
      <div id="twChat"></div>
      <div id="twLoading">Chargement de la tour…</div>
    </div>
    <div id="twVignette"></div>
    <div id="twDoors"><i></i><i></i></div>`;
  document.body.appendChild(root);

  const q = (s) => root.querySelector(s);
  const hint = q('#twHint');
  hint.onclick = () => handlers.onInteract && handlers.onInteract();
  q('#twMenuBtn').onclick = () => handlers.onMenu && handlers.onMenu();
  q('#twLiftBtn').onclick = () => handlers.onElevator && handlers.onElevator();
  q('#twTopBtn').onclick = () => handlers.onTop && handlers.onTop();
  q('#twFullBtn').onclick = () => handlers.onFull && handlers.onFull();
  q('#twExitBtn').onclick = () => handlers.onExit && handlers.onExit();

  return {
    root,
    canvas: q('#twCanvas'),
    chatHost: q('#twChat'),
    setStats({ floor, lv, cr, room }) {
      q('#twFloor').textContent = `${floor.id === 0 ? 'RDC' : 'Étage ' + floor.short} · ${floor.label}`;
      q('#twLv').textContent = `niv. ${lv}`;
      q('#twCr').textContent = `${cr} crédits`;
      if (room) q('#twFloor').title = room;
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