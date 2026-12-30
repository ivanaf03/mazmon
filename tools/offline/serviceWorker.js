const HOME = '/index.html';
const BYPASS = 'no-store';

async function answer(request, pathname) {
  const path = pathname === '/' ? HOME : pathname;
  return (await caches.match(path, { ignoreVary: true })) ?? fetch(request);
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  const isOurs = request.method === 'GET' && origin === self.location.origin;
  if (isOurs && request.cache !== BYPASS) event.respondWith(answer(request, pathname));
});
