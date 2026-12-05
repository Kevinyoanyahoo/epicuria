import { createClient } from '@base44/sdk';

// Le pont du jeu (src/bridge.js) crée déjà un client authentifié et l'expose sur
// window.base44 : on le réutilise pour partager le même jeton de session.
const shared = typeof window !== 'undefined' ? window.base44 : null;

export const base44 = shared || createClient({ appId: import.meta.env.VITE_BASE44_APP_ID });