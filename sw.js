const CACHE = 'csms-v23-22';
const FILES = ['./','./index.html','./style.css','./script.js','./letterhead.js','./logo.png','./shield.png','./icon-192.png','./icon-512.png','./manifest.json'];
/* the online-data library, kept on the device so the app can open without internet (same version as index.html) */
const SDK = ['app','auth','storage','firestore'].map(n => 'https://www.gstatic.com/firebasejs/13.4.0/firebase-' + n + '.js');
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))).then(() => c.addAll(SDK).catch(() => {})))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (SDK.includes(u.href)) { e.respondWith(caches.match(u.href).then(hit => hit || fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(u.href, copy)); } return r; }))); return; }
  if (u.origin !== self.location.origin) return;
  /* network first; the newest copy is kept for offline use */
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.status === 200 && !/(version|updates)\.json$/.test(u.pathname)) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(u.origin + u.pathname, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
