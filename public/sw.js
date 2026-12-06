// Service worker d'EpikurIA : rend l'app installable sur l'écran d'accueil, sans
// jamais garder une ancienne version. Chaque mise à jour prend la main tout de
// suite et efface les caches laissés par les versions précédentes.
const VERSION = 'epikuria-v3';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Aucun fichier n'est mis en cache : le jeu charge toujours sa dernière version.
self.addEventListener('fetch', () => {});
