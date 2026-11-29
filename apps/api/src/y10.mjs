// 26.11 (egasi: «yoz»): haftalik vazifalar, Mavsum yo'li, OTM jamoaviy maqsadi, kunlik kazus posti.
// Mukofot faqat coin (kosmetika/joker) — yutuq balli va real sovg'a bermaydi, shuning uchun mashq coinsi qoidasiga zid emas.
// Mavsum yo'li (28.11, egasi 18-poll): 30 pog'ona; bepul qator hammaga, ikkinchi qator — Sertifikat Pass (29 900 so'm, har mavsumga alohida).
// kv: y10q_<hafta>_<uid> {id:1}; y10p_<mavsum until>_<uid> {f, p}; y10g_<hafta>_<uid>; y10kz_<kun> post belgisi.
import { whoAuth } from './premium.mjs';
import { weekList } from './mini6.mjs';
import { earnCoins, ownGive } from './v33.mjs';
import { uidOf, raceTop } from './y9.mjs';
import { ligaRows, OTM } from './y8.mjs';
import { weekStart, DAY, tkHour, msgOf, botName } from './engage.mjs';
import { enqueue } from './outbox.mjs';
import { paymeSiteOrder } from './premium.mjs';
import { rl } from './sayt4.mjs';
import { now, dayTK, kvUpdate, rnd } from './util.mjs';

const fail = e => ({ err: e, e });
export const QUESTS = [
  { id: 'ans', t: '100 ta savolga javob bering', need: 100, coin: 50 },
  { id: 'day', t: '4 kun faol bo‘ling', need: 4, coin: 50 },
  { id: 'kz', t: '3 ta kunlik kazusni to‘g‘ri yeching', need: 3, coin: 80 },
];
// pog'ona — mavsumda topilgan 30 coin (kunlik chegara bilan ~30 kunda to'liq yo'l)
export const PASS = { step: 30, max: 30, free: 3, prem: 7, price: 29900 };
const PASS_BEZAK = { 10: 'fr_bronza', 20: 'fr_kumush', 30: 'fr_oltin' }; // pullik qatorda shu pog'onalarda bezak
export const GOAL = { xp: 5000, coin: 100 }; // OTM haftalik jamoaviy maqsadi
export const passLevel = yb => Math.min(PASS.max, Math.floor((yb || 0) / PASS.step));

async function me(S, b) {
  const w = await whoAuth(S, b);
  return w && !String(w.pk).startsWith('ko_') ? { ...w, uid: await uidOf(S, w) } : null;
}
async function weekStats(S, w) {
  const from = String(weekStart()),
    { results } = await S.db
      .prepare('SELECT day, SUM(n) n FROM act WHERE pk = ? AND day >= ? GROUP BY day')
      .bind(w.pk, from)
      .all();
  let kz = 0;
  for (let i = 0; i < 7; i++) {
    const d = dayTK(now() - i * DAY);
    if (d < from) break;
    if ((await S.get('y8kz_' + d + '_' + w.uid))?.good) kz++;
  }
  return { ans: results.reduce((a, r) => a + r.n, 0), day: results.filter(r => r.n > 0).length, kz };
}
async function view(S, w) {
  const wk = weekStart(),
    st = await weekStats(S, w),
    got = (await S.get('y10q_' + wk + '_' + w.uid)) || {},
    season = await S.get('y9season'),
    open = season && now() <= season.until,
    yb = open ? (await raceTop(S, season, 10000, w.uid)).find(x => x.uid === w.uid)?.yb || 0 : 0,
    claimed = open ? (await S.get('y10p_' + season.until + '_' + w.uid)) || { f: 0, p: 0 } : { f: 0, p: 0 },
    owned = open ? !!(await S.get('y10own_' + season.until + '_' + w.uid)) : false,
    uni = (await S.get('y8uni')) || {},
    u = uni[w.pk] || '';
  let goal = null;
  if (u) {
    const list = await weekList(S, '', ''),
      row = ligaRows(list, uni).find(r => r.u === u);
    goal = {
      name: OTM[u],
      xp: row?.xp || 0,
      need: GOAL.xp,
      coin: GOAL.coin,
      mine: (list.find(x => x.pk === w.pk)?.p || 0) > 0 ? 1 : 0,
      got: (await S.get('y10g_' + wk + '_' + w.uid)) ? 1 : 0,
    };
  }
  return {
    ok: 1,
    quests: QUESTS.map(q => ({ ...q, have: Math.min(q.need, st[q.id]), got: got[q.id] ? 1 : 0 })),
    pass: open ? { name: season.name, yb, level: passLevel(yb), ...PASS, claimed, premium: owned ? 1 : 0 } : null,
    goal,
  };
}
// belgi avval atomar qo'yiladi, keyin coin — ikki parallel bosish ikki marta bermaydi
async function once(S, key, field, val) {
  let first = false;
  await kvUpdate(S, key, {}, v => {
    first = (v[field] || 0) < val;
    return first ? { ...v, [field]: val } : undefined;
  });
  S.cache.delete(key);
  return first;
}

