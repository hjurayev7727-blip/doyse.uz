// 12.12 (Sultan, Z12–Z16): ijtimoiy chat — kim onlayn va nima qilyapti, faollik lentasi, guruhdosh/fandosh tavsiyasi,
// odam qidirish va QR, hammaga yozish (bloklash + shikoyat bilan). Holat bitta kv kalitida (ij_onl), lenta — ij_lenta.
// Begona odam uchun shaxsiy xona id si — friendId(pk); id → pk bog'lanishi fid_<id> kalitida (faqat server biladi).
import { me } from './y9.mjs';
import { shortName, friendMap, friendId, weekList } from './mini6.mjs';
import { grMems } from './mem.mjs';
import { looks } from './v33.mjs';
import { rl } from './sayt4.mjs';
import { now, dayTK, str, kvUpdate } from './util.mjs';

const ONL_MS = 5 * 60e3, // shuncha vaqt ichida ping bergan — onlayn
  KEEP_MS = 24 * 3600e3, // «oxirgi marta» ko'rinishi uchun saqlanadi
  PING_MS = 60e3,
  ONL_MAX = 1500,
  LENTA_MAX = 80;
const isKo = pk => String(pk || '').startsWith('ko_');
// mijoz yuboradigan holat kodlari → matn (erkin matn qabul qilinmaydi)
export const HOLAT = {
  test: 'Sertifikat testini ishlayapti',
  sert: 'Sertifikatga tayyorlanyapti',
  oyin: "O'yin o'ynayapti",
  duel: "Duelda o'ynayapti",
  dars: 'Darsda',
  fan: "Fan o'qiyapti",
  kurs: "Kurs o'qiyapti",
  kitob: "Kitob o'qiyapti",
  studiya: 'Studiyada dars tuzyapti',
  chat: 'Chatda',
  sayt: 'Saytda',
};
const LENTAGA = new Set(['test', 'oyin', 'duel', 'dars', 'kurs', 'kitob', 'studiya']);

export async function blokList(S, pk) {
  return (await S.get('blk_' + pk)) || [];
}
// shaxsiy xona: do'st bo'lmasa ham — id ilgari tavsiya/qidiruv/QR orqali chiqarilgan bo'lsa; bloklangan bo'lsa yopiq
export async function dmPk(S, w, id) {
  const pk = await S.get('fid_' + String(id || '').slice(0, 10));
  if (!pk || pk === w.pk || isKo(pk)) return null;
  if ((await blokList(S, pk)).includes(String(w.pk)) || (await blokList(S, w.pk)).includes(pk)) return null;
  return pk;
}
async function fidSave(S, pks) {
  const out = new Map();
  const rows = [];
  for (const pk of new Set(pks)) {
    const id = await friendId(pk);
    out.set(pk, id);
    rows.push(S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind('fid_' + id, JSON.stringify(pk)));
  }
  for (let i = 0; i < rows.length; i += 50) await S.db.batch(rows.slice(i, i + 50));
  return out;
}
// shaxsiy suhbat kontaktlari (do'st bo'lmaganlar ham chat ro'yxatida qolsin)
export async function dmContact(S, a, b) {
  await fidSave(S, [a, b]);
  for (const [x, y] of [
    [a, b],
    [b, a],
  ])
    await kvUpdate(S, 'dmc_' + x, [], L => (L[0] === y ? undefined : [y, ...L.filter(v => v !== y)].slice(0, 30)));
}
export const dmContacts = async (S, pk) => (await S.get('dmc_' + pk)) || [];

async function onlMap(S) {
  return (await S.get('ij_onl')) || {};
}
// pk lar → ism (mem)
async function names(S, pks) {
  const L = [...new Set(pks)].filter(Boolean);
  const M = new Map();
  for (let i = 0; i < L.length; i += 80) {
    const part = L.slice(i, i + 80);
    const { results } = await S.db
      .prepare(`SELECT pk, name, tg, fan, gr FROM mem WHERE pk IN (${part.map(() => '?').join(',')})`)
      .bind(...part)
      .all();
    for (const r of results) M.set(r.pk, r);
  }
  return M;
}
const holatOf = (o, t) =>
  o && o.h !== 0 ? { onl: t - o.t < ONL_MS, t: o.t, d: HOLAT[o.d] || '' } : { onl: false, t: 0, d: '' };

async function karta(S, pks, w, sabab, onl, t) {
  const nm = await names(S, pks),
    ids = await fidSave(S, pks),
    lk = await looks(S, pks);
  return pks
    .filter(pk => nm.has(pk))
    .map(pk => {
      const r = nm.get(pk);
      return {
        id: ids.get(pk),
        n: shortName(r.name).name,
        gr: r.gr || '',
        sabab: sabab.get(pk) || '',
        ...holatOf(onl[pk], t),
        ...(lk.get(pk) ? { lk: lk.get(pk) } : {}),
      };
    });
}

