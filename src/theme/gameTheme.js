// Thème unique d'EpikurIA : accueil, chargement, menu, HUD, panneaux et écrans de mission.
// Injecté une fois au démarrage ; ne touche à aucune logique de jeu.
const CSS = `
:root{
  --ep-font:'Outfit',system-ui,-apple-system,'Segoe UI',sans-serif;
  --ep-gold:#e9c37a; --ep-gold-hi:#f9e6ba; --ep-gold-deep:#b78d43;
  --ep-text:#f4efe4; --ep-mut:#a89ab8;
  --ep-surface:rgba(27,21,40,.84); --ep-surface-2:rgba(18,13,29,.94);
  --ep-line:rgba(233,195,122,.22); --ep-line-soft:rgba(255,255,255,.09);
  --ep-shadow:0 26px 70px rgba(0,0,0,.55);
}
/* L'ancien écran titre ne sert plus que de conteneur : le nouvel accueil le remplace. */
#sTitle{min-height:0;height:0;padding:0;margin:0;overflow:hidden;background:none;border:0}
#sTitle>*{display:none!important}

/* ---------- panneaux (openSheet) ---------- */
#sheet{position:fixed;inset:0;z-index:22;display:none;align-items:center;justify-content:center;background:rgba(8,5,15,.58);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);padding:22px}
#sheet .sh{
  width:min(780px,96vw);max-height:88vh;overflow:auto;
  background:linear-gradient(180deg,var(--ep-surface),var(--ep-surface-2));
  border:1px solid var(--ep-line);border-radius:20px;box-shadow:var(--ep-shadow);
  padding:18px 22px 24px;font-family:var(--ep-font);color:var(--ep-text);
  animation:epSheetIn .24s cubic-bezier(.2,.9,.3,1);scrollbar-width:thin
}
#sheet.ep-closing .sh{animation:epSheetOut .12s ease forwards}
#sheet.ep-closing{pointer-events:none}
@keyframes epSheetIn{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}
@keyframes epSheetOut{to{opacity:0;transform:translateY(8px) scale(.99)}}
.shh{position:sticky;top:-18px;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 -22px 14px;padding:14px 22px 12px;background:linear-gradient(180deg,rgba(27,21,40,.99),rgba(27,21,40,.86));border-bottom:1px solid var(--ep-line-soft);backdrop-filter:blur(8px)}
#shT{font-family:var(--ep-font);font-size:19px;font-weight:700;letter-spacing:.03em;color:var(--ep-gold);text-transform:uppercase}
#shX{width:40px;height:40px;flex:0 0 auto;border-radius:12px;border:1px solid var(--ep-line);background:rgba(255,255,255,.06);color:var(--ep-text);font-size:17px;line-height:1;cursor:pointer;transition:background .15s,border-color .15s}
#shX:hover{background:rgba(233,195,122,.16);border-color:rgba(233,195,122,.5)}
#shB{font-family:var(--ep-font);font-size:15px;line-height:1.55;color:var(--ep-text)}
#shB *{font-family:inherit}
#shB .h2,#shB h2,#shB h3{font-size:15px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ep-gold);margin:18px 0 8px}
#shB .card{background:rgba(255,255,255,.045);border:1px solid var(--ep-line-soft);border-radius:14px;box-shadow:none;padding:14px}
#shB .mut{color:var(--ep-mut);font-size:13.5px}
#shB .k{color:var(--ep-mut);font-size:12px;letter-spacing:.06em;text-transform:uppercase}
#shB .t{font-weight:600;color:var(--ep-text)}
#shB .info{border-left:3px solid var(--ep-gold);background:rgba(233,195,122,.09);border-radius:0 12px 12px 0;padding:10px 12px}
#shB .warn{border-left:3px solid #d9736b;background:rgba(217,115,107,.1);border-radius:0 12px 12px 0;padding:10px 12px}
#shB .bdg{display:inline-block;padding:3px 9px;border-radius:999px;background:rgba(233,195,122,.16);border:1px solid var(--ep-line);color:var(--ep-gold-hi);font-size:12px;font-weight:600}
#shB button{font-family:var(--ep-font);border-radius:12px;border:1px solid var(--ep-line);background:rgba(255,255,255,.05);color:var(--ep-text);cursor:pointer;transition:background .15s,border-color .15s,transform .1s}
#shB button:hover{background:rgba(255,255,255,.09);border-color:rgba(233,195,122,.5)}
#shB button:active{transform:translateY(1px)}
#shB .btn,#shB .go,#shB button.sec{background:linear-gradient(180deg,var(--ep-gold-hi),var(--ep-gold));border-color:rgba(0,0,0,.18);color:#1b1226;font-weight:700}
#shB .btn:hover,#shB .go:hover{background:linear-gradient(180deg,#fdf0d4,var(--ep-gold-hi))}
#shB .ghost{background:transparent;border-color:rgba(255,255,255,.2);color:var(--ep-text);font-weight:600}
#shB .seg,#shB .chips{display:flex;flex-wrap:wrap;gap:6px}
#shB .seg button,#shB .chips button{border-radius:999px;padding:7px 13px;font-size:13.5px}
#shB .seg button.on,#shB .chips button.on{background:linear-gradient(180deg,var(--ep-gold-hi),var(--ep-gold));color:#1b1226;border-color:transparent;font-weight:700}
#shB .sw{display:flex;flex-wrap:wrap;gap:7px}
#shB .sw button{width:28px;height:28px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.16)}
#shB .sw button.on{border-color:var(--ep-gold-hi);box-shadow:0 0 0 2px rgba(233,195,122,.35)}
#shB .xpb,#shB .bar,#shB .cbar{height:9px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden}
#shB .xpb i,#shB .fill,#shB .bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--ep-gold-deep),var(--ep-gold-hi))}
#shB .crB,#shB .lvB{color:var(--ep-gold);font-weight:700}
#shB .row,#shB .rw,#shB .btnrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
#shB .rk,#shB .who,#shB .mc{border-radius:12px}
#shB .rk{background:rgba(255,255,255,.04);border:1px solid var(--ep-line-soft);padding:8px 10px}
#shB .prof{display:flex;align-items:center;gap:12px}
#shB .lesson{background:rgba(255,255,255,.05);border:1px solid var(--ep-line-soft);border-radius:14px;padding:12px}
#shB input,#shB textarea,#shB select{font-family:var(--ep-font);background:rgba(0,0,0,.28);border:1px solid var(--ep-line-soft);border-radius:11px;color:var(--ep-text);padding:9px 11px}
#shB canvas{border-radius:12px}
#shB table{width:100%;border-collapse:collapse}
#shB .alt{color:var(--ep-mut)}

/* ---------- écrans de mission (même famille visuelle) ---------- */
/* Les scènes de mission passent au-dessus de la tour 3D, dans le même style. */
#sGame.on,#sCareer.on{position:fixed;inset:0;z-index:30;overflow-y:auto;background:#140f20;font-family:var(--ep-font);color:var(--ep-text)}
#sGame{font-family:var(--ep-font);color:var(--ep-text)}
#topbar{font-family:var(--ep-font)}
#topbar .pill{background:linear-gradient(180deg,var(--ep-gold-hi),var(--ep-gold));color:#1b1226;border:0;border-radius:999px;font-weight:700;letter-spacing:.04em}
#topbar .ico{background:rgba(20,15,31,.8);border:1px solid var(--ep-line);border-radius:12px;color:var(--ep-text)}
#dialog{background:linear-gradient(180deg,var(--ep-surface),var(--ep-surface-2));border:1px solid var(--ep-line);border-radius:18px;box-shadow:var(--ep-shadow);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:var(--ep-text);font-family:var(--ep-font)}
#dialog .nameplate{color:var(--ep-gold);font-family:var(--ep-font);font-weight:700}
#dialog #role{color:var(--ep-mut);font-size:12.5px}
#opts button{font-family:var(--ep-font);background:rgba(255,255,255,.05);border:1px solid var(--ep-line);border-radius:13px;color:var(--ep-text);font-size:14.5px;transition:background .15s,border-color .15s}
#opts button:hover{background:rgba(233,195,122,.14);border-color:rgba(233,195,122,.5)}
#timer{font-family:var(--ep-font);color:var(--ep-gold)}
#chatbar{background:rgba(20,15,31,.82);border:1px solid var(--ep-line-soft);border-radius:14px;backdrop-filter:blur(8px)}
#chatbar input{font-family:var(--ep-font);background:rgba(0,0,0,.3);border:1px solid var(--ep-line-soft);border-radius:10px;color:var(--ep-text)}
#chatbar button{font-family:var(--ep-font);border-radius:10px}
#panel .hintc{font-family:var(--ep-font);color:var(--ep-mut)}
#toasts div,#toasts span{font-family:var(--ep-font)}
.btn{font-family:var(--ep-font);border-radius:13px;font-weight:700}
.btn.ghost{background:transparent;border:1px solid var(--ep-line);color:var(--ep-text)}
#modal .box,#intro .box,#coachCard{font-family:var(--ep-font);background:linear-gradient(180deg,var(--ep-surface),var(--ep-surface-2));border:1px solid var(--ep-line);border-radius:18px;color:var(--ep-text);box-shadow:var(--ep-shadow)}
#coachCard .k{color:var(--ep-gold)}
#sCreate{font-family:var(--ep-font);color:var(--ep-text)}
#sCreate .h2{font-family:var(--ep-font);color:var(--ep-gold);letter-spacing:.06em;text-transform:uppercase;font-size:15px}
#sCreate .row label{color:var(--ep-mut);font-size:12.5px;letter-spacing:.04em;text-transform:uppercase}
#sCreate .seg button,#sCreate .chips button{border-radius:999px}
#sCreate .seg button.on,#sCreate .chips button.on{background:linear-gradient(180deg,var(--ep-gold-hi),var(--ep-gold));color:#1b1226;font-weight:700;border-color:transparent}
#sCreate .mut{color:var(--ep-mut)}
#sCreate .idcard{background:rgba(255,255,255,.05);border:1px solid var(--ep-line);border-radius:14px}

/* ---------- mobile ---------- */
@media (max-width:680px){
  #sheet{padding:0;align-items:flex-end}
  #sheet .sh{width:100%;max-width:100%;max-height:94vh;border-radius:22px 22px 0 0;border-bottom:0;padding:16px 16px calc(22px + env(safe-area-inset-bottom))}
  .shh{top:-16px;margin:0 -16px 12px;padding:14px 16px 12px}
  #shT{font-size:17px}
  #shX{width:44px;height:44px;font-size:19px}
}

/* ---------- scènes 3D : missions, comités, appels d'offres et bureaux ---------- */
/* La salle est rendue en 3D par la tour ; seuls les panneaux restent en DOM par-dessus. */
#sGame.stage3d{background:transparent;overflow:hidden;pointer-events:none}
#sGame.stage3d #stage{background:transparent;border:0;box-shadow:none;min-height:0;padding:0;pointer-events:none}
/* Le rendu isométrique 2D ne doit plus jamais apparaître : le jeu est en 3D. */
#sGame.on #stage>canvas{visibility:hidden}
#sGame.stage3d #stage>canvas{visibility:hidden}
#sGame.stage3d #topbar,#sGame.stage3d #hud,#sGame.stage3d #duelHud,#sGame.stage3d #panel{pointer-events:auto}
#sGame.stage3d #topbar{margin:10px 12px 6px}
#sGame.stage3d #hud{margin:0 12px 8px}
#sGame.stage3d #duelHud{margin:0 12px 8px}
#sGame.stage3d #panel{position:fixed;left:0;right:0;bottom:0;margin:0;padding:10px 12px calc(12px + env(safe-area-inset-bottom));z-index:60;min-height:0;background:linear-gradient(180deg,rgba(10,7,16,0),rgba(10,7,16,.5))}
#sGame.stage3d #panel #dialog{z-index:61;box-shadow:0 26px 70px rgba(0,0,0,.6)}
#sGame.stage3d #panel #controls{display:none!important}
#sGame.stage3d #dialog{max-width:min(760px,94vw);margin:0 auto}
#sGame.stage3d .hintc{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(4px + env(safe-area-inset-bottom));z-index:33;font-size:11px;opacity:.7;pointer-events:none;text-align:center;width:100%}
@media (max-width:680px){#sGame.stage3d #topbar{margin:8px 8px 4px}#sGame.stage3d #hud{margin:0 8px 6px}}

/* ---------- feuille de résultats ---------- */
#sEnd.on{position:fixed;inset:0;z-index:31;overflow-y:auto;background:radial-gradient(120% 90% at 50% 0%,#241a33,#0f0b18 72%);font-family:var(--ep-font);color:var(--ep-text);padding:18px 16px 40px}
#sEnd .h2{display:flex;font-size:14px;letter-spacing:.08em;text-transform:uppercase;color:var(--ep-gold);font-weight:700}
#sEnd .grade{font-size:62px;font-weight:800;text-align:center;line-height:1}
#sEnd .gtitle{text-align:center;font-size:18px;font-weight:700;color:var(--ep-gold-hi)}
#sEnd .bigstars{text-align:center;font-size:26px;color:var(--ep-gold)}
#sEnd .mut{color:var(--ep-mut);font-size:13.5px}
#sEnd .rew{display:flex;justify-content:center;gap:14px;margin:10px 0;font-weight:700;color:var(--ep-gold-hi)}
#sEnd .card{background:rgba(255,255,255,.045);border:1px solid var(--ep-line-soft);border-radius:16px;padding:14px;margin:10px 0}
#sEnd .card h3{font-size:12.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--ep-gold);margin-bottom:8px}
#sEnd .cbar{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13.5px}
#sEnd .bar{flex:1;height:8px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden}
#sEnd .bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--ep-gold-deep),var(--ep-gold-hi))}
#sEnd .btn{display:block;width:100%;margin-top:10px;border-radius:14px;border:1px solid rgba(0,0,0,.2);background:linear-gradient(180deg,var(--ep-gold-hi),var(--ep-gold));color:#1b1226;font-family:var(--ep-font);font-weight:700;font-size:15px;padding:13px 16px;cursor:pointer}
#sEnd .btn.ghost{background:transparent;border-color:rgba(255,255,255,.2);color:var(--ep-text)}
#sEnd .info{border-left:3px solid var(--ep-gold);background:rgba(233,195,122,.1);border-radius:0 12px 12px 0;padding:10px 12px;margin:8px 0}
#sEnd .lvlup{text-align:center;font-weight:800;color:var(--ep-gold);letter-spacing:.06em;margin:8px 0}
#sEnd .comp{display:flex;justify-content:space-between;font-size:13.5px;margin:4px 0}
#sEnd .atout{color:var(--ep-gold);font-size:11px;text-transform:uppercase;letter-spacing:.06em}
#sEnd .dec{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline;border-top:1px solid var(--ep-line-soft);padding-top:8px;margin-top:8px;font-size:13.5px}
#sEnd .badge{padding:2px 8px;border-radius:999px;background:rgba(233,195,122,.16);color:var(--ep-gold-hi);font-size:11.5px;font-weight:700}

/* ---------- finitions : verre dépoli, police unique, micro-animations ---------- */
#sGame,#sCareer,#sEnd,#sheet,#twMenu,#twHud,#twStageAct,#sCreate{font-family:var(--ep-font)!important}
#sGame *,#sCareer *,#sEnd *,#sheet *,#sCreate *{font-family:inherit!important}
#sGame.on,#sCareer.on,#sEnd.on{animation:epSceneIn .34s ease both}
@keyframes epSceneIn{from{opacity:0;transform:scale(.994)}to{opacity:1;transform:none}}
#opts button{transition:background .16s,border-color .16s,transform .14s}
#opts button:hover{transform:translateX(3px)}
#topbar .pill{transition:transform .16s,box-shadow .2s}
#topbar .pill:active{transform:scale(.96)}
.btn:active,#sEnd .btn:active,#shB button:active{transform:scale(.98)}
#sEnd .card,#shB .card,#coachCard{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.09);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
`;

