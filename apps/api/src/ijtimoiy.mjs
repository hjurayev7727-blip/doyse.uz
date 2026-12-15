// 12.12 (Sultan, Z12–Z16): ijtimoiy chat — kim onlayn va nima qilyapti, faollik lentasi, guruhdosh/fandosh tavsiyasi,
// odam qidirish va QR, hammaga yozish (bloklash + shikoyat bilan). Holat bitta kv kalitida (ij_onl), lenta — ij_lenta.
// Begona odam uchun shaxsiy xona id si — friendId(pk); id → pk bog'lanishi fid_<id> kalitida (faqat server biladi).
import { me, chatBad, chatImg } from './y9.mjs';
import { shortName, friendMap, friendId, weekList } from './mini6.mjs';
import { grMems } from './mem.mjs';
import { looks } from './v33.mjs';
import { rl } from './sayt4.mjs';
import { now, dayTK, str, kvUpdate } from './util.mjs';

const ONL_MS = 5 * 60e3, // shuncha vaqt ichida ping bergan — onlayn
  KEEP_MS = 24 * 3600e3, // «oxirgi marta» ko'rinishi uchun saqlanadi
  PING_MS = 60e3,
  ONL_MAX = 1500,
  LENTA_MAX = 80,
  NOTE_MS = 24 * 3600e3, // I1: Instagram «Notes» — 24 soat
  NOTE_MAX = 800,
  KZ_MAX = 500,
  STY_MAX = 5; // I9: bir odamda bir vaqtda ko'pi bilan 5 ta story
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

