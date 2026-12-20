// 18.12.2026 (Sultan): «Yakshanba chempionati» — har yakshanba 20:00 (Toshkent), A+ sertifikat imtihoni formatida:
// 32 bir javobli + 3 murakkab + 10 ochiq, 90 daqiqa, har kishiga bitta urinish. Hamma uchun bir xil savollar (hafta to'plami kv da).
// Urinish sert_urinish da (tur='rasmiy', qonun='chemp<YYYYMMDD>'); tekshirish — oddiy sert.finish (ochiq javob AI bilan).
// Eski haftalik fanlar musobaqasi (cres, 20:00–20:20) 20.12 dan to'xtaydi; uning tarixi /chempionat arxivida qoladi.
import { webWho } from './sayt.mjs';
import { raqamla } from './raqam.mjs';
import { contestCoins } from './v33.mjs';
import { enqueue } from './outbox.mjs';
import { msgOf, capSend, botName, tkDow, tkHour } from './engage.mjs';

export const CH_SERT = { y1: 32, y2: 3, o: 10, min: 90 };
export const CH_BOSH = Date.parse('2026-12-20T15:00:00Z'); // birinchi haftalik sertifikat chempionati
const HOUR = 3600e3,
  DAY = 24 * HOUR;
const J = (s, d = null) => {
  try {
    return s == null ? d : JSON.parse(s);
  } catch {
    return d;
  }
};
const tkKun = t => new Date(t + 5 * HOUR).toISOString().slice(0, 10);

/** t paytidagi chempionat: shu yakshanba (hali tugamagan bo'lsa) yoki keyingisi. k — 'chempYYYYMMDD'. */
export function chHafta(t = Date.now()) {
  const d = new Date(t + 5 * HOUR),
    yak = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - d.getUTCDay() * DAY; // shu haftaning yakshanbasi (00:00 TK, UTC sifatida)
  let open = yak + 20 * HOUR - 5 * HOUR;
  if (t > open + CH_SERT.min * 60e3) open += 7 * DAY;
  open = Math.max(open, CH_BOSH);
  const kun = tkKun(open);
  return { k: 'chemp' + kun.replaceAll('-', ''), kun, open, close: open + CH_SERT.min * 60e3 };
}
const shuf = (a, r = Math.random) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

// 20.12 (Sultan): chempionat savollari T-760 rasmiy namunasi tartibida, qiyin, 19.12 imtihonida tushganlar bilan — oldindan tuzilgan to'plam.
// 1–5 huquq nazariyasi, 6–32 qonunlar T-760 ketma-ketligida (JK, OK, MK, Konstitutsiya, ramzlar, fuqarolik, ... tabiat, saylov, xalqaro),
// 33–35 bitta kazusga 3 savol, 36–45 ochiq. Yangi/import savollar sert_savol da holat='yashirin' (manba 'chemp20261220:*') —
// mashq va 40 variantga tushmaydi, chempionat boshlanmaguncha hech qayerda ko'rinmaydi. 19.12 tushganlar: 3 (JK 148), 26 va 42 (MJtK 56¹),
// 31 (Saylov kodeksi 93¹), 39 (Iste'mol qonuni 19-modda, 20 kun), 15 (mahalliy hokimiyat), 17 va 32 (xalqaro shartnomalar).
export const TOPLAM = {
  chemp20261220: [
    4342, 4343, 4354, 4344, 4345, 230, 349, 1582, 38, 1517, 1267, 19, 1905, 2361, 1359, 1725, 1607, 347, 269, 256, 2336,
    2198, 2204, 2355, 1271, 4355, 224, 302, 1660, 284, 4357, 1351, 4346, 4347, 4348, 4349, 4350, 1118, 4358, 4351, 4352,
    4356, 4353, 1083, 1198,
  ],
};

