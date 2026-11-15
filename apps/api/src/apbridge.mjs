// A+ → DOYSE hamyon ko'prigi (16.11, egasi: «tanga DOYSE bilan umumiy — bitta profil, bitta hamyon»).
// Faqat server-server: A+ serveri tanadagi `sec` ga APLUS_SSO_SECRET ni qo'yadi (apbor.mjs dagi kalitning o'zi), brauzer chaqira olmaydi.
// Hamyon — Telegram akkauntga bitta (hamyon.mjs: w3t_<tg>); DOYSE profili (mem.tg) bo'lmasa — { err: 'nopk' } (A+ «DOYSE'ni oching» deydi).
// Tanga formulasi v33.mjs dagi bilan bir xil: to'g'ri javoblar − o0 + b − s. Berish bir martalik kalit bilan (kv apk_<kalit>), yechish atomar.
// node --import ./test/_cfstub.mjs test/apbridge.unit.mjs
import { walletEnsure, wkOf } from './hamyon.mjs';
import { scoreOf } from './engage.mjs';
import { COIN, SHOP } from './v33.mjs';

export const AP = { giveMax: 40, spendMax: 2000 };
const AP_SHOP = new Set(['fz', 'hat', 'fr_oltin', 'bg']);   // A+ do'konida ko'rinadiganlar (seminar yordamlari — DOYSE'ning o'zida)
const KEY = /^[a-z0-9_-]{4,80}$/i;
const J = p => `COALESCE(json_extract(v, '${p}'), 0)`;

function secOk(S, s) {
  const k = S.env?.APLUS_SSO_SECRET;
  if (!k || k.length < 32 || typeof s !== 'string' || s.length !== k.length) return false;
  let d = 0;
  for (let i = 0; i < k.length; i++) d |= k.charCodeAt(i) ^ s.charCodeAt(i);
  return d === 0;
}
async function pkOf(S, tg) {
  if (!Number.isSafeInteger(tg) || tg <= 0) return null;
  const { results } = await S.db.prepare('SELECT pk FROM mem WHERE tg = ? ORDER BY ts').bind(tg).all();
  return results.map(r => r.pk).find(pk => !String(pk).startsWith('ko_')) ?? null;
}
async function view(S, pk) {
  const ok = (await scoreOf(S, pk)).ok, w = await walletEnsure(S, pk, ok, COIN.welcome);
  return { ok, w, coin: Math.max(0, ok - (w.o0 || 0) + (w.b || 0) - (w.s || 0)) };
}
// v33.mjs wAtomic bilan bir xil: json_set juftliklari + WHERE; ? tartibi: sets → where → k
async function atomic(S, pk, sets, where = '1', binds = []) {
  const k = await wkOf(S, pk), expr = sets.map(([p, e]) => `'${p}', ${e}`).join(', ');
  const r = await S.db.prepare(`UPDATE kv SET v = json_set(v, ${expr}) WHERE (${where}) AND k = ?`).bind(...binds, k).run();
  S.cache.delete(k); return r.meta.changes > 0;
}
async function once(S, key) {   // bir martalik kalit: birinchi chaqiruv — true
  return (await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind('apk_' + key, '1').run()).meta.changes > 0;
}
async function who(S, b) {
  if (!secOk(S, b.sec)) return { e: { err: 'auth' } };
  const pk = await pkOf(S, Number(b.tg));
  return pk ? { pk } : { e: { err: 'nopk' } };
}
const out = (v) => ({ ok: 1, coin: v.coin, fz: v.w.fz || 0, own: Object.keys(v.w.own || {}) });

