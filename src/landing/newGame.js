// Page « Nouvelle partie » : présente le jeu avant de lancer la création du
// personnage. Elle s'ouvre depuis l'accueil, par-dessus, et se referme sur
// « Retour à l'accueil » ou au démarrage de la partie.

const CSS = `
#epNewGame{position:fixed;inset:0;z-index:60;display:none;overflow-y:auto;overflow-x:hidden;background:radial-gradient(ellipse at 50% -10%,#3a2c4f 0%,#1c1526 46%,#140f20 100%);font-family:var(--ep-font,'Outfit',sans-serif);color:#f6f1e6;padding:0 18px calc(32px + env(safe-area-inset-bottom))}
#epNewGame.on{display:block}
#epNewGame .ngTop{display:flex;align-items:center;justify-content:space-between;padding:16px 0 6px}
#epNewGame .brand{display:flex;align-items:center;gap:10px}
#epNewGame .brand svg{width:28px;height:28px}
#epNewGame .brand b{font-size:14px;font-weight:800;letter-spacing:.3em;text-transform:uppercase;color:#F3E3BF}
#epNewGame .close{border:1px solid rgba(255,255,255,.16);background:rgba(18,12,28,.55);color:#e7dcc6;border-radius:999px;
  padding:8px 14px;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer}
#epNewGame .close:hover{background:rgba(233,195,122,.18);border-color:rgba(233,195,122,.5)}
#epNewGame .wrap{width:min(860px,92vw);margin:0 auto;padding:8px 0 calc(40px + env(safe-area-inset-bottom))}
#epNewGame .eyebrow{margin:14px 0 6px;font-size:11.5px;letter-spacing:.24em;text-transform:uppercase;color:#e9c37a;font-weight:800}
#epNewGame h1{margin:0;font-size:clamp(26px,4.6vw,42px);line-height:1.08;font-weight:800;letter-spacing:-.02em;color:#fff}
#epNewGame h1 em{font-style:normal;color:#f9e6ba}
#epNewGame .lead{margin:10px 0 0;max-width:620px;font-size:clamp(14px,1.7vw,16px);line-height:1.6;color:#d9cfe6}
#epNewGame .facts{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:20px 0 4px}
#epNewGame .fact{padding:13px 14px;border-radius:16px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09)}
#epNewGame .fact b{display:block;font-size:16px;font-weight:800;color:#f9e6ba}
#epNewGame .fact span{display:block;margin-top:3px;font-size:12.5px;line-height:1.4;color:#a89ab8}
#epNewGame h2{margin:26px 0 10px;font-size:11.5px;letter-spacing:.24em;text-transform:uppercase;color:#e9c37a;font-weight:800}
#epNewGame .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
#epNewGame .card{padding:15px;border-radius:16px;background:linear-gradient(180deg,rgba(38,28,54,.9),rgba(20,14,31,.92));border:1px solid rgba(255,255,255,.09)}
#epNewGame .card svg{width:24px;height:24px;stroke:#e9c37a;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;margin-bottom:8px}
#epNewGame .card b{display:block;font-size:15px;color:#f6f1e6;margin-bottom:5px}
#epNewGame .card span{display:block;font-size:13px;line-height:1.5;color:#b3a6c4}
#epNewGame .ctaRow{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}
#epNewGame .go{flex:1 1 260px;padding:15px 22px;border:0;border-radius:999px;background:linear-gradient(180deg,#fbeecd,#e3b96c);
  color:#20162c;font-family:inherit;font-size:16px;font-weight:800;cursor:pointer;box-shadow:0 14px 34px rgba(0,0,0,.42)}
#epNewGame .go:hover{filter:brightness(1.04)}
#epNewGame .ghost{flex:0 0 auto;padding:15px 20px;border-radius:999px;border:1px solid rgba(255,255,255,.18);
  background:rgba(18,12,28,.5);color:#e7dcc6;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer}
#epNewGame .ghost:hover{border-color:rgba(233,195,122,.55);color:#f9e6ba}
#epNewGame .warn{margin:14px 0 0;font-size:12.5px;line-height:1.5;color:#e0b58a}
#epNewGame .note{margin:10px 0 0;font-size:12.5px;line-height:1.5;color:#8b7fa0}
@media (max-width:760px){
  #epNewGame .facts{grid-template-columns:repeat(2,1fr)}
  #epNewGame .cards{grid-template-columns:1fr}
  #epNewGame .go{flex:1 1 100%}
}
`;

