import { lang, setLang, t, g, setG } from './store.js';
import { installStyles, sheet, q, toast } from './ui.js';

// Accessibilité : lecture à voix haute des dialogues, dictée des réponses,
// et choix de la langue de l'interface (français ou anglais).
const CSS = `
#epSay{position:absolute;top:8px;right:8px;z-index:4;display:flex;gap:6px}
#epSay button{border-radius:9px;border:1px solid rgba(233,195,122,.35);background:rgba(20,14,31,.8);color:#f9e6ba;
  font-family:var(--ep-font,'Outfit',sans-serif);font-size:11.5px;font-weight:700;padding:5px 9px;cursor:pointer}
#epMic{margin-top:8px;border-radius:11px;border:1px solid rgba(233,195,122,.4);background:rgba(233,195,122,.12);
  color:#f9e6ba;font-family:var(--ep-font,'Outfit',sans-serif);font-size:12.5px;font-weight:700;padding:8px 11px;cursor:pointer}
#epMic.on{background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;border-color:transparent}
`;

let speaking = null;
let voiceCache = null;

// Voix la plus naturelle installée sur l'appareil : on écarte les voix de
// synthèse basiques (eSpeak, compact) au profit des voix neurales du système.
const GOOD = /(natural|neural|premium|enhanced|google|siri|denise|henri|amelie|amélie|audrey|thomas|marie|julie|paul|alex|chantal|eloquence)/i;
const BAD = /(espeak|compact|pico|festival|robot|zira|david|hazel)/i;

function voices() {
  if (!('speechSynthesis' in window)) return [];
  const list = window.speechSynthesis.getVoices() || [];
  if (list.length) voiceCache = list;
  return voiceCache || [];
}

function pickVoice() {
  const list = voices();
  if (!list.length) return null;
  const want = lang() === 'en' ? 'en' : 'fr';
  const exact = want === 'fr' ? 'fr-fr' : 'en-gb';
  let best = null;
  let score = 0;
  list.forEach((v) => {
    const vl = String(v.lang || '').toLowerCase().replace('_', '-');
    if (vl.indexOf(want) !== 0) return;
    let s = 10;
    if (vl === exact) s += 3;
    if (GOOD.test(v.name)) s += 7;
    if (BAD.test(v.name)) s -= 9;
    if (s > score) {
      score = s;
      best = v;
    }
  });
  return best;
}

// Découpe en phrases : la prosodie du navigateur est bien plus naturelle
// phrase par phrase qu'en un seul bloc lu d'une traite.
function chunks(clean) {
  const parts = clean.match(/[^.!?…]+[.!?…]*/g) || [clean];
  const out = [];
  let buf = '';
  parts.forEach((p) => {
    if (buf && buf.length + p.length > 170) {
      out.push(buf);
      buf = p;
    } else buf += p;
  });
  if (buf.trim()) out.push(buf);
  return out;
}

export function speak(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  if (!clean || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const voice = pickVoice();
    const code = lang() === 'en' ? 'en-GB' : 'fr-FR';
    chunks(clean).forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part.trim());
      u.lang = code;
      if (voice) u.voice = voice;
      u.rate = 0.97;
      u.pitch = 1;
      u.volume = 1;
      if (i === 0) speaking = u;
      window.speechSynthesis.speak(u);
    });
  } catch (e) {}
}

function dialogText() {
  const d = document.getElementById('dialog');
  if (!d) return '';
  const name = (d.querySelector('#spk') || {}).textContent || '';
  const body = (d.querySelector('#dtext') || d.querySelector('.dbody') || d).textContent || '';
  return `${name}. ${body}`;
}

// Ajoute « Écouter » au panneau de dialogue, et lit automatiquement si demandé.
function decorateDialog() {
  const d = document.getElementById('dialog');
  if (!d || d.style.display === 'none' || !d.offsetParent) return;
  if (d.querySelector('#epSay')) return;
  const box = document.createElement('div');
  box.id = 'epSay';
  // Le panneau de dialogue avance au clic : on isole le bouton.
  box.addEventListener('click', (e) => e.stopPropagation());
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = t('Écouter', 'Listen');
  b.onclick = (e) => {
    e.stopPropagation();
    speak(dialogText());
  };
  box.appendChild(b);
  d.appendChild(box);
  if (g().autoRead) speak(dialogText());
}

