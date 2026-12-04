import { sheet, q, toast } from '../growth/ui.js';
import { city } from './state.js';
import { cityInfo } from './cities.js';

// Cartes LinkedIn : statut de Boss, ouverture d'une filiale, titre d'Ambassadeur.
const URL = 'https://epicuria.base44.app';

export function shareCard({ badge, name, lines, text, action }) {
  const body = text || `${name} · ${badge} · EpicurIA ${URL}`;
  sheet(
    'Carte LinkedIn',
    `<div class="card" style="border-color:rgba(233,195,122,.6);background:linear-gradient(160deg,rgba(233,195,122,.22),rgba(233,195,122,.04))">
      <div class="pill">${badge}</div>
      <div class="big" style="margin-top:8px">${name}</div>
      <div class="muted">${(lines || []).join(' · ')}</div>
    </div>
    <div class="btnrow"><button class="go" id="epCardLi" style="flex:1">Partager sur LinkedIn</button></div>
    <div class="btnrow"><button class="ghost" id="epCardCopy" style="flex:1">Copier le texte</button></div>
    ${action ? `<div class="btnrow"><button class="go" id="epCardNext" style="flex:1">${action.label}</button></div>` : ''}`
  );
  const li = q('#epCardLi');
  if (li) li.onclick = () => window.open('https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(body), '_blank');
  const nx = q('#epCardNext');
  if (nx && action && typeof action.onClick === 'function') nx.onclick = () => action.onClick();
  const cp = q('#epCardCopy');
  if (cp)
    cp.onclick = async () => {
      try {
        await navigator.clipboard.writeText(body);
        toast('Texte copié');
      } catch (e) {
        toast('Copie indisponible');
      }
    };
}

export function branchCard(branch, ownerName, lv) {
  const info = cityInfo(branch.city);
  const name = ownerName || 'Un Boss';
  shareCard({
    badge: 'Nouvelle filiale',
    name,
    lines: [`${branch.name || 'Filiale'} · ${info.country}`, `étage ${branch.floor}`, `niveau ${lv}`],
    text: `${name} ouvre une filiale à ${branch.city} sur EpicurIA (étage ${branch.floor}, équipe de ${(branch.team || []).length}). ${URL}`,
  });
}

export function ambassadorCard(ownerName, lv) {
  const info = cityInfo(city().id);
  shareCard({
    badge: info.title,
    name: ownerName || 'Un Boss',
    lines: ['EpicurIA', city().name, `niveau ${lv}`],
    text: `${ownerName || 'Un Boss'} devient ${info.title} sur EpicurIA, dans le trio de tête des Boss de ${city().name} (niveau ${lv}). ${URL}`,
  });
}