// 16.12: ochiq kutubxona — ustoz o'z savol to'plamini ochadi, boshqalar ko'radi, qidiradi va nusxa oladi.
// kv: kut_<o'yin id> — {t: ochilgan vaqt, nus: nusxalar soni}. To'plamning o'zi ug_<id> da: nomi, savollari va muallifi har doim joriysi.
// Ko'rinadigan shaxsiy ma'lumot — faqat muallif ismi. Shikoyat ugrep_<id> ga tushadi (admin paneli: ug.cat, ug.hide).
import { webWho } from './sayt.mjs';
import { ugPremium, ugTeacher, ugValid, ustOpen } from './sayt3.mjs';
import { rl } from './sayt4.mjs';
import { cleanName, kvUpdate, now, rnd, str } from './util.mjs';

const ID = 'abcdefghjkmnpqrstuvwxyz23456789';
const SAHIFA = 30;
export const yangiId = () => rnd(10, ID);
const idOl = v => (/^[a-z0-9]{6,12}$/.test(String(v || '')) ? String(v) : '');
const savolli = g => Array.isArray(g?.items) && !!g.items[0]?.q && Array.isArray(g.items[0].o);
const kalit = q => q.toLowerCase().replace(/\s+/g, ' ').trim();
/** Ko'rinmas va yo'nalish belgilari, ortiqcha bo'shliqlarsiz matn. */
export const toza = (v, n) =>
  str(String(v ?? '').replace(/[​-‏‪-‮⁠-⁩﻿]/g, ''), n * 2)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);

/**
 * Savollarni to'plamga saqlash — yagona joy (hozir ug_ «o'z o'yini» formatida; toplam.mjs tayyor bo'lgach faqat shu funksiya almashadi).
 * id — mavjud to'plamga qo'shadi (takror savol qo'shilmaydi); yangi — id oldindan ajratilgan, to'plam hali yo'q bo'lishi mumkin.
 */
