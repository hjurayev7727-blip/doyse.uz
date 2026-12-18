// 17.12 (Sultan: «bazani to'ldirgandan keyin o'yinlarga ula»): yangi savol bazasi (quiz/baza, format v1.3 — agentlar yozgan, tekshirilgan).
// Worker hajmi (3 MiB) uchun R2 da (VID bucket, data/<BAZA_KEY>), FO kabi birinchi so'rovda bir marta yuklanadi (src/fo.mjs foReady chaqiradi).
// Fayl: apps/api/data/baza.json (node quiz/baza/build.mjs); deploy-doyse.sh va gate.sh uni R2 ga qo'yadi.
// BAZA[fan][t] = { name, mc, tn, k, qs, kz, sd } — tuzilishi quiz/baza/build.mjs da.
import { BAZA_KEY } from './baza_key.mjs';

export const BAZA = {};
const HOOKS = [];
let st = 0,
  pr = null;
const apply = d => {
  for (const k of Object.keys(BAZA)) delete BAZA[k];
  Object.assign(BAZA, d);
  st = 2;
  for (const f of HOOKS) f();
};
export const onBaza = f => {
  HOOKS.push(f);
  if (st === 2) f();
};
export const bazaSet = apply; // testlar uchun
// 17.12: Ma'muriy (a01–a10) va Konstitutsiyaviy (k01–k13) mavzu kodlari fan dasturi tartibiga (m01–m17, q01–q15) o'tdi;
// saqlangan darslar, tarix va havolalar eski kod bilan ishlashda davom etadi.
export const ESKI_KOD = {
  mah: {
    a01: 'm01',
    a02: 'm02',
    a03: 'm09',
    a04: 'm16',
    a05: 'm10',
    a06: 'm10',
    a07: 'm10',
    a08: 'm06',
    a09: 'm10',
    a10: 'm17',
    a11: 'm13',
  },
  kh: {
    k01: 'q01',
    k02: 'q02',
    k03: 'q03',
    k04: 'q04',
    k05: 'q02',
    k06: 'q03',
    k07: 'q05',
    k08: 'q06',
    k09: 'q06',
    k10: 'q07',
    k11: 'q08',
    k12: 'q09',
    k13: 'q05',
    kq1: 'q10',
  },
};
export const yangiKod = (fan, t) => ESKI_KOD[fan]?.[t] || t;
export const bazaMavzu = (fan, t) => BAZA[fan]?.[yangiKod(fan, t)] || null;

// Xato bo'lsa — so'rov bazasiz (eski banklar bilan) davom etadi, keyingi so'rov qayta urinadi.
export function bazaReady(env) {
  if (st === 2 || !env?.VID) return;
  if (!pr)
    pr = (async () => {
      const o = await env.VID.get('data/' + BAZA_KEY);
      if (!o) throw new Error('BAZA R2 da yo‘q: data/' + BAZA_KEY);
      apply(await o.json());
    })().catch(e => {
      pr = null;
      console.error('bazaReady', e?.message || e);
    });
  return pr;
}

// Node (unit testlar): fayldan darhol.
try {
  const fs = globalThis.process?.getBuiltinModule?.('node:fs');
  if (fs && !/Cloudflare/.test(globalThis.navigator?.userAgent || ''))
    apply(JSON.parse(fs.readFileSync(new URL('../data/baza.json', import.meta.url), 'utf8')));
} catch {}

// Studiya darsi uchun: mavzudan jonli savollar (barcha turlar), kazus va sudya.
// Bank butunligicha berilmaydi: savollardan tasodifiy n tasi (eng ko'pi 80 — dars.mjs cheklovi), kazus va sudyadan bittadan.
const shuf = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export function bazaDars(set, n = 40) {
  const [fan, t] = String(set || '').split('-');
  const T = bazaMavzu(fan, t);
  if (!T) return null;
  n = Math.max(5, Math.min(300, +n || 40));
  // jonli xonada savol matni 240 belgigacha (jonli-sozlama.mjs savolTekshir) — uzunroqlari Studiyaga berilmaydi
  const qs = shuf(T.qs.filter(x => x.q.length <= 240)).slice(0, n);
  const kz = shuf(T.kz)[0] || null;
  const sds = shuf(T.sd).slice(0, 3); // 17.12: seminar qolipi — 2 ta «Siz sudyasiz» bosqichi
  const sd = sds[0] || null;
  return { ok: 1, set, title: T.name, qs, kz, sd, sds, jami: T.qs.length };
}
