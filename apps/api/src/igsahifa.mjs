// 26.12 (Sultan: «nega follower ko'paymayapti yoki follow bosish sahifasini ochmaydimi»):
// Telegram tugmalari instagram.com ni Telegram ichki brauzerida ochadi — u yerda Instagram'ga kirilmagan, «Follow» login so'raydi,
// ilova ochilmaydi. Shu sahifa Instagram ILOVASINI ochadi (iOS: instagram://, Android: intent://), bo'lmasa veb sahifaga o'tadi.
// Har ochilish kv 'ig_bos' da sanaladi (tugma bosilganini o'lchash uchun).
import { kvUpdate } from './util.mjs';

export const IG_USER = 'doyse.uz';
const WEB = 'https://www.instagram.com/' + IG_USER + '/';
const IOS = 'instagram://user?username=' + IG_USER;
const AND =
  'intent://instagram.com/_u/' +
  IG_USER +
  '/#Intent;package=com.instagram.android;scheme=https;S.browser_fallback_url=' +
  encodeURIComponent(WEB) +
  ';end';

const HTML = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Doyse — Instagram</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:Inter,system-ui,sans-serif;background:#fff;color:#0F172A}
.k{max-width:360px;padding:28px;text-align:center}.i{width:72px;height:72px;margin:0 auto 14px;border-radius:20px;
background:linear-gradient(135deg,#feda75,#fa7e1e 35%,#d62976 65%,#962fbf)}h1{font-size:20px;margin:0 0 8px}p{color:#64748b;margin:0 0 18px}
a{display:block;padding:14px;border-radius:14px;font-weight:700;text-decoration:none;margin-top:10px}
.a{background:#FFC800;color:#0F172A}.b{border:2px solid #e2e8f0;color:#0F172A}</style></head><body><div class="k">
<div class="i"></div><h1>@${IG_USER}</h1><p>Instagram ochilmoqda… Ochilmasa, pastdagi tugmani bosing va «Follow» ni bosing.</p>
<a class="a" id="app" href="${IOS}">Instagram ilovasida ochish</a><a class="b" href="${WEB}">Brauzerda ochish</a></div>
<script>(function(){var ua=navigator.userAgent,an=/Android/i.test(ua),ios=/iPhone|iPad|iPod/i.test(ua),app=an?${JSON.stringify(AND)}:${JSON.stringify(IOS)};
document.getElementById('app').href=app;if(!an&&!ios){location.replace(${JSON.stringify(WEB)});return}
location.href=app;setTimeout(function(){if(!document.hidden)location.replace(${JSON.stringify(WEB)})},1800)})()</script></body></html>`;

export function igSahifa(env, ctx, S) {
  ctx?.waitUntil?.(kvUpdate(S, 'ig_bos', 0, n => (Number(n) || 0) + 1).catch(() => {}));
  return new Response(HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
