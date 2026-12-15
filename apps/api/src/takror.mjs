// P5 (16.12): oraliqli takrorlash navbati — 1, 3, 7, 14 kun. «Xato kitobi» (v33.mjs, xk_<pk>) shu qoidada ishlaydi: ikkinchi navbat yo'q.
// Yozuv: {savol id: [bosqich 0..3, muddat ms, necha marta xato]}. Eski yozuvlar (uchinchi sonsiz, aniq soatli muddat) ham o'qiladi.
// Muddat — Toshkent kuni (00:00) bo'yicha: kechqurun xato qilingan savol ertaga ertalab ham chiqadi.
//   xks_<tg> — sertifikat banki savollari (sert_savol.id): fan profiliga emas, Telegram akkauntga bog'liq (sert_urinish kabi)
import { now } from './util.mjs';

export const XK_DAYS = [1, 3, 7, 14];
export const XK_MAX = 300;
const DAY = 864e5,
  TK = 5 * 3600e3;
const kunNo = t => Math.floor((t + TK) / DAY);
const muddat = (t, kun) => (kunNo(t) + kun) * DAY - TK;
export const kelgan = (e, t) => kunNo(e[1]) <= kunNo(t);

// Bitta javob: xato → 1 kunga qaytadi; muddati kelgan savolga to'g'ri → keyingi oraliq, 14 kunlikdan keyin navbatdan chiqadi.
// Muddati kelmagan savolga to'g'ri javob hech narsani o'zgartirmaydi (bir kunda bosqichlarni sakrab o'tib bo'lmaydi). Qaytaradi: o'zgardimi
export function javobYoz(book, id, ok, t) {
  const e = book[id];
  if (!ok) {
    book[id] = [0, muddat(t, XK_DAYS[0]), (e ? e[2] || 1 : 0) + 1];
    return true;
  }
  if (!e || !kelgan(e, t)) return false;
  const b = e[0] + 1;
  if (b >= XK_DAYS.length) delete book[id];
  else book[id] = [b, muddat(t, XK_DAYS[b]), e[2] || 1];
  return true;
}
export function qisqart(book) {
  const L = Object.entries(book);
  return L.length <= XK_MAX ? book : Object.fromEntries(L.sort((a, b) => a[1][1] - b[1][1]).slice(0, XK_MAX));
}
export function xkStat(book, t) {
  const v = Object.values(book || {}),
    due = v.filter(e => kelgan(e, t));
  return {
    total: v.length,
    due: due.length,
    by: XK_DAYS.map((d, i) => ({ d, n: due.filter(e => e[0] === i).length })),
  };
}
// Qiyin savollar (ko'p marta xato qilingan) oldinda, keyin eng ko'p kutgani
export const xkDueIds = (book, t, n = 1e9) =>
  Object.entries(book || {})
    .filter(([, e]) => kelgan(e, t))
    .sort((a, b) => (b[1][2] || 1) - (a[1][2] || 1) || a[1][1] - b[1][1])
    .slice(0, n)
    .map(([id]) => id);

// ---------- sertifikat banki ----------
export const XKS = tg => 'xks_' + tg;
// res: [{id: sert_savol.id, ok}] — butun test uchun bitta o'qish va ko'pi bilan bitta yozuv. tekshir — id mijozdan kelgan (bazada borligi tekshiriladi)
export async function sertYoz(S, tg, res, { t = now(), tekshir = false } = {}) {
  if (!tg || !res.length) return null;
  const book = { ...((await S.get(XKS(tg))) || {}) };
  if (tekshir) {
    const yangi = [...new Set(res.filter(x => !x.ok && !book[x.id]).map(x => x.id))];
    const bor = new Set();
    if (yangi.length)
      for (const r of (
        await S.db
          .prepare(
            "SELECT id FROM sert_savol WHERE tur = 'y1' AND holat = 'ok' AND id IN (SELECT value FROM json_each(?))",
          )
          .bind(JSON.stringify(yangi))
          .all()
      ).results)
        bor.add(String(r.id));
    res = res.filter(x => x.ok || book[x.id] || bor.has(x.id));
  }
  let n = 0;
  for (const x of res) if (javobYoz(book, String(x.id), x.ok, t)) n++;
  const yangi = n ? qisqart(book) : book;
  if (n) await S.set(XKS(tg), yangi);
  return { n, ...xkStat(yangi, t) };
}