// Dictée : la réponse à la question ouverte peut être écrite à la voix.
function decorateOpenQuestion() {
  const ta = document.getElementById('epOpen');
  if (!ta || ta.dataset.epMic) return;
  ta.dataset.epMic = '1';
  const b = document.createElement('button');
  b.id = 'epMic';
  b.type = 'button';
  b.textContent = t('Dicter ma réponse', 'Dictate my answer');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    b.disabled = true;
    b.style.opacity = '.5';
  }
  let rec = null;
  b.onclick = () => {
    if (!SR) return;
    if (rec) {
      rec.stop();
      return;
    }
    rec = new SR();
    rec.lang = lang() === 'en' ? 'en-GB' : 'fr-FR';
    rec.interimResults = false;
    rec.continuous = false;
    b.classList.add('on');
    b.textContent = t('Je t’écoute…', 'Listening…');
    rec.onresult = (ev) => {
      const text = Array.from(ev.results || []).map((r) => r[0].transcript).join(' ');
      ta.value = (ta.value ? ta.value + ' ' : '') + text;
    };
    rec.onerror = () => toast(t('Dictée indisponible', 'Dictation unavailable'));
    rec.onend = () => {
      rec = null;
      b.classList.remove('on');
      b.textContent = t('Dicter ma réponse', 'Dictate my answer');
    };
    try {
      rec.start();
    } catch (e) {
      rec = null;
    }
  };
  ta.parentNode.insertBefore(b, ta.nextSibling);
}

export function openA11y() {
  sheet(
    t('Accessibilité et langue', 'Accessibility and language'),
    `<div class="card"><b>${t('Langue de l’interface', 'Interface language')}</b>
       <div class="seg" id="epLangSeg">
         <button data-lang="fr" class="${lang() === 'fr' ? 'on' : ''}">Français</button>
         <button data-lang="en" class="${lang() === 'en' ? 'on' : ''}">English</button>
       </div>
       <div class="muted" style="margin-top:6px">${t(
         'Les écrans de progression et les dialogues se lisent dans la langue choisie. Les scénarios de mission restent en français.',
         'Progress screens and dialogues are read in the chosen language. Mission scenarios remain in French.'
       )}</div>
     </div>
     <div class="card"><b>${t('Lecture à voix haute', 'Read aloud')}</b>
       <div class="muted" style="margin-top:4px">${t(
         'Les dialogues peuvent être lus par la voix du navigateur, à la demande ou automatiquement.',
         'Dialogues can be read by the browser voice, on demand or automatically.'
       )}</div>
       <div class="seg" id="epReadSeg">
         <button data-read="0" class="${g().autoRead ? '' : 'on'}">${t('À la demande', 'On demand')}</button>
         <button data-read="1" class="${g().autoRead ? 'on' : ''}">${t('Automatique', 'Automatic')}</button>
       </div>
     </div>
     <div class="card"><b>${t('Réponse à la voix', 'Voice answer')}</b>
       <div class="muted" style="margin-top:4px">${t(
         'Sur la question ouverte de l’entretien, un bouton « Dicter » transcrit ta réponse.',
         'On the interview open question, a “Dictate” button transcribes your answer.'
       )}</div></div>`
  );
  Array.from(document.querySelectorAll('.epG [data-lang]')).forEach((b) => {
    b.onclick = () => {
      setLang(b.dataset.lang);
      document.documentElement.lang = b.dataset.lang;
      toast(b.dataset.lang === 'en' ? 'Interface in English' : 'Interface en français');
    };
  });
  Array.from(document.querySelectorAll('.epG [data-read]')).forEach((b) => {
    b.onclick = () => {
      setG({ autoRead: b.dataset.read === '1' });
      toast(b.dataset.read === '1' ? t('Lecture automatique activée', 'Automatic reading on') : t('Lecture à la demande', 'Reading on demand'));
    };
  });
}

export function installA11y() {
  if (window.__epA11y) return;
  window.__epA11y = true;
  installStyles('epA11yStyles', CSS);
  document.documentElement.lang = lang();
  // Les voix arrivent après le premier rendu : on recharge la liste.
  if ('speechSynthesis' in window) {
    voices();
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      voiceCache = window.speechSynthesis.getVoices();
    });
  }

  let pending = 0;
  const scan = () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      decorateDialog();
      decorateOpenQuestion();
    });
  };
  const obs = new MutationObserver(scan);
  obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  setTimeout(scan, 800);
}