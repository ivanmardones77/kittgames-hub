// Service worker de KITTGAMES HUB: recibe los avisos (Web Push) aunque la app esté cerrada.
// Si el jugador tiene la app delante, no enseña la notificación del sistema: se lo pasa a la app (aviso dentro).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'KITTGAMES HUB', body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'KITTGAMES HUB';
  const opts = {
    body: d.body || '', tag: d.tag || d.kind || 'kgh', renotify: !!d.tag,
    icon: 'icon-192.png', badge: 'badge-96.png',
    data: { url: d.url || '#', kind: d.kind || '' },
  };
  // Sticker: se ve grande en Android/Windows (image) y como miniatura en Mac (icon).
  if (d.image) { const img = new URL(d.image, self.registration.scope).href; opts.image = img; opts.icon = img; }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const front = wins.find((w) => w.visibilityState === 'visible' && w.focused);
    if (front && d.kind !== 'test') { front.postMessage({ type: 'kgh:push', title, body: opts.body, url: opts.data.url, kind: d.kind, image: opts.image }); return; }
    await self.registration.showNotification(title, opts);
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || '#', self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) { if (w.url.startsWith(self.registration.scope)) { await w.focus(); w.postMessage({ type: 'kgh:open', url }); return; } }
    await self.clients.openWindow(url);
  })());
});
