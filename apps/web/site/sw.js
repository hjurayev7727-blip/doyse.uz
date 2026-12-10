// Doyse SW v16 (11.12: /y, /jazo, /norma chetlab o'tiladi) · v15 (17.11: sahifa bo'lmagan so'rovga kelgan HTML keshlanmaydi) · v14 (16.11: hashli platforma.<hash>.js|css — keshdan birinchi) · v13 (30.10: /od/ chetlab o'tiladi) · v12 (10.10) — versiyali fayllar (?v=) keshdan birinchi (o'zgarmas), qolganlari network-first (3 s kutish), oflaynda keshdan.
// v9: sahifa uchun 4 s tarmoq kutish (sekin Wi-Fi da keshdan tez ochiladi), ?room=... manzillari
//     bitta kalitga keltiriladi (kesh cheksiz o'smaydi), API va WebSocket'ga tegilmaydi.
const C = 'doyse-v13'; // 29.11 (DOY-0035): Mini App qayta dizayni — eski versiya keshlari tozalanadi // 17.11: v11 da hashli JS o'rniga HTML (SPA fallback) keshlanib qolgan bo'lishi mumkin — tozalanadi   // tezlik-v6: eski keshlar activate da o'chiriladi

self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k)));
      await clients.claim();
    })(),
  );
});

// Kesh kaliti: sahifalar — query'siz (talaba.html?room=ABCDE -> /talaba), qolganlari — to'liq manzil
function keyOf(req, u) {
  if (req.mode === 'navigate') return new Request(u.origin + u.pathname.replace(/\.html$/, ''));
  return req;
}
const OFFLINE =
  '<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Doyse</title>' +
  '<body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px">' +
  '<div><p>Internet aloqasi yo‘q yoki sahifa ochilmadi.</p><p><a href="">Qayta urinish</a></p></div></html>';
function withTimeout(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u;
  try {
    u = new URL(req.url);
  } catch (err) {
    return;
  }
  if (u.origin !== location.origin) return;
  if (u.pathname.indexOf('/api') === 0) return;
  if (u.pathname.indexOf('/od/') === 0) return; // 30.10: ochiq dars (1,3 MB) — brauzerning o'zi yuklaydi, SW taymeri iframe'ni yiqitmasin
  if (/^\/(y|jazo|norma)(\/|$)/.test(u.pathname)) return; // 11.12: alohida Worker'lar (yo'qlama, jazo, norma) — SW tegmaydi, sekin Wi-Fi'da sahifa uzilmasin

  e.respondWith(
    (async () => {
      const key = keyOf(req, u),
        nav = req.mode === 'navigate';
      const fixed = u.searchParams.has('v') || /\/platforma\.[0-9a-f]{10}\.(js|css)$/.test(u.pathname); // 16.11: nomida tarkib hashi — o'zgarmas
      const html = r => /text\/html/.test(r.headers.get('content-type') || ''); // 17.11: fayl yo'q bo'lsa Pages index.html qaytaradi — JS/CSS o'rniga keshlanmasin
      if (!nav && fixed) {
        const hit = await caches.match(key);
        if (hit && !html(hit)) return hit;
      } // ?v= — fayl o'zgarsa versiya oshadi
      const net = fetch(req).then(async r => {
        if (r.redirected) {
          const body = await r.blob();
          r = new Response(body, { status: r.status, statusText: r.statusText, headers: r.headers });
        }
        if (r.ok && (r.type === 'basic' || r.type === 'default') && (nav || !html(r))) {
          const cp = r.clone();
          caches
            .open(C)
            .then(async c => {
              await c.put(key, cp);
              if (u.searchParams.has('v'))
                for (const k of await c.keys()) {
                  const x = new URL(k.url);
                  if (x.pathname === u.pathname && x.search !== u.search) c.delete(k);
                } // eski versiyalar to'planmasin
            })
            .catch(() => {});
        }
        return r;
      });
      // 29.11 tezlik: Mini App sahifasi keshdan darhol ochiladi, yangisi fonda olinadi (keyingi ochilishda ko'rinadi)
      if (nav && location.hostname === 'mini.doyse.uz') {
        const hit = await caches.match(key);
        if (hit) {
          e.waitUntil(net.catch(() => {}));
          return hit;
        }
      }
      try {
        return await withTimeout(net, nav ? 8000 : 3000); // 10.10 (poll #6): sekin tarmoqda eski sahifa yangi fayllar bilan aralashmasin
      } catch (err) {
        const hit = await caches.match(key);
        if (hit) return hit;
        try {
          return await net;
        } catch (e2) {} // keshda yo'q — tarmoqni oxirigacha kutamiz
        if (!nav) throw err;
        // 15.11: sahifa so'rovida xato tashlansa brauzerning o'z xato sahifasi chiqadi — keshdagi bosh sahifa (sayt: /talaba, Mini App: /), bo'lmasa qayta urinadigan sahifa
        return (
          (await caches.match(new Request(u.origin + '/talaba'))) ||
          (await caches.match(new Request(u.origin + '/'))) ||
          new Response(OFFLINE, {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
          })
        );
      }
    })(),
  );
});
