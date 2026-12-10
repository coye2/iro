const CACHE = 'iro-v5-14';
const VOICE_CACHE = 'iro-voice-v1'; // Iro's recorded voice clips, kept once heard
const LIBRARY_CACHE = 'iro-library-v1'; // streamed pages a kid has opened, kept for offline
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './pages.js',
  './library.js',
  './learn.js',
  './voice.js',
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
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE && key !== LIBRARY_CACHE && key !== VOICE_CACHE).map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/voice/')) {
    event.respondWith(caches.open(VOICE_CACHE).then(cache => cache.match(event.request).then(hit => hit || fetch(event.request).then(response => {
      if (response.ok) cache.put(event.request, response.clone());
      return response;
    }))));
    return;
  }
  if (url.pathname.includes('/oc/')) {
    // Pages and thumbnails from Openclipart: use the saved copy if there is one, otherwise stream and keep it.
    event.respondWith(caches.open(LIBRARY_CACHE).then(cache => cache.match(event.request).then(hit => hit || fetch(event.request).then(response => {
      if (response.ok) cache.put(event.request, response.clone());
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
