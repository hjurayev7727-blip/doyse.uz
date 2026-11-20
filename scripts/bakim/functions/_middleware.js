// «Sayt tayyorlanmoqda» (egasi 20.11): doyse.uz veb-sahifalari 503 + Retry-After bilan bitta oynacha beradi (Google reytingni saqlaydi).
// /api*, bot, Mini App, A+ va to'lov — boshqa Worker/domenlarda, bu yerga kelmaydi.
const OCH = new Set(['/favicon.svg', '/favicon.ico', '/icon-192.png', '/icon-512.png', '/robots.txt']);
// Eski service worker (keshdan eski saytni berardi) o'zini o'chiradi va keshni tozalaydi
const KILL = "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())await caches.delete(k);await self.registration.unregister();for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url)})()));";
export async function onRequest({ request, next, env }) {
  const u = new URL(request.url);
  if (u.pathname === '/sw.js') return new Response(KILL, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' } });
  if (OCH.has(u.pathname)) return next();
  const page = await env.ASSETS.fetch(new Request(new URL('/', u), { headers: { accept: 'text/html' } }));
  return new Response(page.body, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'retry-after': '86400', 'cache-control': 'no-store' } });
}
