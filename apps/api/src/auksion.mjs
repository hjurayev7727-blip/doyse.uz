// 29.11 (egasi, DOY-0035): haqiqiy coin auksioni — talaba o'z bezagini 24 soatga qo'yadi, haftalik «Doyse auksioni» (sotuvchi — Doyse).
// Stavka darhol yechiladi, oldingi yetakchiga to'liq qaytadi; oxirgi 2 daqiqadagi stavka muddatni 2 daqiqaga uzaytiradi.
// Yakun: g'olib bezakni oladi, sotuvchi — summa minus bozor komissiyasi (10%); stavka bo'lmasa bezak egasiga qaytadi.
// kv auk: [{l, id, pk, u, n, s, p, c, bk, bu, bn, bs:[uid], h:[{n,a,t}], ts, end, st:'on'|'sold'|'none'}]
// Atomarlik — bz.* kabi kvUpdate (v o'zgarmagan bo'lsa yoz): parallel stavkalardan faqat bittasi o'tadi, qaytarishni faqat o'shasi qiladi.
// shortcut: hamma lotlar bitta kv yozuvida (faollar + 7 kunlik yakunlanganlar); ko'paysa — alohida jadval.
import { me } from './y9.mjs';
import { shortName } from './mini6.mjs';
import { rl } from './sayt4.mjs';
import { coinSpend, giveCoins, coinLog, coinBanned, ownTake, ownGive, SHOP_BY } from './v33.mjs';
import { wkOf } from './hamyon.mjs';
import { now, rnd, kvUpdate } from './util.mjs';

const K = 'auk',
  DOYSE = 'doyse',
  DAY = 864e5,
  SNIPE = 120000,
  FEE = 0.1, // bz.buy bilan bir xil
  KEEP = 7 * DAY;
const fail = e => ({ err: e, e });
export const minBid = x => (x.c ? x.p + Math.max(5, Math.ceil(x.p * 0.05)) : x.p);
const isOn = (x, t) => x.st === 'on' && x.end > t;
const canSell = it => it?.cos && it.cos !== 'm6' && it.cos !== 'ul' && !it.ach; // bz.put qoidasi
const mkLot = (id, pk, u, n, s, ms, t = now()) => ({
  l: rnd(8),
  id,
  pk,
  u,
  n,
  s,
  p: s,
  c: 0,
  bs: [],
  h: [],
  ts: t,
  end: t + ms,
  st: 'on',
});

function bidErr(x, u, a, t) {
  if (!x) return 'gone';
  if (!isOn(x, t)) return 'ended';
  if (x.u === u) return 'own';
  if (x.bu === u) return 'lead';
  return a < minBid(x) ? 'low' : '';
}
function view(x, u, t) {
  const it = SHOP_BY.get(x.id) || {},
    on = isOn(x, t),
    my =
      x.u === u ? 'seller' : x.bu === u ? (on ? 'leading' : 'won') : x.bs.includes(u) ? (on ? 'outbid' : 'lost') : '';
  return {
    l: x.l,
    id: x.id,
    n: it.n,
    ic: it.ic,
    r: it.r,
    who: x.n,
    doyse: x.pk === DOYSE ? 1 : 0,
    start: x.s,
    p: x.p,
    min: on ? minBid(x) : 0,
    c: x.c,
    lead: x.bn || '',
    ends_at: x.end,
    st: on ? 'on' : x.st,
    my_status: my,
    h: x.h.slice(0, 5),
  };
}
// yakunlash: vaqti o'tgan lotni bitta yozuvda «yopadi» — to'lovni faqat yopgan so'rov qiladi
async function payout(S, x) {
  const doyse = x.pk === DOYSE;
  if (!x.bk) return doyse || ownGive(S, x.pk, x.id);
  if (await ownGive(S, x.bk, x.id)) {
    if (!doyse) await giveCoins(S, x.pk, Math.floor(x.p * (1 - FEE)), 'Auksion savdosi');
    return coinLog(S, 'auksion', x.bk, x.p, x.pk, x.id);
  }
  await giveCoins(S, x.bk, x.p, 'Stavka qaytarildi'); // g'olibda bu bezak allaqachon bor
  if (!doyse) await ownGive(S, x.pk, x.id);
}
export async function aukSettle(S) {
  const t = now();
  let due = [];
  const L = await kvUpdate(S, K, [], L => {
    due = L.filter(x => x.st === 'on' && x.end <= t);
    if (!due.length) return undefined;
    return L.map(x => (due.includes(x) ? { ...x, st: x.bk ? 'sold' : 'none' } : x)).filter(
      x => x.st === 'on' || x.end > t - KEEP,
    );
  });
  for (const x of due) await payout(S, x);
  return L;
}
// haftalik «Doyse auksioni»: admin paneldan (au.new) yoki skriptdan; h — davomiyligi soatda (1–336)
export async function aukDoyse(S, b) {
  const id = String(b.id || ''),
    s = Math.floor(Number(b.start) || 0),
    h = Math.floor(Number(b.h) || 24);
  if (!SHOP_BY.get(id)?.cos || s < 10 || h < 1 || h > 336) return fail('bad');
  const lot = mkLot(id, DOYSE, DOYSE, 'Doyse', s, h * 3600e3);
  await kvUpdate(S, K, [], L => [lot, ...L]);
  return { ok: 1, l: lot.l };
}
const order = (a, z) => (z.pk === DOYSE) - (a.pk === DOYSE) || a.end - z.end;

