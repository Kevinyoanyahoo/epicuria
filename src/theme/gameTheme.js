// Thème unique d'EpicurIA : accueil, chargement, menu, HUD, panneaux et écrans de mission.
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