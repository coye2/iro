const CACHE = 'iro-v5-3';
const LIBRARY_CACHE = 'iro-library-v1'; // streamed pages a kid has opened, kept for offline
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './pages.js',
  './library.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/icon-maskable-512.png',
  './icons/favicon-32.png',
  './icons/mascot.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE && key !== LIBRARY_CACHE).map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).hostname === 'openclipart.org') {
    // Pages and thumbnails from Openclipart: use the saved copy if there is one, otherwise stream and keep it.
    event.respondWith(caches.open(LIBRARY_CACHE).then(cache => cache.match(event.request).then(hit => hit || fetch(event.request).then(response => {
      if (response.ok && response.type === 'cors') cache.put(event.request, response.clone());
      return response;
    }))));
    return;
  }
  event.respondWith(
    fetch(event.request).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
      return response;
    }).catch(() => caches.match(event.request).then(cached => cached || caches.match('./index.html')))
  );
});