const LOGO =
  '<svg viewBox="0 0 64 64" aria-hidden="true" width="28" height="28"><path d="M32 58V20" stroke="#237A53" stroke-width="3" stroke-linecap="round" fill="none"/><g fill="#2E9E6B" opacity=".9"><ellipse cx="23" cy="26" rx="8" ry="4" transform="rotate(-35 23 26)"/><ellipse cx="41" cy="26" rx="8" ry="4" transform="rotate(35 41 26)"/><ellipse cx="22" cy="38" rx="9" ry="4.4" transform="rotate(-30 22 38)"/><ellipse cx="42" cy="38" rx="9" ry="4.4" transform="rotate(30 42 38)"/><ellipse cx="23" cy="50" rx="8" ry="4" transform="rotate(-25 23 50)"/><ellipse cx="41" cy="50" rx="8" ry="4" transform="rotate(25 41 50)"/></g><circle cx="32" cy="13" r="7" fill="#5CC88F"/></svg>';

let el = null;

function hasSave() {
  const b = document.getElementById('bContinue');
  return !!(b && b.style.display !== 'none');
}

function close() {
  if (el) el.classList.remove('on');
}

function start() {
  close();
  if (typeof window.__epNewGame === 'function') window.__epNewGame();
  else if (typeof window.toast2 === 'function') window.toast2('Le démarrage n’est pas disponible : recharge la page.');
}

function build() {
  const style = document.createElement('style');
  style.id = 'epNewGameStyles';
  style.textContent = CSS;
  document.head.appendChild(style);

  el = document.createElement('div');
  el.id = 'epNewGame';
  el.innerHTML = `
    <div class="wrap">
      <div class="top" style="display:flex;align-items:center;justify-content:space-between;gap:12px">
        <div style="display:flex;align-items:center;gap:10px">${LOGO}
          <b style="font-size:14px;letter-spacing:.32em;text-transform:uppercase;color:#F3E3BF">EpikurIA</b>
        </div>
        <button class="close" id="epNgClose">Retour à l’accueil</button>
      </div>

      <p class="eyebrow">Nouvelle partie</p>
      <h1>Ta carrière commence au <em>rez-de-chaussée</em></h1>
      <p class="lead">Tu entres comme junior dans une tour d’entreprise africaine. Vingt-deux étages plus haut, tu diriges. Les missions, les comités et les décisions se jouent en 3D, avec les autres joueurs de ta ville.</p>

      <div class="facts">
        <div class="fact"><b>300 crédits</b><span>en poche au départ</span></div>
        <div class="fact"><b>6 villes</b><span>africaines à choisir</span></div>
        <div class="fact"><b>22 étages</b><span>du hall au COMEX</span></div>
        <div class="fact"><b>Sauvegarde</b><span>automatique sur ton compte</span></div>
      </div>

      <h2>Ce qui t’attend</h2>
      <div class="cards">
        <div class="card">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-4 3.4-6 7.5-6s7.5 2 7.5 6"/></svg>
          <b>Ton personnage</b>
          <span>Nom, métier, filière et apparence. Tu choisis tout avant d’entrer.</span>
        </div>
        <div class="card">
          <svg viewBox="0 0 24 24"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/></svg>
          <b>Ton premier comité</b>
          <span>Un entretien juge ton raisonnement, pas tes slogans.</span>
        </div>
        <div class="card">
          <svg viewBox="0 0 24 24"><path d="M6 21V7l6-4 6 4v14"/><path d="M6 21h12"/><path d="M10 21v-5h4v5"/></svg>
          <b>La tour</b>
          <span>Missions, savoirs, appels d’offres. Chaque étage se mérite.</span>
        </div>
      </div>

      <div class="ctaRow">
        <button class="go" id="epNgStart">Créer mon personnage</button>
        <button class="ghost" id="epNgBack">Retour à l’accueil</button>
      </div>
      <p class="warn" id="epNgWarn" style="display:none">Une nouvelle partie remplace la progression enregistrée sur cet appareil.</p>
      <p class="note">Tu choisis ton nom, ton métier, ta filière et ton apparence à l’étape suivante.</p>
    </div>`;
  document.body.appendChild(el);

  el.querySelector('#epNgStart').onclick = start;
  el.querySelector('#epNgClose').onclick = close;
  el.querySelector('#epNgBack').onclick = close;
  el.addEventListener('click', (e) => {
    if (e.target === el) close();
  });
}

export function openNewGame() {
  if (!el) build();
  const warn = el.querySelector('.warn');
  if (warn) warn.style.display = hasSave() ? 'block' : 'none';
  el.classList.add('on');
  el.scrollTop = 0;
}