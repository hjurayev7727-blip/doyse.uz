// Umumiy yordamchilar: vaqt, tasodifiy satr, xesh, matnni tozalash.

export const now = () => Date.now();
// 15.11: Telegram Mini App manzili (web_app tugmalari). MINI_URL bo'lmasa — eskicha doyse.uz/talaba; mini.doyse.uz ga o'tish = wrangler.toml da bitta qator.
export const miniUrl = (env, q = '') => (env?.MINI_URL || (env?.APP_URL || 'https://doyse.uz') + '/talaba') + q;
// Veb-hisob (Google bilan ochilgan, Telegramsiz): manfiy ID. 14.11 dan -(3e15+…); undan oldingilari -(1e12…2e12) — superguruh ID lari (-100…, ≥ -1,01e12) bilan to'qnashmaydigan qismi
export const webTg = tg => {
  tg = Number(tg);
  return tg < -1e15 || (tg < -1.01e12 && tg > -2.01e12);
};

const enc = new TextEncoder();
// Sirlarni vaqtga chidamli solishtirish: uzunlik teng bo'lsa, natija birinchi farq qilgan belgiga bog'liq emas
export function safeEq(a, b) {
  a = String(a ?? '');
  b = String(b ?? '');
  if (!a || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export async function hmacHex(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(String(key)), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(String(msg))))]
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
// kv JSON qiymatini poygasiz o'zgartirish (o'qi → fn → «v o'zgarmagan bo'lsa» yoz; aks holda qayta). fn undefined qaytarsa — yozilmaydi.
// Parallel so'rovlar bir-birining yozuvini yo'qotmaydi (liga, xatolar ro'yxati, sayt natijalari).
export async function kvUpdate(S, k, def, fn, tries = 8) {
  for (let i = 0; i < tries; i++) {
    if (i) await new Promise(r => setTimeout(r, Math.random() * 15 * i)); // to'qnashuvdan keyin tasodifiy kutish
    const row = await S.db.prepare('SELECT v FROM kv WHERE k = ?').bind(k).first();
    let cur;
    try {
      cur = row ? JSON.parse(row.v) : structuredClone(def);
    } catch {
      cur = structuredClone(def);
    }
    const nv = await fn(cur);
    if (nv === undefined) return cur;
    const s = JSON.stringify(nv);
    const r = row
      ? await S.db.prepare('UPDATE kv SET v = ? WHERE k = ? AND v = ?').bind(s, k, row.v).run()
      : await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, s).run();
    if (r.meta?.changes) {
      S.cache?.set?.(k, nv);
      return nv;
    }
  }
  throw new Error('kv band: ' + k);
}
export async function sha(s) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(String(s)));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function rnd(n, abc = ABC) {
  const u = crypto.getRandomValues(new Uint8Array(n));
  return [...u].map(x => abc[x % abc.length]).join('');
}

// Boshqaruv belgilari olib tashlanadi, uzunlik cheklanadi
// v23: ko'p qatorli matn (xabarlar) — qator ko'chishi saqlanadi, boshqa boshqaruv belgilari olib tashlanadi
export const strML = (v, max = 3500) =>
  String(v ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .slice(0, max);
export const str = (v, max = 200) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .slice(0, max);

// Ism: HTML/formula uchun xavfli belgilar olib tashlanadi
export function cleanName(v, max = 60) {
  return str(v)
    .replace(/[<>"`\\{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[=+\-@\s]+/, '')
    .slice(0, max);
}

// Jamoa nomi: katta harf, o‘/g‘ tutuq belgilari (‘ ’ → ʻ) va chiziqcha saqlanadi
export function cleanTeam(v) {
  return cleanName(v, 20)
    .replace(/[‘’]/g, 'ʻ')
    .replace(/[^0-9A-Za-zЀ-ӿʻʼ'\- ]/g, '')
    .replace(/\s+/g, ' ')
    .toUpperCase()
    .trim()
    .slice(0, 20);
}

export const normName = s =>
  String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
export const uniq = arr => arr.filter((x, i) => arr.indexOf(x) === i);

// Qurilma identifikatori (talaba telefoni): 12–24 lotin harf/raqam
export function cleanSid(v) {
  const s = String(v || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 24);
  return s.length >= 12 ? s : '';
}

// Taxminiy tezlik cheklovi (10 soniyalik oyna, Worker izolyati xotirasida)
const hits = new Map();
export function rateOk(key, limit = 40) {
  const win = Math.floor(now() / 10000),
    k = key + '|' + win;
  const n = (hits.get(k) || 0) + 1;
  hits.set(k, n);
  if (hits.size > 5000) for (const kk of hits.keys()) if (Number(kk.split('|').pop()) < win - 1) hits.delete(kk);
  return n <= limit;
}

// v9: talaba ismi — familiya va ism (kamida 2 so'z, har biri kamida 2 harf), 3–40 belgi
export function studentName(v) {
  const n = cleanName(v, 40);
  const words = n.split(' ').filter(w => w.replace(/[^\p{L}]/gu, '').length >= 2);
  return words.length >= 2 && n.length >= 5 ? n : '';
}

// v9: yakka mashq progressi — faqat kutilgan shakl (XSS va axlat ma'lumotdan himoya)
const int = (x, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(x) || 0)));
export function sanitizeBlob(bl) {
  if (!bl || typeof bl !== 'object') return null;
  const xp = Number(bl.xp);
  if (!(xp >= 0 && xp < 1e7)) return null;
  const prog6 = {},
    mist6 = {};
  for (const [k, p] of Object.entries(bl.prog6 || {}).slice(0, 200)) {
    if (!/^m(0[1-9]|1[0-5])\.[a-z]$/.test(k) || !p || typeof p !== 'object') continue;
    prog6[k] = { done: !!p.done, stars: int(p.stars, 0, 3), xp: int(p.xp, 0, 1e5) };
  }
  for (const [k, m] of Object.entries(bl.mist6 || {}).slice(0, 600)) {
    if (!/^m(0[1-9]|1[0-5])[a-z]_\d{1,3}$/.test(k) || !m || typeof m !== 'object') continue;
    mist6[k] = { step: int(m.step, 0, 3), wrong: int(m.wrong, 0, 999), due: int(m.due, 0, 9e15) };
  }
  const wx =
    bl.wx && typeof bl.wx === 'object' && /^\d{4}-W\d{2}$/.test(String(bl.wx.w))
      ? { w: String(bl.wx.w), xp: int(bl.wx.xp, 0, 1e7) }
      : undefined;
  const out = { v: 6, ts: int(bl.ts, 0, 9e15), xp: Math.round(xp), prog6, mist6 };
  if (wx) out.wx = wx;
  return out;
}

// Toshkent sanasi (UTC+5) — statistika va snapshot kunlari uchun
export const dayTK = (t = now()) => new Date(t + 5 * 3600e3).toISOString().slice(0, 10);
