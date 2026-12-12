// doyse.uz — video ma'ruzalar (28-poll 15-savol): har videoning boshi bepul (Pages: /video/<k>-boshi.mp4), to'liq video — R2 (binding VID),
// faqat Premium/ustozga 3 soatlik imzoli havola orqali. GET /api?action=vid&k=&e=&s= — Range (206) bilan oqim, video ichida o'tish ishlaydi.
import { who, webWho } from './sayt.mjs';
import { ugPremium, ugTeacher } from './sayt3.mjs';
import { now } from './util.mjs';

const KEYS = new Set(['jh-m08']); // R2 da to'liq videosi bor mavzular
// 12.12 (Sultan): Sertifikat kitoblari faqat saytda o'qiladi, PDF berilmaydi (yuklab olinmasin). Har sahifa — rasm:
// R2 «kitob/<id>/<n>.jpg» (deploy.yml apps/api/kitob/*.pdf dan pdftoppm bilan yasaydi). web.kitob.och imzo beradi,
// GET /api?action=kb&id=&p=&m=&e=&s= bitta sahifani beradi (p ≤ m — ruxsat etilgan oxirgi sahifa).
const KITOB = { 'qonunchilik-1': 349, 'qonunchilik-2': 315, dha: 170 };
// 12.12 (Sultan): kirgan har kim boshidagi BEPUL betni o'qiydi, to'liq kitob — sotib olganga (D1 kv: «kb_<id>_<tg>»).
const BEPUL = 10;
export const kitobOlinganmi = async (S, tg, id) =>
  !!(await S.db
    ?.prepare('SELECT 1 FROM kv WHERE k = ?')
    .bind('kb_' + id + '_' + tg)
    .first());
const ruxsat = async (S, tg, id) => ((await kitobOlinganmi(S, tg, id)) ? KITOB[id] : Math.min(BEPUL, KITOB[id]));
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
  async 'web.kitob.och'(S, b) {
    const s = await webWho(S, b);
    if (!s?.tg) return { err: 'auth' };
    const id = String(b.id || '');
    if (!Object.hasOwn(KITOB, id)) return { err: 'k' };
    if (!S.env?.VID || !S.env?.TG_SECRET) return { err: 'off' };
    const m = await ruxsat(S, s.tg, id),
      e = now() + TTL;
    return { ok: 1, n: KITOB[id], m, e, s: await sig(S.env, 'kb:' + id + ':' + m, e), belgi: String(s.tg).slice(-4) };
  },
};

export async function vidServe(req, env, u) {
  const k = u.searchParams.get('k') || '',
    e = Number(u.searchParams.get('e')) || 0,
    s = u.searchParams.get('s') || '';
  if (!KEYS.has(k) || !env.VID || !env.TG_SECRET || e < now() || e > now() + TTL + 6e4 || s !== (await sig(env, k, e)))
    return new Response('forbidden', { status: 403 });
  const o = await env.VID.get(k + '.mp4', { range: req.headers });
  if (!o) return new Response('not found', { status: 404 });
  const h = new Headers({
    'Content-Type': 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  });
  h.set('etag', o.httpEtag);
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

/** Kitob sahifasi (rasm) — imzoli; yuklab olish uchun PDF yo'q, faqat bitta sahifa rasmi. */
export async function kbServe(req, env, u) {
  const id = u.searchParams.get('id') || '',
    p = Number(u.searchParams.get('p')) || 0,
    m = Number(u.searchParams.get('m')) || 0,
    e = Number(u.searchParams.get('e')) || 0,
    s = u.searchParams.get('s') || '';
  if (
    !Object.hasOwn(KITOB, id) ||
    !env.VID ||
    !env.TG_SECRET ||
    p < 1 ||
    p > m ||
    m > KITOB[id] ||
    e < now() ||
    e > now() + TTL + 6e4
  )
    return new Response('forbidden', { status: 403 });
  if (s !== (await sig(env, 'kb:' + id + ':' + m, e))) return new Response('forbidden', { status: 403 });
  const o = await env.VID.get('kitob/' + id + '/' + p + '.jpg');
  if (!o) return new Response('not found', { status: 404 });
  return new Response(o.body, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
    },
  });
}
