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

export const PUBLIC_AV = {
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
