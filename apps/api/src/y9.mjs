// 26.11 (egasi poll): himoyalangan «Yutuq balli» + sovg'a do'koni, coin sovg'asi (pulsiz), umumiy chat.
// Yutuq balli faqat server baholaydigan manbadan (hozir: kunlik kazus) — mashq coinsi (act.add) soxtalashtirilishi mumkin.
// Hisob Telegram ID bo'yicha (fan almashtirib ikki marta yig'ib bo'lmaydi). Tasodifiy yutuq yo'q; bosh sovrin — mavsum reytingi, admin tasdiqlaydi.
// Premium/VIP yutuq balliga hech qanday ustunlik bermaydi.
// kv: y9season {name, until, rows:{uid:{n,pk,e0}}} (e0 — qo'shilgandagi «topilgan coin»); y9shop {items, orders}; y9chat [xabar]; y9ban {uid:1}; y9g_<kun>_<uid> {out,in}.
import { whoAuth, paymeSiteOrder, COIN_PACKS, COIN_STARS, starsCoinOrder } from './premium.mjs';
import { shortName, friendPk, friendMap, friendId } from './mini6.mjs';
import { rl } from './sayt4.mjs';
import { ugPremium } from './sayt3.mjs';
import {
  coinSpend,
  giveCoins,
  earnCoins,
  coinHist,
  startBonus,
  coinBal,
  looks,
  coinStat,
  coinStats,
  coinLog,
  coinBanned,
  ownTake,
  ownGive,
  SHOP_BY,
} from './v33.mjs';
import { tgOf, walletEnsure } from './hamyon.mjs';
import { scoreOf, botName } from './engage.mjs';
import { isAdminTg } from './auth.mjs';
import { now, dayTK, rnd, str, kvUpdate, sha } from './util.mjs';
import { b64 } from './avatar.mjs';
import { INLINE_SRC } from './modes.mjs';
import { fileKind } from './taqdim.mjs';
import { tgApi } from './outbox.mjs';
import { FAN_DEF } from './fan.mjs';
import { dmPk, dmContact, dmContacts } from './ijtimoiy.mjs';

const fail = e => ({ err: e, e });
// P16 (12.12): admin chatda «Shtab» emas — haqiqiy ismi (boshqa fan profilidagi) + «Admin» belgisi
async function haqiqiyIsm(S, tg, nom) {
  if (nom && nom !== 'Shtab') return nom;
  const r = tg
    ? await S.db
        .prepare("SELECT name FROM mem WHERE tg = ? AND name <> 'Shtab' AND name <> '' LIMIT 1")
        .bind(tg)
        .first()
    : null;
  return r?.name || 'Doyse admin';
}
const isKo = pk => String(pk || '').startsWith('ko_');
export async function uidOf(S, w) {
  return String(w.tg || (await tgOf(S, w.pk)) || w.pk);
}
export async function me(S, b) {
  const w = await whoAuth(S, b);
  if (!w || isKo(w.pk)) return null;
  const tg = w.tg || (await tgOf(S, w.pk));
  const r = tg ? (await S.db.prepare('SELECT r FROM tg_user WHERE tg = ?').bind(tg).first())?.r : '';
  // 26.11 (egasi 3-poll): ustoz va admin — talabalar musobaqasida (poyga, sovrin) qatnashmaydi
  return {
    ...w,
    tg,
    uid: String(tg || w.pk),
    admin: isAdminTg(S, tg),
    staff: r === 't' || r === 'w' || isAdminTg(S, tg),
  };
}
// 26.11 (egasi, 12-poll + «o'zim yuristman, to'g'ri»): yagona valyuta — coin (pulga ham sotiladi). Sovg'alar coinga, juda qimmat.
// Mavsum poygasi: qatnashuvchi mavsumda TOPGAN coin (sarflagani ayirilmaydi) bo'yicha; 1-o'rin — bosh sovrin. 1 000 000 — orzu chizig'i.
export const RACE_GOAL = 1000000;
// chat rasmi: mijoz ≤ 1280 px JPEG qilib yuboradi; R2 «story/» yo'li bilan bir xil ochiq, taxmin qilib bo'lmas manzil
export async function chatImg(S, w, data) {
  const R2 = S.env?.VID,
    u8 = data.length < 700000 ? b64(data) : null;
  if (!R2 || !u8 || fileKind(u8) !== 'jpg' || !(await rl(S, 'y9img:' + w.uid, 20, 86400))) return '';
  const id = rnd(20, 'abcdefghijkmnpqrstuvwxyz23456789');
  await R2.put('story/' + id + '.jpg', u8, { httpMetadata: { contentType: 'image/jpeg' } });
  return '/api/story/' + id + '.jpg';
}
// ovozli xabar (≤ ~30 s): faqat shaxsiy chat, kuniga 20 ta; imzo tekshiriladi, R2 «story/» da taxmin qilib bo'lmas nom bilan
export function audioKind(u8) {
  const h = (n, a) => a.every((v, i) => u8[n + i] === v);
  if (h(0, [0x1a, 0x45, 0xdf, 0xa3])) return 'webm';
  if (h(4, [0x66, 0x74, 0x79, 0x70])) return 'mp4';
  if (h(0, [0x4f, 0x67, 0x67, 0x53])) return 'ogg';
  return '';
}
async function chatAudio(S, w, data) {
  const R2 = S.env?.VID,
    u8 = data.length < 700000 ? b64(data) : null,
    k = u8 ? audioKind(u8) : '';
  if (!R2 || !k || !(await rl(S, 'y9aud:' + w.uid, 20, 86400))) return '';
  const id = rnd(20, 'abcdefghijkmnpqrstuvwxyz23456789') + '.' + k;
  await R2.put('story/' + id, u8, { httpMetadata: { contentType: 'audio/' + k } });
  return '/api/voice/' + id;
}
// 28.11 (egasi 18-poll, 11): chatdagi rasm va ovoz 30 kundan keyin o'chiriladi (story kartalari ham shu yo'lda — ular 24 soatlik)
export const MEDIA_TTL = 30 * 864e5;
export async function mediaPurge(env, t = Date.now()) {
  const R2 = env?.VID;
  if (!R2?.list) return 0;
  let cursor,
    n = 0;
  do {
    const r = await R2.list({ prefix: 'story/', cursor, limit: 500 }),
      old = r.objects.filter(o => t - new Date(o.uploaded).getTime() > MEDIA_TTL).map(o => o.key);
    if (old.length) await R2.delete(old);
    n += old.length;
    cursor = r.truncated ? r.cursor : null;
  } while (cursor);
  return n;
}
const balOf = async (S, w) => coinBal(S, w.pk);
// poygaga avtomatik qo'shiladi (do'kon/poyga ochilganda): boshlang'ich «topilgan» qiymati yoziladi
async function raceJoin(S, w) {
  const s = await S.get('y9season');
  if (w.staff) {
    // avval qo'shilib qolgan ustoz/admin — poygadan olib tashlanadi
    if (s?.rows[w.uid])
      await kvUpdate(S, 'y9season', null, x => {
        if (!x?.rows[w.uid]) return undefined;
        const { [w.uid]: _, ...rows } = x.rows;
        return { ...x, rows };
      });
    return;
  }
  if (!s || now() > s.until || s.rows[w.uid]) return;
  await walletEnsure(S, w.pk, (await scoreOf(S, w.pk)).cok); // hamyon (va xush kelibsiz coinsi) qo'shilishdan oldin — poygaga sanalmasin
  const e0 = (await coinStat(S, w.pk)).earned;
  await kvUpdate(S, 'y9season', null, x =>
    !x || x.rows[w.uid]
      ? undefined
      : { ...x, rows: { ...x.rows, [w.uid]: { n: shortName(w.name).name, pk: w.pk, e0 } } },
  );
}
const TOPC = { t: 0, k: '', list: [] };
// 29.11 (egasi poll): poyga va Mavsum yo'li — faqat topilgan coin (sarf, o'tkazma, qaytarish sanalmaydi)
export const raceScore = async (S, r) => Math.max(0, (await coinStat(S, r.pk)).earned - (r.e0 || 0));
export async function raceTop(S, s, n = 20, uid = '') {
  if (!s) return [];
  const key = s.until + ':' + Object.keys(s.rows).length;
  if (TOPC.k === key && now() - TOPC.t < 60e3) {
    // ro'yxat keshdan (1 daqiqa), so'ragan odamning o'z natijasi — doim yangi
    const r = s.rows[uid],
      L = TOPC.list.map(x => ({ ...x }));
    if (r) {
      const me = L.find(x => x.uid === uid);
      if (me) me.yb = await raceScore(S, r);
      L.sort((a, b) => b.yb - a.yb);
    }
    return L.slice(0, n);
  }
  const R = Object.entries(s.rows),
    C = await coinStats(
      S,
      R.map(([, r]) => r.pk),
    ),
    L = R.map(([uid, r]) => ({ uid, name: r.n, yb: Math.max(0, C.get(r.pk).earned - (r.e0 || 0)) }));
  L.sort((a, b) => b.yb - a.yb);
  Object.assign(TOPC, { t: now(), k: key, list: L });
  return L.slice(0, n);
}
export const seasonTop = raceTop;
async function shopView(S, w) {
  await raceJoin(S, w);
  const shop = (await S.get('y9shop')) || { items: [], orders: [] },
    season = await S.get('y9season'),
    top = season ? await raceTop(S, season, 50, w.uid) : [];
  return {
    ok: 1,
    yb: await balOf(S, w),
    goal: RACE_GOAL,
    packs: Object.entries(COIN_PACKS).map(([k, [n, p, bo]]) => ({ k, n, p, ...(bo ? { b: bo } : {}) })),
    items: shop.items,
    orders: shop.orders
      .filter(o => o.uid === w.uid)
      .slice(0, 50)
      .map(o => ({ id: o.id, item: o.item, st: o.st, ts: o.ts, ...(o.adr ? { m: o.adr.m } : {}) })),
    season: season
      ? {
          name: season.name,
          until: season.until,
          // uid mijozga chiqmaydi
          top: top.slice(0, 20).map(x => ({ name: x.name, yb: x.yb, me: x.uid === w.uid ? 1 : 0 })),
          mine: top.find(x => x.uid === w.uid)?.yb || 0,
          place: top.findIndex(x => x.uid === w.uid) + 1,
          ...(w.staff ? { staff: 1 } : {}),
        }
      : null,
  };
}

