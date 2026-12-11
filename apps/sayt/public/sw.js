// K9: eski saytning service worker'i va keshlarini tozalaydi. Yangi sayt oflayn kesh ishlatmaydi —
// fayllar nomida hash bor, brauzer keshi yetarli. Bu SW o'rnatilgach eski keshlarni o'chiradi, ochiq oynalarni bir marta yangilaydi va o'zini o'chiradi.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(
    (async () => {
      const k = await caches.keys();
      const edi = k.length > 0;
      await Promise.all(k.map(x => caches.delete(x)));
      await self.registration.unregister();
      if (edi) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
    })(),
  );
});
