import { sheet, q, all, toast } from '../../growth/ui.js';
import { LOGO_IDS, logoName, logoDataUrl } from './logos.js';
import { LOGO_COLORS, SECTORS, POSITIONS, PLAN, START_CAPITAL, FLOOR_RENT, BANK } from './data.js';
import { canFound, found, relational } from './company.js';
import { publishCompany } from './cloud.js';
import { openPitch } from './pitch.js';
import { reliability, level, city, career } from '../state.js';
import { cr, fmt } from '../wallet.js';
import { shareCard } from '../cards.js';

// Création d'entreprise : secteur, nom, logo, positionnement, business plan,
// étages loués dans la tour du quartier et financement de départ.
const form = {
  name: '',
  sector: 'fintech',
  logo: 'bolt',
  color: LOGO_COLORS[0],
  positioning: 'equilibre',
  plan: { market: 'pmE', model: 'abo', costs: 'lean', ambition: 'growth' },
  floors: 1,
  finance: 'auto',
};

export function openCreate() {
  const gate = canFound();
  const rel = relational();
  const rent = FLOOR_RENT.slice(0, form.floors).reduce((a, b) => a + b, 0);
  const banner = gate.ok
    ? `<div class="card" style="border-color:rgba(120,200,150,.45)"><b>Conditions réunies</b><div class="muted">Niveau ${level()} · fiabilité ${reliability()} · réseau ${rel.n} — ${rel.label}</div></div>`
    : `<div class="card" style="border-color:rgba(217,115,107,.5)"><b>Pas encore éligible</b><div class="muted">${gate.why}. Il faut le niveau 40, une fiabilité de 60 et un capital de ${fmt(START_CAPITAL)} crédits (ou une levée de fonds).</div></div>`;

  sheet(
    'Créer mon entreprise',
    `${banner}
     <h4>Identité</h4>
     <div class="card">
       <input id="epCoName" maxlength="28" placeholder="Nom de l’entreprise" value="${form.name}" style="width:100%;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.14);color:#f4efe4;padding:11px 12px;font-family:inherit;font-size:14px">
       <div class="btnrow" id="epCoLogos">${LOGO_IDS.map((id) => `<button class="ghost" data-logo="${id}" style="padding:6px;line-height:0"><img src="${logoDataUrl(id, form.color)}" width="30" height="30" alt="${logoName(id)}"></button>`).join('')}</div>
       <div class="btnrow" id="epCoColors">${LOGO_COLORS.map((c) => `<button class="ghost" data-color="${c}" style="padding:4px;line-height:0"><span style="display:block;width:24px;height:24px;border-radius:50%;background:${c}"></span></button>`).join('')}</div>
     </div>
     <h4>Secteur</h4>
     <div class="card" id="epCoSectors">${SECTORS.map((s) => `<button class="ghost" data-sector="${s.id}" style="display:block;width:100%;text-align:left;margin-bottom:6px"><b>${s.name}</b><br><span class="muted" style="font-size:11.5px">${s.desc}</span></button>`).join('')}</div>
     <h4>Positionnement</h4>
     <div class="card" id="epCoPos">${POSITIONS.map((p) => `<button class="ghost" data-pos="${p.id}" style="display:block;width:100%;text-align:left;margin-bottom:6px"><b>${p.name}</b><br><span class="muted" style="font-size:11.5px">${p.desc}</span></button>`).join('')}</div>
     <h4>Business plan</h4>
     ${PLAN.map((step) => `<div class="card"><b>${step.title}</b><div class="muted">${step.sub}</div>
        <div class="btnrow" data-plan="${step.id}">${step.opts.map((o) => `<button class="ghost" data-opt="${o.id}" style="text-align:left"><b style="font-size:12.5px">${o.t}</b><br><span class="muted" style="font-size:11px">${o.why}</span></button>`).join('')}</div></div>`).join('')}
     <h4>Étages dans la tour du quartier</h4>
     <div class="card" id="epCoFloors">
       ${[1, 2, 3].map((n) => `<button class="ghost" data-floors="${n}" style="display:block;width:100%;text-align:left;margin-bottom:6px"><b>${n} étage${n > 1 ? 's' : ''}</b> · <span class="muted">${fmt(FLOOR_RENT.slice(0, n).reduce((a, b) => a + b, 0))} crédits de loyer</span></button>`).join('')}
     </div>
     <h4>Financement</h4>
     <div class="card" id="epCoFinance">
       <button class="ghost" data-fin="auto" style="display:block;width:100%;text-align:left;margin-bottom:6px"><b>Autofinancement</b> · <span class="muted">${fmt(START_CAPITAL)} crédits de ta poche (tu as ${fmt(cr())})</span></button>
       <button class="ghost" data-fin="loan" style="display:block;width:100%;text-align:left;margin-bottom:6px"><b>Prêt ${BANK.name}</b> · <span class="muted">${fmt(BANK.amount)} crédits, ${Math.round(BANK.rate * 100)} % sur ${BANK.months} mois</span></button>
       <button class="ghost" data-fin="round" style="display:block;width:100%;text-align:left"><b>Levée de fonds</b> · <span class="muted">pitch devant des investisseurs dans la salle 3D</span></button>
     </div>
     <div class="card" id="epCoSum"></div>
     <div class="btnrow"><button class="go" id="epCoCreate" style="flex:1" ${gate.ok ? '' : 'disabled'}>Fonder l’entreprise</button></div>`
  );
  wire();
}