// ---------- chat ----------
export const CHAT_HIDE = 3;
const BAD = /(https?:\/\/|t\.me\/|www\.|\.(uz|com|ru)\b|@\w{4,}|(\+?\d[\s()-]?){7,})/i;
const SOK = /(jalab|qotoq|qo.?toq|am(ing|ingni)\b|sik(ay|ib|ish)|haromi|dalbay|\bбля|\bхуй|пизд|\bсука\b|ебан)/i;
export const chatBad = t => (BAD.test(t) ? 'link' : SOK.test(t) ? 'word' : '');
// 28.11 (egasi, namuna): xonalar — '' umumiy · 'g' o'z doimiy guruhi · 'f:<do'st id>' shaxsiy (faqat m6.fr dagi do'st bilan)
async function roomKey(S, w, room) {
  room = String(room || '');
  if (!room) return 'y9chat';
  // 12.12 (Y6, Sultan): har bir guruh va fanga o'z chati (oldin faqat 103–105 guruhlar)
  if (room === 'g') {
    const g = String(w.sgr || '').replace(/[^\w-]/g, '');
    return g ? 'y9chat_g_' + g : null;
  }
  if (room === 'fan') {
    const f = String(w.fan || '').replace(/[^\w-]/g, '');
    return f ? 'y9chat_f_' + f : null;
  }
  if (room === 't') {
    const id = await S.get('tmof_' + w.pk);
    return id ? 'y9chat_t_' + id : null;
  }
  if (room.startsWith('f:')) {
    // 12.12 Z15: hamma hammaga — do'st bo'lmasa ham tavsiya/qidiruv/QR orqali chiqqan id bilan (bloklanmagan bo'lsa)
    const pk = (await friendPk(S, w, room.slice(2, 12))) || (await dmPk(S, w, room.slice(2, 12)));
    return pk ? 'y9dm_' + [String(w.pk), String(pk)].sort().join('_') : null;
  }
  return null;
}
export const RX = ['👏', '🔥', '❤️', '😂', '👍', '😮'];
export const STICKERS = ['salom', 'yozadi', 'olov', 'zor'];
// xabar matni yo'q bo'lsa — ro'yxat va bildirishnomada ko'rsatiladigan yozuv
// 29.11 (egasi poll): o'yinli chat — natija kartasi va savolni ulashish; matn oddiy xabar kabi tekshiriladi
export const cardOf = c => {
  if (c?.k === 'res') {
    const n = Math.min(200, Math.max(1, c.n | 0));
    return { k: 'res', t: str(c.t, 60).trim(), ok: Math.min(n, Math.max(0, c.ok | 0)), n };
  }
  if (c?.k !== 'q') return null;
  const t = str(c.t, 300).trim();
  const o = (Array.isArray(c.o) ? c.o : []).slice(0, 6).map(x => str(x, 120).trim());
  return t ? { k: 'q', t, o } : null;
};
const cardText = c => (c ? [c.t, ...(c.o || [])].join(' ') : '');
const brief = m =>
  m.coin
    ? '🪙 ' + m.coin + ' coin sovg‘a'
    : m.card
      ? m.card.k === 'res'
        ? '🏆 Natija'
        : '❓ Savol'
      : m.img
        ? '📷 Rasm'
        : m.aud
          ? '🎤 Ovozli xabar'
          : m.duel
            ? '⚔️ Duel chaqiruvi'
            : m.stk
              ? 'Stiker'
              : m.t;
