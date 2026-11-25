// 26.11 (egasi poll): himoyalangan «Yutuq balli» + sovg'a do'koni, tanga sovg'asi (pulsiz), umumiy chat.
// Yutuq balli faqat server baholaydigan manbadan (hozir: kunlik kazus) — mashq tangasi (act.add) soxtalashtirilishi mumkin.
// Hisob Telegram ID bo'yicha (fan almashtirib ikki marta yig'ib bo'lmaydi). Tasodifiy yutuq yo'q; bosh sovrin — mavsum reytingi, admin tasdiqlaydi.
// Premium/VIP yutuq balliga hech qanday ustunlik bermaydi.
// kv: y9yb_<uid> {yb}; y9season {name, until, rows:{uid:{n,yb,ms}}}; y9shop {items, orders}; y9chat [xabar]; y9ban {uid:1}; y9g_<kun>_<uid> {out,in}.
import { whoAuth } from './premium.mjs';
import { shortName } from './mini6.mjs';
import { rl } from './sayt4.mjs';
import { coinSpend, giveCoins } from './v33.mjs';
import { tgOf } from './hamyon.mjs';
import { isAdminTg } from './auth.mjs';
import { now, dayTK, rnd, str, kvUpdate } from './util.mjs';

const fail = e => ({ err: e, e });
const isKo = pk => String(pk || '').startsWith('ko_');
export async function uidOf(S, w) {
  return String(w.tg || (await tgOf(S, w.pk)) || w.pk);
}
async function me(S, b) {
  const w = await whoAuth(S, b);
  if (!w || isKo(w.pk)) return null;
  const tg = w.tg || (await tgOf(S, w.pk));
  return { ...w, tg, uid: String(tg || w.pk), admin: isAdminTg(S, tg) };
}
const balOf = async (S, uid) => (await S.get('y9yb_' + uid))?.yb || 0;

// kunlik kazusdan chaqiriladi: balans va (ochiq bo'lsa) mavsum reytingi
export async function ybAdd(S, uid, name, yb, ms) {
  await kvUpdate(S, 'y9yb_' + uid, { yb: 0 }, v => ({ yb: v.yb + yb }));
  await kvUpdate(S, 'y9season', null, s => {
    if (!s || now() > s.until) return undefined;
    const r = s.rows[uid] || { n: shortName(name).name, yb: 0, ms: 0 };
    s.rows[uid] = { ...r, yb: r.yb + yb, ms: r.ms + ms };
    return s;
  });
}
export const seasonTop = (s, n = 20) =>
  Object.entries(s?.rows || {})
    .sort(([, a], [, b]) => b.yb - a.yb || a.ms - b.ms)
    .slice(0, n)
    .map(([uid, r]) => ({ uid, name: r.n, yb: r.yb }));

async function shopView(S, w) {
  const shop = (await S.get('y9shop')) || { items: [], orders: [] },
    season = await S.get('y9season');
  return {
    ok: 1,
    yb: await balOf(S, w.uid),
    admin: w.admin ? 1 : 0,
    items: shop.items,
    orders: shop.orders
      .filter(o => w.admin || o.uid === w.uid)
      .slice(0, 50)
      .map(o => ({ id: o.id, item: o.item, st: o.st, name: w.admin ? o.name : undefined })),
    season: season
      ? {
          name: season.name,
          until: season.until,
          // uid mijozga chiqmaydi
          top: seasonTop(season).map(x => ({ name: x.name, yb: x.yb, me: x.uid === w.uid ? 1 : 0 })),
        }
      : null,
  };
}

// ---------- chat ----------
export const CHAT_HIDE = 3;
const BAD = /(https?:\/\/|t\.me\/|www\.|\.(uz|com|ru)\b|@\w{4,}|(\+?\d[\s()-]?){7,})/i;
const SOK = /(jalab|qotoq|qo.?toq|am(ing|ingni)\b|sik(ay|ib|ish)|haromi|dalbay|\bбля|\bхуй|пизд|\bсука\b|ебан)/i;
export const chatBad = t => (BAD.test(t) ? 'link' : SOK.test(t) ? 'word' : '');
async function chatView(S, w) {
  const L = (await S.get('y9chat')) || [];
  return {
    ok: 1,
    admin: w.admin ? 1 : 0,
    list: L.filter(m => w.admin || m.r.length < CHAT_HIDE)
      .slice(-50)
      .map(m => ({
        id: m.id,
        n: m.n,
        t: m.t,
        me: m.u === w.uid ? 1 : 0,
        ...(w.admin ? { r: m.r.length } : {}),
      })),
  };
}

