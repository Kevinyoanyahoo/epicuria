import { base44 } from '@/api/base44Client';

// Les crédits et l'XP sont vérifiés par le serveur : au chargement d'une partie,
// on reprend la valeur validée, jamais celle écrite dans le navigateur.
const readS = () => {
  try {
    return (0, eval)('S');
  } catch (e) {
    return window.S || null;
  }
};

export function installProgressGuard() {
  let done = false;
  let tries = 0;

  const apply = async () => {
    const s = readS();
    if (!s || !s.name) return;
    let authed = false;
    try {
      authed = await base44.auth.isAuthenticated();
    } catch (e) {
      authed = false;
    }
    if (!authed) {
      done = true;
      return;
    }
    try {
      const res = await base44.functions.invoke('saveProgress', { cr: s.cr, pts: s.pts });
      const v = res && res.data;
      if (v && typeof v.cr === 'number') {
        done = true;
        if (v.cr !== s.cr) s.cr = v.cr;
        if (typeof v.pts === 'number' && v.pts !== s.pts) s.pts = v.pts;
        if (typeof window.save === 'function') window.save();
      }
    } catch (e) {}
  };

  const timer = setInterval(() => {
    if (done || ++tries > 20) {
      clearInterval(timer);
      return;
    }
    apply();
  }, 3000);
}