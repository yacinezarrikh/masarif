/* مصاريف — عامل الخدمة
   القاعدة: هاد العامل ما عمرو يمنع الصفحة من الظهور.
   إلا طاحت الشبكة و الكاش خاوي، كيرجع صفحة بسيطة فيها «عاود جرب»، ماشي خطأ. */

const CACHE = 'masarif-v14';
const PREFIX = 'masarif-';
const NAV_TIMEOUT = 5000;

const ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './manifest.webmanifest',
  './assets/css/fonts.css',
  './assets/css/app.css',
  './assets/js/i18n-core.js',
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

/* صفحة بديلة كتظهر غير إلا كان الأنترنت طايح و الكاش خاوي */
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<title>مصاريف</title><style>' +
  'body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f4ee;color:#17211c;' +
  'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;padding:24px}' +
  '@media (prefers-color-scheme:dark){body{background:#0e1412;color:#eef2ee}a{color:#5ec79a}}' +
  'h1{font-size:20px;margin:0 0 8px}p{color:#6d7a72;font-size:14.5px;line-height:1.7;margin:0 0 20px}' +
  'a{display:inline-block;min-height:48px;line-height:48px;padding:0 24px;border-radius:14px;' +
  'background:#12543c;color:#fff;text-decoration:none;font-weight:600}' +
  '</style></head><body><div><h1>ما كاينش الأنترنت دابا</h1>' +
  '<p>مصاريف كيخدم بلا أنترنت، و لكن هاد المرة ما لقيناش النسخة المحفوظة.<br>عاود جرب ملي يرجع الاتصال.</p>' +
  '<a href="./index.html">عاود جرب</a></div></body></html>';

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* كل ملف بوحدو: إلا طاح واحد ما كيطيحش الكاش كامل */
      return Promise.all(ASSETS.map(function (url) {
        return cache.add(url).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); }).catch(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      /* كنمسحو غير كاشات مصاريف. الأصل مشترك بين 6 تطبيقات: مسح كلشي كيطيّح
         الكاش ديال التطبيقات الأخرى اللي على نفس الدومين. */
      return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }).catch(function () {})
  );
});

/* كنقراو غير من الكاش ديالنا، ماشي من كاشات تطبيقات أخرى على نفس الدومين */
function ownMatch(req) {
  return caches.open(CACHE).then(function (c) { return c.match(req); }).catch(function () { return null; });
}

function putInCache(req, res) {
  try {
    if (res && res.status === 200 && (res.type === 'basic' || res.type === 'default')) {
      var copy = res.clone();
      caches.open(CACHE).then(function (cache) { cache.put(req, copy); }).catch(function () {});
    }
  } catch (e) {}
  return res;
}

/* طلب صفحة: الشبكة أولاً (بمهلة)، بعدها الكاش، بعدها صفحة «عاود جرب» */
function handleNavigation(req) {
  var network = fetch(req).then(function (res) { return putInCache(req, res); });
  var timeout = new Promise(function (resolve) {
    setTimeout(function () { resolve(null); }, NAV_TIMEOUT);
  });

  return Promise.race([network, timeout]).then(function (res) {
    if (res) return res;
    /* الشبكة بطيئة: نعطيوه فرصة أخرى فورا، و فالحين نقراو من الكاش */
    return ownMatch(req).then(function (hit) {
      return hit || network;
    });
  }).catch(function () {
    return ownMatch(req).then(function (hit) {
      if (hit) return hit;
      return ownMatch('./index.html').then(function (index) {
        if (index) return index;
        return ownMatch('./').then(function (root) {
          if (root) return root;
          return new Response(OFFLINE_HTML, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
          });
        });
      });
    });
  }).catch(function () {
    return new Response(OFFLINE_HTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  });
}

/* الملفات اللي كتتبدل مع كل نسخة (HTML/CSS/JS): الشبكة أولاً، و الكاش احتياط.
   هادشي كيمنع تخلاط نسخة جديدة ديال HTML مع CSS قديم من الكاش. */
function isCode(url) {
  return /\.(html|css|js|webmanifest)$/.test(url.pathname) || url.pathname === '/' || url.pathname.slice(-1) === '/';
}

function handleCode(req) {
  return fetch(req).then(function (res) { return putInCache(req, res); })
    .catch(function () {
      return ownMatch(req).then(function (hit) {
        return hit || ownMatch('./index.html');
      });
    });
}

/* التصاور و الخطوط: الكاش أولاً، و كنجددو فـ الخلفية */
function handleAsset(req) {
  return ownMatch(req).then(function (hit) {
    var network = fetch(req).then(function (res) { return putInCache(req, res); }).catch(function () { return null; });
    if (hit) return hit;
    return network.then(function (res) {
      return res || new Response('', { status: 504, statusText: 'offline' });
    });
  });
}

self.addEventListener('fetch', function (event) {
  try {
    var req = event.request;
    if (req.method !== 'GET') return;

    var url;
    try { url = new URL(req.url); } catch (e) { return; }
    if (url.origin !== self.location.origin) return;

    if (req.mode === 'navigate') {
      event.respondWith(handleNavigation(req));
      return;
    }
    if (isCode(url)) {
      event.respondWith(handleCode(req));
      return;
    }
    event.respondWith(handleAsset(req));
  } catch (e) {
    /* ما كنديرو حتى شي حاجة: المتصفح يكمل بوحدو */
  }
});
