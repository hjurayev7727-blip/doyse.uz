// doyse.uz — video ma'ruzalar (28-poll 15-savol): har videoning boshi bepul (Pages: /video/<k>-boshi.mp4), to'liq video — R2 (binding VID),
// faqat Premium/ustozga 3 soatlik imzoli havola orqali. GET /api?action=vid&k=&e=&s= — Range (206) bilan oqim, video ichida o'tish ishlaydi.
import { who, webWho } from './sayt.mjs';
import { ugYo, ugTeacher } from './sayt3.mjs'; // 18.12: video va qonunchilik — «Sertifikat» yo'nalishi
import { now } from './util.mjs';
import { isAdminTg } from './auth.mjs';
import { kitobOlinganmi, KITOB_NARX } from './kitobsot.mjs';

const KEYS = new Set(['jh-m08']); // R2 da to'liq videosi bor mavzular
// 12.12 (Sultan): Sertifikat kitoblari faqat saytda o'qiladi, PDF berilmaydi (yuklab olinmasin). Har sahifa — rasm:
// R2 «kitob/<id>/<n>.jpg» (deploy.yml apps/api/kitob/*.pdf dan pdftoppm bilan yasaydi). web.kitob.och imzo beradi,
// GET /api?action=kb&id=&p=&m=&e=&s= bitta sahifani beradi (p ≤ m — ruxsat etilgan oxirgi sahifa).
const KITOB = { 'qonunchilik-1': 349, 'qonunchilik-2': 315, dha: 170 };
// 12.12 (Sultan): kirgan har kim boshidagi BEPUL betni o'qiydi, to'liq kitob — sotib olganga (D1 kv: «kb_<id>_<tg>»).
const BEPUL = 10;
// P47 (12.12, Sultan): qonun varag'idagi «O'qish» — Qonunchilik to'plamida o'sha hujjat sahifalari (Premium uchun).
// Hujjat № → kitobdagi boshlanish sahifasi (PDF sahifa raqami, «Dastur № N» banneri; pdftotext bilan aniqlangan).
const QONUN_BET = {
  'qonunchilik-1': [5, 34, 40, 44, 47, 54, 69, 81, 121, 136, 151, 197, 222, 252, 306, 317, 335],
  'qonunchilik-2': [
    5, 22, 53, 66, 82, 96, 117, 133, 139, 152, 168, 180, 189, 203, 211, 218, 227, 237, 248, 264, 274, 294, 307,
  ],
};
/** Hujjat № (1–40) → { id, a, m }: kitob qismi, birinchi va oxirgi sahifa. */
export function qonunBet(n) {
  n = Number(n);
  if (!(n >= 1 && n <= 40)) return null;
  const id = n <= 17 ? 'qonunchilik-1' : 'qonunchilik-2';
  const L = QONUN_BET[id],
    i = n <= 17 ? n - 1 : n - 18;
  return { id, a: L[i], m: (L[i + 1] || KITOB[id] + 1) - 1 };
}
const kbKalit = (id, m, a) => 'kb:' + id + ':' + m + (a > 1 ? ':' + a : '');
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
    if (!(await ugYo(S, s.tg, 's')) && !(await ugTeacher(S, s.tg))) return { err: 'prem' };
    const e = now() + TTL;
    return { ok: 1, url: '/api?action=vid&k=' + k + '&e=' + e + '&s=' + (await sig(S.env, k, e)) };
  },
  async 'web.kitob.och'(S, b) {
    const s = await webWho(S, b);
    if (!s?.tg) return { err: 'auth' };
    const id = String(b.id || '');
    if (!Object.hasOwn(KITOB, id)) return { err: 'k' };
    if (!S.env?.VID || !S.env?.TG_SECRET) return { err: 'off' };
    let m = await ruxsat(S, s.tg, id),
      a = 1;
    const e = now() + TTL;
    if (b.qonun != null && m < KITOB[id]) {
      const q = qonunBet(b.qonun);
      if (!q || q.id !== id) return { err: 'k' };
      if (!(await ugYo(S, s.tg, 's')) && !isAdminTg(S, s.tg)) return { err: 'premium' };
      (a = q.a), (m = q.m);
    }
    return {
      ok: 1,
      n: KITOB[id],
      m,
      a,
      e,
      s: await sig(S.env, kbKalit(id, m, a), e),
      belgi: String(s.tg).slice(-4),
      narx: KITOB_NARX[id],
      // P63 (12.12): mundarija — Qonunchilik to'plamida hujjat № → boshlanish sahifasi
      toc: QONUN_BET[id] ? QONUN_BET[id].map((p, i) => ({ n: (id === 'qonunchilik-1' ? 1 : 18) + i, p })) : undefined,
    };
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
    a = Number(u.searchParams.get('a')) || 1,
    e = Number(u.searchParams.get('e')) || 0,
    s = u.searchParams.get('s') || '';
  if (
    !Object.hasOwn(KITOB, id) ||
    !env.VID ||
    !env.TG_SECRET ||
    p < a ||
    p > m ||
    m > KITOB[id] ||
    e < now() ||
    e > now() + TTL + 6e4
  )
    return new Response('forbidden', { status: 403 });
  if (s !== (await sig(env, kbKalit(id, m, a), e))) return new Response('forbidden', { status: 403 });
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
