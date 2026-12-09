import { deviceCode, g, setG, t } from './store.js';
import { sheet, q, shareRow, wireShare, link, playerName, toast } from './ui.js';
import { card } from '../career/state.js';

// Code de parrainage et programme Ambassadeurs.
export const AMBASSADOR_AT = 10;

export const myCode = () => deviceCode();
export const followers = () => Math.max(0, Math.round(g().followers || 0));
export const isAmbassador = () => followers() >= AMBASSADOR_AT || !!g().ambassador;

async function api(action, payload) {
  const b44 = window.base44;
  if (!b44 || !b44.functions) return null;
  try {
    const r = await b44.functions.invoke('growthReferral', Object.assign({ action }, payload || {}));
    return (r && r.data) || r || null;
  } catch (e) {
    return null;
  }
}

// Le compte porte le code : on récupère le compteur réel de filleuls.
export async function sync() {
  const local = deviceCode();
  const r = await api('code', { code: local });
  if (!r || !r.code) return;
  setG({ code: r.code, followers: r.count || 0, ambassador: !!r.ambassador });
  if (r.ambassador && !g().ambassadorSeen) {
    setG({ ambassadorSeen: true });
    toast(t('🏅 Badge Ambassadeur débloqué', '🏅 Ambassador badge unlocked'));
  }
}

// Appelé quand un filleul crée son compte : le parrain reçoit 200 crédits.
export async function claim(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean || clean === myCode()) return;
  setG({ pendingCode: clean });
  const r = await api('claim', { code: clean });
  // Le code reste en attente tant que le filleul n'a pas joué : le parrainage
  // sera enregistré plus tard, à la première progression validée.
  if (r && r.ok && !r.pending) {
    setG({ pendingCode: '' });
    toast(t('Parrainage enregistré, merci !', 'Referral recorded, thank you!'));
  }
}

export async function claimPending() {
  const pending = g().pendingCode;
  if (pending) await claim(pending);
}

export function inviteLink() {
  return link('/', { par: myCode() });
}

export function openShare() {
  const code = myCode();
  const url = inviteLink();
  const count = followers();
  const pct = Math.min(100, Math.round((count / AMBASSADOR_AT) * 100));
  const text = t(
    `Rejoins-moi dans la tour EpikurIA, la carrière se joue là. Mon code : ${code}`,
    `Join me in the EpikurIA tower, where careers are made. My code: ${code}`
  );
  sheet(
    t('Parrainage', 'Referral'),
    `<div class="card"><b>${t('Ton code', 'Your code')}</b>
       <div class="code" style="margin-top:8px">${code}</div>
       <div class="muted" style="margin-top:8px">${t(
         'Partage-le dans ton entreprise, ton école, tes réseaux professionnels ou ton association. Chaque ami qui crée son compte te rapporte 200 crédits.',
         'Share it at work, at school, in your professional networks or your association. Every friend who creates an account earns you 200 credits.'
       )}</div></div>
     <div class="card"><b>${count} ${t('filleul', 'referral')}${count > 1 ? 's' : ''} ${t('actif', 'active')}${count > 1 ? 's' : ''}</b>
       <div class="muted" style="margin-top:4px">${isAmbassador() ? t('Badge Ambassadeur obtenu', 'Ambassador badge unlocked') : `${AMBASSADOR_AT - count} ${t('avant le badge Ambassadeur et la tenue exclusive', 'to go before the Ambassador badge and the exclusive outfit')}`}</div>
       <div class="bar"><i style="width:${pct}%"></i></div>
       ${isAmbassador() ? `<div class="btnrow"><button class="go" id="epAmb">${t('Porter la tenue Ambassadeur', 'Wear the Ambassador outfit')}</button></div>` : ''}
     </div>
     ${shareRow(text, url)}
     <div class="btnrow"><button class="ghost" data-copy>${t('Copier mon lien', 'Copy my link')}</button></div>`
  );
  wireShare(text, url);
  const amb = q('#epAmb');
  if (amb) amb.onclick = wearAmbassador;
}

// Tenue exclusive : or et noir, réservée aux ambassadeurs.
export function wearAmbassador() {
  if (!isAmbassador()) return;
  try {
    const s = (0, eval)('S');
    if (s && s.look) {
      s.look.outfit = '#e9c37a';
      s.look.outfit2 = '#1b1226';
      s.look.top = 'smoking';
      s.look.accs = Array.from(new Set([...(s.look.accs || []), 'jewel']));
      if (typeof window.save === 'function') window.save();
    }
  } catch (e) {}
  toast(t('Tenue Ambassadeur portée', 'Ambassador outfit on'));
}

export function grantAmbassador() {
  if (!isAmbassador()) return;
  card('ambassadeur', `Badge Ambassadeur · ${followers()} filleuls`);
}