const visible = L => L.filter(m => m.r.length < CHAT_HIDE);
// signal xonasi nomi: kalitning o'zi (DM da pk lar bor) tashqariga chiqmaydi
export const chatTicket = async key => (await sha('chws|' + key)).slice(0, 24);
const canPin = (w, key) => key.startsWith('y9dm_') || !!w.staff;
// 12.12 (Sultan, J17): pin va o'chirish — shaxsiy chatda va admin/ustozga bepul; Premiumga bepul; qolganlarga 1 coin
export const MOD_COIN = 1;
const modFree = async (S, w, key) => key.startsWith('y9dm_') || !!w.staff || !!(w.tg && (await ugPremium(S, w.tg)));
async function modPay(S, w, key, what) {
  if (await modFree(S, w, key)) return true;
  const { coinSpend } = await import('./v33.mjs');
  return (await coinSpend(S, w.pk, MOD_COIN, what)).ok;
}
// 12.12 (Y9): o'qildi belgisi — rd_<xona> = {uid: oxirgi ko'rgan vaqt}; faqat yangi xabar bo'lsa yoziladi
async function readMark(S, w, key) {
  const L = (await S.get(key)) || [],
    last = L.filter(m => m.u !== w.uid).at(-1)?.ts || 0,
    rd = (await S.get('rd_' + key)) || {};
  if (!last || (rd[w.uid] || 0) >= last) return;
  await kvUpdate(S, 'rd_' + key, {}, M => {
    M[w.uid] = now();
    const ks = Object.keys(M);
    if (ks.length > 400) for (const k of ks.sort((a, b) => M[a] - M[b]).slice(0, ks.length - 400)) delete M[k];
    return M;
  });
  S.cache?.delete?.('rd_' + key);
}
async function chatView(S, w, key = 'y9chat') {
  const rd = Object.entries((await S.get('rd_' + key)) || {})
    .filter(([u]) => u !== w.uid)
    .map(([, t]) => t);
  const L = visible((await S.get(key)) || []),
    byId = new Map(L.map(m => [m.id, m])),
    pin = byId.get(await S.get('pin_' + key));
  return {
    ok: 1,
    ws: await chatTicket(key),
    ...(key.startsWith('y9dm_') && rd.length ? { seen: Math.max(...rd) } : {}),
    ...(pin ? { pin: { id: pin.id, n: pin.n, t: brief(pin).slice(0, 80) } } : {}),
    canPin: 1,
    ...((await modFree(S, w, key)) ? {} : { modCost: MOD_COIN }),
    ...(w.staff ? { staff: 1 } : {}),
    list: (
      await Promise.all(
        L.slice(-50).map(async m =>
          m.n === 'Shtab' ? { ...m, n: shortName(await haqiqiyIsm(S, m.u, '')).name, adm: 1 } : m,
        ),
      )
    ).map(m => {
      const q = m.rp && byId.get(m.rp),
        rx = Object.entries(m.x || {}).map(([e, u]) => [e, u.length, u.includes(w.uid) ? 1 : 0]);
      return {
        id: m.id,
        n: m.n,
        t: m.t,
        ...(m.stk ? { stk: m.stk } : {}),
        ...((m.img || m.aud) && now() - m.ts > MEDIA_TTL
          ? { t: 'Fayl muddati tugagan (30 kun)' }
          : { ...(m.img ? { img: m.img } : {}), ...(m.aud ? { aud: m.aud } : {}) }),
        ...(m.duel ? { duel: m.duel } : {}),
        ...(m.coin ? { coin: m.coin } : {}),
        ...(m.card ? { card: m.card } : {}),
        ...(m.sys ? { sys: 1 } : {}),
        ...(m.adm || isAdminTg(S, m.u) ? { adm: 1 } : {}),
        ts: m.ts,
        me: m.u === w.uid ? 1 : 0,
        ...(m.u === w.uid ? { o: rd.filter(t => t >= m.ts).length } : {}),
        ...(m.lk ? { lk: m.lk } : {}),
        ...(q ? { q: { n: q.n, t: brief(q).slice(0, 80) } } : {}),
        ...(rx.length ? { rx } : {}),
      };
    }),
  };
}
async function poke(S, key) {
  const H = S.env?.CHAT;
  if (!H) return;
  try {
    await H.get(H.idFromName(await chatTicket(key))).fetch('https://chat/poke');
  } catch (e) {
    console.error('chat poke', e?.message || e);
  }
}
// ro'yxat: har xonaning oxirgi xabari va o'qilmaganlar soni (oxirgi ko'rilgan vaqtni mijoz yuboradi — serverda holat yo'q)
async function chatRooms(S, w, seenC) {
  // P2 (12.12): o'qilgan holat serverda (kv cseen_<pk>) — telefon, kompyuter va mini app'da bir xil o'qilmagan son.
  // Qurilma yuborgan «ko'rildi» vaqtlari bilan birlashtiriladi (har xona bo'yicha eng kechi).
  const sk = 'cseen_' + w.pk,
    seen = { ...((await S.get(sk)) || {}) };
  let ozg = false;
  for (const [k, v] of Object.entries(seenC && typeof seenC === 'object' ? seenC : {})) {
    const n = Number(v) || 0;
    if (String(k).length <= 40 && n > (Number(seen[k]) || 0) && n <= now() + 60e3) (seen[k] = n), (ozg = true);
  }
  if (ozg)
    await S.set(
      sk,
      Object.fromEntries(
        Object.entries(seen)
          .sort((a, c) => c[1] - a[1])
          .slice(0, 200),
      ),
    );
  const rooms = [{ room: '', title: 'Umumiy chat' }];
  const g = String(w.sgr || '');
  if (g) rooms.push({ room: 'g', title: g + '-guruh' });
  if (w.fan) rooms.push({ room: 'fan', title: (FAN_DEF[w.fan]?.n || String(w.fan).toUpperCase()) + ' · fan chati' });
  const tid = await S.get('tmof_' + w.pk),
    team = tid ? await S.get('tm_' + tid) : null;
  if (team) rooms.push({ room: 't', title: team.name });
  const onl = (await S.get('ij_onl')) || {},
    fm = await friendMap(S, w),
    kz = new Set((await S.get('kz_' + w.pk)) || []),
    dpk = [...new Set([...[...fm].slice(0, 10).map(x => x[0]), ...(await dmContacts(S, w.pk))])];
  for (const pk of dpk) {
    const r = await S.db.prepare('SELECT name FROM mem WHERE pk = ?').bind(pk).first();
    const o = onl[pk],
      on = o && o.h !== 0 && now() - o.t < 5 * 60e3;
    rooms.push({
      room: 'f:' + (await friendId(pk)),
      title: r?.name ? shortName(r.name).name : 'Talaba',
      ...(on ? { onl: 1 } : o && o.h !== 0 ? { seen: o.t } : {}),
      // I8: notanish (do'st ham emas, kuzatmaysiz ham) — ro'yxatda «Yangi tanish» belgisi
      ...(fm.has(pk) || kz.has(pk) ? {} : { yangi: 1 }),
    });
  }
  for (const x of rooms) {
    const key = await roomKey(S, w, x.room),
      L = key ? visible((await S.get(key)) || []) : [],
      m = L.at(-1),
      since = Number(seen?.[x.room || 'all']) || 0;
    x.last = m ? { n: m.u === w.uid ? 'Siz' : m.n, t: brief(m).slice(0, 80), ts: m.ts } : null;
    x.unread = L.filter(v => v.ts > since && v.u !== w.uid && !v.sys).length;
  }
  return { ok: 1, rooms: rooms.sort((a, b) => (b.last?.ts || 0) - (a.last?.ts || 0)), seen };
}
// shaxsiy xabar → qabul qiluvchiga bot xabari: bir suhbatdan 10 daqiqada ko'pi bilan 1 ta, 23:00–08:00 (Toshkent) jim
export const quietHour = (t = Date.now()) => {
  const h = new Date(t + 5 * 36e5).getUTCHours();
  return h >= 23 || h < 8;
};
// @eslatma: shu xonada yozgan odamning ismi (m.n ning birinchi so'zi). Noma'lum @nom — havola deb rad etilaveradi.
export function mentions(L, t) {
  const found = [],
    uids = new Set();
  for (const m of L) {
    const tag = '@' + String(m.n).split(' ')[0],
      i = t.indexOf(tag);
    if (i < 0 || /[\p{L}\p{N}_‘’ʻʼ']/u.test(t.charAt(i + tag.length))) continue;
    if (!found.includes(tag)) found.push(tag);
    uids.add(m.u);
  }
  return { tags: found, uids: [...uids] };
}
async function notify(S, w, tg, key, text) {
  if (quietHour()) return;
  if (!tg || !(await rl(S, 'y9ntf:' + tg + ':' + (await chatTicket(key)), 1, 600))) return;
  const u = await S.db.prepare('SELECT blocked FROM tg_user WHERE tg = ?').bind(tg).first();
  if (u?.blocked) return;
  if ((await S.get('y9nf_' + tg)) === 0) return; // 12.12 J5: Sozlamalarda o'chirilgan
  await tgApi(S.env, 'sendMessage', {
    chat_id: tg,
    text: '💬 ' + shortName(w.name).name + ': ' + text.slice(0, 120),
    reply_markup: {
      inline_keyboard: [
        [{ text: 'Chatni ochish', url: 'https://t.me/' + botName(S.env || {}) + '?startapp=hub_chat' }],
      ],
    },
  });
}

// 12.12 (Y10, Sultan «soatiga 1 marta jamlab»): guruh chatlaridagi o'qilmagan xabarlar — shu chatni oldin ochganlarga bitta bot xabari.
// Tunda (23–08) jim, Sozlamalarda o'chiriladi (y9nf_), bir odamga soatiga ko'pi bilan 1 ta.
const DG_NOM = k =>
  k.startsWith('y9chat_g_') ? k.slice(9) + '-guruh chati' : k.startsWith('y9chat_f_') ? 'Fan chati' : 'Jamoa chati';
export async function chatDigest(S, t = now()) {
  if (quietHour(t)) return 0;
  const M = (await S.get('y9dg')) || {};
  const keys = Object.keys(M);
  if (!keys.length) return 0;
  await S.set('y9dg', {});
  const per = new Map();
  for (const key of keys) {
    const L = visible((await S.get(key)) || []),
      rd = (await S.get('rd_' + key)) || {};
    for (const [uid, seen] of Object.entries(rd)) {
      if (!/^\d+$/.test(uid)) continue;
      const n = L.filter(m => m.ts > seen && m.u !== uid && !m.sys).length;
      if (n) (per.get(uid) || per.set(uid, []).get(uid)).push([DG_NOM(key), n]);
    }
  }
  let sent = 0;
  for (const [uid, L] of per) {
    if (sent >= 300) break;
    if ((await S.get('y9nf_' + uid)) === 0) continue;
    if (!(await rl(S, 'y9dg:' + uid, 1, 3600))) continue;
    const u = await S.db.prepare('SELECT blocked FROM tg_user WHERE tg = ?').bind(Number(uid)).first();
    if (!u || u.blocked) continue;
    await tgApi(S.env, 'sendMessage', {
      chat_id: Number(uid),
      text: '💬 Yangi xabarlar:\n' + L.map(([nom, n]) => '• ' + nom + ' — ' + n + ' ta').join('\n'),
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Chatni ochish', url: 'https://t.me/' + botName(S.env || {}) + '?startapp=hub_chat' }],
        ],
      },
    });
    sent++;
  }
  return sent;
}

