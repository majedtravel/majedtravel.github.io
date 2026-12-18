/* service worker — app shell cache, offline fallback */
const V = 'mt-talabat-v4';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './assets/css/app.css', './assets/css/thread.css',
  './assets/js/config.js', './assets/js/demo-data.js', './assets/js/storage.js',
  './assets/js/confirma.js', './assets/js/notify.js', './assets/js/thread.js', './assets/js/app.js',
  './assets/fonts/cairo-arabic.woff2', './assets/fonts/cairo-latin.woff2',
  './assets/img/logo.png', './assets/img/icon-192.png', './assets/img/icon-512.png',
  './assets/img/demo-pay-link.png', './assets/img/demo-invoice.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    const copy = res.clone();
    caches.open(V).then(c => c.put(req, copy)).catch(() => {});
    return res;
  }).catch(() => caches.match('./index.html'))));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow('./index.html');
  }));
});
