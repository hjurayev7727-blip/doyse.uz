// 16.12: ochiq kutubxona — ustoz o'z savol to'plamini (toplam.mjs) ochadi, boshqalar ko'radi, qidiradi va nusxa oladi.
// kv: kut_<to'plam id> — {tg, by, t: ochilgan vaqt, nus: nusxalar soni, yop: admin yopgan vaqt}. Savollarning o'zi tpl_<tg>_<id> da.
// Ko'rinadigan shaxsiy ma'lumot — faqat muallif ismi. Shikoyat ugrep_<id> ga tushadi (admin paneli: ug.cat, ug.hide).
import { webWho } from './sayt.mjs';
import { kvRange } from './sayt3.mjs';
import { rl } from './sayt4.mjs';
import { MAX, toza as tplToza } from './toplam.mjs';
import { cleanName, kvUpdate, now, rnd, str } from './util.mjs';

const SAHIFA = 30;
export const SAVOL_MAX = { q: 240, o: 120, e: 300 }; // jonli-sozlama.mjs savolTekshir shu uzunlikda qirqadi — qirqilmasin, oldin aytamiz
export const yangiId = () => rnd(8, 'abcdefghijkmnpqrstuvwxyz23456789'); // toplam.mjs dagi id shakli
export const tplOl = async (S, tg, id) =>
  /^[a-z0-9]{8}$/.test(String(id || '')) ? S.get('tpl_' + tg + '_' + id) : null;
const idOl = v => (/^[a-z0-9]{8}$/.test(String(v || '')) ? String(v) : '');
const kalit = q => q.toLowerCase().replace(/\s+/g, ' ').trim();
/** Ko'rinmas va yo'nalish belgilari, ortiqcha bo'shliqlarsiz matn. */
export const toza = (v, n) =>
  str(String(v ?? '').replace(/[​-‏‪-‮⁠-⁩﻿]/g, ''), n * 2)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);

// To'plam savoli: s — modda, mu — muallif (talaba). Modda izoh boshiga ham yoziladi: o'yinda javobdan keyin izoh ko'rinadi
const tplSavol = x => {
  const e = [x.s && !String(x.e || '').startsWith(x.s) ? x.s : '', x.e].filter(Boolean).join('. ');
  const [q] = tplToza({ qs: [{ ...x, e }] }).qs;
  return q && { ...q, ...(x.s ? { s: x.s } : {}), ...(x.mu ? { mu: x.mu } : {}) };
};
/**
 * Savollarni to'plamga saqlash — toplam.mjs formatiga yagona adapter.
 * id — mavjud to'plamga qo'shadi (takror savol qo'shilmaydi); yangi — id oldindan ajratilgan, to'plam hali yo'q bo'lishi mumkin.
 */
export async function toplamSaqla(S, s, { id = '', yangi = !id, title = '', items, sets, oy }) {
  if ((await S.get('ust_' + s.tg))?.holat === 'blok') return { err: 'noust' }; // toplam.mjs bilan bir xil huquq
  const qs = items.map(tplSavol);
  if (qs.some(x => !x)) return { err: 'items' };
  const k = 'tpl_' + s.tg + '_' + (id ||= yangiId());
  if (yangi && !(await S.get(k)) && (await kvRange(S, 'tpl_' + s.tg + '_')).length >= MAX) return { err: 'max' };
  let r = null;
  await kvUpdate(S, k, null, t => {
    if (!t && !yangi) return void (r = { err: 'own' });
    t ||= { ...tplToza({ nm: title, sets, oy }), id, qs: [] };
    const B = new Set(t.qs.map(x => kalit(x.q))),
      Q = [...t.qs, ...qs.filter(x => !B.has(kalit(x.q)))];
    if (Q.length > 40) return void (r = { err: 'tola' });
    r = { ok: 1, id, n: Q.length };
    return { ...t, qs: Q, ts: now() };
  });
  return r;
}

