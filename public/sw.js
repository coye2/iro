const CACHE = 'iro-v6-0';
const VOICE_CACHE = 'iro-voice-v2'; // Iro's recorded voice clips, kept once heard
const LIBRARY_CACHE = 'iro-library-v1'; // streamed pages a kid has opened, kept for offline
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './pages.js',
  './library.js',
  './library2.js',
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
    // Iro's voice plays through an <audio> element, and iPhones ask for audio in byte ranges and refuse a whole file
    // in reply: keep whole clips in the cache and answer each range from them.
    const whole = caches.open(VOICE_CACHE).then(cache => cache.match(url.href).then(hit => hit || fetch(url.href, { mode: 'cors' }).then(response => {
      if (response.ok && response.status === 200) cache.put(url.href, response.clone());
      return response;
    })));
    event.respondWith(whole.then(response => rangeOf(response, event.request.headers.get('range'))).catch(() => fetch(event.request)));
    return;
  }
  if (url.pathname.includes('/oc/') || (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/pages/'))) {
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

async function rangeOf(response, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || '');
  if (!m || !response.ok || response.status !== 200) return response;
  const body = await response.arrayBuffer(), size = body.byteLength;
  let start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  let end = m[1] !== '' && m[2] !== '' ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(body.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': response.headers.get('Content-Type') || 'audio/mpeg',
    'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes'
  } });
}
