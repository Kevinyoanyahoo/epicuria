import { createPreview } from './create3d.js';
import commitAppearance from '@/create/commitAppearance.js';
import { preloadCharacters, stylesFor } from '../tower/characters/gltf.js';
import {
  hairsFor,
  beardsFor,
  hairColorsFor,
  shoesFor,
  accessoriesFor,
  normalizeSelection,
} from '@/tower/characters/options.js';

// Écran « Sélection du personnage » : aperçu 3D + options rangées en onglets.
// Les contrôles du jeu classique sont réutilisés tels quels (mêmes données S.look).
const TABS = ['Identité', 'Visage', 'Cheveux', 'Tenue', 'Accessoires'];

const readS = () => {
  try {
    return (0, eval)('S');
  } catch (e) {
    return window.S || null;
  }
};

const CSS = `
#sCreate{padding-bottom:28px}
#sCreate #prevCanvas{display:none!important}
#prev3d{position:relative;width:100%;aspect-ratio:16/9;border-radius:18px;overflow:hidden;margin:6px 0 10px;
  background:radial-gradient(120% 100% at 50% 0%,#3a2c4f,#171122 72%);border:1px solid rgba(233,195,122,.22);box-shadow:0 18px 40px rgba(0,0,0,.4)}
#prev3d .crFrame{position:absolute;top:10px;right:10px;z-index:3;display:flex;gap:6px}
#prev3d .crFrame button{padding:7px 11px;border-radius:10px;border:1px solid rgba(233,195,122,.32);background:rgba(12,8,20,.6);
  color:#f4efe4;font-family:var(--ep-font,'Outfit',sans-serif);font-size:12.5px;font-weight:600;cursor:pointer;backdrop-filter:blur(6px)}
#prev3d .crFrame button.on{background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;border-color:transparent;font-weight:800}
#crPanel{margin:4px 0 14px}
#crPanel .crTabs{display:flex;gap:6px;overflow-x:auto;padding:4px 2px 10px;scrollbar-width:none}
#crPanel .crTabs::-webkit-scrollbar{display:none}
#crPanel .crTabs button{flex:0 0 auto;padding:9px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.14);
  background:rgba(255,255,255,.05);color:#e8e0f0;font-family:var(--ep-font,'Outfit',sans-serif);font-size:13.5px;font-weight:600;cursor:pointer}
#crPanel .crTabs button.on{background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;border-color:transparent;font-weight:800}
#crPanel .crBody{display:flex;flex-direction:column;gap:10px}
/* Une carte par réglage, deux par ligne : rien n'est entassé. */
#crPanel .crPage{flex-direction:row!important;flex-wrap:wrap;align-content:flex-start;gap:12px;
  max-height:min(48vh,440px);overflow-y:auto;padding:2px 6px 8px 2px}
#crPanel .crSec{flex:1 1 230px;min-width:200px;display:flex;flex-direction:column;gap:8px;
  padding:12px 13px;border-radius:14px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09)}
#crPanel .crSec>label{font-family:var(--ep-font,'Outfit',sans-serif);font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:#a89ab8;font-weight:700}
#crPanel .crCtl{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#crPanel .crCtl input{width:100%;font-family:var(--ep-font,'Outfit',sans-serif);background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.14);
  border-radius:11px;color:#f4efe4;padding:10px 12px;font-size:15px}
#crPanel .crCtl .seg,#crPanel .crCtl .chips,#crPanel .crCtl .sw{display:flex;flex-wrap:wrap;gap:6px}
#crPanel .crCtl .seg button,#crPanel .crCtl .chips button,#crPanel .crCtl .crOpt{padding:8px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.14);
  background:rgba(255,255,255,.05);color:#e8e0f0;font-family:var(--ep-font,'Outfit',sans-serif);font-size:13.5px;font-weight:600;cursor:pointer}
#crPanel .crCtl .seg button.on,#crPanel .crCtl .chips button.on,#crPanel .crCtl .crOpt.on{background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;border-color:transparent;font-weight:800}
/* Un bouton prend la largeur de son texte : « Confirmé·e » ne déborde jamais
   sur le bouton voisin, il passe à la ligne suivante. */
#crPanel .crCtl .seg button,#crPanel .crCtl .chips button,#crPanel .crCtl .crOpt{flex:0 0 auto;min-width:0;max-width:100%;white-space:nowrap}
#crPanel .crCtl .sw button{width:30px;height:30px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.16);cursor:pointer}
#crPanel .crCtl .sw button.on{border-color:#f9e6ba;box-shadow:0 0 0 2px rgba(233,195,122,.4)}
#crPanel .crNote{font-size:12.5px;color:#a89ab8;line-height:1.45}
#sCreate #legacyLook{display:none!important}
@media (max-width:680px){
  #prev3d{position:sticky;top:0;z-index:5;margin:0 -12px 8px;border-radius:0;border-left:0;border-right:0;aspect-ratio:4/3}
}
`;

