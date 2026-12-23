// Cache de l'application pour un démarrage rapide et hors ligne. Les données passent par Firebase.
const CACHE = 'pepite-budget-v162';
const SHELL = ['./', './index.html', './app.js', './budget.js', './journal.js', './legal.js', './mascot.js', './logo.js', './pepites.js', './config.js', './app.css', './vendor/idiomorph.esm.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './fonts/fredoka-latin-500-normal.woff2', './fonts/fredoka-latin-600-normal.woff2', './fonts/fredoka-latin-700-normal.woff2', './fonts/nunito-latin-600-normal.woff2', './fonts/nunito-latin-700-normal.woff2', './fonts/nunito-latin-800-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== PARTAGE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Captures partagées depuis l'appli bancaire (Android) : mises de côté le temps que l'appli les lise.
const PARTAGE = 'pepite-partage';
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.origin === location.origin && u.searchParams.has('partage')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData(), c = await caches.open(PARTAGE);
        for (const k of await c.keys()) await c.delete(k);
        let i = 0; for (const f of fd.getAll('captures')) if (f && f.type && f.type.startsWith('image/')) await c.put(`./partage/${i++}`, new Response(f, { headers: { 'Content-Type': f.type } }));
      } catch (err) { /* rien à lire : l'appli s'ouvre normalement */ }
      return Response.redirect('./?partage=1', 303);
    })());
    return;
  }

  const mine = u.origin === location.origin || u.hostname === 'www.gstatic.com';
  if (e.request.method !== 'GET' || !mine) return;
  // Même origine : on revalide toujours auprès du serveur (GitHub Pages met 10 min de cache HTTP).
  const req = u.origin === location.origin ? new Request(e.request, { cache: 'no-cache' }) : e.request;
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});

// Notifications envoyées par la tâche planifiée : échéances à venir, point du mois, petit rappel de saisie.
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(m.title || 'Pépite Épargne', {
    body: m.body || '', icon: './icons/icon-192.png', badge: './icons/favicon-48.png', tag: m.tag || 'pepite-epargne', data: { url: m.url || './' }, lang: 'fr'
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(self.registration.scope) && 'focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
