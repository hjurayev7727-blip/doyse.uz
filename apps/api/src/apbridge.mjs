// A+ → Doyse hamyon ko'prigi (16.11, egasi: «coin Doyse bilan umumiy — bitta profil, bitta hamyon»).
// Faqat server-server: A+ serveri so'rovni APLUS_SSO_SECRET bilan imzolaydi (x-ap-ts, x-ap-sig) yoki eskicha tanadagi `sec` ga qo'yadi; brauzer chaqira olmaydi.
// Hamyon — Telegram akkauntga bitta (hamyon.mjs: w3t_<tg>). 26.11 (egasi): Doyse profili (mem.tg) bo'lmasa ham hamyon ochiladi — pk = 'tg:<tg>'
// (o'sha w3t_<tg>; keyin Doyse profili ochilsa walletEnsure uni shu hamyonga qo'shadi). Oldin { err: 'nopk' } — faol A+ talabalarining 66/94 coinsi yozilmasdi.
// Coin formulasi v33.mjs dagi bilan bir xil: to'g'ri javoblar − o0 + b − s (hamyon.balOf; berilgan coin kunlik tavan va sekinlashuvga kiradi). Berish/yechish/xarid — har kalit bir marta (kv apk_*, 30 kun), belgi va balans bitta batch'da.
// node --import ./test/_cfstub.mjs test/apbridge.unit.mjs
import { walletEnsure, wkOf, balOf, balSql, earnSets, giveSets } from './hamyon.mjs';
import { COIN_PACKS, paymeSiteOrder, premiumOf, extPrem } from './premium.mjs';
import { scoreOf } from './engage.mjs';
import { COIN, SHOP } from './v33.mjs';
import { capTakeTg } from './xabarcap.mjs'; // 16.11 shartnoma: Doyse + A+ bot xabarlari umumiy kunlik me'yori
import { now, rnd, safeEq, hmacHex, dayTK } from './util.mjs';

export const AP = {
  giveMax: 40,
  spendMax: 2000,
  creditMax: 20000,
  femidaSpendMax: 10000,
  sigWin: 300e3,
  keyTtl: 30 * 864e5,
};
// 10.12 (egasi, DOY-0042): Femida Edu ham shu hamyonga ulanadi — o'z kaliti FEMIDA_SSO_SECRET; 31.12 gacha Femida'dan olingan coin paketi yarim narxda
export const FEMIDA_AKSIYA = '2026-12-31';
const AP_SHOP = new Set(['fz', 'hat', 'fr_oltin', 'bg']); // A+ do'konida ko'rinadiganlar (seminar yordamlari — Doyse'ning o'zida)
const KEY = /^[a-z0-9_-]{4,80}$/i;
const J = p => `COALESCE(json_extract(v, '${p}'), 0)`;