// 28.11 (egasi 20-poll): haftalik «Yangi afsonalar» — kanalga (dushanba cron). Faqat ism-familiya, bezak nomi; imzosiz.
const RAR_T = { n: 'Noyob', e: 'Epik', a: 'Afsonaviy' };
export async function annWeekly(S) {
  const L = ((await S.get('tg_ann')) || []).filter(x => now() - x.ts < 7 * 864e5 && x.r !== 'n');
  if (!L.length) return 0;
  const esc = t => String(t).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
  const text =
    '✨ <b>Haftaning afsonalari</b>\n\n' +
    L.slice(0, 10)
      .map(x => '• ' + esc(x.n) + ' — ' + esc(x.it) + ' <i>(' + RAR_T[x.r] + ')</i>')
      .join('\n') +
    '\n\nAfsonaviy bezaklar soni cheklangan.';
  const { CHN } = await import('./v33.mjs');
  await tgApi(S.env, 'sendMessage', {
    chat_id: CHN,
    text,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [[{ text: '🏆 Do‘kon', url: 'https://t.me/' + botName(S.env || {}) + '?startapp=hub_shop' }]],
    },
  });
  return L.length;
}

// 12.12 (Sultan, J13): noyob/epik/afsonaviy xarid — umumiy chatga tizim xabari (v33 annPush chaqiradi)
export async function annChat(S, name, item, r) {
  // P15 (12.12, Sultan): umumiy chatga faqat Afsonaviy bezak e'loni va soatiga ko'pi bilan 1 ta (chat e'londan to'lmasin)
  if (r !== 'a') return;
  const oxirgi = Number(await S.get('y9ann_t')) || 0;
  if (now() - oxirgi < 3600e3) return;
  await S.set('y9ann_t', now());
  const t =
    '✨ ' +
    String(name || '').slice(0, 40) +
    ' «' +
    String(item || '').slice(0, 60) +
    '» (' +
    (RAR_T[r] || 'Noyob') +
    ') bezagini oldi';
  await kvUpdate(S, 'y9chat', [], L =>
    [...L, { id: rnd(8), u: 'doyse', n: 'Doyse', t, ts: now(), r: [], sys: 1 }].slice(-100),
  );
  await poke(S, 'y9chat');
}
export const GIFT = { fee: 0.1, out: 100, in: 200, min: 10 };

