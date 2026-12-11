// كاش للصور والملفات الثابتة حتى يفتح التطبيق بسرعة. الداتا (Supabase) ما بتنكاش
const V = 'mz-v2';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.startsWith('/a/') || u.pathname.startsWith('/assets/') || /\.(png|webp|woff2?)$/.test(u.pathname)) {
    e.respondWith(caches.open(V).then(async (c) => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  // الصفحة نفسها: من الشبكة أول، وإذا ما في نت من الكاش
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => { caches.open(V).then((c) => c.put('/', r.clone())); return r; }).catch(() => caches.match('/')));
  }
});

// الإشعارات: العنوان والنص بس، بلا محتوى الرسالة
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'مساحتنا', { body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', tag: d.tag || 'mz', renotify: true, data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { for (const c of cs) { if ('focus' in c) return c.focus(); } return self.clients.openWindow((e.notification.data && e.notification.data.url) || '/'); }));
});
