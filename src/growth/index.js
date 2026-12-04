import { installLight } from './light.js';
import { installA11y, openA11y } from './a11y.js';
import { installThread } from './thread.js';
import { shareChallenge, readChallenge, openIncoming } from './challenge.js';
import { openShare, claim, claimPending, sync, myCode, isAmbassador } from './referral.js';
import { afterHire } from './guest.js';
import { installRetention } from './retention.js';
import { installCoachHook } from './coach.js';
import { setTrack, setCity, S } from '../career/state.js';

// Adoption d'EpicurIA : invité, défi entre amis, parrainage, confort, accessibilité, fil rouge.
export function installGrowth() {
  if (window.EPGrowth) return;

  installLight();
  installA11y();
  installThread();
  installRetention();
  installCoachHook();

  function joinTower(trackId) {
    const s = S();
    if (s && !s.city) setCity('kinshasa');
    if (trackId) setTrack(trackId);
    const title = document.getElementById('sTitle');
    if (title && title.classList.contains('on')) {
      const b = document.getElementById('bNew');
      if (b) b.click();
    }
    setTimeout(() => {
      if (window.EPCareer) window.EPCareer.district();
    }, 1100);
  }

  window.EPGrowth = {
    challenge: (score, max) => shareChallenge(score, max),
    afterHire,
    claim,
    joinTower,
    share: openShare,
    a11y: openA11y,
    code: myCode,
    ambassador: isAmbassador,
  };

  const params = new URLSearchParams(window.location.search);
  const par = params.get('par');
  if (par) claim(par);
  claimPending();
  sync();

  const ch = readChallenge();
  if (ch) {
    // Le défi s'ouvre une fois l'écran de connexion refermé (jeu sans compte accepté).
    const open = () => {
      if (document.getElementById('b44gate')) {
        setTimeout(open, 700);
        return;
      }
      openIncoming(ch);
    };
    setTimeout(open, 1400);
  }
}