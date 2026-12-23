/* مصاريف — عامل الخدمة: التطبيق كيخدم بلا أنترنت بعد أول زيارة */
const CACHE = 'masarif-v2';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/fonts.css',
  './assets/css/app.css',
  './assets/js/i18n-core.js',
  './assets/js/i18n.js',
  './assets/js/app.js',
  './assets/fonts/plex-ar-400-arabic.woff2',
  './assets/fonts/plex-ar-400-latin.woff2',
  './assets/fonts/plex-ar-500-arabic.woff2',
  './assets/fonts/plex-ar-500-latin.woff2',
  './assets/fonts/plex-ar-600-arabic.woff2',
  './assets/fonts/plex-ar-600-latin.woff2',
  './assets/fonts/plex-ar-700-arabic.woff2',
  './assets/fonts/plex-ar-700-latin.woff2',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS).catch(function () { /* كمل حتى إلا طاح شي ملف */ });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* التنقل: قدّم الصفحة من الكاش، وإلا من الشبكة */
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then(function (hit) {
        return hit || fetch(req).catch(function () { return caches.match('./index.html'); });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
    })
  );
});
