import { g, setG, t } from './store.js';
import { sheet, q, playerName } from './ui.js';

// Jouer sans compte : la progression reste sur l'appareil, le compte n'est
// demandé qu'après l'embauche, et la sauvegarde invitée y est rattachée.
export async function isGuest() {
  try {
    const claude = window.claude;
    if (!claude || typeof claude.use !== 'function') return true;
    const user = await claude.use('user');
    return !user;
  } catch (e) {
    return true;
  }
}

export async function afterHire() {
  if (g().saveAsked) return;
  if (!(await isGuest())) return;
  setG({ saveAsked: true });
  sheet(
    t('Sauvegarde ta carrière', 'Save your career'),
    `<div class="card"><b>${playerName()}, ${t('tu es embauché.', 'you are hired.')}</b>
       <div class="muted" style="margin-top:6px">${t(
         'Ta progression est pour l’instant sur cet appareil. Crée ton compte pour la retrouver sur ton téléphone et ton ordinateur, rejoindre les autres joueurs et recevoir tes crédits de parrainage.',
         'Your progress currently lives on this device. Create your account to keep it on your phone and computer, join other players and collect your referral credits.'
       )}</div></div>
     <div class="btnrow"><button class="go" id="epSaveGo" style="flex:1">${t('Créer mon compte', 'Create my account')}</button></div>
     <div class="btnrow"><button class="ghost" id="epSaveLater">${t('Plus tard', 'Later')}</button></div>`
  );
  const go = q('#epSaveGo');
  if (go)
    go.onclick = () => {
      // La sauvegarde locale est reprise par le compte à la connexion.
      if (typeof window.EPZ_LOGIN === 'function') {
        window.EPZ_LOGIN();
        return;
      }
      try {
        localStorage.setItem('epicuria.wantAccount', '1');
      } catch (e) {}
      window.location.reload();
    };
  const later = q('#epSaveLater');
  if (later) later.onclick = () => window.hideSheet && window.hideSheet();
}