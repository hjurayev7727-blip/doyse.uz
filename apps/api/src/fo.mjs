// 19.11 (egasi: «avval banklarni ko'chirish»): XOH/KH/FH o'yin kontenti (FO, ~800 KiB gzip) Worker kodidan chiqarildi —
// R2 dagi private faylda (VID bucket, data/<FO_KEY>), birinchi so'rovda bir marta yuklanadi. Worker hajmi chegarasi (3 MiB) shundan bo'shadi.
// Fayl: apps/api/data/fanoyin.json (node quiz/fanoyin/build.mjs); deploy-doyse.sh uni R2 ga qo'yadi, gate.sh — lokal R2 ga.
// FO ga bog'liq modullar onFO(f) bilan ro'yxatdan o'tadi: yuklangach (yoki darhol, agar allaqachon yuklangan bo'lsa) f() chaqiriladi.
import { FO_KEY } from './fo_key.mjs';
import { bazaReady } from './baza.mjs';

export const FO = {};
const HOOKS = [];
let st = 0,
  pr = null; // st: 0 — yuklanmagan, 2 — tayyor
const apply = d => {
  Object.assign(FO, d);
  st = 2;
  for (const f of HOOKS) f();
};
export const onFO = f => {
  HOOKS.push(f);
  if (st === 2) f();
};
export const foSet = apply; // testlar uchun

// Har kirish nuqtasida (fetch, scheduled, DO): await foReady(env). Xato bo'lsa — so'rov FO siz davom etadi (XOH/KH/FH o'yinlari vaqtincha kamroq), keyingi so'rov qayta urinadi.
// 17.12: yangi savol bazasi (src/baza.mjs) ham shu yerda — barcha kirish nuqtalari foReady ni kutadi
export function foReady(env) {
  const b = bazaReady(env),
    f = foYukla(env);
  return b || f ? Promise.all([b, f]) : undefined;
}
function foYukla(env) {
  if (st === 2 || !env?.VID) return;
  if (!pr)
    pr = (async () => {
      const o = await env.VID.get('data/' + FO_KEY);
      if (!o) throw new Error('FO R2 da yo‘q: data/' + FO_KEY);
      apply(await o.json());
    })().catch(e => {
      pr = null;
      console.error('foReady', e?.message || e);
    });
  return pr;
}

// Node (unit testlar): fayldan darhol. Worker'da (navigator.userAgent = Cloudflare-Workers) bu qism ishlamaydi.
try {
  const fs = globalThis.process?.getBuiltinModule?.('node:fs');
  if (fs && !/Cloudflare/.test(globalThis.navigator?.userAgent || ''))
    apply(JSON.parse(fs.readFileSync(new URL('../data/fanoyin.json', import.meta.url), 'utf8')));
} catch {}
