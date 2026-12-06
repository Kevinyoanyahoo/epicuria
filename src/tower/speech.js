import naturalVoice from '@/tower/speechVoices.js';
import { unlockSpeech, stopSpeech, playSpeech } from '@/tower/speechPlayer.js';

const cache = new Map();
let revision = 0;
let warned = false;
const loading = (value) => { const dialog = document.getElementById('dialog'); if (dialog) dialog.dataset.voiceLoading = String(value); };
export function stop() { revision++; loading(false); stopSpeech(); }
export async function speak(text, female = false, language = 'fr') {
  stop();
  const current = revision;
  const clean = String(text || '').replace(/[💡«»★⏱]/g, '').replace(/—/g, ',').replace(/\s+/g, ' ').trim().slice(0, 900);
  if (!clean) return;
  const isCurrent = () => current === revision;
  try {
    const client = window.base44;
    const authenticated = client && await client.auth.isAuthenticated();
    if (!isCurrent()) return;
    if (!authenticated) {
      if (!naturalVoice(clean, female, language)) throw new Error('Connecte-toi à ton compte pour utiliser la voix naturelle en ligne.');
      return;
    }
    loading(true);
    const key = `${language}|${female}|${clean}`;
    if (!cache.has(key)) {
      if (cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(key, client.functions.invoke('dialogueSpeech', { text: clean, female, language }).then(({ data }) => {
        if (!data?.url) throw new Error('Voix indisponible.');
        return data.url;
      }).catch((error) => { cache.delete(key); throw error; }));
    }
    const url = await cache.get(key);
    if (isCurrent()) await playSpeech(url, isCurrent);
  } catch (error) {
    if (isCurrent() && !naturalVoice(clean, female, language) && !warned) {
      warned = true;
      window.toast2?.(error.message || 'Voix indisponible. Appuie sur Écouter pour réessayer.');
    }
  } finally { if (isCurrent()) loading(false); }
}
export default function installSpeech() {
  // Les voix du téléphone arrivent après le chargement : on les prépare.
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
  } catch (e) {}
  window.epSpeech = { play: speak, stop };
  window.addEventListener('pointerdown', unlockSpeech, { passive: true });
  window.addEventListener('keydown', unlockSpeech, { passive: true });
  window.addEventListener('pagehide', stop);
}