export const PUBLIC_Y10 = {
  // Sertifikat Pass sotib olish (Payme); a'zolik premium.orderPaid → passPaid da yoziladi
  async 'y10.buy'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const season = await S.get('y9season');
    if (!season || now() > season.until) return fail('season');
    if (await S.get('y10own_' + season.until + '_' + w.uid)) return fail('done');
    if (!(await rl(S, 'y10buy:' + w.uid, 3, 60))) return fail('slow');
    return paymeSiteOrder(S, {
      id: 'S' + rnd(9), // 'P' va 'A' — shu kassadagi boshqa mahsulotlarniki (premium.PAY_TARGETS)
      pk: w.pk,
      gr: 'pass',
      name: String(w.name || 'Foydalanuvchi').slice(0, 80),
      amount: PASS.price,
      note: 'pass:' + season.until + ':' + w.uid,
    });
  },
  async 'y10.home'(S, b) {
    const w = await me(S, b);
    return w ? view(S, w) : { err: 'auth' };
  },
  async 'y10.claim'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const v = await view(S, w),
      id = String(b.id || ''),
      wk = weekStart();
    let coin = 0;
    const q = v.quests.find(x => x.id === id);
    if (q) {
      if (q.have < q.need) return fail('notyet');
      if (await once(S, 'y10q_' + wk + '_' + w.uid, id, 1)) coin = q.coin;
    } else if (id === 'free' || id === 'prem') {
      if (!v.pass) return fail('season');
      if (id === 'prem' && !v.pass.premium) return fail('pro');
      const f = id === 'free' ? 'f' : 'p',
        season = await S.get('y9season'),
        have = v.pass.claimed[f] || 0,
        lv = v.pass.level;
      if (lv <= have) return fail('notyet');
      if (await once(S, 'y10p_' + season.until + '_' + w.uid, f, lv)) {
        coin = (lv - have) * (f === 'f' ? PASS.free : PASS.prem);
        if (f === 'p')
          for (const [at, item] of Object.entries(PASS_BEZAK))
            if (have < Number(at) && lv >= Number(at)) await ownGive(S, w.pk, item);
      }
    } else if (id === 'goal') {
      const g = v.goal;
      if (!g || g.xp < g.need || !g.mine) return fail('notyet');
      if (await once(S, 'y10g_' + wk + '_' + w.uid, 'g', 1)) coin = g.coin;
    } else return fail('bad');
    if (!coin) return fail('done');
    const got = await earnCoins(S, w.pk, coin, 'Vazifa mukofoti');
    return { ...(await view(S, w)), got };
  },
};

// 09:00 (Toshkent) da kunlik kazus e'loni. KZ_CHAT berilmagan bo'lsa — o'chiq (egasi yoqadi). Kanalga web_app tugma bo'lmaydi — startapp havola.
export async function kzPost(S, t = now()) {
  const chat = S.env?.KZ_CHAT;
  if (!chat || tkHour(t) !== 9 || !S.env.OUTBOX) return 0;
  if (!(await once(S, 'y10kz_' + dayTK(t), 's', 1))) return 0;
  const url = 'https://t.me/' + botName(S.env) + '?startapp=hub_kz';
  await enqueue(S, [
    msgOf(chat, '⚖️ <b>Bugungi kazus</b>\nBitta vaziyat, 60 soniya. Yechib ko‘ring.', {
      inline_keyboard: [[{ text: 'Kazusni yechish', url }]],
    }),
  ]);
  return 1;
}
