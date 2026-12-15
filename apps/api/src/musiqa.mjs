// 15.12.2026 (Sultan: «youtubedan o'zim yuklab tashlayman»): jonli doska uchun admin yuklagan qo'shiqlar.
//  · POST /api/mus/up — xom audio (mp3 / m4a / ogg, 15 MB gacha), sessiya X-Token, nomi X-Nom (encodeURIComponent). Faqat sayt admini.
//  · GET /api/mus/<kalit>.<tur> — qo'shiqni berish (Range — brauzer o'rtasidan chala oladi).
//  · web.musiqa — ro'yxat; { del: kalit } — admin o'chiradi. O'qish: GET /api?action=musiqa (edge keshi 5 daqiqa).
//  kv 'musiqa': [{ k: 'ab12….mp3', n: 'Qo‘shiq nomi', t: ms }] — eng yangisi oxirida, MUS_MAX tagacha (eskisi R2 dan ham o'chadi).
import { who } from './sayt.mjs';
import { getUser } from './tg.mjs';
import { siteAdmin } from './auth.mjs';
import { rl } from './sayt4.mjs';
import { rnd, now } from './util.mjs';

export const MUS_MAX = 40,
  MUS_HAJM = 15 << 20;
const CT = { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg' };
const KALIT = /^[a-z0-9]{12}\.(mp3|m4a|ogg)$/;

/** Fayl turini baytlaridan aniqlaydi (kengaytmaga ishonilmaydi). */
export function audioTur(u8) {
  const b = (i, a) => a.every((x, j) => u8[i + j] === x);
  if (b(0, [0x49, 0x44, 0x33]) || (u8[0] === 0xff && (u8[1] & 0xe0) === 0xe0)) return 'mp3'; // ID3 yoki MPEG kadr
  if (b(4, [0x66, 0x74, 0x79, 0x70])) return 'm4a'; // ftyp
  if (b(0, [0x4f, 0x67, 0x67, 0x53])) return 'ogg'; // OggS
  return '';
}
export const nomTozala = s =>
  String(s || '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, 80);

export async function musiqaOqi(S) {
  const L = (await S.get('musiqa')) || [];
  return { ok: 1, l: L.map(x => ({ k: x.k, n: x.n })) };
}

async function admin(S, token) {
  const s = await who(S, token);
  if (!s) return { err: 'auth' };
  const u = await getUser(S, s.tg);
  return siteAdmin(S, s.tg, u) ? { s } : { err: 'noadmin' };
}

export const PUBLIC_MUSIQA = {
  async 'web.musiqa'(S, b) {
    if (!b.del) return musiqaOqi(S);
    const a = await admin(S, b.token);
    if (a.err) return a;
    const L = (await S.get('musiqa')) || [];
    const qol = L.filter(x => x.k !== b.del);
    if (qol.length === L.length) return { err: 'nf' };
    await S.env?.VID?.delete('mus/' + b.del);
    await S.set('musiqa', qol);
    return musiqaOqi(S);
  },
};

const json = (o, st = 200) =>
  new Response(JSON.stringify(o), {
    status: st,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  });

export async function musUp(req, env, S) {
  if (!env.VID) return json({ err: 'off' });
  const a = await admin(S, req.headers.get('x-token') || '');
  if (a.err) return json(a);
  const size = Number(req.headers.get('content-length')) || 0;
  if (!size || size > MUS_HAJM) return json({ err: 'size' });
  if (!(await rl(S, 'mus:' + a.s.tg, 60, 3600))) return json({ err: 'slow' });
  const u8 = new Uint8Array(await req.arrayBuffer()),
    tur = audioTur(u8);
  if (!tur) return json({ err: 'type' });
  if (u8.length > MUS_HAJM) return json({ err: 'size' });
  let n = '';
  try {
    n = nomTozala(decodeURIComponent(req.headers.get('x-nom') || ''));
  } catch {}
  const k = rnd(12, 'abcdefghijkmnpqrstuvwxyz23456789') + '.' + tur;
  await env.VID.put('mus/' + k, u8, { httpMetadata: { contentType: CT[tur] } });
  const L = [...((await S.get('musiqa')) || []), { k, n: n || 'Qo‘shiq', t: now() }];
  for (const eski of L.splice(0, Math.max(0, L.length - MUS_MAX))) await env.VID.delete('mus/' + eski.k);
  await S.set('musiqa', L);
  return json({ ok: 1, k, l: L.map(x => ({ k: x.k, n: x.n })) });
}

export async function musGet(req, env, path) {
  if (!env.VID || !KALIT.test(path)) return new Response('nf', { status: 404 });
  const o = await env.VID.get('mus/' + path, { range: req.headers });
  if (!o) return new Response('nf', { status: 404 });
  const h = new Headers({
    'Content-Type': CT[path.split('.').pop()],
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=604800, immutable',
    'X-Content-Type-Options': 'nosniff',
    etag: o.httpEtag,
  });
  const r = req.headers.has('range') ? o.range : null;
  if (!r) {
    h.set('Content-Length', String(o.size));
    return new Response(o.body, { status: 200, headers: h });
  }
  const off = 'suffix' in r ? o.size - r.suffix : (r.offset ?? 0),
    len = 'suffix' in r ? r.suffix : (r.length ?? o.size - off);
  h.set('Content-Range', 'bytes ' + off + '-' + (off + len - 1) + '/' + o.size);
  h.set('Content-Length', String(len));
  return new Response(o.body, { status: 206, headers: h });
}