/** Hafta savollari — tayyor to'plam (TOPLAM) bo'lsa o'sha, bo'lmasa birinchi kirgan odam tasodifiy tanlaydi va kv ga yozadi (hamma uchun bir xil). */
async function toplam(S, H) {
  const kk = 'chs_' + H.k,
    bor = await S.db.prepare('SELECT v FROM kv WHERE k = ?').bind(kk).first();
  if (bor) return J(bor.v, []);
  if (TOPLAM[H.k]) {
    await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(kk, JSON.stringify(TOPLAM[H.k])).run();
    return J((await S.db.prepare('SELECT v FROM kv WHERE k = ?').bind(kk).first())?.v, TOPLAM[H.k]);
  }
  const pick = (tur, n) =>
    S.db
      .prepare("SELECT id FROM sert_savol WHERE holat = 'ok' AND tur = ? ORDER BY RANDOM() LIMIT ?")
      .bind(tur, n)
      .all()
      .then(r => (r.results || []).map(x => x.id));
  const ids = (await Promise.all([pick('y1', CH_SERT.y1), pick('y2', CH_SERT.y2), pick('o', CH_SERT.o)])).flat();
  if (ids.length < 20) return [];
  await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(kk, JSON.stringify(ids)).run();
  return J((await S.db.prepare('SELECT v FROM kv WHERE k = ?').bind(kk).first())?.v, ids);
}

/** sert.test {tur:'chemp'} — chempionatni boshlash yoki davom ettirish. */
export async function chempBoshla(S, b) {
  const who = await webWho(S, b),
    t = Date.now(),
    H = chHafta(t);
  if (!who?.tg) return { err: 'auth' };
  if (t < H.open) return { err: 'soon', open: H.open };
  if (t > H.close) return { err: 'closed' };
  const U = await S.db.prepare('SELECT * FROM sert_urinish WHERE qonun = ? AND tg = ?').bind(H.k, who.tg).first();
  if (U?.tugadi) return { err: 'done' };
  // 20.12 (Sultan): «chiqib kirishni yop» — testdan chiqqan (sahifani yopgan, yangilagan) odam qayta kira olmaydi:
  // urinish saqlangan javoblar (sert.saqla) bilan shu zahoti yakunlanadi va natijasi ko'rsatiladi.
  if (U) {
    const { PUBLIC_SERT } = await import('./sert.mjs');
    const r = await PUBLIC_SERT['sert.finish'](S, { ...b, id: U.id, javoblar: J(U.javoblar, []) || [] });
    return { err: 'chiqdi', togri: r?.togri, jami: r?.jami };
  }
  const ids = await toplam(S, H);
  if (!ids.length) return { err: 'kam', bor: 0 };
  const R = await S.db
      .prepare(`SELECT id, tur, q, o FROM sert_savol WHERE id IN (${ids.map(() => '?').join(',')})`)
      .bind(...ids)
      .all(),
    by = new Map((R.results || []).map(r => [r.id, r]));
  const L = ids.map(id => {
    const o = J(by.get(id)?.o, null);
    return [id, o ? shuf(o.map((_, i) => i)) : null];
  });
  const id = crypto.randomUUID(),
    vaqt = Math.max(60, Math.floor((Math.min(H.close, t + CH_SERT.min * 60e3) - t) / 1000));
  // 20.12: bitta odamga bitta urinish — ikki marta tez bosilsa ham (INSERT ... WHERE NOT EXISTS bitta atomar amal)
  const ins = await S.db
    .prepare(
      'INSERT INTO sert_urinish (id, tg, tur, qonun, savollar, jami, vaqt, ts) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM sert_urinish WHERE qonun = ? AND tg = ?)',
    )
    .bind(id, who.tg, 'rasmiy', H.k, JSON.stringify(L), L.length, vaqt, t, H.k, who.tg)
    .run();
  if (!ins.meta?.changes) return { err: 'ikki' }; // parallel so'rov (ikki marta bosish / ikkinchi oyna) — test birinchisida ochilgan
  return {
    ok: 1,
    id,
    vaqt,
    title: 'Yakshanba chempionati',
    savollar: L.map(([sid, ix], i) => {
      const r = by.get(sid) || {},
        o = J(r.o, null);
      return { i, tur: r.tur, q: raqamla(r.q), o: o && ix ? ix.map(k => raqamla(o[k])) : null };
    }),
  };
}

