// Écran de chargement : logo, barre dorée, statut et astuce qui tourne.
const TIPS = [
  'Chaque mission validée rapporte de l’expérience : c’est elle qui débloque les étages.',
  'Le coach de l’open space donne de meilleurs conseils que le hasard.',
  'Appuie sur E (ou touche la personne) pour parler à un collègue.',
  'La molette zoome, le clic droit fait tourner la caméra.',
  'Les appels d’offres se gagnent en argumentant, pas en criant plus fort.',
  'Un dossier refusé apprend plus qu’un dossier réussi du premier coup.',
  'La bibliothèque débloque des savoirs utiles pour les comités.',
  'Les crédits servent à équiper ton bureau : commence par la chaise.',
  'Les joueurs de ton étage voient tes messages : reste professionnel.',
  'L’ascenseur mène à 22 destinations : les étages hauts se méritent.',
];

const CSS = `
#epLoad{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(ellipse at 50% 40%,#241a35 0%,#120d1d 62%,#0b0713 100%);font-family:var(--ep-font,'Outfit',sans-serif);color:#f4efe4;padding:24px;text-align:center}
#epLoad.gone{opacity:0;transition:opacity .35s ease;pointer-events:none}
#epLoad .mark{width:64px;height:64px;border-radius:18px;border:1px solid rgba(233,195,122,.45);display:flex;align-items:center;justify-content:center;background:rgba(233,195,122,.08);box-shadow:0 0 40px rgba(233,195,122,.18);animation:epPulse 2.4s ease-in-out infinite}
@keyframes epPulse{50%{box-shadow:0 0 56px rgba(233,195,122,.3)}}
#epLoad .mark svg{width:34px;height:34px}
#epLoad .wm{font-size:26px;font-weight:800;letter-spacing:.32em;text-transform:uppercase;color:#f9e6ba;padding-left:.32em}
#epLoad .track{width:min(280px,72vw);height:5px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden}
#epLoad .fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#b78d43,#f9e6ba);transition:width .35s ease}
#epLoad .msg{min-height:18px;font-size:12.5px;letter-spacing:.02em;color:#cbbdda}
#epLoad .tip{max-width:440px;font-size:13.5px;line-height:1.5;color:#b6a8c4}
#epLoad .tip b{display:block;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#e9c37a;margin-bottom:6px}
`;

let active = null;

export function showLoading() {
  if (active) return active;
  if (!document.getElementById('epLoadStyles')) {
    const style = document.createElement('style');
    style.id = 'epLoadStyles';
    style.textContent = CSS;
    document.head.appendChild(style);
  }
  const el = document.createElement('div');
  el.id = 'epLoad';
  el.innerHTML = `
    <div class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="#e9c37a" stroke-width="1.6" stroke-linejoin="round"><path d="M6 21V7l6-4 6 4v14"/><path d="M6 21h12"/><path d="M10 21v-5h4v5"/><path d="M9.5 9.5h1M13.5 9.5h1M9.5 12.5h1M13.5 12.5h1"/></svg></div>
    <div class="wm">EpikurIA</div>
    <div class="track"><div class="fill"></div></div>
    <div class="msg">Ouverture de la tour…</div>
    <div class="tip"><b>Le savais-tu ?</b><span class="tipTxt"></span></div>`;
  document.body.appendChild(el);

  const fill = el.querySelector('.fill');
  const msg = el.querySelector('.msg');
  const tipTxt = el.querySelector('.tipTxt');
  let tipIndex = Math.floor(Math.random() * TIPS.length);
  tipTxt.textContent = TIPS[tipIndex];
  // L'astuce change régulièrement : l'attente paraît vivante, jamais figée.
  const tips = setInterval(() => {
    tipIndex = (tipIndex + 1) % TIPS.length;
    tipTxt.textContent = TIPS[tipIndex];
  }, 5200);

  let value = 8;
  const tick = setInterval(() => {
    value = Math.min(92, value + (value < 60 ? 9 : 2.5));
    fill.style.width = value + '%';
  }, 180);

  const stop = () => {
    clearInterval(tick);
    clearInterval(tips);
  };

  active = {
    set(p) {
      value = Math.max(value, Math.min(100, p));
      fill.style.width = value + '%';
    },
    note(text) {
      msg.textContent = String(text || '');
    },
    finish() {
      stop();
      fill.style.width = '100%';
      setTimeout(() => {
        el.classList.add('gone');
        setTimeout(() => el.remove(), 400);
        active = null;
      }, 260);
    },
    fail() {
      stop();
      el.remove();
      active = null;
    },
  };
  return active;
}