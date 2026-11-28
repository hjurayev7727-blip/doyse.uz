// A+ → DOYSE hamyon ko'prigi (16.11, egasi: «tanga DOYSE bilan umumiy — bitta profil, bitta hamyon»).
// Faqat server-server: A+ serveri so'rovni APLUS_SSO_SECRET bilan imzolaydi (x-ap-ts, x-ap-sig) yoki eskicha tanadagi `sec` ga qo'yadi; brauzer chaqira olmaydi.
// Hamyon — Telegram akkauntga bitta (hamyon.mjs: w3t_<tg>). 26.11 (egasi): DOYSE profili (mem.tg) bo'lmasa ham hamyon ochiladi — pk = 'tg:<tg>'
// (o'sha w3t_<tg>; keyin DOYSE profili ochilsa walletEnsure uni shu hamyonga qo'shadi). Oldin { err: 'nopk' } — faol A+ talabalarining 66/94 tangasi yozilmasdi.
// Tanga formulasi v33.mjs dagi bilan bir xil: to'g'ri javoblar − o0 + b − s. Berish/yechish/xarid — har kalit bir marta (kv apk_*, 30 kun), belgi va balans bitta batch'da.
// node --import ./test/_cfstub.mjs test/apbridge.unit.mjs
import { walletEnsure, wkOf } from './hamyon.mjs';
import { scoreOf } from './engage.mjs';
import { COIN, SHOP } from './v33.mjs';
import { capTakeTg } from './xabarcap.mjs'; // 16.11 shartnoma: DOYSE + A+ bot xabarlari umumiy kunlik me'yori
import { now, rnd, safeEq, hmacHex } from './util.mjs';

export const AP = { giveMax: 40, spendMax: 2000, sigWin: 300e3, keyTtl: 30 * 864e5 };
const AP_SHOP = new Set(['fz', 'hat', 'fr_oltin', 'bg']); // A+ do'konida ko'rinadiganlar (seminar yordamlari — DOYSE'ning o'zida)
const KEY = /^[a-z0-9_-]{4,80}$/i;
const J = p => `COALESCE(json_extract(v, '${p}'), 0)`;