/** Sertifikat chempionatlari (yangi haftaliklar + 29.11 chemp2911) TOP-10: [{kun, k, n, k_: ishtirokchi, top}] */
export async function chTarix(S, from, yashir = null) {
  const { results } = await S.db
    .prepare(
      "SELECT qonun, name, togri, jami, ms, rk, k FROM (SELECT u.qonun, g.name, u.togri, u.jami, u.tugadi - u.ts AS ms, ROW_NUMBER() OVER (PARTITION BY u.qonun ORDER BY u.togri DESC, u.tugadi - u.ts ASC) AS rk, COUNT(*) OVER (PARTITION BY u.qonun) AS k FROM sert_urinish u LEFT JOIN tg_user g ON g.tg = u.tg WHERE u.qonun LIKE 'chemp%' AND u.tugadi IS NOT NULL) WHERE rk <= 10 ORDER BY qonun, rk",
    )
    .all();
  const by = new Map();
  for (const r of results || []) {
    if (r.qonun === yashir) continue;
    const kun =
      r.qonun === 'chemp2911'
        ? '2026-11-29'
        : r.qonun.slice(5, 9) + '-' + r.qonun.slice(9, 11) + '-' + r.qonun.slice(11, 13);
    if (kun < from) continue;
    if (!by.has(r.qonun))
      by.set(r.qonun, { kun, cid: r.qonun, fan: 'sert', nom: 'A+ Sertifikat', k: r.k, n: r.jami || 45, top: [] });
    by.get(r.qonun).top.push({ name: r.name || 'Talaba', gr: '', score: r.togri || 0, ms: r.ms });
  }
  return [...by.values()];
}

/** Yopilgandan keyin TOP-3 ga coin va tabrik (bir marta). Cron (har soat) va contest.hall chaqiradi. */
export async function chempMukofot(S, t = Date.now()) {
  const H = chHafta(t - CH_SERT.min * 60e3 - 3 * 60e3); // eng oxirgi yopilgan
  if (t < H.close + 3 * 60e3 || t > H.close + 2 * DAY) return null;
  if (
    !(
      await S.db
        .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
        .bind('chpz_' + H.k, String(t))
        .run()
    ).meta.changes
  )
    return null;
  const { results } = await S.db
    .prepare(
      'SELECT u.tg, g.pk, g.name, u.togri, u.jami FROM sert_urinish u JOIN tg_user g ON g.tg = u.tg WHERE u.qonun = ? AND u.tugadi IS NOT NULL AND u.tugadi <= ? AND g.pk IS NOT NULL ORDER BY u.togri DESC, u.tugadi - u.ts ASC LIMIT 3',
    )
    .bind(H.k, H.close + 2 * 60e3)
    .all();
  const out = [];
  for (let i = 0; i < (results || []).length; i++) {
    const r = results[i];
    let n = 0;
    try {
      n = await contestCoins(S, r.pk, i + 1, 'c' + H.kun + '_sert');
    } catch (e) {
      console.error('chpz', e?.stack || e);
    }
    out.push([r.name, r.togri, n]);
    if (r.tg)
      enqueue(S, [
        msgOf(
          r.tg,
          (i === 0 ? '👑 <b>Siz — Doyse chempioni!</b>' : '🏆 <b>Tabriklaymiz!</b>') +
            ' Yakshanba chempionatida <b>' +
            (i + 1) +
            '-o‘rin</b> (' +
            r.togri +
            '/' +
            (r.jami || 45) +
            ').' +
            (n ? ' Hisobingizga <b>' + n + ' coin</b> qo‘shildi.' : ''),
        ),
      ]);
  }
  // 20.12 (Sultan): A+ BAHOR 2027 sotuvi chempionat natijalaridan keyin ochiladi — har bir qatnashchiga o'z natijasi bilan taklif (bir marta, chpz belgisi ostida)
  try {
    out.bahor = await bahorTaklif(S, H);
  } catch (e) {
    console.error('chbahor', e?.stack || e);
  }
  return out;
}