export const PUBLIC_Y9 = {
  // e'lon oynasi: start bonusi (bir marta) va mavsum tugash sanasi
  async 'y9.start'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const s = await S.get('y9season'),
      bonus = await startBonus(S, w.pk);
    return { ok: 1, bonus, coin: await coinBal(S, w.pk), until: s && now() <= s.until ? s.until : 0 };
  },
  async 'y9.shop'(S, b) {
    const w = await me(S, b);
    return w ? shopView(S, w) : { err: 'auth' };
  },
  async 'y9.hist'(S, b) {
    const w = await me(S, b);
    return w ? { ok: 1, ...(await coinHist(S, w.pk)) } : { err: 'auth' };
  },
  async 'y9.buy'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' }; // sovg'a topshirish uchun Telegram akkaunt shart
    // P93 (12.12): jismoniy sovg'a — yetkazish manzili va telefon shart
    const adr = {
      tel: String(b.tel || '')
        .replace(/[^\d+]/g, '')
        .slice(0, 16),
      m: String(b.manzil || '')
        .trim()
        .slice(0, 300),
    };
    if (adr.tel.replace(/\D/g, '').length < 9 || adr.m.length < 8) return fail('adr');
    if (!(await rl(S, 'y9buy:' + w.uid, 1, 5))) return fail('slow');
    const id = String(b.id || ''),
      it = ((await S.get('y9shop'))?.items || []).find(x => x.id === id);
    if (!it || it.grand) return fail('item');
    if (!(await coinSpend(S, w.pk, it.p, it.n)).ok) return fail('coins');
    let got = false;
    await kvUpdate(S, 'y9shop', { items: [], orders: [] }, s => {
      const x = s.items.find(i => i.id === id);
      got = !!x && x.q > 0;
      if (!got) return undefined;
      x.q--;
      s.orders.unshift({
        id: rnd(8),
        uid: w.uid,
        pk: w.pk,
        name: w.name,
        item: x.n,
        iid: id,
        p: it.p,
        adr,
        st: 'new',
        ts: now(),
      });
      s.orders = s.orders.slice(0, 500);
      return s;
    });
    if (!got) {
      await giveCoins(S, w.pk, it.p, 'Qaytarildi');
      return fail('sold');
    }
    return shopView(S, w);
  },
  // admin: sovg'a qo'shish/o'chirish, buyurtmani topshirish/rad etish, mavsum ochish, yopiq kazus qo'shish
  // coin paketi: Payme buyurtmasi (id «T…»); to'lov tasdiqlangach premium.orderPaid → coinPaid coin qo'shadi
  async 'y9.coin.buy'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    const P = COIN_PACKS[String(b.k || '')];
    if (!P) return fail('bad');
    if (!(await rl(S, 'y9cb:' + w.uid, 3, 60))) return fail('slow');
    // 12.12 (Sultan, J8): Telegram ichida — Stars hisob-fakturasi; saytda — Payme
    if (b.m === 'stars')
      return starsCoinOrder(S, {
        pk: w.pk,
        name: String(w.name || 'Foydalanuvchi').slice(0, 80),
        n: P[0],
        stars: COIN_STARS[String(b.k)],
      });
    return paymeSiteOrder(S, {
      id: 'T' + rnd(9),
      pk: w.pk,
      gr: 'coin',
      name: String(w.name || 'Foydalanuvchi').slice(0, 80),
      amount: P[1],
      note: 'coin:' + P[0],
    });
  },
  // coin sovg'asi: pulsiz, kunlik chegara, 10% komissiya (yo'qoladi). Oluvchi — pasport kodi bo'yicha
  async 'y9.gift'(S, b) {
    const w = await me(S, b);
    if (w && (await coinBanned(S, w.pk))) return fail('ban');
    if (!w?.tg) return { err: 'auth' };
    const n = b.n | 0,
      code = String(b.code || '')
        .trim()
        .replace(/^.*pas_/, '');
    if (n < GIFT.min || n > GIFT.out) return fail('sum');
    // 12.12 (Sultan, J9): do'stlar ro'yxatidan yoki shaxsiy chatdan — do'st id (m6.fr / xona f:<id>) bo'yicha ham
    let to = /^[a-f0-9]{20}$/.test(code) ? await S.get('y8ps_' + code) : null;
    if (!to && b.fid) {
      // Q1 (12.12): chatdagi har qanday odamga (do'st bo'lmasa ham) — shaxsiy chat id si bo'yicha
      const fid = String(b.fid).replace(/^f:/, '').slice(0, 10);
      const fpk = (await friendPk(S, w, fid)) || (await dmPk(S, w, fid));
      const r = fpk ? await S.db.prepare('SELECT pk, name FROM mem WHERE pk = ?').bind(fpk).first() : null;
      if (r) to = { pk: r.pk, name: r.name };
    }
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
    const sp = await coinSpend(S, w.pk, n, 'Sovg‘a yuborildi');
    if (!sp.ok) {
      await book(w.uid, 'out', -n, GIFT.out);
      await book(tuid, 'in', -net, GIFT.in);
      return fail('coins');
    }
    await giveCoins(S, to.pk, net, 'Do‘stdan sovg‘a');
    // Q38 (12.12): sovg'a shaxsiy chatda karta bo'lib ko'rinadi va oluvchiga bot xabari boradi
    try {
      const key = 'y9dm_' + [String(w.pk), String(to.pk)].sort().join('_');
      const yozuvchi = shortName(await haqiqiyIsm(S, w.tg, w.name)).name;
      await kvUpdate(S, key, [], L =>
        [...L, { id: rnd(8), u: w.uid, n: yozuvchi, t: '', coin: net, ts: now(), r: [] }].slice(-100),
      );
      await poke(S, key);
      await dmContact(S, String(w.pk), String(to.pk));
      await notify(S, w, await tgOf(S, String(to.pk)), key, brief({ coin: net }));
    } catch (e) {
      console.error('gift card', e?.message || e);
    }
    return { ok: 1, sent: net, coin: sp.coin, to: shortName(to.name).name };
  },

  // 28.11 (egasi 20-poll): noyob va undan yuqori xaridlar — ilovadagi «Yangi afsonalar»
  // 28.11: Boylar (balans) va Kolleksionerlar (bezaklar darajasi) — do'kon qatnashchilari orasida, 5 daqiqa kesh
  async 'y9.tops'(S, b) {
    const s = await S.get('y9season'),
      c = await S.get('y9tops');
    if (c && now() - c.t < 300e3) return { ok: 1, ...c.v };
    const R = Object.values(s?.rows || {}).slice(0, 500),
      C = await coinStats(
        S,
        R.map(r => r.pk),
      ),
      L = R.map(r => ({ pk: r.pk, name: r.n, ...C.get(r.pk) }));
    const lk = await looks(
        S,
        L.map(x => x.pk),
      ),
      out = (arr, f) =>
        arr.slice(0, 10).map(x => ({ name: x.name, v: x[f], ...(lk.get(x.pk) ? { lk: lk.get(x.pk) } : {}) }));
    const v = {
      boy: out(
        [...L].sort((a, z) => z.bal - a.bal),
        'bal',
      ),
      kol: out(
        L.filter(x => x.kn).sort((a, z) => z.kol - a.kol),
        'kn',
      ),
    };
    await S.set('y9tops', { t: now(), v });
    return { ok: 1, ...v };
  },
  // 28.11 (egasi 20-poll): natija yoki bezakni story'ga ulashish — har turi kuniga 1 marta +10 coin
  async 'y9.shr'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    const k = ['natija', 'bezak'].includes(b.k) ? b.k : 'natija';
    if (!(await rl(S, 'y9shr:' + k + ':' + w.uid, 1, 86400))) return { ok: 1, coin: 0 };
    return { ok: 1, coin: await earnCoins(S, w.pk, 10) };
  },
  // ---------- 28.11 (egasi 20-poll): bozor — bezaklarni o'zaro coinga sotish, platforma 10% ----------
  // kv bzr: [{l, id, p, pk, n, ts}] — sotuvdagi bezaklar (oxirgi 300)
  async 'bz.list'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const L = (await S.get('bzr')) || [];
    return {
      ok: 1,
      list: L.slice(0, 100).map(x => {
        const it = SHOP_BY.get(x.id) || {};
        return { l: x.l, id: x.id, n: it.n, ic: it.ic, r: it.r, p: x.p, who: x.n, me: x.pk === w.pk ? 1 : 0 };
      }),
    };
  },
  async 'bz.put'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    if (await coinBanned(S, w.pk)) return fail('ban');
    const id = String(b.id || ''),
      it = SHOP_BY.get(id),
      p = Math.floor(Number(b.p) || 0);
    if (!it?.cos || it.cos === 'm6' || it.cos === 'ul' || it.ach || p < 10) return fail('bad');
    if (!(await rl(S, 'bzput:' + w.uid, 10, 3600))) return fail('slow');
    if (!(await ownTake(S, w.pk, id))) return fail('item');
    const l = rnd(8);
    await kvUpdate(S, 'bzr', [], L =>
      [{ l, id, p, pk: w.pk, n: shortName(w.name).name, ts: now() }, ...L].slice(0, 300),
    );
    await coinLog(S, 'bozor+', w.pk, p, '', id);
    return { ok: 1, l };
  },
  async 'bz.off'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    let x = null;
    await kvUpdate(S, 'bzr', [], L => {
      x = L.find(y => y.l === String(b.l || '') && y.pk === w.pk);
      return x ? L.filter(y => y !== x) : undefined;
    });
    if (!x) return fail('item');
    await ownGive(S, w.pk, x.id);
    return { ok: 1 };
  },
  async 'bz.buy'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    if (await coinBanned(S, w.pk)) return fail('ban');
    const x0 = ((await S.get('bzr')) || []).find(y => y.l === String(b.l || ''));
    if (!x0) return fail('sold');
    if (x0.pk === w.pk) return fail('own');
    if (!(await coinSpend(S, w.pk, x0.p, 'Bozordan xarid')).ok) return { ...fail('coins'), need: x0.p };
    let x = null;
    await kvUpdate(S, 'bzr', [], L => {
      x = L.find(y => y.l === x0.l);
      return x ? L.filter(y => y !== x) : undefined;
    });
    if (!x || !(await ownGive(S, w.pk, x.id))) {
      await giveCoins(S, w.pk, x0.p, 'Qaytarildi'); // sotilib ketgan yoki bezak allaqachon bor — coin qaytadi
      if (x) await ownGive(S, x.pk, x.id);
      return fail(x ? 'owned' : 'sold');
    }
    const net = Math.floor(x.p * 0.9);
    await giveCoins(S, x.pk, net, 'Bozorda sotuv');
    await coinLog(S, 'bozor', w.pk, x.p, x.pk, x.id);
    return { ok: 1, id: x.id };
  },
  // ---------- ustoz mukofoti: yaxshi javob uchun talabaga coin (oyiga 2 000 tagacha, bir martada 100 gacha) ----------
  async 'y9.reward'(S, b) {
    const w = await me(S, b);
    if (!w?.tg || !w.staff) return { err: 'auth' };
    const n = Math.floor(Number(b.n) || 0);
    if (n < 1 || n > 100) return fail('bad');
    const to = await S.db
      .prepare('SELECT pk, name FROM mem WHERE pk = ?')
      .bind(String(b.pk || ''))
      .first();
    if (!to || to.pk === w.pk) return fail('who');
    const mk = 'urw_' + new Date().toISOString().slice(0, 7) + '_' + w.uid,
      r = await S.db
        .prepare(
          'INSERT INTO kv (k, v) VALUES (?1, ?3) ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + ?3 WHERE CAST(v AS INTEGER) + ?3 <= ?2 RETURNING v',
        )
        .bind(mk, 2000, n)
        .first();
    if (!r) return fail('month');
    await earnCoins(S, to.pk, n);
    await coinLog(S, 'ustoz', to.pk, n, w.pk);
    return { ok: 1, n, to: shortName(to.name).name };
  },
  // Kunlik kazus ovozi: kuniga bitta sertifikat savoli, to'g'ri javob 20:00 (Toshkent) dan keyin ochiladi
  async 'y9.kz'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    const base = "FROM sert_savol WHERE tur = 'y1' AND holat = 'ok'";
    const total = (await S.db.prepare(`SELECT COUNT(*) n ${base}`).first())?.n || 0;
    if (!total) return { err: 'kam' };
    const day = dayTK();
    const q = await S.db
      .prepare(`SELECT q, o, c ${base} ORDER BY id LIMIT 1 OFFSET ?`)
      .bind(Math.floor(Date.parse(day) / 864e5) % total)
      .first();
    const o = JSON.parse(q.o || '[]'),
      pick = Number(b.pick),
      open = new Date(now() + 5 * 3600e3).getUTCHours() >= 20,
      key = 'kzv_' + day;
    let votes = (await S.get(key)) || {};
    // ovoz bir marta; javob ochilgach ovoz qabul qilinmaydi
    if (!open && Number.isInteger(pick) && pick >= 0 && pick < o.length)
      votes =
        (await kvUpdate(S, key, {}, v => (w.uid in v ? undefined : { ...v, [w.uid]: pick }))) || (await S.get(key));
    const cnt = o.map((_, i) => Object.values(votes).filter(v => v === i).length);
    return {
      ok: 1,
      q: String(q.q).replace(INLINE_SRC, ''),
      o,
      cnt,
      mine: votes[w.uid] ?? -1,
      ...(open ? { c: q.c } : {}),
    };
  },
  async 'y9.ann'(S, b) {
    return { ok: 1, list: ((await S.get('tg_ann')) || []).slice(0, 20) };
  },
  async 'y9.chat'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const key = await roomKey(S, w, b.room);
    if (key) await readMark(S, w, key);
    return key ? chatView(S, w, key) : fail('room');
  },
  // 12.12 J5: chat xabarlari uchun Telegram bot bildirishnomasi (yoqish/o'chirish)
  async 'y9.ntf'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    if (b.on != null) await S.set('y9nf_' + w.tg, b.on ? 1 : 0);
    return { ok: 1, on: (await S.get('y9nf_' + w.tg)) !== 0 };
  },
  async 'y9.rooms'(S, b) {
    const w = await me(S, b);
    return w ? chatRooms(S, w, b.seen) : { err: 'auth' };
  },
  async 'y9.pin'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    const key = await roomKey(S, w, b.room);
    if (!key) return fail('room');
    const id = String(b.id || ''),
      has = ((await S.get(key)) || []).some(m => m.id === id);
    if (has && !(await modPay(S, w, key, 'Xabarni qadash'))) return { ...fail('coins'), need: MOD_COIN };
    await S.set('pin_' + key, has ? id : null); // bo'sh yoki noma'lum id — pin olib tashlanadi
    await poke(S, key);
    return chatView(S, w, key);
  },
  // 12.12 (Sultan, J17): o'z xabarini o'chirish (admin/ustoz — istalganini); Premium va shaxsiy chatda bepul, qolganlarga 1 coin
  async 'y9.del'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    const key = await roomKey(S, w, b.room),
      id = String(b.id || '');
    if (!key) return fail('room');
    const m = ((await S.get(key)) || []).find(x => x.id === id);
    if (!m) return fail('item');
    if (m.u !== w.uid && !w.staff) return fail('own');
    if (!(await modPay(S, w, key, "Xabarni o'chirish"))) return { ...fail('coins'), need: MOD_COIN };
    await kvUpdate(S, key, [], L => (L.some(x => x.id === id) ? L.filter(x => x.id !== id) : undefined));
    if ((await S.get('pin_' + key)) === id) await S.set('pin_' + key, null);
    await poke(S, key);
    return chatView(S, w, key);
  },
  async 'y9.react'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    const key = await roomKey(S, w, b.room),
      e = String(b.e || '');
    if (!key || !RX.includes(e)) return fail('room');
    if (!(await rl(S, 'y9rx:' + w.uid, 60, 3600))) return fail('slow');
    await kvUpdate(S, key, [], L => {
      const m = L.find(x => x.id === String(b.id));
      if (!m) return undefined;
      const x = m.x || {},
        u = x[e] || [];
      x[e] = u.includes(w.uid) ? u.filter(v => v !== w.uid) : [...u, w.uid].slice(-200);
      if (!x[e].length) delete x[e];
      m.x = x;
      return L;
    });
    await poke(S, key);
    return chatView(S, w, key);
  },
  async 'y9.say'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    if (((await S.get('y9ban')) || {})[w.uid]) return fail('ban');
    const stk = STICKERS.includes(b.stk) ? b.stk : '',
      pic = b.img ? String(b.img) : '',
      voice = b.aud ? String(b.aud) : '',
      duel = /^D[A-Za-z0-9]{4,15}$/.test(String(b.duel || '')) ? String(b.duel) : '';
    const card = cardOf(b.card);
    const media = stk || pic || voice || duel || card,
      t = media ? '' : str(b.t, 300).trim();
    if (!media && t.length < 1) return fail('short');
    const key = await roomKey(S, w, b.room),
      at = key ? mentions((await S.get(key)) || [], t) : { tags: [], uids: [] };
    const bad = chatBad(at.tags.reduce((s, x) => s.split(x).join(' '), t) + cardText(card));
    if (bad) return fail(bad);
    const lk = (await looks(S, [w.pk])).get(w.pk); // 28.11: xabar egasining bezagi (yozilgan paytdagi)
    if (!key) return fail('room');
    // 12.12 (Y7, Sultan «Hamma chatda»): rasm va ovoz hamma xonada (oldin faqat shaxsiy chatda); shikoyat qilingani yashiriladi
    // duel kartasini faqat chaqiruvni o'zi yaratgan odam yuboradi
    if (
      duel &&
      !(await S.db.prepare("SELECT 1 FROM duel WHERE id = ? AND a = ? AND st = 'wait'").bind(duel, w.pk).first())
    )
      return fail('bad');
    // 28.11: suhbat uchun — 10 s da 5 ta, kuniga 300 ta (oldin 1 ta / 30 ta edi)
    if (!(await rl(S, 'y9say:' + w.uid, 5, 10)) || !(await rl(S, 'y9sayd:' + w.uid, 300, 86400))) return fail('slow');
    const rp = String(b.rp || '').slice(0, 16);
    // shortcut: har xonada bitta kalitda oxirgi 100 xabar; chat gavjumlashsa — alohida jadval yoki Durable Object
    let img = '';
    if (pic) {
      img = await chatImg(S, w, pic);
      if (!img) return fail('bad');
    }
    const aud = voice ? await chatAudio(S, w, voice) : '';
    if (voice && !aud) return fail('bad');
    const yozuvchi = shortName(await haqiqiyIsm(S, w.tg, w.name)).name;
    await kvUpdate(S, key, [], L =>
      [
        ...L,
        {
          id: rnd(8),
          u: w.uid,
          n: yozuvchi,
          ...(w.admin ? { adm: 1 } : {}),
          t,
          ts: now(),
          r: [],
          ...(img ? { img } : {}),
          ...(stk ? { stk } : {}),
          ...(aud ? { aud } : {}),
          ...(duel ? { duel } : {}),
          ...(card ? { card } : {}),
          ...(lk ? { lk } : {}),
          ...(L.some(m => m.id === rp) ? { rp } : {}),
        },
      ].slice(-100),
    );
    await poke(S, key);
    // 12.12 (Y10): guruh/fan/jamoa chatidagi yangi xabarlar — soatlik jamlangan bot xabari uchun belgilanadi
    if (/^y9chat_[gft]_/.test(key)) await kvUpdate(S, 'y9dg', {}, M => (M[key] ? undefined : { ...M, [key]: 1 }));
    // egasi 28.11: bot xabari faqat shaxsiy xabar va @eslatma uchun (10 daq 1 ta, 23–08 jim)
    if (key.startsWith('y9dm_'))
      await dmContact(
        S,
        String(w.pk),
        key
          .slice(5)
          .split('_')
          .find(p => p !== String(w.pk)),
      );
    if (key.startsWith('y9dm_'))
      await notify(
        S,
        w,
        await tgOf(
          S,
          key
            .slice(5)
            .split('_')
            .find(p => p !== String(w.pk)),
        ),
        key,
        brief({ t, img, stk, aud, duel }),
      );
    else
      for (const u of at.uids.filter(u => u !== w.uid && /^\d+$/.test(u)).slice(0, 3))
        await notify(S, w, Number(u), key, t);
    return chatView(S, w, key);
  },
  async 'y9.report'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    const key = await roomKey(S, w, b.room);
    if (!key) return fail('room');
    if (!(await rl(S, 'y9rep:' + w.uid, 10, 86400))) return fail('slow');
    await kvUpdate(S, key, [], L => {
      const m = L.find(x => x.id === String(b.id));
      if (!m || m.u === w.uid || m.r.includes(w.uid)) return undefined;
      m.r.push(w.uid);
      return L;
    });
    return chatView(S, w, key);
  },
};