export const GIFT = { fee: 0.1, out: 100, in: 200, min: 10 };

export const PUBLIC_Y9 = {
  async 'y9.shop'(S, b) {
    const w = await me(S, b);
    return w ? shopView(S, w) : { err: 'auth' };
  },
  async 'y9.buy'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' }; // sovg'a topshirish uchun Telegram akkaunt shart
    if (!(await rl(S, 'y9buy:' + w.uid, 1, 5))) return fail('slow');
    const id = String(b.id || ''),
      it = ((await S.get('y9shop'))?.items || []).find(x => x.id === id);
    if (!it || it.grand) return fail('item');
    let paid = false;
    await kvUpdate(S, 'y9yb_' + w.uid, { yb: 0 }, v => {
      paid = v.yb >= it.p;
      return paid ? { yb: v.yb - it.p } : undefined;
    });
    if (!paid) return fail('coins');
    let got = false;
    await kvUpdate(S, 'y9shop', { items: [], orders: [] }, s => {
      const x = s.items.find(i => i.id === id);
      got = !!x && x.q > 0;
      if (!got) return undefined;
      x.q--;
      s.orders.unshift({ id: rnd(8), uid: w.uid, name: w.name, item: x.n, iid: id, p: it.p, st: 'new', ts: now() });
      s.orders = s.orders.slice(0, 500);
      return s;
    });
    if (!got) {
      await kvUpdate(S, 'y9yb_' + w.uid, { yb: 0 }, v => ({ yb: v.yb + it.p }));
      return fail('sold');
    }
    return shopView(S, w);
  },
  // admin: sovg'a qo'shish/o'chirish, buyurtmani topshirish/rad etish, mavsum ochish, yopiq kazus qo'shish
  async 'y9.adm'(S, b) {
    const w = await me(S, b);
    if (!w?.admin) return { err: 'auth' };
    const op = String(b.op || '');
    if (op === 'item') {
      const it = { n: str(b.n, 80), d: str(b.d, 200), p: b.p | 0, q: b.q | 0, grand: b.grand ? 1 : 0 };
      if (!it.n || (!it.grand && (it.p < 1 || it.q < 1))) return fail('bad');
      await kvUpdate(S, 'y9shop', { items: [], orders: [] }, s => {
        s.items = [...s.items, { id: rnd(8), ...it }].slice(-30);
        return s;
      });
    } else if (op === 'del') {
      await kvUpdate(S, 'y9shop', { items: [], orders: [] }, s => {
        s.items = s.items.filter(x => x.id !== String(b.id));
        return s;
      });
    } else if (op === 'ok' || op === 'no') {
      let back = null;
      await kvUpdate(S, 'y9shop', { items: [], orders: [] }, s => {
        back = null;
        const o = s.orders.find(x => x.id === String(b.id) && x.st === 'new');
        if (!o) return undefined;
        o.st = op === 'ok' ? 'done' : 'no';
        if (op === 'no') {
          back = o;
          const it = s.items.find(x => x.id === o.iid);
          if (it) it.q++;
        }
        return s;
      });
      if (back) await kvUpdate(S, 'y9yb_' + back.uid, { yb: 0 }, v => ({ yb: v.yb + back.p }));
    } else if (op === 'season') {
      const name = str(b.n, 60),
        days = b.days | 0;
      if (!name || days < 1 || days > 366) return fail('bad');
      const old = await S.get('y9season');
      if (old) await S.set('y9season_prev', old);
      await S.set('y9season', { name, until: now() + days * 864e5, rows: {} });
    } else if (op === 'kazus') {
      const q = str(b.q, 500),
        o = (Array.isArray(b.o) ? b.o : []).slice(0, 4).map(v => str(v, 200)),
        c = b.c | 0;
      if (!q || o.length < 2 || o.some(v => !v) || c < 0 || c >= o.length) return fail('bad');
      await kvUpdate(S, 'y8kzbank', [], L => [...L, { id: rnd(8), q, o, c }].slice(-400));
    } else return fail('bad');
    return shopView(S, w);
  },

  // tanga sovg'asi: pulsiz, kunlik chegara, 10% komissiya (yo'qoladi). Oluvchi — pasport kodi bo'yicha
  async 'y9.gift'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    const n = b.n | 0,
      code = String(b.code || '')
        .trim()
        .replace(/^.*pas_/, '');
    if (n < GIFT.min || n > GIFT.out) return fail('sum');
    const to = /^[a-f0-9]{20}$/.test(code) ? await S.get('y8ps_' + code) : null;
    if (!to) return fail('code');
    const tuid = await uidOf(S, { pk: to.pk });
    if (tuid === w.uid) return fail('self');
    if (!(await rl(S, 'y9gift:' + w.uid, 1, 10))) return fail('slow');
    const net = n - Math.ceil(n * GIFT.fee),
      day = dayTK();
    // avval chegaralar band qilinadi (atomar), keyin pul harakati; yetmasa — qaytariladi
    const book = async (uid, f, v, max) => {
      let ok = false;
      await kvUpdate(S, 'y9g_' + day + '_' + uid, { out: 0, in: 0 }, x => {
        ok = x[f] + v <= max;
        return ok ? { ...x, [f]: x[f] + v } : undefined;
      });
      return ok;
    };
    if (!(await book(w.uid, 'out', n, GIFT.out))) return fail('daymax');
    if (!(await book(tuid, 'in', net, GIFT.in))) {
      await book(w.uid, 'out', -n, GIFT.out);
      return fail('tomax');
    }
    const sp = await coinSpend(S, w.pk, n);
    if (!sp.ok) {
      await book(w.uid, 'out', -n, GIFT.out);
      await book(tuid, 'in', -net, GIFT.in);
      return fail('coins');
    }
    await giveCoins(S, to.pk, net);
    return { ok: 1, sent: net, coin: sp.coin, to: shortName(to.name).name };
  },

  async 'y9.chat'(S, b) {
    const w = await me(S, b);
    return w ? chatView(S, w) : { err: 'auth' };
  },
  async 'y9.say'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    if (((await S.get('y9ban')) || {})[w.uid]) return fail('ban');
    const t = str(b.t, 300).trim();
    if (t.length < 1) return fail('short');
    const bad = chatBad(t);
    if (bad) return fail(bad);
    if (!(await rl(S, 'y9say:' + w.uid, 1, 10)) || !(await rl(S, 'y9sayd:' + w.uid, 30, 86400))) return fail('slow');
    // shortcut: bitta kalitda oxirgi 100 xabar; chat gavjumlashsa — alohida jadval yoki Durable Object
    await kvUpdate(S, 'y9chat', [], L =>
      [...L, { id: rnd(8), u: w.uid, n: shortName(w.name).name, t, ts: now(), r: [] }].slice(-100),
    );
    return chatView(S, w);
  },
  async 'y9.report'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    if (!(await rl(S, 'y9rep:' + w.uid, 10, 86400))) return fail('slow');
    await kvUpdate(S, 'y9chat', [], L => {
      const m = L.find(x => x.id === String(b.id));
      if (!m || m.u === w.uid || m.r.includes(w.uid)) return undefined;
      m.r.push(w.uid);
      return L;
    });
    return chatView(S, w);
  },
  async 'y9.mod'(S, b) {
    const w = await me(S, b);
    if (!w?.admin) return { err: 'auth' };
    const m = ((await S.get('y9chat')) || []).find(x => x.id === String(b.id));
    if (m && b.ban) await kvUpdate(S, 'y9ban', {}, v => ({ ...v, [m.u]: 1 }));
    await kvUpdate(S, 'y9chat', [], L => L.filter(x => (b.ban && m ? x.u !== m.u : x.id !== String(b.id))));
    return chatView(S, w);
  },
};
