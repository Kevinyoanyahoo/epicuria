import { t } from './store.js';

// Briques communes aux écrans de croissance : styles, panneaux, partage.
const CSS = `
.epG{font-family:var(--ep-font,'Outfit',sans-serif);color:var(--ep-text,#f4efe4)}
.epG h4{margin:14px 0 8px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--ep-gold,#e9c37a);font-weight:700}
.epG .card{border-radius:16px;padding:14px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);margin-bottom:10px}
.epG .card b{display:block;font-size:15px}
.epG .muted{color:var(--ep-mut,#a89ab8);font-size:12.5px;line-height:1.5}
.epG .big{font-size:30px;font-weight:800;color:#f9e6ba;line-height:1}
.epG .code{font-size:26px;font-weight:800;letter-spacing:.2em;color:#f9e6ba;padding:10px 12px;border-radius:12px;border:1px dashed rgba(233,195,122,.5);background:rgba(233,195,122,.08);text-align:center}
.epG button.go{border-radius:12px;border:1px solid rgba(0,0,0,.18);background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;font-weight:700;padding:11px 14px;cursor:pointer;font-size:13.5px;font-family:inherit}
.epG button.ghost{border-radius:12px;border:1px solid rgba(255,255,255,.2);background:transparent;color:#f4efe4;padding:11px 14px;cursor:pointer;font-size:13px;font-weight:600;font-family:inherit}
.epG .btnrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.epG .share{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:10px}
.epG .share button{display:flex;align-items:center;gap:8px;justify-content:center;padding:11px 10px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#f4efe4;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer}
.epG .share button:hover{background:rgba(233,195,122,.14);border-color:rgba(233,195,122,.5)}
.epG .vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;margin:12px 0;text-align:center}
.epG .vs .n{font-size:34px;font-weight:800;color:#f9e6ba;line-height:1}
.epG .vs small{display:block;color:var(--ep-mut,#a89ab8);font-size:11.5px;margin-top:4px}
.epG .vs em{font-style:normal;font-size:12px;letter-spacing:.2em;color:#a89ab8}
.epG .bar{height:8px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:6px}
.epG .bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#b78d43,#f9e6ba)}
.epG .pill{display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(233,195,122,.18);color:#f9e6ba;border:1px solid rgba(233,195,122,.3)}
.epG .seg{display:flex;gap:6px;margin-top:8px}
.epG .seg button{flex:1;padding:9px;border-radius:11px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#f4efe4;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer}
.epG .seg button.on{background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;border-color:transparent;font-weight:800}
`;

export function installStyles(id, css) {
  if (document.getElementById(id)) return;
  const s = document.createElement('style');
  s.id = id;
  s.textContent = css;
  document.head.appendChild(s);
}

export function sheet(title, html) {
  installStyles('epGrowStyles', CSS);
  if (typeof window.openSheet === 'function') window.openSheet(title, `<div class="epG">${html}</div>`);
}

export const q = (sel) => document.querySelector(`.epG ${sel}`);
export const all = (sel) => Array.from(document.querySelectorAll(`.epG ${sel}`));

export function playerName() {
  try {
    const s = (0, eval)('S');
    if (s && s.name) return String(s.name).slice(0, 18);
  } catch (e) {}
  return (window.S && window.S.name) || t('Joueur', 'Player');
}

export function toast(text) {
  if (typeof window.toast2 === 'function') window.toast2(text);
}

export function link(path, params) {
  // Tous les liens partagés (invitations, défis, parrainage) pointent sur l'adresse publique du jeu.
  const url = new URL('https://epikuria.app' + (window.location.pathname || '/'));
  Object.keys(params || {}).forEach((k) => url.searchParams.set(k, params[k]));
  return url.toString();
}

export function encode(obj) {
  try {
    return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch (e) {
    return '';
  }
}

export function decode(str) {
  try {
    const b = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(b))));
  } catch (e) {
    return null;
  }
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('Lien copié', 'Link copied'));
  } catch (e) {
    toast(t('Copie impossible sur cet appareil', 'Copy not available on this device'));
  }
}

const ICONS = {
  wa: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.1-1.7 1.2-.5.1-1 .1-1.7-.1a11 11 0 0 1-5.9-5.2c-.4-.7-.6-1.4-.5-2 0-.5.4-1 .6-1.2.2-.2.4-.2.6-.2h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.5l-.4.5c-.1.1-.2.3-.1.5.4.8 1.5 1.9 2.3 2.2.2.1.4 0 .5-.1l.5-.6c.1-.1.3-.2.5-.1l1.6.8c.2.1.3.2.3.4 0 .2 0 .5-.2.5Z"/></svg>',
  li: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3zM10 9h3.8v1.7h.1a4.2 4.2 0 0 1 3.8-2.1c4 0 4.7 2.6 4.7 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21h-4z"/></svg>',
  sms: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
};

export function shareRow(text, url) {
  return `<div class="share">
    <button data-share="wa">${ICONS.wa}WhatsApp</button>
    <button data-share="li">${ICONS.li}LinkedIn</button>
    <button data-share="sms">${ICONS.sms}SMS</button>
    <button data-share="mail">${ICONS.mail}E-mail</button>
  </div>`;
}

export function wireShare(text, url) {
  const open = (href) => {
    if (href === 'copy') return copy(`${text} ${url}`);
    window.open(href, '_blank', 'noopener');
  };
  const map = {
    wa: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    li: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    sms: `sms:?&body=${encodeURIComponent(`${text} ${url}`)}`,
    mail: `mailto:?subject=${encodeURIComponent(t('EpikurIA · un défi t’attend', 'EpikurIA · a challenge awaits'))}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
  };
  all('[data-share]').forEach((b) => {
    b.onclick = () => open(map[b.dataset.share] || 'copy');
  });
  const c = q('[data-copy]');
  if (c) c.onclick = () => copy(url);
}