// 26.11 (egasi 3-poll): do'kon, mavsum, yopiq kazus va chat moderatsiyasi — faqat admin.doyse.uz (admin gateway, Access + SAYT_ADMINS).
// Mini App'da admin tugmalari yo'q; amallar ADMIN xaritasida (index.mjs), ro'yxati docs/ADMIN-INVENTAR.md → packages/api admin-registry.
async function admOp(S, op, b) {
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
    if (back?.pk) await giveCoins(S, back.pk, back.p);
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
  return { ok: 1 };
}
const lines = v =>
  (Array.isArray(v) ? v : String(v || '').split(/\r?\n|\|/)).map(x => String(x).trim()).filter(Boolean);
export const ADMIN_Y9 = {
  async 'shop.view'(S) {
    const shop = (await S.get('y9shop')) || { items: [], orders: [] },
      season = await S.get('y9season');
    return {
      ok: 1,
      items: shop.items,
      orders: shop.orders.slice(0, 100),
      season: season
        ? {
            name: season.name,
            until: season.until,
            n: Object.keys(season.rows).length,
            top: await raceTop(S, season, 20),
          }
        : null,
      kazus: ((await S.get('y8kzbank')) || []).length,
      chat: ((await S.get('y9chat')) || []).slice(-50).map(m => ({ id: m.id, n: m.n, t: m.t, r: m.r.length })),
    };
  },
  'shop.item': (S, b) =>
    admOp(S, 'item', { n: b.n, d: b.d, p: Number(b.p), q: Number(b.q), grand: Number(b.grand) === 1 }),
  'shop.del': (S, b) => admOp(S, 'del', { id: b.id }),
  'shop.order': (S, b) => admOp(S, Number(b.ok) === 1 ? 'ok' : 'no', { id: b.id }),
  'season.open': (S, b) => admOp(S, 'season', { n: b.n, days: Number(b.days) }),
  'kazus.add': (S, b) => admOp(S, 'kazus', { q: b.q, o: lines(b.o), c: Number(b.c) }),
  async 'coin.log'(S, b) {
    const L = (await S.get('cjl')) || [];
    return { ok: 1, list: L.slice(0, 300), ban: Object.keys((await S.get('cban')) || {}) };
  },
  async 'coin.ban'(S, b) {
    const pk = String(b.pk || '');
    if (!pk) return { err: 'bad' };
    await kvUpdate(S, 'cban', {}, B => {
      if (Number(b.off) === 1) delete B[pk];
      else B[pk] = 1;
      return B;
    });
    return { ok: 1 };
  },
  async 'chat.del'(S, b) {
    const m = ((await S.get('y9chat')) || []).find(x => x.id === String(b.id));
    if (!m) return fail('bad');
    if (Number(b.ban) === 1) await kvUpdate(S, 'y9ban', {}, v => ({ ...v, [m.u]: 1 }));
    await kvUpdate(S, 'y9chat', [], L => L.filter(x => (Number(b.ban) === 1 ? x.u !== m.u : x.id !== m.id)));
    return { ok: 1 };
  },
};
