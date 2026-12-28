// Offline-Betrieb: zuerst Netz (damit Updates ankommen), sonst Zwischenspeicher.
const N = 'nexus-2', F = ['./', 'index.html', 'style.css', 'icon.svg', 'manifest.webmanifest', ...['data', 'world', 'sim', 'cosmos', 'missions', 'art', 'render', 'ui', 'main'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(N).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nexus-') && n !== N).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(N).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