// Autentifikatsiya: (1) yangi — sarlavha x-ap-ts + x-ap-sig = HMAC-SHA256(APLUS_SSO_SECRET, ts + '.' + tana), ±5 daqiqa
// (index.mjs b._apsig ga qo'yadi; mijoz yuborgan _apsig ustidan yoziladi); (2) eski — tanadagi `sec` (A+ yangilanguncha orqaga moslik)
async function authOk(S, b) {
  return (await appOf(S, b)) !== '';
}
// Qaysi ilova imzolagan: 'aplus' | 'femida' | ''. Femida faqat sarlavha imzosi bilan (eski `sec` yo'li yo'q)
async function appOf(S, b) {
  const g = b._apsig,
    fresh = g?.sig && Math.abs(now() - Number(g.ts)) <= AP.sigWin,
    sigOk = async k =>
      !!k && k.length >= 32 && fresh && safeEq(await hmacHex(k, g.ts + '.' + g.raw), String(g.sig).toLowerCase());
  const ka = S.env?.APLUS_SSO_SECRET;
  if (await sigOk(ka)) return 'aplus';
  if (await sigOk(S.env?.FEMIDA_SSO_SECRET)) return 'femida';
  return ka && ka.length >= 32 && safeEq(b.sec, ka) ? 'aplus' : '';
}
async function pkOf(S, tg) {
  if (!Number.isSafeInteger(tg) || tg <= 0) return null;
  const { results } = await S.db.prepare('SELECT pk FROM mem WHERE tg = ? ORDER BY ts').bind(tg).all();
  return results.map(r => r.pk).find(pk => !String(pk).startsWith('ko_')) ?? null;
}
async function view(S, pk) {
  const ok = (await scoreOf(S, pk)).cok,
    w = await walletEnsure(S, pk, ok, COIN.welcome);
  return { ok, w, coin: balOf(w, ok) };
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
// Femida uchun: faqat FEMIDA_SSO_SECRET bilan imzolangan so'rov
async function femida(S, b) {
  if ((await appOf(S, b)) !== 'femida') return { e: { err: 'auth' } };
  return who(S, b);
}
// Femida: Doyse Premium bormi (obuna, VIP, A+ obunasi) — Femida'da cheksiz AI, bepul fayl, arzon tezkor javob, belgi
async function premOn(S, pk, tg) {
  const gr = (await S.db.prepare('SELECT gr FROM mem WHERE pk = ?').bind(pk).first())?.gr;
  return (await premiumOf(S, gr, pk)).on || (await extPrem(S, tg)) ? 1 : 0;
}
const packPrice = (P, day) => (day <= FEMIDA_AKSIYA ? Math.round(P[1] / 2) : P[1]);

export const PUBLIC_AP = {
  // Balans, inventar va A+ do'koni
  async 'ap.w'(S, b) {
    const u = await who(S, b);
    if (u.e) return u.e;
    return {
      ...out(await view(S, u.pk)),
      ...((await appOf(S, b)) === 'femida' ? { prem: await premOn(S, u.pk, Number(b.tg)) } : {}),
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
  // 16.11 shartnoma: A+ bot xabaridan oldin — umumiy kunlik me'yor (3 ta; seminar/pay/group — istisno; 22:00–08:00 jim). Doyse profili shart emas
  async 'ap.cap'(S, b) {
    if (!(await authOk(S, b))) return { err: 'auth' };
    const tg = Number(b.tg);
    if (!Number.isSafeInteger(tg) || tg <= 0) return { err: 'arg' };
    const kind = /^[a-z]{2,12}$/.test(String(b.kind || '')) ? String(b.kind) : 'norm';
    return { ok: 1, allow: await capTakeTg(S, tg, kind) };
  },
  // Coin berish (A+ mashq natijasi, duel g'alabasi): n ≤ giveMax, kalit bir martalik
  async 'ap.give'(S, b) {
    const u = await who(S, b);
    if (u.e) return u.e;
    const n = Number(b.n),
      key = String(b.key || '');
    if (!Number.isInteger(n) || n < 1 || n > AP.giveMax || !KEY.test(key)) return { err: 'arg' };
    await view(S, u.pk); // hamyon bo'lsin
    const r = await onceApply(S, u.pk, 'apk_' + key, earnSets(n, dayTK()));
    if (r === 'dup') return { err: 'dup' };
    return r === 'ok' ? out(await view(S, u.pk)) : { err: 'retry' };
  },
  // Coin yechish (jokerlar, sinov varianti): balans yetsa — atomar; `key` bo'yicha qayta urinishda ikki marta yechilmaydi ({ ok, dup: 1 })
  async 'ap.spend'(S, b) {
    const u = await who(S, b);
    if (u.e) return u.e;
    const n = Number(b.n),
      key = String(b.key || '');
    const max = (await appOf(S, b)) === 'femida' ? AP.femidaSpendMax : AP.spendMax; // Femida libosi 5000 coingacha
    if (!Number.isInteger(n) || n < 1 || n > max || !KEY.test(key)) return { err: 'arg' };
    const v = await view(S, u.pk);
    const r = await onceApply(S, u.pk, 'apk_s_' + key, [['$.s', J('$.s') + ' + ' + n]], balSql(v.ok) + ' >= ' + n);
    if (r === 'dup') return { ...out(await view(S, u.pk)), dup: 1 };
    if (r === 'ok') return out(await view(S, u.pk));
    const again = await view(S, u.pk);
    return again.coin < n ? { err: 'coins', need: n, have: again.coin } : { err: 'retry' };
  },
  // Femida: to'langan (Telegram Stars), qaytarilgan yoki sovg'a qilingan coin — kunlik tavanga kirmaydi; kalit bir martalik
  async 'ap.credit'(S, b) {
    const u = await femida(S, b);
    if (u.e) return u.e;
    const n = Number(b.n),
      key = String(b.key || '');
    if (!Number.isInteger(n) || n < 1 || n > AP.creditMax || !KEY.test(key)) return { err: 'arg' };
    await view(S, u.pk);
    const r = await onceApply(S, u.pk, 'apk_c_' + key, giveSets(n));
    if (r === 'dup') return { ...out(await view(S, u.pk)), dup: 1 };
    return r === 'ok' ? out(await view(S, u.pk)) : { err: 'retry' };
  },
  // Femida Shop: Doyse coin paketlari (narx — Doyse'niki, 31.12 gacha yarmi) va Payme buyurtmasi («T…», to'langach coinPaid qo'shadi)
  async 'ap.packs'(S, b) {
    if ((await appOf(S, b)) !== 'femida') return { err: 'auth' };
    const day = dayTK();
    return {
      ok: 1,
      aksiya: day <= FEMIDA_AKSIYA ? FEMIDA_AKSIYA : '',
      packs: Object.entries(COIN_PACKS).map(([k, P]) => ({
        k,
        n: P[0],
        p: packPrice(P, day),
        old: P[1],
        ...(P[2] ? { b: P[2] } : {}),
      })),
    };
  },
  async 'ap.order'(S, b) {
    const u = await femida(S, b);
    if (u.e) return u.e;
    const P = COIN_PACKS[String(b.k || '')];
    if (!P) return { err: 'arg' };
    return paymeSiteOrder(S, {
      id: 'T' + rnd(9),
      pk: u.pk,
      gr: 'coin',
      name: String(b.name || 'Femida').slice(0, 80),
      amount: packPrice(P, dayTK()),
      note: 'coin:' + P[0],
    }); // to'lovdan keyin Doyse sahifasiga qaytadi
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
    let where = balSql(v.ok) + ' >= ' + it.p;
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
    );
    return r === 'ok'
      ? { ...out(await view(S, u.pk)), id: it.id }
      : r === 'dup'
        ? { ...out(await view(S, u.pk)), id: it.id, dup: 1 }
        : { err: 'retry' };
  },
};