export const PUBLIC_AP = {
  // Balans, inventar va A+ do'koni
  async 'ap.w'(S, b) {
    const u = await who(S, b); if (u.e) return u.e;
    return { ...out(await view(S, u.pk)), shop: SHOP.filter(x => AP_SHOP.has(x.id)).map(({ id, ic, n, d, p, max, cos }) => ({ id, ic, n, d, p, max: max || 0, cos: Boolean(cos) })) };
  },
  // Tanga berish (A+ mashq natijasi, duel g'alabasi): n ≤ giveMax, kalit bir martalik
  async 'ap.give'(S, b) {
    const u = await who(S, b); if (u.e) return u.e;
    const n = Number(b.n), key = String(b.key || '');
    if (!Number.isInteger(n) || n < 1 || n > AP.giveMax || !KEY.test(key)) return { err: 'arg' };
    await view(S, u.pk);   // hamyon bo'lsin
    if (!(await once(S, key))) return { err: 'dup' };
    await atomic(S, u.pk, [['$.b', J('$.b') + ' + ' + n]]);
    return out(await view(S, u.pk));
  },
  // Tanga yechish (jokerlar, sinov varianti): balans yetsa — atomar. `key` — qayta urinishda ikki marta yechilmasin:
  // oxirgi yechish kaliti hamyonning o'zida ($.spk) shu UPDATE bilan yoziladi; o'sha kalit qayta kelsa — { ok, dup: 1 } (yechilmaydi)
  async 'ap.spend'(S, b) {
    const u = await who(S, b); if (u.e) return u.e;
    const n = Number(b.n), key = String(b.key || '');
    if (!Number.isInteger(n) || n < 1 || n > AP.spendMax || !KEY.test(key)) return { err: 'arg' };
    const v = await view(S, u.pk);
    if (v.w.spk === key) return { ...out(v), dup: 1 };
    if (v.coin < n) return { err: 'coins', need: n, have: v.coin };
    const done = await atomic(S, u.pk, [['$.s', J('$.s') + ' + ' + n], ['$.spk', '?']],
      `? - ${J('$.o0')} + ${J('$.b')} - ${J('$.s')} >= ${n} AND COALESCE(json_extract(v, '$.spk'), '') <> ?`, [key, v.ok, key]);
    if (done) return out(await view(S, u.pk));
    const again = await view(S, u.pk);
    return again.w.spk === key ? { ...out(again), dup: 1 } : { err: 'retry' };
  },
  // Seriya muzlatgichi: A+ seriyasi bir kun uzilganda bittasi ishlatiladi (kalit bir martalik — o'sha kun uchun)
  async 'ap.fz'(S, b) {
    const u = await who(S, b); if (u.e) return u.e;
    const key = String(b.key || ''); if (!KEY.test(key)) return { err: 'arg' };
    const v = await view(S, u.pk); if (!(v.w.fz > 0)) return { err: 'max', max: 0 };
    if (!(await once(S, key))) return { err: 'dup' };
    return (await atomic(S, u.pk, [['$.fz', J('$.fz') + ' - 1']], J('$.fz') + ' > 0')) ? out(await view(S, u.pk)) : { err: 'retry' };
  },
  // Do'kon: muzlatgich (max), kosmetika (bir marta) — v33 shop.buy qoidasi bilan
  async 'ap.buy'(S, b) {
    const u = await who(S, b); if (u.e) return u.e;
    const it = SHOP.find(x => x.id === String(b.id || '')); if (!it || !AP_SHOP.has(it.id)) return { err: 'item' };
    const v = await view(S, u.pk);
    if (it.cos && v.w.own?.[it.id]) return { err: 'owned' };
    if (!it.cos && (v.w[it.id] || 0) >= (it.max || 1)) return { err: 'max', max: it.max };
    if (v.coin < it.p) return { err: 'coins', need: it.p, have: v.coin };
    const sets = [['$.s', J('$.s') + ' + ' + it.p]];
    let where = `? - ${J('$.o0')} + ${J('$.b')} - ${J('$.s')} >= ${it.p}`;
    if (it.cos) { sets.push(['$.own.' + it.id, '1']); where += ` AND json_extract(v, '$.own.${it.id}') IS NULL`; }
    else { sets.push(['$.' + it.id, J('$.' + it.id) + ' + 1']); where += ` AND ${J('$.' + it.id)} < ${it.max || 1}`; }
    return (await atomic(S, u.pk, sets, where, [v.ok])) ? { ...out(await view(S, u.pk)), id: it.id } : { err: 'retry' };
  },
};