const MATN = {
  ann: '🏆 <b>Ertaga 20:00 da — Yakshanba chempionati!</b>\nA+ sertifikat imtihoni formatida: 45 savol, 90 daqiqa, bitta urinish. G‘olib — «Doyse chempioni».',
  rem: '⏰ <b>1 soatdan keyin Yakshanba chempionati!</b>\n20:00 da boshlanadi: 45 savol, 90 daqiqa. Kim chempion bo‘ladi?',
  go: '🔴 <b>JONLI: Yakshanba chempionati boshlandi!</b>\n45 savol, 90 daqiqa, bitta urinish. 21:30 gacha kirishga ulguring.',
};
/** Bot e'lonlari: shanba 18:00, yakshanba 19:00 va 20:00 (eski musobaqa e'lonlari o'rniga). */
export async function chempEloni(S, t = Date.now()) {
  const env = S.env || {};
  if (!env.BOT_TOKEN || !env.OUTBOX) return {};
  const h = tkHour(t),
    dow = tkDow(t),
    k = dow === 6 && h === 18 ? 'ann' : dow === 0 && h === 19 ? 'rem' : dow === 0 && h === 20 ? 'go' : null;
  if (!k || chHafta(t).open - t > 2 * DAY) return {};
  if (
    !(
      await S.db
        .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
        .bind('chel_' + k + '_' + tkKun(t), '1')
        .run()
    ).meta.changes
  )
    return {};
  const url = 'https://t.me/' + botName(env) + '?startapp=chempionat',
    kb = { inline_keyboard: [[{ text: k === 'go' ? '🔴 Qatnashish' : '🏆 Chempionat', url }]] };
  const { results: C } = await S.db.prepare('SELECT DISTINCT chat FROM tg_chat').all();
  for (const c of C || []) enqueue(S, [msgOf(c.chat, MATN[k], kb)]);
  const { results: U } = await S.db.prepare("SELECT tg FROM tg_user WHERE r = 's' AND st = 'ok' AND blocked = 0").all();
  let n = 0;
  for (const u of U || [])
    if (await capSend(S, u.tg, [msgOf(u.tg, MATN[k], kb)], k === 'go' ? 'must' : k === 'rem' ? 'imp' : 'promo')) n++;
  return { [k]: n };
}

/** Chempionat qatnashchilariga A+ BAHOR 2027 taklifi: natija + /bahor tugmasi. */
export async function bahorTaklif(S, H) {
  const env = S.env || {};
  if (!env.BOT_TOKEN || !env.OUTBOX) return 0;
  const { results } = await S.db
    .prepare(
      'SELECT u.tg, MAX(u.togri) togri, MAX(u.jami) jami FROM sert_urinish u WHERE u.qonun = ? AND u.tugadi IS NOT NULL AND u.tg IS NOT NULL GROUP BY u.tg',
    )
    .bind(H.k)
    .all();
  const kb = {
    inline_keyboard: [
      [{ text: '🅰️ A+ BAHOR 2027 · joy band qilish', url: 'https://t.me/' + botName(env) + '?startapp=bahor' }],
    ],
  };
  let n = 0;
  for (const r of results || []) {
    enqueue(S, [msgOf(r.tg, BAHOR_MATN.replace('{b}', r.togri + '/' + (r.jami || 45)), kb)]);
    n++;
  }
  return n;
}
export const BAHOR_MATN =
  '📊 <b>Chempionatdagi natijangiz: {b}</b>\n\n13-martgacha bu ballni A+ darajaga olib chiqamiz — <b>A+ BAHOR 2027</b> ochildi:\n• har kuni 30 daqiqalik test\n• 21:00 da nazorat\n• haftasiga 2 jonli ma’ruza\n\nAsoschi narxi: <b>69 000 so‘m/oy</b> — faqat birinchi 100 kishiga.';