const harf = t =>
  String(t || '')
    .toLowerCase()
    .replace(/[ʻʼ’'‘`]/g, '');
async function ochiqlar(S) {
  // shortcut: hamma ochiq to'plam bitta so'rovda o'qiladi; mingdan oshsa — alohida indeks va sahifalash SQL da
  const r = await S.db
    .prepare(
      `SELECT substr(k.k, 5) id, json_extract(k.v, '$.t') t, json_extract(k.v, '$.nus') nus,
        json_extract(k.v, '$.by') muallif, json_extract(k.v, '$.tg') tg,
        json_extract(u.v, '$.nm') title, json_array_length(u.v, '$.qs') n
       FROM kv k JOIN kv u ON u.k = 'tpl_' || json_extract(k.v, '$.tg') || '_' || substr(k.k, 5)
       WHERE k.k >= 'kut_' AND k.k < 'kut_￿' AND json_extract(k.v, '$.yop') IS NULL
       ORDER BY t DESC LIMIT 1000`,
    )
    .all();
  return r.results || [];
}
async function ochiq(S, v) {
  const id = idOl(v),
    k = id && (await S.get('kut_' + id)),
    t = k && !k.yop && (await tplOl(S, k.tg, id));
  return t ? { k, t } : null;
}
// izoh boshidagi modda alohida ko'rsatiladi
const korinish = x => ({
  tur: x.tur || 'test',
  q: x.q,
  ...(x.o ? { o: x.o, c: x.c } : {}),
  ...(x.w ? { w: x.w } : x.tur === 'sl' ? { w: String(x.v) } : {}),
  e: x.s && x.e?.startsWith(x.s) ? x.e.slice(x.s.length).replace(/^\.\s*/, '') : x.e || '',
  s: x.s || '',
  mu: x.mu || '',
});

export const PUBLIC_KUTUBXONA = {
  // AI yoki qo'lda tuzilgan, ustoz tasdiqlagan savollar. Moddasiz savol saqlanmaydi
  async 'web.savol.saqla'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map(x => ({
      q: toza(x?.q, 500),
      o: (Array.isArray(x?.o) ? x.o : []).slice(0, 4).map(o => toza(o, 500)),
      c: Number(x?.c),
      e: toza(x?.e, SAVOL_MAX.e - 62),
      s: toza(x?.s, 60),
    }));
    if (!items.length || items.some(x => x.o.some(o => !o))) return { err: 'items' };
    if (items.some(x => x.q.length > SAVOL_MAX.q || x.o.some(o => o.length > SAVOL_MAX.o))) return { err: 'uzun' };
    if (items.some(x => x.s.length < 3)) return { err: 'modda' };
    const id = idOl(b.id),
      title = toza(b.title, 80);
    if (!id && title.length < 3) return { err: 'title' };
    return toplamSaqla(S, s, { id, title, items });
  },
  async 'web.kut.list'(S, b) {
    const s = await webWho(S, b),
      W = harf(toza(b.q, 80)).split(' ').filter(Boolean),
      L = (await ochiqlar(S)).filter(x => W.every(w => harf(x.title + ' ' + x.muallif).includes(w))),
      p = Math.max(0, Math.min(Number(b.p) | 0, 100));
    return {
      ok: 1,
      yana: L.length > (p + 1) * SAHIFA,
      list: L.slice(p * SAHIFA, (p + 1) * SAHIFA).map(x => ({
        id: x.id,
        title: x.title,
        by: x.muallif,
        n: x.n,
        nus: x.nus || 0,
        men: s?.tg === x.tg ? 1 : 0,
      })),
    };
  },
  async 'web.kut.bir'(S, b) {
    const O = await ochiq(S, b.id);
    if (!O) return { err: 'id' };
    const s = await webWho(S, b);
    return {
      ok: 1,
      id: O.t.id,
      title: O.t.nm,
      by: O.k.by,
      men: s?.tg === O.k.tg ? 1 : 0,
      items: O.t.qs.map(korinish),
    };
  },
  async 'web.kut.meniki'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const L = (await kvRange(S, 'tpl_' + s.tg + '_')).map(r => JSON.parse(r.v)).sort((a, c) => c.ts - a.ts);
    await S.load(L.map(t => 'kut_' + t.id));
    const list = [];
    for (const t of L) {
      const k = await S.get('kut_' + t.id);
      list.push({ id: t.id, title: t.nm, n: t.qs.length, och: k && !k.yop ? 1 : 0 });
    }
    return { ok: 1, list };
  },
  async 'web.kut.och'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const t = await tplOl(S, s.tg, b.id);
    if (!t) return { err: 'own' };
    let err = '';
    await kvUpdate(S, 'kut_' + t.id, null, k => {
      err = '';
      if (!b.och) return k && !k.yop ? { ...k, yop: 1 } : undefined; // 1 — egasi yopgan: istagan payt ochadi, nusxa soni saqlanadi
      if (!t.qs.length) return void (err = 'type');
      if (k?.yop > 1 && t.ts <= k.yop) return void (err = 'yopiq'); // admin yopgan: tahrirdan keyin ochiladi
      return { tg: s.tg, by: cleanName(s.name), t: now(), nus: k?.nus || 0 };
    });
    return err ? { err } : { ok: 1, och: b.och ? 1 : 0 };
  },
  async 'web.kut.nusxa'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const O = await ochiq(S, b.id);
    if (!O) return { err: 'id' };
    if (!(await rl(S, 'kutn:' + s.tg, 30, 3600))) return { err: 'limit' };
    const r = await toplamSaqla(S, s, { title: O.t.nm, items: O.t.qs, sets: O.t.sets, oy: O.t.oy });
    if (r.ok && O.k.tg !== s.tg)
      await kvUpdate(S, 'kut_' + O.t.id, null, k => (k ? { ...k, nus: (k.nus || 0) + 1 } : undefined));
    return r;
  },
  async 'web.kut.shikoyat'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const O = await ochiq(S, b.id);
    if (!O) return { err: 'id' };
    const why = toza(b.why, 300);
    if (why.length < 3) return { err: 'sabab' };
    // bir kishi bitta to'plamga kuniga bir marta; qayta bosish xato emas
    if (!(await rl(S, 'kutsh:' + s.tg + ':' + O.t.id, 1, 86400)) || !(await rl(S, 'kutsh:' + s.tg, 20, 86400)))
      return { ok: 1 };
    await kvUpdate(S, 'ugrep_' + O.t.id, { n: 0, L: [] }, R => ({
      n: R.n + 1,
      L: [{ why, t: now() }, ...R.L].slice(0, 20),
    }));
    return { ok: 1 };
  },
};