const style = () => {
  if (document.getElementById('crStyles')) return;
  const s = document.createElement('style');
  s.id = 'crStyles';
  s.textContent = CSS;
  document.head.appendChild(s);
};

export function installCreateScreen() {
  const screen = document.getElementById('sCreate');
  if (!screen || document.getElementById('crPanel')) return;
  style();

  const canvas = document.getElementById('prevCanvas');
  const host = document.createElement('div');
  host.id = 'prev3d';
  host.innerHTML =
    '<div class="crFrame"><button type="button" data-fr="full" class="on">Corps entier</button><button type="button" data-fr="face">Visage</button></div>';
  if (canvas && canvas.parentNode) canvas.parentNode.insertBefore(host, canvas);
  else screen.insertBefore(host, screen.firstChild);

  const panel = document.createElement('div');
  panel.id = 'crPanel';
  panel.innerHTML = `<div class="crTabs">${TABS.map((t, i) => `<button type="button" data-tab="${i}" class="${i === 0 ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="crBody">${TABS.map((t, i) => `<div class="crPage" data-page="${i}" style="display:${i === 0 ? 'flex' : 'none'};flex-direction:column;gap:10px"></div>`).join('')}</div>`;
  const idcard = document.getElementById('idcard');
  if (idcard && idcard.parentNode) idcard.parentNode.insertBefore(panel, idcard.nextSibling);
  else screen.appendChild(panel);

  const pages = [...panel.querySelectorAll('.crPage')];

  const sec = (title, node) => {
    const d = document.createElement('div');
    d.className = 'crSec';
    const l = document.createElement('label');
    l.textContent = title;
    const box = document.createElement('div');
    box.className = 'crCtl';
    if (node) box.appendChild(node);
    d.appendChild(l);
    d.appendChild(box);
    return d;
  };

  const grab = (id) => document.getElementById(id);

  // Identité
  const nameRow = grab('iName');
  if (nameRow) pages[0].appendChild(sec('Prénom', nameRow));
  if (grab('segG')) pages[0].appendChild(sec('Genre', grab('segG')));
  if (grab('cMetier')) pages[0].appendChild(sec('Métier', grab('cMetier')));
  if (grab('cSect')) pages[0].appendChild(sec('Filière', grab('cSect')));
  if (grab('segXp')) pages[0].appendChild(sec('Expérience', grab('segXp')));
  if (grab('segMode')) pages[0].appendChild(sec('Univers', grab('segMode')));
  const xpNote = grab('xpNote');
  if (xpNote) {
    xpNote.classList.add('crNote');
    pages[0].appendChild(xpNote);
  }

  // Conteneurs reconstruits à chaque changement de genre.
  const chips = (key) => {
    const box = document.createElement('div');
    box.className = 'chips';
    box.dataset.key = key;
    return box;
  };
  const hairBox = chips('lh');
  const beardBox = chips('facial');
  const shoesBox = chips('shoes');
  const accBox = document.createElement('div');
  accBox.dataset.key = 'accs';

  const hairColorBox = document.createElement('div');
  hairColorBox.className = 'sw';
  hairColorBox.dataset.key = 'hair';

  const beardSec = sec('Barbe', beardBox);
  const hairSec = sec('Coiffure', hairBox);
  const hairColorSec = sec('Couleur des cheveux', hairColorBox);
  const shoesSec = sec('Chaussures', shoesBox);
  const accSec = sec('Accessoires', accBox);

  pages[1].appendChild(beardSec);
  if (grab('swSkin')) pages[1].appendChild(sec('Teint', grab('swSkin')));

  pages[2].appendChild(hairSec);
  pages[2].appendChild(hairColorSec);

  // Tenue : chaque style associe un modèle du pack à sa palette, par genre.
  const styleBox = chips('style');
  const tenueNote = document.createElement('div');
  tenueNote.className = 'crNote';
  tenueNote.textContent = 'Les tenues proposées suivent le genre choisi dans Identité.';
  pages[3].appendChild(sec('Tenue', styleBox));
  pages[3].appendChild(tenueNote);
  pages[3].appendChild(shoesSec);
  if (grab('swOut')) pages[3].appendChild(sec('Couleur principale', grab('swOut')));

  const c2Box = document.createElement('div');
  c2Box.className = 'sw';
  c2Box.dataset.key = 'c2';
  const palette = (window.HXLOOK && window.HXLOOK.OUTFITS) || ['#efe7d6', '#2a5bd7', '#c8322b'];
  palette.forEach((hex, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.background = hex;
    b.dataset.v = String(i);
    b.onclick = () => setLook('c2', i);
    c2Box.appendChild(b);
  });
  pages[3].appendChild(sec('Couleur secondaire', c2Box));

  pages[4].appendChild(accSec);
  const accNote = document.createElement('div');
  accNote.className = 'crNote';
  accNote.textContent = 'Tu peux en porter plusieurs à la fois.';
  pages[4].appendChild(accNote);

  // Les anciennes lignes ne servent plus qu'à alimenter les contrôles déplacés.
  screen.querySelectorAll('.row').forEach((r) => {
    r.style.display = 'none';
  });
  screen.querySelectorAll('.h2').forEach((h) => {
    if (h.textContent.trim() !== 'Sélection du personnage') h.style.display = 'none';
  });

  let preview = null;
  try {
    preview = createPreview(host);
  } catch (e) {
    console.error('[création] aperçu 3D', e);
  }

  function touch() {
    try {
      if (typeof window.save === 'function') window.save();
      if (window.SFX && window.SFX.blip) window.SFX.blip(620);
    } catch (e) {}
    if (typeof window.refreshPrev === 'function') window.refreshPrev();
    sync();
    if (typeof window.__epDress === 'function') window.__epDress();
    const s = readS();
    if (preview && s && s.look) preview.refresh(s.look);
  }

  function setLook(key, value) {
    const s = readS();
    if (!s || !s.look) return;
    s.look[key] = value;
    touch();
  }

  function toggleAcc(id) {
    const s = readS();
    if (!s || !s.look) return;
    const list = Array.isArray(s.look.accs) ? s.look.accs.slice() : s.look.acc && s.look.acc !== 'none' ? [s.look.acc] : [];
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1);
    else {
      list.push(id);
      // Cravate et nœud papillon ne se portent jamais ensemble.
      const twin = id === 'bowtie' ? 'tie' : id === 'tie' ? 'bowtie' : null;
      if (twin) {
        const j = list.indexOf(twin);
        if (j >= 0) list.splice(j, 1);
      }
    }
    s.look.accs = list;
    s.look.acc = list[0] || 'none';
    touch();
  }

  function fill(box, options, key) {
    box.replaceChildren();
    options.forEach(([label, value]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'crOpt';
      b.dataset.v = String(value);
      b.textContent = label;
      b.onclick = () => setLook(key, value);
      box.appendChild(b);
    });
  }

  function applyStyle(st) {
    const s = readS();
    if (!s || !s.look) return;
    s.look.style = st.id;
    s.look.model = st.model;
    s.look.outfit = st.outfit;
    s.look.outfit2 = st.outfit2;
    s.look.c2 = null;
    touch();
  }

  function renderStyles(list, current) {
    styleBox.replaceChildren();
    list.forEach((st) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'crOpt';
      b.dataset.v = st.id;
      b.textContent = st.name;
      b.onclick = () => applyStyle(st);
      styleBox.appendChild(b);
    });
    styleBox.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', current && b.dataset.v === current.id));
  }

  function renderHairColors(current) {
    hairColorBox.replaceChildren();
    hairColorsFor().forEach(([hex, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = label;
      b.setAttribute('aria-label', label);
      b.style.background = hex;
      b.dataset.v = hex;
      b.onclick = () => setLook('hair', hex);
      hairColorBox.appendChild(b);
    });
    hairColorBox.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === current));
  }

  function renderAccessories(female, list) {
    accBox.replaceChildren();
    accessoriesFor(female).forEach(([id, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'crOpt';
      b.dataset.acc = id;
      b.textContent = label;
      b.onclick = () => toggleAcc(id);
      b.classList.toggle('on', list.indexOf(id) >= 0);
      accBox.appendChild(b);
    });
  }

  let lastGender = null;

  function sync() {
    const s = readS();
    if (!s || !s.look) return;
    Object.assign(s.look, normalizeSelection(s.look));
    const lk = s.look;
    const man = !lk.female;
    const hairList = hairsFor(!man);
    const styles = stylesFor(!man);
    const current = styles.find((st) => st.id === lk.style) || styles.find((st) => st.model === lk.model) || styles[0];
    const accList = Array.isArray(lk.accs) ? lk.accs : lk.acc && lk.acc !== 'none' ? [lk.acc] : [];

    // Le genre change la totalité des catalogues : on les reconstruit.
    if (lastGender !== lk.gender) {
      lastGender = lk.gender;
      fill(hairBox, hairList.map((h) => [h.name, h.id]), 'lh');
      fill(beardBox, beardsFor().map((b) => [b.name, b.id]), 'facial');
      fill(shoesBox, shoesFor(!man), 'shoes');
      renderStyles(styles, current);
      renderAccessories(!man, accList);
      renderHairColors(lk.hair);
    }

    beardSec.style.display = man ? 'flex' : 'none';

    const mark = (box, value) => {
      box.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === String(value)));
    };
    mark(hairBox, lk.lh);
    mark(beardBox, lk.facial);
    mark(shoesBox, lk.shoes);
    mark(hairColorBox, lk.hair);
    mark(styleBox, current && current.id);
    if (c2Box) c2Box.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === lk.c2));
    accBox.querySelectorAll('[data-acc]').forEach((b) => b.classList.toggle('on', accList.indexOf(b.dataset.acc) >= 0));
  }

  panel.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => {
      panel.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
      pages.forEach((p, i) => {
        p.style.display = i === +b.dataset.tab ? 'flex' : 'none';
      });
    };
  });

  host.querySelectorAll('[data-fr]').forEach((b) => {
    b.onclick = () => {
      host.querySelectorAll('[data-fr]').forEach((x) => x.classList.toggle('on', x === b));
      if (preview) preview.setFraming(b.dataset.fr);
    };
  });

  // Le jeu reconstruit ses contrôles (changement de genre) : on suit.
  if (typeof window.fillCreate === 'function' && !window.fillCreate.__crWrapped) {
    const prev = window.fillCreate;
    const wrapped = function (...a) {
      const out = prev.apply(this, a);
      try {
        sync();
        const s = readS();
        if (preview && s && s.look) preview.refresh(s.look);
      } catch (e) {}
      return out;
    };
    wrapped.__crWrapped = true;
    window.fillCreate = wrapped;
  }

  // Toute modification passée par les contrôles du jeu rafraîchit l'aperçu 3D.
  if (typeof window.refreshPrev === 'function' && !window.refreshPrev.__crWrapped) {
    const prev = window.refreshPrev;
    const wrapped = function (...a) {
      const out = prev.apply(this, a);
      try {
        const s = readS();
        if (preview && s && s.look) preview.refresh(s.look);
        sync();
      } catch (e) {}
      return out;
    };
    wrapped.__crWrapped = true;
    window.refreshPrev = wrapped;
  }

  const bNew = document.getElementById('bNew');
  if (bNew) {
    const prev = bNew.onclick;
    bNew.onclick = function (e) {
      if (typeof prev === 'function') prev.call(this, e);
      setTimeout(() => {
        try {
          sync();
          const s = readS();
          if (preview && s && s.look) preview.refresh(s.look);
        } catch (err) {}
      }, 40);
    };
  }

  commitAppearance(readS);
  sync();
  const s0 = readS();
  if (preview && s0 && s0.look) preview.refresh(s0.look);

  // Les modèles GLB arrivent en arrière-plan : l'aperçu se reconstruit ensuite.
  preloadCharacters().then(() => {
    const s = readS();
    if (preview && s && s.look) preview.refresh(s.look);
  });
}