export function installGameTheme() {
  if (document.getElementById('epTheme')) return;
  const style = document.createElement('style');
  style.id = 'epTheme';
  style.textContent = CSS;
  document.head.appendChild(style);

  // Fermeture animée des panneaux : on enveloppe les fonctions globales du jeu
  // sans modifier sa logique (elles restent appelées telles quelles).
  let token = 0;
  const open = window.openSheet;
  const hide = window.hideSheet;

  if (typeof open === 'function' && !open.__epThemed) {
    const wrapped = function (...args) {
      token += 1;
      const sheet = document.getElementById('sheet');
      if (sheet) sheet.classList.remove('ep-closing');
      return open.apply(this, args);
    };
    wrapped.__epThemed = true;
    window.openSheet = wrapped;
  }

  if (typeof hide === 'function' && !hide.__epThemed) {
    const wrapped = function (...args) {
      const sheet = document.getElementById('sheet');
      if (!sheet || sheet.style.display !== 'flex') return hide.apply(this, args);
      const mine = ++token;
      sheet.classList.add('ep-closing');
      setTimeout(() => {
        if (mine !== token) return;
        sheet.classList.remove('ep-closing');
        hide.apply(window, args);
      }, 120);
      return undefined;
    };
    wrapped.__epThemed = true;
    window.hideSheet = wrapped;
  }
}