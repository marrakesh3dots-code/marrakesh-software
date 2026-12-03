/* Service worker. __VERSION__ and __ASSETS__ are filled in at build time. */
const CACHE = 'mkerp-__VERSION__';
const ASSETS = __ASSETS__;
const BASE = new URL(self.registration.scope).pathname;

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mkerp-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// The page asks before updating, so nobody loses a half-made bill.
self.addEventListener('message', (e) => { if (e.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // API responses are never cached: no customer data is stored here, and no write is ever faked.
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(async () => (await caches.match(BASE + 'index.html')) || caches.match(BASE + 'offline.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* keep defaults */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Marrakesh Salon', { body: 'Open the app for details.', icon: BASE + 'icons/icon-192.png', badge: BASE + 'icons/icon-32.png', data: { link: d.link || '/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const link = new URL(e.notification.data.link.replace(/^\//, ''), self.registration.scope);
  if (link.origin !== location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => (cs[0] ? cs[0].focus().then((c) => c.navigate(link.href)) : self.clients.openWindow(link.href))));
});