// Autentifikatsiya: (1) yangi — sarlavha x-ap-ts + x-ap-sig = HMAC-SHA256(APLUS_SSO_SECRET, ts + '.' + tana), ±5 daqiqa
// (index.mjs b._apsig ga qo'yadi; mijoz yuborgan _apsig ustidan yoziladi); (2) eski — tanadagi `sec` (A+ yangilanguncha orqaga moslik)
async function authOk(S, b) {
  const k = S.env?.APLUS_SSO_SECRET;
  if (!k || k.length < 32) return false;
  const g = b._apsig;
  if (g?.sig && Math.abs(now() - Number(g.ts)) <= AP.sigWin)
    return safeEq(await hmacHex(k, g.ts + '.' + g.raw), String(g.sig).toLowerCase());
  return safeEq(b.sec, k);
}
async function pkOf(S, tg) {
  if (!Number.isSafeInteger(tg) || tg <= 0) return null;
  const { results } = await S.db.prepare('SELECT pk FROM mem WHERE tg = ? ORDER BY ts').bind(tg).all();
  return results.map(r => r.pk).find(pk => !String(pk).startsWith('ko_')) ?? null;
}
async function view(S, pk) {
  const ok = (await scoreOf(S, pk)).cok,
    w = await walletEnsure(S, pk, ok, COIN.welcome);
  return { ok, w, coin: Math.max(0, Math.floor(ok - (w.o0 || 0) + (w.b || 0) - (w.s || 0))) };
}
// Bir martalik amal (16.11 audit): kalit belgisi (kv apk_*, {t, x}) va hamyon o'zgarishi — bitta batch (tranzaksiya).
// Belgi faqat shart (where) bajarilsa yoziladi; hamyon faqat belgida shu chaqiruvning x tokeni bo'lsa o'zgaradi.
// Natija: 'ok' — bajarildi; 'dup' — shu kalit oldin ishlatilgan; 'no' — shart bajarilmadi (balans yetmaydi va h.k.). ? tartibi: where → binds
async function onceApply(S, pk, mk, sets, where = '1', binds = []) {
  const k = await wkOf(S, pk),
    x = rnd(12),
    expr = sets.map(([p, e]) => `'${p}', ${e}`).join(', ');
  await S.db.batch([
    S.db
      .prepare(
        `INSERT OR IGNORE INTO kv (k, v) SELECT ?, json_object('t', ?, 'x', ?) FROM kv WHERE k = ? AND (${where})`,
      )
      .bind(mk, now(), x, k, ...binds),
    S.db
      .prepare(
        `UPDATE kv SET v = json_set(v, ${expr}) WHERE k = ? AND EXISTS (SELECT 1 FROM kv m WHERE m.k = ? AND json_extract(m.v, '$.x') = ?)`,
      )
      .bind(k, mk, x),
  ]);
  S.cache.delete(k);
  const m = await S.db.prepare('SELECT v FROM kv WHERE k = ?').bind(mk).first();
  if (!m) return 'no';
  let mx = null;
  try {
    mx = JSON.parse(m.v)?.x;
  } catch {}
  return mx === x ? 'ok' : 'dup';
}
async function who(S, b) {
  if (!(await authOk(S, b))) return { e: { err: 'auth' } };
  const pk = await pkOf(S, Number(b.tg));
  if (pk) return { pk };
  const tg = Number(b.tg);
  return Number.isSafeInteger(tg) && tg > 0 ? { pk: 'tg:' + tg } : { e: { err: 'nopk' } };
}
const out = v => ({ ok: 1, coin: v.coin, fz: v.w.fz || 0, own: Object.keys(v.w.own || {}) });
const BAL = n => `? - ${J('$.o0')} + ${J('$.b')} - ${J('$.s')} >= ${n}`;