export const PUBLIC_IJ = {
  // holat: har ~90 s da (ochiq oynada); d — HOLAT kodi, h=0 — «holatimni yashir»
  async 'ij.ping'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const d = HOLAT[b.d] ? String(b.d) : 'sayt',
      h = b.h === 0 ? 0 : 1,
      t = now();
    const old = (await onlMap(S))[w.pk];
    if (old && old.d === d && old.h === h && t - old.t < PING_MS) return { ok: 1 };
    await kvUpdate(S, 'ij_onl', {}, M => {
      for (const [k, v] of Object.entries(M)) if (t - v.t > KEEP_MS) delete M[k];
      M[w.pk] = { t, d, h, ...(w.sgr ? { g: String(w.sgr) } : {}), ...(w.fan ? { f: w.fan } : {}) };
      const ks = Object.keys(M);
      if (ks.length > ONL_MAX)
        for (const k of ks.sort((a, c) => M[a].t - M[c].t).slice(0, ks.length - ONL_MAX)) delete M[k];
      return M;
    });
    if (h && LENTAGA.has(d) && (!old || old.d !== d))
      await kvUpdate(S, 'ij_lenta', [], L => {
        if (L.some(x => x.pk === w.pk && x.d === d && t - x.ts < 15 * 60e3)) return undefined;
        return [{ pk: w.pk, d, ts: t }, ...L].slice(0, LENTA_MAX);
      });
    return { ok: 1 };
  },
  // Odamlar: onlayn doiralar, tavsiya (guruhdosh, fandosh, faol), do'stlar, faollik lentasi
  async 'ij.people'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const t = now(),
      onl = await onlMap(S),
      blk = new Set(await blokList(S, w.pk)),
      sabab = new Map(),
      add = (pk, s) => {
        if (!pk || pk === w.pk || isKo(pk) || blk.has(pk)) return;
        if (!sabab.has(pk)) sabab.set(pk, s);
      };
    const fm = await friendMap(S, w),
      dostlar = [...fm.keys()].filter(pk => !blk.has(pk));
    for (const pk of dostlar) add(pk, fm.get(pk)?.pair ? 'Juftingiz' : "Do'stingiz");
    for (const pk of await dmContacts(S, w.pk)) add(pk, 'Yozishgansiz');
    if (w.sgr)
      for (const m of (await grMems(S, w.sgr)).slice(0, 60))
        if (String(m.tg || '') !== String(w.tg || '')) add(m.pk, w.sgr + '-guruhdoshingiz');
    try {
      for (const x of (await weekList(S, null, w.fan)).slice(0, 25))
        add(x.pk, 'Bu hafta faol · ' + (x.p || 0) + ' ball');
    } catch {}
    for (const [pk, v] of Object.entries(onl))
      if (t - v.t < ONL_MS && v.h !== 0)
        add(pk, v.g && v.g === String(w.sgr) ? w.sgr + '-guruhdoshingiz' : 'Hozir onlayn');
    // takroriy akkauntlar (bir odamning boshqa fan profili) — bitta
    const nm = await names(S, [...sabab.keys()]);
    const seenTg = new Set([String(w.tg || '')]);
    for (const pk of [...sabab.keys()]) {
      const tg = String(nm.get(pk)?.tg || '');
      if (!nm.has(pk) || (tg && seenTg.has(tg))) sabab.delete(pk);
      else if (tg) seenTg.add(tg);
    }
    const hamma = [...sabab.keys()];
    const onlPk = hamma.filter(pk => holatOf(onl[pk], t).onl).sort((a, c) => onl[c].t - onl[a].t);
    const dostSet = new Set(dostlar);
    const tavsiyaPk = hamma.filter(pk => !dostSet.has(pk)).slice(0, 30);
    // lenta: umumiy holat lentasi (faqat tanishlar va guruhdoshlar — begonalarnikini emas) + bugungi mashq natijalari
    const tanish = new Set(hamma);
    const L = ((await S.get('ij_lenta')) || []).filter(x => tanish.has(x.pk) && t - x.ts < KEEP_MS).slice(0, 30);
    const day = dayTK(t),
      kpk = hamma.slice(0, 80);
    let akt = [];
    if (kpk.length)
      akt = (
        await S.db
          .prepare(
            `SELECT pk, n, ok FROM act WHERE day = ? AND n > 0 AND pk IN (${kpk.map(() => '?').join(',')}) ORDER BY n DESC LIMIT 20`,
          )
          .bind(day, ...kpk)
          .all()
      ).results;
    const kart = await karta(
      S,
      [...new Set([...onlPk, ...tavsiyaPk, ...dostlar, ...L.map(x => x.pk), ...akt.map(r => r.pk)])],
      w,
      sabab,
      onl,
      t,
    );
    const K = new Map(kart.map(k => [k.id, k]));
    const idOf = new Map();
    for (const pk of new Set([...onlPk, ...tavsiyaPk, ...dostlar, ...L.map(x => x.pk), ...akt.map(r => r.pk)]))
      idOf.set(pk, await friendId(pk));
    const pick = pks => pks.map(pk => K.get(idOf.get(pk))).filter(Boolean);
    const lenta = [
      ...L.map(x => ({ id: idOf.get(x.pk), m: HOLAT[x.d] || '', ts: x.ts })),
      ...akt.map(r => ({
        id: idOf.get(r.pk),
        m: `Bugun ${r.n} ta savol ishladi · ${Math.round((100 * (r.ok || 0)) / Math.max(1, r.n))}% to‘g‘ri`,
        ts: onl[r.pk]?.t || t - 3600e3,
        akt: 1,
      })),
    ]
      .filter(x => K.has(x.id))
      .sort((a, c) => c.ts - a.ts)
      .slice(0, 40)
      .map(x => ({ ...x, n: K.get(x.id).n, onl: K.get(x.id).onl, ...(K.get(x.id).lk ? { lk: K.get(x.id).lk } : {}) }));
    const [meId] = (await fidSave(S, [w.pk])).values();
    return {
      ok: 1,
      men: { id: meId, n: shortName(w.name).name, h: onl[w.pk]?.h === 0 ? 0 : 1 },
      onlayn: pick(onlPk).slice(0, 30),
      tavsiya: pick(tavsiyaPk).slice(0, 20),
      dostlar: pick(dostlar),
      lenta,
      jami: Object.values(onl).filter(v => t - v.t < ONL_MS).length,
    };
  },
  // odam qidirish: ism bo'yicha (≥ 2 harf), bir Telegram akkaunt — bitta natija
  async 'ij.find'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const q = str(b.q, 40).trim().replace(/[%_]/g, '');
    if (q.length < 2) return { ok: 1, list: [] };
    if (!(await rl(S, 'ijf:' + w.pk, 30, 60))) return { err: 'slow' };
    // ism yoki guruh raqami (masalan «103») bo'yicha
    const { results } = await S.db
      .prepare(
        "SELECT MIN(pk) pk FROM mem WHERE (name LIKE ?1 OR gr = ?2) AND pk NOT LIKE 'ko\\_%' ESCAPE '\\' GROUP BY COALESCE(tg, pk) LIMIT 30",
      )
      .bind('%' + q + '%', q)
      .all();
    const blk = new Set(await blokList(S, w.pk));
    const pks = results.map(r => r.pk).filter(pk => pk !== w.pk && !blk.has(pk));
    const onl = await onlMap(S);
    return { ok: 1, list: await karta(S, pks, w, new Map(), onl, now()) };
  },
  // 12.12 (Sultan 17:18): chat to'liq ochiq — hamma foydalanuvchilar ro'yxati (kontaktlar kabi), oxirgi faollik bo'yicha, 30 tadan
  async 'ij.all'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const o = Math.max(0, Math.min(3000, Number(b.o) || 0));
    if (!(await rl(S, 'ija:' + w.pk, 60, 60))) return { err: 'slow' };
    const t = now();
    const { results } = await S.db
      .prepare(
        `SELECT MIN(a.pk) pk FROM act a JOIN mem m ON m.pk = a.pk WHERE a.day >= ? AND a.pk NOT LIKE 'ko\\_%' ESCAPE '\\'
         GROUP BY COALESCE(m.tg, a.pk) ORDER BY MAX(a.day) DESC, SUM(a.n) DESC LIMIT 31 OFFSET ?`,
      )
      .bind(dayTK(t - 60 * 864e5), o)
      .all();
    const blk = new Set(await blokList(S, w.pk));
    const pks = results
      .slice(0, 30)
      .map(r => r.pk)
      .filter(pk => pk !== w.pk && !blk.has(pk));
    const onl = await onlMap(S);
    const list = await karta(S, pks, w, new Map(), onl, t);
    list.sort((a, c) => Number(c.onl) - Number(a.onl));
    return { ok: 1, list, keyingi: results.length > 30 ? o + 30 : null };
  },
  // QR/havola orqali kelgan id → kim ekanini ko'rsatish (xonani ochishdan oldin)
  async 'ij.kim'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const pk = await dmPk(S, w, b.id);
    if (!pk) return { err: 'room' };
    return { ok: 1, kim: (await karta(S, [pk], w, new Map(), await onlMap(S), now()))[0] || null };
  },
  // bloklash / blokdan chiqarish (blok — u sizga yoza olmaydi, tavsiyada ko'rinmaydi)
  async 'ij.block'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const pk = await S.get('fid_' + String(b.id || '').slice(0, 10));
    if (!pk || pk === w.pk) return { err: 'bad' };
    await kvUpdate(S, 'blk_' + w.pk, [], L => {
      const has = L.includes(pk);
      if (b.on ? has : !has) return undefined;
      return b.on ? [pk, ...L].slice(0, 300) : L.filter(x => x !== pk);
    });
    return { ok: 1, on: b.on ? 1 : 0 };
  },
};
export const IJ_YOZISH = ['ij.block'];