function summary() {
  const rent = FLOOR_RENT.slice(0, form.floors).reduce((a, b) => a + b, 0);
  const sec = SECTORS.find((s) => s.id === form.sector);
  const pos = POSITIONS.find((p) => p.id === form.positioning);
  const start =
    form.finance === 'auto' ? START_CAPITAL : form.finance === 'loan' ? BANK.amount : 0;
  return `<b>${form.name || 'Sans nom'}</b> · ${sec.name} · ${pos.name}
    <div class="muted" style="margin-top:6px">Loyer ${fmt(rent)} · trésorerie de départ ${start ? fmt(start - rent) : 'issue de la levée'} · ${city().name}</div>`;
}

function refresh() {
  all('[data-logo]').forEach((b) => b.classList.toggle('go', b.dataset.logo === form.logo));
  all('[data-color]').forEach((b) => b.classList.toggle('go', b.dataset.color === form.color));
  all('[data-sector]').forEach((b) => b.classList.toggle('go', b.dataset.sector === form.sector));
  all('[data-pos]').forEach((b) => b.classList.toggle('go', b.dataset.pos === form.positioning));
  all('[data-floors]').forEach((b) => b.classList.toggle('go', Number(b.dataset.floors) === form.floors));
  all('[data-fin]').forEach((b) => b.classList.toggle('go', b.dataset.fin === form.finance));
  all('[data-plan]').forEach((box) => {
    const key = box.dataset.plan;
    box.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('go', b.dataset.opt === form.plan[key]));
  });
  const sum = q('#epCoSum');
  if (sum) sum.innerHTML = summary();
}

function wire() {
  const name = q('#epCoName');
  if (name)
    name.oninput = () => {
      form.name = name.value;
      refresh();
    };
  all('[data-logo]').forEach((b) => {
    b.onclick = () => {
      form.logo = b.dataset.logo;
      all('[data-logo]').forEach((x) => {
        const img = x.querySelector('img');
        if (img) img.src = logoDataUrl(x.dataset.logo, form.color);
      });
      refresh();
    };
  });
  all('[data-color]').forEach((b) => {
    b.onclick = () => {
      form.color = b.dataset.color;
      all('[data-logo]').forEach((x) => {
        const img = x.querySelector('img');
        if (img) img.src = logoDataUrl(x.dataset.logo, form.color);
      });
      refresh();
    };
  });
  all('[data-sector]').forEach((b) => {
    b.onclick = () => {
      form.sector = b.dataset.sector;
      refresh();
    };
  });
  all('[data-pos]').forEach((b) => {
    b.onclick = () => {
      form.positioning = b.dataset.pos;
      refresh();
    };
  });
  all('[data-plan]').forEach((box) => {
    const key = box.dataset.plan;
    box.querySelectorAll('[data-opt]').forEach((b) => {
      b.onclick = () => {
        form.plan[key] = b.dataset.opt;
        refresh();
      };
    });
  });
  all('[data-floors]').forEach((b) => {
    b.onclick = () => {
      form.floors = Number(b.dataset.floors);
      refresh();
    };
  });
  all('[data-fin]').forEach((b) => {
    b.onclick = () => {
      form.finance = b.dataset.fin;
      refresh();
    };
  });
  const create = q('#epCoCreate');
  if (create) create.onclick = start;
  refresh();
}

function start() {
  if (!form.name.trim()) {
    toast('Donne un nom à ton entreprise');
    return;
  }
  const payload = {
    name: form.name,
    sector: form.sector,
    logo: form.logo,
    color: form.color,
    positioning: form.positioning,
    plan: Object.assign({}, form.plan),
    floors: form.floors,
    finance: form.finance,
  };
  if (form.finance === 'round') {
    openPitch(payload, (res) => {
      if (!res) {
        openCreate();
        return;
      }
      launch(Object.assign({}, payload, { raised: res.amount }));
    });
    return;
  }
  launch(payload);
}

function launch(payload) {
  const out = found(payload);
  if (!out.ok) {
    toast(out.why);
    openCreate();
    return;
  }
  const co = out.company;
  publishCompany(co);
  shareCard({
    badge: 'Nouvelle entreprise',
    name: co.name,
    lines: [SECTORS.find((s) => s.id === co.sector).name, city().name, `${co.floors.length} étage${co.floors.length > 1 ? 's' : ''}`],
    text: `${co.name} rejoint EpicurIA à ${city().name} : ${SECTORS.find((s) => s.id === co.sector).name}, ${co.floors.length} étage(s) dans la tour du quartier.`,
    action: { label: 'Ouvrir mon entreprise', onClick: () => import('./dashboard.js').then((m) => m.openStartup()) },
  });
  // Le siège apparaît aussitôt dans le quartier des affaires.
  import('../district/scene.js').then((m) => {
    try {
      m.rebuildDistrict();
    } catch (e) {}
  });
  toast(`🏢 ${co.name} est créée`);
}