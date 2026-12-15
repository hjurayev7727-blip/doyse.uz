// Savollar to'plami (16.12): ustoz savolni bir marta yozadi, keyin istalgan jonli o'yin, dars (drs_) yoki havolali o'yinda (ug_) ishlatadi.
// Yangi dvigatel emas: savol shakli jonli xona bilan bitta (savolTekshir), xona web.live.new, dars web.dars.save, havola web.ug.save orqali ochiladi.
// Kalit: tpl_<tg>_<id> — har to'plam alohida yozuv: bitta massivda 40 savolli to'plamlar D1 qatori chegarasiga (2 MB) yetib qolardi.
import { webWho } from './sayt.mjs';
import { now, rnd } from './util.mjs';
import { kvRange, parse } from './sayt3.mjs';
import { savolTekshir } from './jonli-sozlama.mjs';

export const MAX = 100;
const ABC = 'abcdefghijkmnpqrstuvwxyz23456789',
  ID_RE = /^[a-z0-9]{8}$/,
  SET_RE = /^[a-z0-9-]{3,64}$/,
  OY_RE = /^(sc|dg|zn):[A-Za-z]{2,12}$|^(self|tx|dg)$/; // tanlangan o'yin (darsQurish.js JONLI)
const str = (v, n) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
const kalit = (tg, id) => 'tpl_' + tg + '_' + id;
const royxat = async (S, tg) => (await kvRange(S, 'tpl_' + tg + '_')).map(x => parse(x.v)).filter(Boolean);

// savolTekshir yozma savolni turisiz qaytaradi ({q, w}) va o'z natijasini qayta qabul qilmaydi — saqlangan to'plam qayta tekshirilganda tushib qolmasin
const savol = x => {
  const q = savolTekshir(x?.w && !x.tur ? { ...x, tur: 'yoz' } : x);
  return q?.w ? { ...q, tur: 'yoz' } : q;
};
export function toza(b, old) {
  const sets = [...new Set((Array.isArray(b?.sets) ? b.sets : []).map(String).filter(x => SET_RE.test(x)))].slice(0, 5);
  return {
    id: old?.id || rnd(8, ABC),
    nm: str(b?.nm, 80) || 'Nomsiz to‘plam',
    qs: (Array.isArray(b?.qs) ? b.qs : [])
      .slice(0, 40)
      .map(savol)
      .filter(Boolean)
      .map(q => {
        // modda va muallif (talaba taklifi) muharrirda qayta saqlanganda yo'qolmasin
        const e = (old?.qs || []).find(x => x.q === q.q);
        return { ...q, ...(e?.s ? { s: e.s } : {}), ...(e?.mu ? { mu: e.mu } : {}) };
      }),
    sets, // tayyor mavzular: savollari bankdan olinadi
    oy: OY_RE.test(String(b?.oy || '')) ? String(b.oy) : old?.oy || '',
    ts: now(),
    c0: old?.c0 || now(),
  };
}
const karta = t => ({ id: t.id, nm: t.nm, n: t.qs.length, sets: t.sets, oy: t.oy, ts: t.ts });
// ilgari dars yoki o'yin ichida yozilgan savollar — qayta yozilmasin, to'plamga ko'chirib olinadi
const ugSavol = g =>
  g.type === 'tf'
    ? g.items.map(x => ({ tur: 'tf', q: x.t, c: x.c ? 0 : 1, e: x.e }))
    : g.items.map(x => ({ q: x.q, o: x.o, c: x.c, e: x.e }));
const UG = ['quiz', 'bosh', 'gildirak', 'millioner', 'katak', 'quti', 'tf'];
async function manbalar(S, tg) {
  const D = ((await S.get('drs_' + tg)) || [])
    .filter(l => l.qs?.length)
    .map(l => ({ id: 'd:' + l.id, nm: l.nm, qs: l.qs, ts: l.ts || 0 }));
  const ids = ((await S.get('ugl_' + tg)) || []).slice(0, 100);
  await S.load(ids.map(id => 'ug_' + id));
  const G = [];
  for (const id of ids) {
    const g = await S.get('ug_' + id);
    if (g?.tg === tg && UG.includes(g.type)) G.push({ id: 'g:' + id, nm: g.title, qs: ugSavol(g), ts: g.ts || 0 });
  }
  return [...D, ...G];
}

async function me(S, b) {
  const s = await webWho(S, b);
  if (!s) return { err: 'auth' };
  if ((await S.get('ust_' + s.tg))?.holat === 'blok') return { err: 'noust' }; // dars konstruktori bilan bir xil huquq (dars.mjs me)
  return { tg: s.tg };
}
const olish = (S, tg, id) => (ID_RE.test(String(id || '')) ? S.get(kalit(tg, id)) : null);

export const PUBLIC_TOPLAM = {
  async 'web.toplam.list'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const L = (await royxat(S, r.tg)).sort((a, c) => c.ts - a.ts);
    return {
      ok: 1,
      list: L.map(karta),
      ...(b.manba ? { manba: (await manbalar(S, r.tg)).map(({ qs, ...m }) => ({ ...m, n: qs.length })) } : {}),
    };
  },
  async 'web.toplam.ol'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const t = await olish(S, r.tg, b.id);
    return t ? { ok: 1, t } : { err: 'id' };
  },
  // oy bilan id kelsa va savollar kelmasa — faqat o'yin almashtiriladi
  async 'web.toplam.save'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const x = b.t && typeof b.t === 'object' ? b.t : {};
    let old = null;
    if (x.id) {
      old = await olish(S, r.tg, x.id);
      if (!old) return { err: 'id' };
    } else if ((await royxat(S, r.tg)).length >= MAX) return { err: 'max', lim: MAX };
    const t = toza(old ? { ...old, ...x } : x, old);
    if (!t.qs.length && !t.sets.length) return { err: 'type' };
    await S.set(kalit(r.tg, t.id), t);
    return { ok: 1, t: karta(t) };
  },
  // id: to'plam, d:<dars> yoki g:<o'yin>
  async 'web.toplam.nusxa'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const id = String(b.id || '');
    const m = /^[dg]:/.test(id) ? (await manbalar(S, r.tg)).find(x => x.id === id) : await olish(S, r.tg, id);
    if (!m) return { err: 'id' };
    if ((await royxat(S, r.tg)).length >= MAX) return { err: 'max', lim: MAX };
    const t = toza({ ...m, nm: id[1] === ':' ? m.nm : str(m.nm, 72) + ' (nusxa)' });
    if (!t.qs.length && !t.sets.length) return { err: 'type' };
    await S.set(kalit(r.tg, t.id), t);
    return { ok: 1, t: karta(t) };
  },
  async 'web.toplam.del'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    if (!(await olish(S, r.tg, b.id))) return { err: 'id' };
    await S.del(kalit(r.tg, b.id));
    return { ok: 1 };
  },
};
