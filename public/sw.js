// Service worker minimal : rend l'app installable sur l'écran d'accueil,
// sans mise en cache agressive (le jeu doit toujours charger sa dernière version).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
