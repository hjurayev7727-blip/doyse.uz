// 13.11 (egasi: «hammaga»): kunlik mukofot saytga Telegram orqali kirgan har kimga — fanga yozilmagan ustoz/admin ham.
// Hamyon — akkauntniki (w3t_<tg>): fan profili bo'lsa walletEnsure (profillar qo'shiladi), bo'lmasa bo'sh akkaunt hamyoni ochiladi.
// Maydonlar hamyondagi kbd, kbn (16.11: Mini App dagi eski kb.get / kb.olish olib tashlandi — hech kim chaqirmasdi).
import { who } from './sayt.mjs';
import { walletEnsure } from './hamyon.mjs';
import { scoreOf, DAY } from './engage.mjs';
import { COIN } from './v33.mjs';
import { KB, kbStep } from './kb.mjs';
import { now, dayTK, rateOk } from './util.mjs';

const tNow = (S, b) => (b?.tt && /^http:\/\/127\.0\.0\.1[:/]/.test(S.env?.TG_API || '') ? Number(b.tt) : now()); // faqat lokal testlarda sana suriladi

async function accWallet(S, tg) {
  const pk = (await S.db.prepare('SELECT pk FROM mem WHERE tg = ? ORDER BY pk LIMIT 1').bind(tg).first())?.pk;
  if (pk) return walletEnsure(S, pk, (await scoreOf(S, pk)).ok, COIN.welcome);
  const k = 'w3t_' + tg;
  await S.db
    .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
    .bind(k, JSON.stringify({ o0: 0, b: COIN.welcome, s: 0, xs: 0, fz: 0, h5: 0, hn: 0, own: {}, pks: {}, ts: now() }))
    .run();
  S.cache.delete(k);
  return S.get(k);
}
// tanga = profillarning to'g'ri javoblari − o0 + bonus − sarf (v33 coinsOf bilan bir xil)
async function balance(S, W) {
  const pks = Object.keys(W?.pks || {});
  const ok = pks.length
    ? (
        await S.db
          .prepare('SELECT COALESCE(SUM(ok), 0) ok FROM act WHERE pk IN (SELECT value FROM json_each(?))')
          .bind(JSON.stringify(pks))
          .first()
      ).ok
    : 0;
  return Math.max(0, ok - (W?.o0 || 0) + (W?.b || 0) - (W?.s || 0));
}

export const PUBLIC_KBWEB = {
  async 'web.kb.get'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const t = tNow(S, b),
      W = await accWallet(S, s.tg);
    return { ok: 1, ...kbStep(W, dayTK(t), dayTK(t - DAY)), coins: KB, bal: await balance(S, W) };
  },
  async 'web.kb.olish'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    if (!rateOk('kbw:' + s.tg, 6)) return { err: 'slow' };
    const t = tNow(S, b),
      day = dayTK(t),
      W = await accWallet(S, s.tg),
      k = kbStep(W, day, dayTK(t - DAY));
    if (k.got) return { err: 'got', n: k.n };
    const key = 'w3t_' + s.tg,
      add = KB[k.n - 1];
    const r = await S.db
      .prepare(
        "UPDATE kv SET v = json_set(v, '$.b', COALESCE(json_extract(v, '$.b'), 0) + ?, '$.kbd', ?, '$.kbn', ?) WHERE k = ? AND COALESCE(json_extract(v, '$.kbd'), '') <> ?",
      )
      .bind(add, day, k.n, key, day)
      .run();
    S.cache.delete(key);
    return r.meta.changes > 0
      ? { ok: 1, n: k.n, add, bal: await balance(S, await S.get(key)) }
      : { err: 'got', n: k.n };
  },
};