export const PUBLIC_AP = {
  // Balans, inventar va A+ do'koni
  async 'ap.w'(S, b) {
    const u = await who(S, b);
    if (u.e) return u.e;
    return {
      ...out(await view(S, u.pk)),
      shop: SHOP.filter(x => AP_SHOP.has(x.id)).map(({ id, ic, n, d, p, max, cos }) => ({
        id,
        ic,
        n,
        d,
        p,
        max: max || 0,
        cos: Boolean(cos),
      })),
    };
  },
  // 16.11 shartnoma: A+ bot xabaridan oldin — umumiy kunlik me'yor (3 ta; seminar/pay/group — istisno; 22:00–08:00 jim). DOYSE profili shart emas
  async 'ap.cap'(S, b) {
    if (!(await authOk(S, b))) return { err: 'auth' };
    const tg = Number(b.tg);
    if (!Number.isSafeInteger(tg) || tg <= 0) return { err: 'arg' };
    const kind = /^[a-z]{2,12}$/.test(String(b.kind || '')) ? String(b.kind) : 'norm';
    return { ok: 1, allow: await capTakeTg(S, tg, kind) };
  },
  // Tanga berish (A+ mashq natijasi, duel g'alabasi): n ≤ giveMax, kalit bir martalik
  async 'ap.give'(S, b) {
    const u = await who(S, b);
    if (u.e) return u.e;
    const n = Number(b.n),
      key = String(b.key || '');
    if (!Number.isInteger(n) || n < 1 || n > AP.giveMax || !KEY.test(key)) return { err: 'arg' };
    await view(S, u.pk); // hamyon bo'lsin
    const r = await onceApply(S, u.pk, 'apk_' + key, [['$.b', J('$.b') + ' + ' + n]]);
    if (r === 'dup') return { err: 'dup' };
    return r === 'ok' ? out(await view(S, u.pk)) : { err: 'retry' };
  },
  // Tanga yechish (jokerlar, sinov varianti): balans yetsa — atomar; `key` bo'yicha qayta urinishda ikki marta yechilmaydi ({ ok, dup: 1 })
  async 'ap.spend'(S, b) {
    const u = await who(S, b);
    if (u.e) return u.e;
    const n = Number(b.n),
      key = String(b.key || '');
    if (!Number.isInteger(n) || n < 1 || n > AP.spendMax || !KEY.test(key)) return { err: 'arg' };
    const v = await view(S, u.pk);
    const r = await onceApply(S, u.pk, 'apk_s_' + key, [['$.s', J('$.s') + ' + ' + n]], BAL(n), [v.ok]);
    if (r === 'dup') return { ...out(await view(S, u.pk)), dup: 1 };
    if (r === 'ok') return out(await view(S, u.pk));
    const again = await view(S, u.pk);
    return again.coin < n ? { err: 'coins', need: n, have: again.coin } : { err: 'retry' };
  },
  // Seriya muzlatgichi: A+ seriyasi bir kun uzilganda bittasi ishlatiladi (kalit bir martalik — o'sha kun uchun)
  async 'ap.fz'(S, b) {
    const u = await who(S, b);
    if (u.e) return u.e;
    const key = String(b.key || '');
    if (!KEY.test(key)) return { err: 'arg' };
    const v = await view(S, u.pk);
    if (!(v.w.fz > 0)) return { err: 'max', max: 0 };
    const r = await onceApply(S, u.pk, 'apk_' + key, [['$.fz', J('$.fz') + ' - 1']], J('$.fz') + ' > 0');
    return r === 'ok' ? out(await view(S, u.pk)) : r === 'dup' ? { err: 'dup' } : { err: 'max', max: 0 };
  },
  // Do'kon: muzlatgich (max), kosmetika (bir marta) — v33 shop.buy qoidasi bilan. `key` (ixtiyoriy) — qayta urinishda ikki marta sotilmaydi
  async 'ap.buy'(S, b) {
    const u = await who(S, b);
    if (u.e) return u.e;
    const it = SHOP.find(x => x.id === String(b.id || ''));
    if (!it || !AP_SHOP.has(it.id)) return { err: 'item' };
    const key = b.key == null ? '' : String(b.key);
    if (key && !KEY.test(key)) return { err: 'arg' };
    const v = await view(S, u.pk);
    if (
      key &&
      (await S.db
        .prepare('SELECT 1 FROM kv WHERE k = ?')
        .bind('apk_b_' + key)
        .first())
    )
      return { ...out(v), id: it.id, dup: 1 };
    if (it.cos && v.w.own?.[it.id]) return { err: 'owned' };
    if (!it.cos && (v.w[it.id] || 0) >= (it.max || 1)) return { err: 'max', max: it.max };
    if (v.coin < it.p) return { err: 'coins', need: it.p, have: v.coin };
    const sets = [['$.s', J('$.s') + ' + ' + it.p]];
    let where = BAL(it.p);
    if (it.cos) {
      sets.push(['$.own.' + it.id, '1']);
      where += ` AND json_extract(v, '$.own.${it.id}') IS NULL`;
    } else {
      sets.push(['$.' + it.id, J('$.' + it.id) + ' + 1']);
      where += ` AND ${J('$.' + it.id)} < ${it.max || 1}`;
    }
    const r = await onceApply(
      S,
      u.pk,
      'apk_b_' + (key || u.pk.replace(/[^a-z0-9_-]/gi, '') + '_' + rnd(10)),
      sets,
      where,
      [v.ok],
    );
    return r === 'ok'
      ? { ...out(await view(S, u.pk)), id: it.id }
      : r === 'dup'
        ? { ...out(await view(S, u.pk)), id: it.id, dup: 1 }
        : { err: 'retry' };
  },
};