export const PUBLIC_AUK = {
  async 'au.list'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const L = await aukSettle(S),
      t = now(),
      v = x => view(x, w.uid, t);
    return {
      ok: 1,
      now: t,
      on: L.filter(x => isOn(x, t))
        .sort(order)
        .map(v),
      mine: L.filter(x => x.u === w.uid || x.bs.includes(w.uid)).map(v),
      ended: L.filter(x => !isOn(x, t))
        .slice(0, 20)
        .map(v),
    };
  },
  async 'au.mine'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const L = await aukSettle(S),
      t = now(),
      own = (await S.get(await wkOf(S, w.pk)))?.own || {};
    return {
      ok: 1,
      mine: L.filter(x => x.u === w.uid || x.bs.includes(w.uid)).map(x => view(x, w.uid, t)),
      can: Object.keys(own)
        .map(id => SHOP_BY.get(id))
        .filter(canSell)
        .map(it => ({ id: it.id, n: it.n, ic: it.ic, r: it.r })),
    };
  },
  async 'au.put'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    if (await coinBanned(S, w.pk)) return fail('ban');
    const id = String(b.id || ''),
      s = Math.floor(Number(b.start) || 0);
    if (!canSell(SHOP_BY.get(id)) || s < 10) return fail('bad');
    if (!(await rl(S, 'aukput:' + w.uid, 10, 3600))) return fail('slow');
    if (!(await ownTake(S, w.pk, id))) return fail('item'); // bezak hamyondan olinadi va yechiladi — taqib/sotib bo'lmaydi
    const lot = mkLot(id, w.pk, w.uid, shortName(w.name).name, s, DAY);
    await kvUpdate(S, K, [], L => [lot, ...L]);
    return { ok: 1, l: lot.l, lot: view(lot, w.uid, now()) };
  },
  async 'au.bid'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    if (await coinBanned(S, w.pk)) return fail('ban');
    const l = String(b.l || ''),
      a = Math.floor(Number(b.amount) || 0),
      x0 = (await aukSettle(S)).find(y => y.l === l),
      e0 = bidErr(x0, w.uid, a, now());
    if (e0) return { ...fail(e0), ...(e0 === 'low' ? { min: minBid(x0) } : {}) };
    if ((await S.get(await wkOf(S, w.pk)))?.own?.[x0.id]) return fail('owned');
    if (!(await coinSpend(S, w.pk, a, 'Auksion stavkasi')).ok) return { ...fail('coins'), need: a };
    const n = shortName(w.name).name;
    let err = 'gone',
      prev = null,
      x = null,
      done = false;
    try {
      await kvUpdate(S, K, [], L => {
        const t = now(),
          i = L.findIndex(y => y.l === l);
        err = bidErr(L[i], w.uid, a, t);
        if (err) return undefined;
        const y = L[i];
        prev = y.bk ? { pk: y.bk, p: y.p } : null;
        x = {
          ...y,
          p: a,
          c: y.c + 1,
          bk: w.pk,
          bu: w.uid,
          bn: n,
          bs: y.bs.includes(w.uid) ? y.bs : [...y.bs, w.uid],
          h: [{ n, a, t }, ...y.h].slice(0, 10),
          end: y.end - t < SNIPE ? y.end + SNIPE : y.end,
        };
        return L.with(i, x);
      });
      done = !err;
    } finally {
      if (!done) await giveCoins(S, w.pk, a, 'Stavka qaytarildi');
    }
    if (err) return { ...fail(err), ...(err === 'low' ? { min: minBid(x0) } : {}) };
    if (prev) await giveCoins(S, prev.pk, prev.p, 'Stavka qaytarildi');
    return { ok: 1, lot: view(x, w.uid, now()) };
  },
  async 'au.off'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const l = String(b.l || '');
    let x = null;
    await aukSettle(S);
    await kvUpdate(S, K, [], L => {
      x = L.find(y => y.l === l && y.u === w.uid && isOn(y, now()));
      return x && !x.c ? L.filter(y => y !== x) : undefined;
    });
    if (!x) return fail('gone');
    if (x.c) return fail('bids');
    await ownGive(S, w.pk, x.id);
    return { ok: 1 };
  },
};
export const ADMIN_AUK = { 'au.new': (S, b) => aukDoyse(S, b) };