export async function toplamSaqla(S, s, { id = '', yangi = false, title = '', items }) {
  const bor = id ? await S.get('ug_' + id) : null;
  if (id && !bor && !yangi) return { err: 'own' };
  if (bor) return qoshish(S, s, id, items);
  const g = ugValid({ type: 'quiz', title, items });
  if (g.err) return g;
  if (items.length > 40) return { err: 'tola' };
  const erkin = (await ugTeacher(S, s.tg)) || (await ustOpen(S, s.tg)) || (await ugPremium(S, s.tg));
  id ||= yangiId();
  let err = '';
  await kvUpdate(S, 'ugl_' + s.tg, [], L => {
    err = '';
    if (L.includes(id)) return undefined;
    err = L.length >= (erkin ? 500 : 1) ? 'limit' : ''; // sayt3 «web.ug.save» bilan bir xil chegara
    return err ? undefined : [id, ...L];
  });
  if (err) return { err, ...(erkin ? {} : { prem: 1 }) };
  const t = now();
  const yozuv = {
    ...g,
    id,
    tg: s.tg,
    by: s.name,
    cr: erkin ? 1 : 0,
    st: '',
    p: 0,
    rs: 0,
    rk: 0,
    coins: 0,
    c: t,
    ts: t,
  };
  let band = false;
  await kvUpdate(S, 'ug_' + id, null, x => ((band = !!x) ? undefined : yozuv));
  if (band) return qoshish(S, s, id, items); // parallel tasdiq to'plamni hozirgina ochdi — ustiga yozmay, qo'shamiz
  return { ok: 1, id, n: g.items.length };
}
async function qoshish(S, s, id, items) {
  let r = null;
  await kvUpdate(S, 'ug_' + id, null, g => {
    if (!g || g.tg !== s.tg || g.type !== 'quiz') return void (r = { err: 'own' });
    const B = new Set(g.items.map(x => kalit(x.q))),
      Y = items.filter(x => !B.has(kalit(str(x.q, 300))));
    if (g.items.length + Y.length > 40) return void (r = { err: 'tola' });
    const v = ugValid({ ...g, items: [...g.items, ...Y] });
    if (v.err) return void (r = v);
    r = { ok: 1, id, n: v.items.length, kat: g.st === 'ok' };
    return { ...g, ...v, st: g.st === 'ok' ? 'wait' : g.st, ts: now() };
  });
  // katalogdagi o'yin o'zgardi — tahrirdagi kabi qayta ko'rikka
  if (r.kat) await kvUpdate(S, 'ugq', [], Q => [id, ...Q.filter(x => x !== id)].slice(0, 300));
  return r.ok ? { ok: 1, id, n: r.n } : r;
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
        json_extract(u.v, '$.title') title, json_extract(u.v, '$.by') muallif, json_extract(u.v, '$.tg') tg,
        json_array_length(u.v, '$.items') n
       FROM kv k JOIN kv u ON u.k = 'ug_' || substr(k.k, 5)
       WHERE k.k >= 'kut_' AND k.k < 'kut_￿' AND COALESCE(json_extract(u.v, '$.st'), '') <> 'no'
       ORDER BY t DESC LIMIT 1000`,
    )
    .all();
  return r.results || [];
}
const ism = by => (by === 'Shtab' ? '' : cleanName(by));
async function ochiq(S, v) {
  const id = idOl(v),
    k = id && (await S.get('kut_' + id)),
    g = k && (await S.get('ug_' + id));
  return g && g.st !== 'no' ? g : null;
}

export const PUBLIC_KUTUBXONA = {
  // AI yoki qo'lda tuzilgan, ustoz tasdiqlagan savollar. Moddasiz savol saqlanmaydi
  async 'web.savol.saqla'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map(x => ({
      q: toza(x?.q, 300),
      o: (Array.isArray(x?.o) ? x.o : []).slice(0, 4).map(o => toza(o, 160)),
      c: Number(x?.c),
      e: toza(x?.e, 400),
      s: toza(x?.s, 60),
    }));
    if (!items.length || items.some(x => x.o.some(o => !o))) return { err: 'items' };
    if (items.some(x => x.s.length < 3)) return { err: 'modda' };
    return toplamSaqla(S, s, { id: idOl(b.id), title: toza(b.title, 80), items });
  },
  async 'web.kut.list'(S, b) {
    const s = await webWho(S, b),
      W = harf(toza(b.q, 80)).split(' ').filter(Boolean),
      L = (await ochiqlar(S)).filter(x => W.every(w => harf(x.title + ' ' + ism(x.muallif)).includes(w))),
      p = Math.max(0, Math.min(Number(b.p) | 0, 100));
    return {
      ok: 1,
      yana: L.length > (p + 1) * SAHIFA,
      list: L.slice(p * SAHIFA, (p + 1) * SAHIFA).map(x => ({
        id: x.id,
        title: x.title,
        by: ism(x.muallif),
        n: x.n,
        nus: x.nus || 0,
        men: s?.tg === x.tg ? 1 : 0,
      })),
    };
  },
  async 'web.kut.bir'(S, b) {
    const g = await ochiq(S, b.id);
    if (!g) return { err: 'id' };
    const s = await webWho(S, b);
    return {
      ok: 1,
      id: g.id,
      title: g.title,
      by: ism(g.by),
      men: s?.tg === g.tg ? 1 : 0,
      items: g.items.map(x => ({ q: x.q, o: x.o, c: x.c, e: x.e || '', s: x.s || '' })),
    };
  },
  async 'web.kut.meniki'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const L = (await S.get('ugl_' + s.tg)) || [];
    await S.load(L.flatMap(id => ['ug_' + id, 'kut_' + id]));
    const list = [];
    for (const id of L) {
      const g = await S.get('ug_' + id);
      if (savolli(g))
        list.push({ id, title: g.title, type: g.type, n: g.items.length, och: (await S.get('kut_' + id)) ? 1 : 0 });
    }
    return { ok: 1, list };
  },
  async 'web.kut.och'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const id = idOl(b.id),
      g = id && (await S.get('ug_' + id));
    if (!g || g.tg !== s.tg) return { err: 'own' };
    if (!b.och) return (await S.del('kut_' + id), { ok: 1, och: 0 });
    if (!savolli(g)) return { err: 'type' };
    if (g.st === 'no') return { err: 'yopiq' }; // admin yopgan: tahrirdan keyin ochiladi
    await kvUpdate(S, 'kut_' + id, null, k => (k ? undefined : { t: now(), nus: 0 }));
    return { ok: 1, och: 1 };
  },
  async 'web.kut.nusxa'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const g = await ochiq(S, b.id);
    if (!g) return { err: 'id' };
    if (!(await rl(S, 'kutn:' + s.tg, 30, 3600))) return { err: 'limit' };
    const r = await toplamSaqla(S, s, { title: g.title, items: g.items });
    if (r.ok && g.tg !== s.tg)
      await kvUpdate(S, 'kut_' + g.id, null, k => (k ? { ...k, nus: (k.nus || 0) + 1 } : undefined));
    return r;
  },
  async 'web.kut.shikoyat'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const g = await ochiq(S, b.id);
    if (!g) return { err: 'id' };
    const why = toza(b.why, 300);
    if (why.length < 3) return { err: 'sabab' };
    // bir kishi bitta to'plamga kuniga bir marta; qayta bosish xato emas
    if (!(await rl(S, 'kutsh:' + s.tg + ':' + g.id, 1, 86400)) || !(await rl(S, 'kutsh:' + s.tg, 20, 86400)))
      return { ok: 1 };
    await kvUpdate(S, 'ugrep_' + g.id, { n: 0, L: [] }, R => ({
      n: R.n + 1,
      L: [{ why, t: now() }, ...R.L].slice(0, 20),
    }));
    return { ok: 1 };
  },
};