// I9: story xaritasi ij_sty = {pk: [{u, t, ts, r}]}; 24 soatdan eskisi va 3+ shikoyat olgani ko'rsatilmaydi
async function styMap(S, t) {
  const M = (await S.get('ij_sty')) || {},
    out = {};
  for (const [pk, L] of Object.entries(M)) {
    const ok = (L || []).filter(x => t - x.ts < NOTE_MS && (x.r || 0) < 3);
    if (ok.length) out[pk] = ok;
  }
  return out;
}
const styOut = L => L.map(x => ({ u: x.u, t: x.t || '', ts: x.ts }));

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
    }).catch(() => null); // 16.12: butun sinf birga kirsa bitta qatorga navbat tugaydi — «onlayn» belgisi keyingi pingda yoziladi, 500 emas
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
    const kz = (await S.get('kz_' + w.pk)) || [],
      kzSet = new Set(kz);
    for (const pk of kz) add(pk, 'Kuzatyapsiz');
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
    // I1: Notes — 24 soatlik qisqa yozuvlar; tanishlarniki oldin, keyin boshqalar (chat ochiq)
    const NT = (await S.get('ij_note')) || {},
      ntPk = Object.keys(NT)
        .filter(pk => pk !== w.pk && !blk.has(pk) && !isKo(pk) && t - NT[pk].ts < NOTE_MS)
        .sort((a, c) => Number(sabab.has(c)) - Number(sabab.has(a)) || NT[c].ts - NT[a].ts)
        .slice(0, 30);
    // I9: 24 soatlik rasmli story'lar — tanishlarniki oldin
    const ST = await styMap(S, t),
      stPk = Object.keys(ST)
        .filter(pk => pk !== w.pk && !blk.has(pk) && !isKo(pk))
        .sort((a, c) => Number(sabab.has(c)) - Number(sabab.has(a)) || ST[c].at(-1).ts - ST[a].at(-1).ts)
        .slice(0, 30);
    const barcha = [
      ...new Set([...onlPk, ...tavsiyaPk, ...dostlar, ...L.map(x => x.pk), ...akt.map(r => r.pk), ...ntPk, ...stPk]),
    ];
    const kart = await karta(S, barcha, w, sabab, onl, t);
    const K = new Map(kart.map(k => [k.id, k]));
    const idOf = new Map();
    for (const pk of barcha) idOf.set(pk, await friendId(pk));
    const pkOf = new Map([...idOf].map(([pk, id]) => [id, pk]));
    const pick = pks => pks.map(pk => K.get(idOf.get(pk))).filter(Boolean);
    const lenta = [
      ...L.map(x => ({ id: idOf.get(x.pk), m: HOLAT[x.d] || '', ts: x.ts, ...(kzSet.has(x.pk) ? { kz: 1 } : {}) })),
      ...akt.map(r => ({
        id: idOf.get(r.pk),
        m: `Bugun ${r.n} ta savol ishladi · ${Math.round((100 * (r.ok || 0)) / Math.max(1, r.n))}% to‘g‘ri`,
        ts: onl[r.pk]?.t || t - 3600e3,
        akt: 1,
        ...(kzSet.has(r.pk) ? { kz: 1 } : {}),
      })),
    ]
      .filter(x => K.has(x.id))
      .sort((a, c) => (c.kz || 0) - (a.kz || 0) || c.ts - a.ts)
      .slice(0, 40)
      .map(x => ({ ...x, n: K.get(x.id).n, onl: K.get(x.id).onl, ...(K.get(x.id).lk ? { lk: K.get(x.id).lk } : {}) }));
    const [meId] = (await fidSave(S, [w.pk])).values();
    return {
      ok: 1,
      men: {
        id: meId,
        n: shortName(w.name).name,
        h: onl[w.pk]?.h === 0 ? 0 : 1,
        ...(NT[w.pk] && t - NT[w.pk].ts < NOTE_MS ? { nt: NT[w.pk].m } : {}),
        ...(ST[w.pk] ? { st: styOut(ST[w.pk]) } : {}),
      },
      notes: pick(ntPk).map(k => ({ ...k, nt: NT[pkOf.get(k.id)]?.m || '' })),
      stories: pick(stPk).map(k => ({ ...k, st: styOut(ST[pkOf.get(k.id)]) })),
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
  // I1 (Sultan): Instagram «Notes» — doira ustida 60 harfli yozuv, 24 soat; bo'sh matn — o'chirish
  async 'ij.note'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const m = str(b.m, 60).replace(/\s+/g, ' ').trim();
    if (m && chatBad(m)) return { err: chatBad(m) };
    if (!(await rl(S, 'ijn:' + w.pk, 20, 3600))) return { err: 'slow' };
    const t = now();
    await kvUpdate(S, 'ij_note', {}, M => {
      for (const [k, v] of Object.entries(M)) if (t - v.ts > NOTE_MS) delete M[k];
      if (m) M[w.pk] = { m, ts: t };
      else delete M[w.pk];
      const ks = Object.keys(M);
      if (ks.length > NOTE_MAX)
        for (const k of ks.sort((a, c) => M[a].ts - M[c].ts).slice(0, ks.length - NOTE_MAX)) delete M[k];
      return M;
    });
    S.cache?.delete?.('ij_note');
    return { ok: 1, nt: m };
  },
  // I4 (Sultan): bir tomonlama kuzatish — kz_<pk> men kuzatadiganlar, kzc_<pk> kuzatuvchilar soni
  async 'ij.follow'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const pk = await dmPk(S, w, b.id);
    if (!pk) return { err: 'bad' };
    if (!(await rl(S, 'ijk:' + w.pk, 60, 3600))) return { err: 'slow' };
    let ozgardi = 0;
    await kvUpdate(S, 'kz_' + w.pk, [], L => {
      const has = L.includes(pk);
      if (b.on ? has : !has) return undefined;
      ozgardi = 1;
      return b.on ? [pk, ...L].slice(0, KZ_MAX) : L.filter(x => x !== pk);
    });
    if (ozgardi) await kvUpdate(S, 'kzc_' + pk, 0, n => Math.max(0, (Number(n) || 0) + (b.on ? 1 : -1)));
    return { ok: 1, on: b.on ? 1 : 0 };
  },
  // I3 (Sultan): profil kartasi — ism, guruh, holat, yozuv, kuzatuvchilar, 30 kunlik faollik
  async 'ij.profil'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const pk = await dmPk(S, w, b.id);
    if (!pk) return { err: 'room' };
    const t = now(),
      [k] = await karta(S, [pk], w, new Map(), await onlMap(S), t);
    if (!k) return { err: 'room' };
    const nt = ((await S.get('ij_note')) || {})[pk],
      r = await S.db
        .prepare(
          'SELECT COALESCE(SUM(n), 0) n, COALESCE(SUM(ok), 0) ok, COUNT(*) kun FROM act WHERE pk = ? AND day >= ?',
        )
        .bind(pk, dayTK(t - 30 * 864e5))
        .first();
    const fm = await friendMap(S, w);
    return {
      ok: 1,
      p: {
        ...k,
        ...(nt && t - nt.ts < NOTE_MS ? { nt: nt.m } : {}),
        kz: ((await S.get('kz_' + w.pk)) || []).includes(pk) ? 1 : 0,
        kuz: Number(await S.get('kzc_' + pk)) || 0,
        kzn: ((await S.get('kz_' + pk)) || []).length,
        dost: fm.has(pk) ? 1 : 0,
        akt: { n: r?.n || 0, ok: r?.ok || 0, kun: r?.kun || 0 },
      },
    };
  },
  // I9 (Sultan «rasmli story ham»): 24 soatlik rasm + 80 harfli izoh; chat rasmi kabi R2 «story/» yo'lida
  async 'ij.story'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const t = now(),
      izoh = str(b.t, 80).replace(/\s+/g, ' ').trim();
    if (izoh && chatBad(izoh)) return { err: chatBad(izoh) };
    if (!(await rl(S, 'ijs:' + w.pk, 10, 86400))) return { err: 'slow' };
    const u = await chatImg(S, w, String(b.img || ''));
    if (!u) return { err: 'bad' };
    await kvUpdate(S, 'ij_sty', {}, M => {
      for (const [k, L] of Object.entries(M)) {
        M[k] = (L || []).filter(x => t - x.ts < NOTE_MS);
        if (!M[k].length) delete M[k];
      }
      M[w.pk] = [...(M[w.pk] || []), { u, t: izoh, ts: t }].slice(-STY_MAX);
      return M;
    });
    return { ok: 1, st: styOut((await styMap(S, t))[w.pk] || []) };
  },
  // o'z story'sini o'chirish (u — rasm manzili)
  async 'ij.story.del'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    await kvUpdate(S, 'ij_sty', {}, M => {
      const L = M[w.pk] || [];
      if (!L.some(x => x.u === b.u)) return undefined;
      M[w.pk] = L.filter(x => x.u !== b.u);
      if (!M[w.pk].length) delete M[w.pk];
      return M;
    });
    return { ok: 1 };
  },
  // shikoyat: 3 ta turli odam shikoyat qilsa story yashiriladi
  async 'ij.story.rep'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const pk = await dmPk(S, w, b.id);
    if (!pk || !(await rl(S, 'ijsr:' + w.pk, 20, 86400))) return { err: 'bad' };
    await kvUpdate(S, 'ij_sty', {}, M => {
      const x = (M[pk] || []).find(v => v.u === b.u);
      if (!x || (x.rb || []).includes(w.uid)) return undefined;
      x.rb = [...(x.rb || []), w.uid];
      x.r = x.rb.length;
      return M;
    });
    return { ok: 1 };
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
export const IJ_YOZISH = ['ij.block', 'ij.note', 'ij.follow', 'ij.story', 'ij.story.rep'];
