// Seuil d'entrée : la première visite passe par un espace à part, avant
// l'accueil. Un jardin pour apprendre, un temple pour devenir : on ne rentre
// pas ici comme dans le monde profane. Joué une seule fois par visite.
const CSS = `
#epSeuil{position:fixed;inset:0;z-index:55;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(ellipse at 50% 54%,#3a2f52 0%,#1b1430 44%,#0a0713 84%);
  color:#f6f1e6;font-family:'Outfit',system-ui,sans-serif;opacity:0;transition:opacity .7s ease;cursor:pointer}
#epSeuil.on{opacity:1}
#epSeuil .halo{position:absolute;width:min(80vmin,640px);height:min(80vmin,640px);border-radius:50%;
  background:radial-gradient(circle,rgba(232,194,122,.2) 0%,rgba(232,194,122,.05) 44%,transparent 72%);
  animation:epSeuilHalo 6s ease-in-out infinite alternate}
@keyframes epSeuilHalo{0%{transform:scale(.94);opacity:.7}100%{transform:scale(1.06);opacity:1}}
#epSeuil .in{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px;padding:0 24px;text-align:center}
#epSeuil svg{width:46px;height:46px;opacity:.95}
#epSeuil .word{margin:0;font-size:clamp(24px,5.6vw,40px);font-weight:800;letter-spacing:.16em;
  text-transform:uppercase;color:#f3e3bf;min-height:1.25em;line-height:1.25}
#epSeuil .rule{width:56px;height:1px;background:linear-gradient(90deg,transparent,#e8c27a,transparent);
  opacity:0;transition:opacity .8s ease}
#epSeuil .line{margin:0;font-size:clamp(10px,1.7vw,12px);font-weight:800;letter-spacing:.3em;
  text-transform:uppercase;color:#E8C27A;opacity:0;transition:opacity .9s ease}
#epSeuil .sub{margin:0;font-size:clamp(13px,2vw,15px);color:#cfc3dd;line-height:1.6;max-width:430px;
  opacity:0;transition:opacity .9s ease}
#epSeuil .rule.on,#epSeuil .line.on,#epSeuil .sub.on{opacity:1}
`;

const WORDS = ['Akwaba', 'Karibu', 'Mbote'];

export function showThreshold(logo) {
  if (document.getElementById('epSeuil')) return;
  const style = document.createElement('style');
  style.id = 'epSeuilStyles';
  style.textContent = CSS;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'epSeuil';
  el.setAttribute('role', 'presentation');
  el.innerHTML = `<div class="halo"></div>
    <div class="in">
      ${logo || ''}
      <p class="word" id="epSeuilWord"></p>
      <div class="rule" id="epSeuilRule"></div>
      <p class="line" id="epSeuilLine">Bienvenue à Epikuria</p>
      <p class="sub" id="epSeuilSub">Un jardin pour apprendre, un temple pour devenir.</p>
    </div>`;
  document.body.appendChild(el);

  const q = (s) => el.querySelector(s);
  let closing = false;
  const close = () => {
    if (closing) return;
    closing = true;
    el.classList.remove('on');
    setTimeout(() => {
      el.remove();
      style.remove();
    }, 750);
  };

  requestAnimationFrame(() => el.classList.add('on'));

  let i = 0;
  const next = () => {
    if (closing) return;
    if (i < WORDS.length) {
      q('#epSeuilWord').textContent = WORDS[i++];
      setTimeout(next, 620);
      return;
    }
    // Le seuil est franchi : on nomme l'espace.
    q('#epSeuilWord').textContent = '';
    q('#epSeuilRule').classList.add('on');
    q('#epSeuilLine').classList.add('on');
    q('#epSeuilSub').classList.add('on');
    setTimeout(close, 1700);
  };

  el.onclick = close;
  setTimeout(next, 380);
}