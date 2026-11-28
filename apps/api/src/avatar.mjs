// 27.11.2026 (v15, egasi 8-poll): Mini App profil rasmi — standart Telegram rasmi, talaba o'z rasmini ham qo'yadi.
// Mijoz rasmni 256×256 ga kichraytirib base64 da yuboradi; server imzo (fileKind), hajm (≤ 300 KB) va tezlikni (soatiga 10) tekshiradi.
// R2 (binding VID, «av/» prefiks): av/<id>.<tur>; id — tasodifiy 16 belgi (pk tashqariga chiqmaydi), qayta yuklashda o'zgarmaydi.
// kv: m6av_<pk> { id, x, v }   GET /api/av/<id>.<tur> — ochiq (do'stlar ko'radi), kesh 1 kun, ?v= bilan yangilanadi.
import { whoAuth } from './premium.mjs';
import { isKo } from './panel.mjs';
import { rl } from './sayt4.mjs';
import { fileKind } from './taqdim.mjs';
import { now, rnd } from './util.mjs';

const MAX = 300 << 10,
  CT = { jpg: 'image/jpeg', webp: 'image/webp', png: 'image/png' },
  PATH = /^([a-z0-9]{16})\.(jpg|webp|png)$/;

export const avUrl = a => (a?.id ? '/api/av/' + a.id + '.' + a.x + '?v=' + a.v : '');

// base64 (data: prefiksi bilan yoki usiz) → Uint8Array; noto'g'ri bo'lsa null
export function b64(s) {
  try {
    return Uint8Array.from(atob(String(s).replace(/^data:[^,]*,/, '')), c => c.charCodeAt(0));
  } catch {
    return null;
  }
}

const CARD = /^([a-z0-9]{20})\.jpg$/;
export const PUBLIC_AV = {
  // 28.11 (DOY-0034): Telegram story kartasi — mijoz chizgan 1080×1920 JPEG, shareToStory uchun ochiq manzil kerak
  // shortcut: R2 'story/' fayllari o'chirilmaydi; ko'paysa bucket lifecycle qoidasi (7 kun)
  async 'm6.card'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const R2 = S.env?.VID;
    if (!R2) return { err: 'off' };
    const u8 = String(b.img || '').length < 700000 ? b64(b.img) : null;
    if (!u8 || fileKind(u8) !== 'jpg') return { err: 'type' };
    if (!(await rl(S, 'card:' + w.pk, 20, 3600))) return { err: 'slow' };
    const id = rnd(20, 'abcdefghijkmnpqrstuvwxyz23456789');
    await R2.put('story/' + id + '.jpg', u8, { httpMetadata: { contentType: CT.jpg } });
    return { ok: 1, url: '/api/story/' + id + '.jpg' };
  },
  async 'm6.av'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    return { ok: 1, url: avUrl(await S.get('m6av_' + w.pk)) };
  },
  async 'm6.av.set'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const R2 = S.env?.VID;
    if (!R2) return { err: 'off' };
    if (String(b.img || '').length > MAX * 1.4) return { err: 'size' };
    if (!(await rl(S, 'avu:' + w.pk, 10, 3600))) return { err: 'slow' };
    const k = 'm6av_' + w.pk,
      old = await S.get(k);
    if (b.del) {
      if (old?.id) await R2.delete('av/' + old.id + '.' + old.x);
      await S.set(k, null);
      return { ok: 1, url: '' };
    }
    const u8 = b64(b.img),
      x = u8 ? fileKind(u8) : '';
    if (!CT[x]) return { err: 'type' };
    if (u8.length > MAX) return { err: 'size' };
    const id = old?.id || rnd(16, 'abcdefghijkmnpqrstuvwxyz23456789');
    if (old?.id && old.x !== x) await R2.delete('av/' + id + '.' + old.x);
    await R2.put('av/' + id + '.' + x, u8, { httpMetadata: { contentType: CT[x] } });
    const a = { id, x, v: now() };
    await S.set(k, a);
    return { ok: 1, url: avUrl(a) };
  },
};

export async function cardGet(env, path) {
  const o = env.VID && CARD.test(path) ? await env.VID.get('story/' + path) : null;
  if (!o) return new Response('nf', { status: 404 });
  return new Response(o.body, {
    headers: { 'Content-Type': CT.jpg, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
  });
}

// GET /api/voice/<id>.<tur> — chatdagi ovozli xabar
const VOICE = /^[a-z0-9]{20}\.(webm|mp4|ogg)$/;
export async function voiceGet(env, path, range) {
  const m = VOICE.exec(path),
    o = env.VID && m ? await env.VID.get('story/' + path) : null;
  if (!o) return new Response('nf', { status: 404 });
  const head = {
    'Content-Type': 'audio/' + m[1],
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  };
  // iOS pleyeri Range so'raydi (fayl kichik — butunlay o'qib kesamiz)
  const buf = await new Response(o.body).arrayBuffer(),
    r = /^bytes=(\d+)-(\d*)$/.exec(range || '');
  if (!r) return new Response(buf, { headers: head });
  const a = Number(r[1]),
    z = Math.min(r[2] ? Number(r[2]) : buf.byteLength - 1, buf.byteLength - 1);
  if (a > z) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + buf.byteLength } });
  return new Response(buf.slice(a, z + 1), {
    status: 206,
    headers: { ...head, 'Content-Range': `bytes ${a}-${z}/${buf.byteLength}` },
  });
}

// GET /api/av/<id>.<tur>
export async function avGet(env, path) {
  const m = PATH.exec(path);
  if (!env.VID || !m) return new Response('nf', { status: 404 });
  const o = await env.VID.get('av/' + path);
  if (!o) return new Response('nf', { status: 404 });
  return new Response(o.body, {
    headers: {
      'Content-Type': CT[m[2]],
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      etag: o.httpEtag,
    },
  });
}
