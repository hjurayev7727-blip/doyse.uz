// doyse.uz — video ma'ruzalar (28-poll 15-savol): har videoning boshi bepul (Pages: /video/<k>-boshi.mp4), to'liq video — R2 (binding VID),
// faqat Premium/ustozga 3 soatlik imzoli havola orqali. GET /api?action=vid&k=&e=&s= — Range (206) bilan oqim, video ichida o'tish ishlaydi.
import { who, webWho } from './sayt.mjs';
import { ugPremium, ugTeacher } from './sayt3.mjs';
import { now } from './util.mjs';

const KEYS = new Set(['jh-m08']); // R2 da to'liq videosi bor mavzular
// 12.12 (Sultan): Sertifikat kitoblari — R2 «kitob/<id>.pdf», faqat ro'yxatdan o'tganlarga, xuddi shu imzoli havola bilan.
// Fayllar: apps/api/kitob/*.pdf, deploy.yml ular o'zgarganda R2 ga yuklaydi.
const KITOB = new Set(['qonunchilik-1', 'qonunchilik-2', 'dha']);
// 12.12 12:00 (Sultan): PDF yuklab olinmasin — saytda o'quvchi oyna tayyor bo'lguncha to'g'ridan-to'g'ri PDF berilmaydi.
const KITOB_OCHIQ = false;
const kitobmi = k => KITOB_OCHIQ && k.startsWith('kitob/') && KITOB.has(k.slice(6));
const TTL = 3 * 3600e3,
  enc = new TextEncoder();
async function sig(env, k, e) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode('vid|' + (env.TG_SECRET || '')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const b = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(k + '|' + e)));
  return Array.from(b.slice(0, 16), x => x.toString(16).padStart(2, '0')).join('');
}

export const PUBLIC_VIDEO = {
  async 'web.vid.url'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const k = String(b.k || '');
    if (!KEYS.has(k)) return { err: 'k' };
    if (!S.env?.VID || !S.env?.TG_SECRET) return { err: 'off' };
    if (!(await ugPremium(S, s.tg)) && !(await ugTeacher(S, s.tg))) return { err: 'prem' };
    const e = now() + TTL;
    return { ok: 1, url: '/api?action=vid&k=' + k + '&e=' + e + '&s=' + (await sig(S.env, k, e)) };
  },
  async 'web.kitob.url'(S, b) {
    const s = await webWho(S, b);
    if (!s?.tg) return { err: 'auth' };
    const k = 'kitob/' + String(b.id || '');
    if (!kitobmi(k)) return { err: 'k' };
    if (!S.env?.VID || !S.env?.TG_SECRET) return { err: 'off' };
    const e = now() + TTL;
    return { ok: 1, url: '/api?action=vid&k=' + encodeURIComponent(k) + '&e=' + e + '&s=' + (await sig(S.env, k, e)) };
  },
};

export async function vidServe(req, env, u) {
  const k = u.searchParams.get('k') || '',
    e = Number(u.searchParams.get('e')) || 0,
    s = u.searchParams.get('s') || '';
  const pdf = kitobmi(k);
  if (
    (!KEYS.has(k) && !pdf) ||
    !env.VID ||
    !env.TG_SECRET ||
    e < now() ||
    e > now() + TTL + 6e4 ||
    s !== (await sig(env, k, e))
  )
    return new Response('forbidden', { status: 403 });
  const o = await env.VID.get(k + (pdf ? '.pdf' : '.mp4'), { range: req.headers });
  if (!o) return new Response('not found', { status: 404 });
  const h = new Headers({
    'Content-Type': pdf ? 'application/pdf' : 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  });
  h.set('etag', o.httpEtag);
  if (pdf) h.set('Content-Disposition', 'inline; filename="' + k.slice(6) + '.pdf"');
  const r = req.headers.has('range') ? o.range : null;
  if (!r) {
    h.set('Content-Length', String(o.size));
    return new Response(o.body, { status: 200, headers: h });
  }
  const off = 'suffix' in r ? o.size - r.suffix : (r.offset ?? 0),
    len = 'suffix' in r ? r.suffix : (r.length ?? o.size - off); // bytes=a-b | a- | -n
  h.set('Content-Range', 'bytes ' + off + '-' + (off + len - 1) + '/' + o.size);
  h.set('Content-Length', String(len));
  return new Response(o.body, { status: 206, headers: h });
}
