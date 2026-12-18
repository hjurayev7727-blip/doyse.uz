// v10, 4-bosqich: freemium. Talaba to'laydi; premium = yakka mashq (barcha bosqichlar + xatolar jildi) + tahlil.
// Bepul: faqat jonli seminar (+ dalillar, liga, «Natijam»). Yakka mashq to'liq pullik (2026-09-29 qarori).
// Guruh «bepul» deb belgilansa (cfg.free === true; standart — pullik) guruhning hamma talabasi premium.
// To'lov: sayt — Click / Payme / qo'lda (o'qituvchi tasdiqlaydi); Telegram Mini App — faqat Telegram Stars (Telegram qoidasi).
// Muhit: PAYME_MERCHANT_ID, CLICK_SERVICE_ID, CLICK_MERCHANT_ID (vars); PAYME_KEY, CLICK_SECRET (secrets); PAYME_TEST=1 — sinov kassasi.
import { now, rnd, str, rateOk, miniUrl, safeEq, sha } from './util.mjs';
import { Q, isGroup, isMission, localize, langOf, GROUPS } from './game.mjs';
import { groupCfg, pinCheck } from './group.mjs';
import { stokGet } from './stok.mjs';
import { ev } from './ph.mjs'; // 14.10: PostHog (serverdan)
import { md5 } from './md5.mjs';
import { akPaid, isAkOrder } from './akkurs.mjs';
import { kbPaid, isKbOrder, kbbPaid, isKbbOrder } from './kitobsot.mjs';
import { isXizmatOrder, xizmatPaid, XIZMAT } from './tolov400.mjs';
import { isVipOrder, vipPaid, ulush } from './ustpul.mjs';
import { VIP } from './ulush.mjs';
import { apSyncPk } from './apsync.mjs'; // 16.11 ko'prik: Doyse Premium/VIP/sinov → A+   // 16.11 Mini App v6: VIP tarifi PLAN_DEF da ham (ulush.mjs — sof, halqasiz)
import { tgApi, enqueue } from './outbox.mjs';
import { simKey } from './names.mjs';
import { adminRows } from './auth.mjs';
import { webWho } from './sayt.mjs'; // 13.12: pay.bot — sayt sessiyasi (token) ham
import { memCache, pkOfName, memOf, memLoad, grOfPk, legacyGr, legacyName, grSql, contentGr } from './mem.mjs';

const DAY = 864e5;
// v16 (05.10 poll #3): jamoa chegirmasi (−25%, jamoadan 4 kishi Premium/buyurtma)
// v34 (14.10 poll #5–8): semestr (49 000 / 120 kun) yopildi → yillik 99 000 / 365 kun; Stars — oylik nisbatida
// 16.11 «Bugungi narx» (9-poll): Premium 19 990; was / vip_was — chizilgan «odatiy narx» (0 — ko'rsatilmaydi)
export const PLAN_DEF = {
  price: 19990,
  was: 100000,
  vip_was: 300000,
  days: 30,
  stars: 100,
  trial: 3,
  manual: '',
  click: 1,
  payme: 1,
  stars_on: 1,
  manual_on: 1,
  // 16.11 (egasi): yillik tarif doimiy turmaydi — faqat aksiyada admin «Yillik tarif yoqilgan» = 1 qiladi
  // 18.12 (Sultan): yillik — ikkinchi tanlov sifatida doim, «6 oy narxida» (6 × 14 900 ≈ 89 900); prodda plan.set bilan
  yr_price: 89900,
  yr_days: 365,
  yr_on: 1,
  // 28.11 (egasi 18-poll): 3 oylik Premium — 49 900 so'm
  q_price: 49900,
  q_days: 90,
  q_on: 1,
  team_pct: 25,
  team_min: 4,
  // 11.11.2026 aksiyasi: ikkala tarifga −49%, 23:59 (Toshkent) da o'zi o'chadi; keyingi aksiya — plan.set orqali
  sale_pct: 49,
  sale_until: Date.parse('2026-11-11T23:59:59+05:00'),
  // 16.11 (Mini App v6, MINI6-REJA): VIP — 49 990 so'm / 30 kun, Payme; Premiumni o'z ichiga oladi (extPrem: ust_<tg>.vip_until / vip_<tg>.until).
  // Narx manbasi — ulush.mjs VIP (web.vip.buy ham shuni oladi); m6.vip.buy shu yerdan o'qiydi
  vip_price: VIP.narx,
  vip_days: VIP.kun,
  // 18.12 (Sultan): VIP ham Premium kabi 1 oy / 3 oy / yillik; 3 oy 119 900 (−20%), yillik — 6 oy narxida
  vip_q_price: 119900,
  vip_q_days: 90,
  vip_y_price: 299900,
  vip_y_days: 365,
};
// VIP muddati bo'yicha narx va kun: k — 'm' | 'q' | 'y'
export const vipNarx = (plan, k) =>
  k === 'q'
    ? { k, amount: plan.vip_q_price, days: plan.vip_q_days || 90 }
    : k === 'y'
      ? { k, amount: plan.vip_y_price, days: plan.vip_y_days || 365 }
      : { k: 'm', amount: plan.vip_price || VIP.narx, days: plan.vip_days || VIP.kun };
export const planOf = async S => ({ ...PLAN_DEF, ...(await S.get('plan', {})) });
// Tariflar: 'm' — oylik, 'q' — 3 oylik, 'y' — yillik. Eski 's' (semestr: bot tugmalari, kv pl_*) — yillikka
export const PLAN_KEYS = ['m', 'q', 'y'];
const PLAN_PRE = { q: 'q', y: 'yr' };
export const planKey = k => (k === 's' ? 'y' : PLAN_KEYS.includes(k) ? k : null);
const planOn = (plan, k) => k === 'm' || !!plan[PLAN_PRE[k] + '_on'];
export const planPick = (plan, k) => {
  const key = planKey(k);
  if (!key || key === 'm' || !planOn(plan, key))
    return { k: 'm', price: plan.price, days: plan.days, stars: plan.stars };
  const price = plan[PLAN_PRE[key] + '_price'];
  return {
    k: key,
    price,
    days: plan[PLAN_PRE[key] + '_days'],
    stars: Math.max(1, Math.round((plan.stars * price) / plan.price)),
  };
};
export const planList = plan => PLAN_KEYS.filter(k => planOn(plan, k)).map(k => planPick(plan, k));
export const teamPrice = (plan, price) => Math.round((price * (100 - plan.team_pct)) / 100);
// Umumiy aksiya narxi (100 so'mga yaxlitlab); aksiya yo'q yoki tugagan bo'lsa — 0
export const salePrice = (plan, full) =>
  plan?.sale_pct > 0 && plan.sale_until > now() ? Math.round((full * (100 - plan.sale_pct)) / 10000) * 100 : 0;
// Talaba tanlagan tarif (bot: 'pc' / 'pcy' tugmalari) — chek kelganda shu tarif bo'yicha buyurtma. kv 'pl_<pk>' = {k, t}
const PICK_MS = 3 * DAY;
export async function planChoice(S, pk, k) {
  k = planKey(k);
  if (k) {
    await S.set('pl_' + pk, { k, t: now() });
    return k;
  }
  const c = await S.get('pl_' + pk);
  return c && planKey(c.k) && now() - c.t < PICK_MS ? planKey(c.k) : 'm';
}

// ---------- kim? (PIN yoki Telegram tokeni bilan) ----------
export async function whoAuth(S, b) {
  if (b.stok) {
    const s = await stokGet(S, b.stok);
    return s
      ? { pk: s.pk, gr: s.gr, name: s.name, tg: s.tg, fan: s.fan || '', sgr: s.sgr || '', team: s.team || '' }
      : null;
  } // v31: fan, seminar guruhi (sgr), jamoa
  const r = await pinCheck(S, String(b.gr || ''), b.name, b.pin);
  return r.ok && r.exists && !r.nopin ? { pk: r.key, gr: String(b.gr), name: String(b.name || '').trim() } : null;
}

// v21 (poll #10–11): to'langan obuna tugagach 3 kun imtiyoz; muddatidan oldin uzaytirsa +3 kun
export const GRACE_DAYS = 3,
  EARLY_BONUS = 3,
  PAID_SRC = ['manual', 'click', 'payme', 'stars'],
  BONUS_SRC = ['shop', 'ref', 'contest', 'chn'];
// 12.11 28-poll: bitta Premium qoidasi — akkauntga bog'langan huquqlar ham Premium: VIP (ust_<tg>.vip_until) va A+ obunasi (apr_<tg>).
// own — faqat Doyse o'zi sotgani (A+ ga «doyse_premium» sifatida shu yuboriladi; A+ obunasi qaytib kelib aylana bo'lmasin)
export async function extPrem(S, tg, own = false) {
  if (!tg) return 0;
  const u = await S.get('ust_' + tg);
  if (Number(u?.vip_until) > now()) return Number(u.vip_until);
  const v = await S.get('vip_' + tg);
  if (Number(v?.until) > now()) return Number(v.until); // ustoz bo'lmagan akkaunt VIP si (ulush.mjs vipOch)
  if (own) return 0;
  const a = await S.get('apr_' + tg);
  if (Number(a?.until) > now()) return Number(a.until);
  return aplusOwn(S, tg);
}
// 18.12 (Sultan, 15 karta): Premium — BITTA yo'nalish: 's' (Milliy sertifikat) yoki 'f' (Fanlar); VIP — ikkalasi, cheklovsiz.
// kv yo_<pk> = { y, t } — to'langan Premium buyurtmasi (pay.note 'yo:s' | 'yo:f') o'tganda yoziladi; oyda bir marta almashtiriladi (sub.yo).
// Yozuv yo'q — eski obuna: muddat tugaguncha ikkalasi ochiq (14-karta). Sinov — 3 kun VIP (15-karta).
export const YO = ['s', 'f'],
  YO_ALMASH_MS = 30 * DAY;
export const yoOchiq = (p, y) => !!p?.on && (!!p.vip || !p.yo || p.yo === y);
// yo'nalish + VIP: bitta yo'nalishli Premium egasi VIP ham olgan bo'lsa — ikkalasi ochiq
const yoOf = async (S, pk) => {
  const v = pk ? await S.get('yo_' + pk) : null;
  if (Number(v?.yil) > now() || !YO.includes(v?.y)) return { yo: '' }; // 18.12 (Sultan, 8-karta): Premium yillik — ikkala yo'nalish ochiq
  const tg = (await S.db.prepare('SELECT tg FROM mem WHERE pk = ?').bind(pk).first())?.tg;
  return (await vipOf(S, tg)) ? { yo: '', vip: 1 } : { yo: v.y };
};
// VIP (ustoz VIP si yoki akkaunt VIP si) — A+ obunasi emas
export async function vipOf(S, tg) {
  if (!tg) return 0;
  const u = await S.get('ust_' + tg);
  if (Number(u?.vip_until) > now()) return 1;
  const v = await S.get('vip_' + tg);
  return Number(v?.until) > now() ? 1 : 0;
}
// 26.11 (DOY-0027, 3-bosqich «bitta Premium»): A+ jadvallari shu D1 bazada — A+ ning O'Z obunasi (aplus_own_premium qoidasi:
// source <> 'doyse' faol obuna yoki grants_premium guruh a'zoligi) to'g'ridan-to'g'ri o'qiladi. apr_ keshi faqat saytga kirganda yozilardi —
// A+ dagi 32 faol obunadan 3 tasi Doyse da ko'rinardi. Jadvallar yo'q baza (sinov/unit) — 0.
export async function aplusOwn(S, tg) {
  try {
    const r = await S.db
      .prepare(
        `SELECT (SELECT max(s.ends_at) FROM subscriptions s WHERE s.user_id = p.id AND s.source <> 'doyse'
           AND strftime('%Y-%m-%dT%H:%M:%fZ','now') BETWEEN s.starts_at AND s.ends_at) e,
         EXISTS (SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id WHERE gm.user_id = p.id AND g.grants_premium = 1) g
         FROM profiles p WHERE p.telegram_id = ? AND p.blocked_at IS NULL ORDER BY e DESC LIMIT 1`,
      )
      .bind(Number(tg))
      .first();
    const e = Date.parse(r?.e || '') || 0;
    if (e > now()) return e;
    return r?.g ? now() + DAY : 0; // guruh a'zoligi muddatsiz — har so'rovda yangilanadi
  } catch {
    return 0;
  }
}
export async function premiumOf(S, gr, pk, own = false) {
  if (String(pk || '').startsWith('ko_'))
    return String(pk).startsWith('ko_p_')
      ? { on: 1, until: now() + 30 * DAY, ko: 1 }
      : { on: 0, until: 0, trialUsed: 1, ko: 1 }; // v22: «Talaba ko'zi» — tanlangan rejim
  const c = await groupCfg(S, gr);
  if (c.free === true && c.ponly !== true) return { on: 1, free: 1 };
  if (Number(c.freeUntil) > now() && c.ponly !== true) return { on: 1, free: 1, until: Number(c.freeUntil) }; // 06.10: yangi guruhga muddatli bepul Premium (101/102 — 7 kun)
  const r = pk ? await S.db.prepare('SELECT until, trial, src FROM sub WHERE pk = ?').bind(pk).first() : null;
  const until = Number(r?.until || 0),
    trialUsed = r?.trial ? 1 : 0;
  if (until > now())
    return r.src === 'trial'
      ? { on: 1, until, trial: 1, trialUsed, vip: 1, yo: '' } // 18.12 (15-karta): sinov — 3 kun VIP
      : { on: 1, until, trial: 0, trialUsed, ...(await yoOf(S, pk)) };
  if (until && until > now() - GRACE_DAYS * DAY && PAID_SRC.includes(r.src))
    return { on: 1, until, grace: 1, graceUntil: until + GRACE_DAYS * DAY, trialUsed, ...(await yoOf(S, pk)) };
  const tp = pk ? Number(await S.get('tp_' + pk)) || 0 : 0; // v21: chek yuklangach 24 soat vaqtinchalik Premium
  if (tp > now()) return { on: 1, until: tp, temp: 1, trialUsed };
  // 09.10 (ko'p fanli, poll #7): bitta obuna — barcha fanlar. Talabaning boshqa fandagi profilida faol obuna bo'lsa — shu fanda ham ochiq
  // v31 (poll #12): Premium — Telegram akkauntga: shu akkauntning boshqa fan profilidagi faol obuna
  const o = pk
    ? await S.db
        .prepare(
          'SELECT s.pk, s.until, s.src FROM sub s JOIN mem a ON a.pk = s.pk JOIN mem b ON b.tg = a.tg WHERE b.pk = ?1 AND s.pk <> ?1 AND s.until > ?2 ORDER BY s.until DESC LIMIT 1',
        )
        .bind(pk, now())
        .first()
    : null;
  if (o)
    return o.src === 'trial'
      ? { on: 1, until: Number(o.until), trial: 1, trialUsed: 1, via: o.pk, vip: 1, yo: '' }
      : { on: 1, until: Number(o.until), trial: 0, trialUsed: 1, via: o.pk, ...(await yoOf(S, o.pk)) };
  const tg = pk ? (await S.db.prepare('SELECT tg FROM mem WHERE pk = ?').bind(pk).first())?.tg : null;
  const ex = tg ? await extPrem(S, tg, own) : 0;
  if (ex) return { on: 1, until: ex, trialUsed, ext: 1, vip: await vipOf(S, tg), yo: '' };
  return { on: 0, until, trialUsed };
}
// v21 (poll #7): chek yuklangach — tasdiqlanguncha 24 soat Premium (bir marta rad etilgan talabaga boshqa berilmaydi)
export const TEMP_MS = DAY;
// Xavfsizlik (09.11): bir buyurtmaga bir marta — oldin kutilayotgan buyurtmaga chekni qayta yuklab, har 24 soatda yangi Premium olinardi
// Xavfsizlik (11.11): bepul sinov va chek uchun vaqtinchalik Premium — faqat Telegram akkauntga bog'langan profilga.
// PIN bilan istalgan ism ostida yangi profil ochib, har safar yangi sinov/24 soat olinardi.
const tgLinked = (S, pk) =>
  S.db
    .prepare('SELECT 1 FROM tg_user WHERE pk = ?1 UNION ALL SELECT 1 FROM mem WHERE pk = ?1 AND tg IS NOT NULL LIMIT 1')
    .bind(pk)
    .first();
async function tempGrant(S, pk, id) {
  if (
    !id ||
    !(await tgLinked(S, pk)) ||
    (await S.get('tpo_' + id)) ||
    (await S.get('tpx_' + pk)) ||
    (await premiumOf(S, await grOfPk(S, pk), pk)).on
  )
    return 0;
  const until = now() + TEMP_MS;
  await S.set('tpo_' + id, until);
  await S.set('tp_' + pk, until);
  return until;
}

// ---------- jamoa chegirmasi ----------
// Jamoa — guruh ro'yxatidagi (cfg_<gr>.roster, shtab «RO'YXAT») jamoa. Hisobga olinadi: pullik Premium hozir faol
// (to'langan buyurtma muddati tugamagan) YOKI oxirgi 7 kunda buyurtma (kutilmoqda/to'langan). Sovg'a/admin/sinov — hisobga olinmaydi.
// Jamoada shunday a'zolar ≥ team_min (4) bo'lsa — shu jamoaning har yangi buyurtmasi −team_pct% (19 990 → 14 993).
// v31: guruh/ism/jamoa — a'zolikdan (mem); eski yozuvlar uchun pk dan (a:<gr>:<ism>)
export const pkName = legacyName,
  pkGr = legacyGr;
// Seminar guruhi: a'zolikdan; eski profil — pk dan
const sgrOf = async (S, pk) => {
  const m = await memOf(S, pk);
  return m ? m.gr || '' : legacyGr(pk);
};
// Jamoa: talaba tanlagani / ustoz o'tkazgani (mem.team), bo'lmasa — ustoz ro'yxati (cfg.roster)
export const effTeam = (cfg, m) => m.team || (cfg?.roster ? cfg.roster[simKey(m.name)] || '' : '');
export async function teamOfPk(S, pk) {
  const m = await memOf(S, pk);
  if (m) return m.gr ? effTeam(await groupCfg(S, m.gr), m) : '';
  const cfg = await groupCfg(S, legacyGr(pk));
  return cfg.roster ? cfg.roster[simKey(legacyName(pk))] || '' : '';
}
export async function teamPaid(S, gr, team) {
  if (!gr || !team) return [];
  const t = now(),
    [gs, ...gb] = grSql('pk', gr); // v31: a'zolik (mem.team / ro'yxat) + a'zolikka kirmagan eski profillar (ro'yxat bo'yicha)
  const { results } = await S.db
    .prepare(`SELECT DISTINCT pk FROM pay WHERE ${gs} AND amount > 0 AND method NOT IN ('admin', 'gift') AND (
      (status = 'pending' AND ts > ?) OR (status = 'paid' AND (ts > ? OR COALESCE(done, ts) + days * 86400000 > ?)))`)
    .bind(...gb, t - 7 * DAY, t - 7 * DAY, t)
    .all();
  const cfg = await groupCfg(S, gr);
  await memLoad(
    S,
    results.map(r => r.pk),
  );
  return results
    .map(r => r.pk)
    .filter(pk => {
      const m = memCache(S, pk);
      return m
        ? m.gr === gr && effTeam(cfg, m) === team
        : legacyGr(pk) === gr && effTeam(cfg, { name: legacyName(pk) }) === team;
    });
}
export async function teamInfo(S, pk, plan) {
  plan = plan || (await planOf(S));
  if (!pk || !(plan.team_pct > 0)) return null;
  const team = await teamOfPk(S, pk);
  if (!team) return null;
  const list = await teamPaid(S, await sgrOf(S, pk), team),
    n = list.length,
    need = plan.team_min;
  return {
    name: team,
    n,
    need,
    left: Math.max(0, need - n),
    on: n >= need ? 1 : 0,
    me: list.includes(pk) ? 1 : 0,
    pct: plan.team_pct,
  };
}

// v11: shaxsiy taklif (masalan sinov tugagach 24 soat — birinchi oy 9 900 so'm). kv 'of_<pk>' = {price, until, k}
// Taklif faqat oylik tarifga; jamoa chegirmasi ikkala tarifga. Bir nechtasi bo'lsa — eng arzoni.
export const OFFER_PRICE = 9900,
  OFFER_MS = 24 * 3600e3;
// v30 (A+ dan, poll «O'sish»): shaxsiy chegirma — oylik narxdan pct% (100 so'mga yaxlitlab), ms muddatga; arzonroq faol taklif bo'lsa tegilmaydi
export async function offerGive(S, pk, pct, ms, k) {
  if (!pk) return null;
  const plan = await planOf(S),
    price = Math.round((plan.price * (100 - pct)) / 10000) * 100,
    cur = await offerOf(S, pk);
  if (cur && cur.price <= price) return null;
  const o = { price, until: now() + ms, k };
  await S.set('of_' + pk, o);
  return o;
}
export async function offerOf(S, pk) {
  if (!pk) return null;
  const o = await S.get('of_' + pk);
  return o && o.until > now() ? o : null;
}
export async function priceFor(S, plan, pk, k = 'm') {
  const P = planPick(plan, k),
    o = P.k === 'm' ? await offerOf(S, pk) : null;
  let price = P.price,
    until = 0,
    teamOn = 0,
    days = P.days;
  if (o && o.price < price) {
    price = o.price;
    until = o.until;
  }
  const sp = salePrice(plan, P.price);
  let sale = 0;
  if (sp && sp < price) {
    price = sp;
    until = plan.sale_until;
    sale = 1;
  }
  const team = await teamInfo(S, pk, plan).catch(() => null);
  if (team?.on) {
    const tp = teamPrice(plan, P.price);
    if (tp < price) {
      price = tp;
      until = 0;
      teamOn = 1;
      sale = 0;
    }
  }
  // v34 (poll #7): faol semestrdan yillikka — qolgan kunlar puli chegiriladi, yillik bugundan hisoblanadi (grantDays tugashdan qo'shadi)
  const cr = P.k === 'y' ? await semCredit(S, pk) : null;
  if (cr) {
    price = Math.max(1000, price - cr.sum);
    days = Math.max(1, days - cr.days);
  }
  return {
    k: P.k,
    price,
    full: P.price,
    days,
    stars: Math.max(1, Math.round((plan.stars * price) / plan.price)),
    until,
    sale,
    team,
    teamOn,
    credit: cr?.sum || 0,
    creditDays: cr?.days || 0,
  };
}
// Faol semestr obunasi (to'langan, 100–200 kunlik buyurtma, hali tugamagan): qolgan kunlar va ularning puli (100 so'mga pastga)
export const SEM_PRICE = 49000;
export async function semCredit(S, pk) {
  if (!pk) return null;
  const s = await S.db.prepare('SELECT until FROM sub WHERE pk = ?').bind(pk).first(),
    until = Number(s?.until || 0);
  if (until <= now()) return null;
  const p = await S.db
    .prepare(
      "SELECT method, amount, days FROM pay WHERE pk = ? AND status = 'paid' AND days > 0 ORDER BY COALESCE(done, ts) DESC LIMIT 1",
    )
    .bind(pk)
    .first();
  if (!p || p.days < 100 || p.days > 200) return null; // oxirgi to'lov semestr bo'lsagina (yillikka o'tgan — qayta chegirilmaydi)
  const days = Math.min(p.days, Math.floor((until - now()) / DAY)),
    paid = p.method === 'stars' ? SEM_PRICE : Number(p.amount) || SEM_PRICE;
  const sum = Math.floor((paid * days) / p.days / 100) * 100;
  return days > 0 && sum > 0 ? { days, sum } : null;
}
export const fmtSum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
// 16.11 «Bugungi narx»: bot xabaridagi narx (Telegram HTML). was > narx bo'lsa — chizilgan odatiy narx + «bugun 23:59 gacha»; aks holda faqat narx
const WAS_TX = {
  uz: ['odatiy narx', 'bugungi narx, 23:59 gacha', 'so‘m'],
  ru: ['обычная цена', 'цена на сегодня, до 23:59', 'сум'],
  en: ['regular price', 'today’s price, until 23:59', 'UZS'],
};
export const priceTag = (L, p, was) => {
  const [o, b, c] = WAS_TX[L] || WAS_TX.uz;
  return Number(was) > p
    ? '<s>' + fmtSum(was) + '</s> <i>' + o + '</i> → <b>' + fmtSum(p) + ' ' + c + '</b> — ' + b
    : '<b>' + fmtSum(p) + ' ' + c + '</b>';
};
// Qo'lda to'lov yo'riqnomasidagi narxni (masalan «19 000») joriy narxga almashtirish
export function manualText(m, plan, price) {
  if (!m || price === plan.price) return m || '';
  const re = new RegExp(String(plan.price).replace(/\B(?=(\d{3})+(?!\d))/g, '[ \\u00a0]?'), 'g');
  return m.replace(re, fmtSum(price));
}
const planLabel = (P, team) =>
  (P.k === 'y' ? ' · Yillik (' + P.days + ' kun)' : ' · Oylik (' + P.days + ' kun)') +
  (team ? ' · 👥 jamoa −' + team + '%' : '');
// Qo'lda to'lov so'rovi (Mini App/sayt «To'lov qildim» yoki bot tugmasi). k: 'm' | 'y' (berilmasa — botda tanlangani)
export async function manualOrder(S, w, note, photo, k) {
  const plan = await planOf(S);
  if (!plan.manual_on || !plan.manual) return { err: 'method' };
  const pend = await S.db
    .prepare("SELECT id FROM pay WHERE pk = ? AND method = 'manual' AND status = 'pending'")
    .bind(w.pk)
    .first();
  if (pend) {
    let temp = 0;
    if (photo) {
      await teachersReceipt(S, pend.id, w, null, photo, true);
      temp = await tempGrant(S, w.pk, pend.id).catch(() => 0);
    }
    return { ok: 1, id: pend.id, pending: 1, dup: 1, temp };
  }
  k = await planChoice(S, w.pk, k);
  // v14: taklif muddati chek kelguncha (24 soat ichida) tugagan bo'lsa ham — talaba ko'rgan taklif narxi qabul qilinadi
  let pr = await priceFor(S, plan, w.pk, k);
  if (pr.k === 'm' && !pr.until && !pr.teamOn) {
    const of = await S.get('of_' + w.pk);
    if (of && of.price < plan.price && of.until > now() - DAY)
      pr = { ...pr, price: of.price, until: of.until, late: 1 };
  }
  const o = {
    id: 'D' + rnd(9),
    pk: w.pk,
    gr: w.gr,
    name: w.name,
    amount: pr.price,
    days: pr.days,
    note: str(note, 200) || null,
    ts: now(),
  };
  await S.db
    .prepare(
      "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, ?, ?, ?, 'manual', ?, ?, 'pending', ?, ?)",
    )
    .bind(o.id, o.pk, o.gr, o.name, o.amount, o.days, o.note, o.ts)
    .run();
  ev(S, w, 'checkout.started', { product: 'premium', plan: pr.k || k || 'm', method: 'card', amount_uzs: o.amount });
  const temp = photo ? await tempGrant(S, w.pk, o.id).catch(() => 0) : 0;
  await teachersReceipt(
    S,
    o.id,
    w,
    o.amount +
      (pr.late ? ' (taklif narxi, muddati yaqinda tugagan)' : pr.until ? ' (taklif narxi)' : '') +
      planLabel(pr, pr.teamOn ? plan.team_pct : 0),
    photo,
    false,
    o.note,
  );
  return { ok: 1, id: o.id, pending: 1, amount: o.amount, days: o.days, k: pr.k, temp };
}
// O'qituvchilarga: chek rasmi (yoki matn) + «Tasdiqlash / Rad etish» tugmalari
// Onlayn buyurtma (Click/Payme/Stars) 24 soat ichida to'lanishi kerak — keyin narx/taklif eskiradi
const ORDER_TTL = 864e5;
export const approveKb = id => ({
  inline_keyboard: [
    [
      { text: '✅ Tasdiqlash', callback_data: 'pa_' + id },
      { text: '❌ Rad etish', callback_data: 'pr_' + id },
    ],
  ],
});
export async function teachersReceipt(S, id, w, amount, photo, more, note) {
  if (photo) {
    const k = 'pf_' + id,
      l = (await S.get(k)) || [];
    if (!l.includes(photo) && l.length < 5) {
      l.push(photo);
      await S.set(k, l);
    }
  } // v22: panelda chek rasmi
  if (!S.env?.OUTBOX) return;
  const results = await adminRows(S); // 10.11: chek va tasdiq tugmasi faqat SAYT_ADMINS ga
  const cap =
    (more ? '📎 Qo‘shimcha chek: ' : '💳 To‘lov so‘rovi: ') +
    w.name +
    ' (' +
    w.gr +
    ')' +
    (amount
      ? ', ' +
        (typeof amount === 'number'
          ? fmtSum(amount) + ' so‘m'
          : String(amount).replace(/^\d+/, x => fmtSum(Number(x)) + ' so‘m'))
      : '') +
    (note && note !== 'bot' && note !== 'chek' ? '\nIzoh: ' + note : '') +
    '\n#' +
    id;
  enqueue(
    S,
    results.map(t =>
      photo
        ? { m: 'sendPhoto', p: { chat_id: t.tg, photo, caption: cap, reply_markup: approveKb(id) } }
        : { m: 'sendMessage', p: { chat_id: t.tg, text: cap, reply_markup: approveKb(id) } },
    ),
  );
}

// Obuna muddati SQL ichida hisoblanadi (o'qi-hisobla-yoz poygasi yo'q). g = { oid, t } — orderPaid batch'i uchun shart:
// faqat shu buyurtma aynan shu chaqiruvda «paid» bo'lgan (done = t) va hali berilmagan (kv pg_<oid> yo'q) bo'lsa yoziladi.
export function grantStmt(S, pk, days, src, g = null) {
  const t = g?.t ?? now();
  // v33: bonus kunlar (do'kon, referal, musobaqa) faol pullik obunaning manbasini almashtirmaydi — 3 kunlik imtiyoz saqlanadi
  const keep = BONUS_SRC.includes(src)
    ? " AND NOT (sub.until > ?2 AND sub.src IN ('" + PAID_SRC.join("','") + "'))"
    : '';
  const guard = g
    ? "EXISTS (SELECT 1 FROM pay WHERE id = ?5 AND status = 'paid' AND done = ?2) AND NOT EXISTS (SELECT 1 FROM kv WHERE k = 'pg_' || ?5)"
    : '1';
  return S.db
    .prepare(`INSERT INTO sub (pk, until, trial, src, ts) SELECT ?1, ?2 + ?3, 0, ?4, ?2 WHERE ${guard}
    ON CONFLICT(pk) DO UPDATE SET until = MAX(sub.until, excluded.ts) + ?3, ts = excluded.ts, src = CASE WHEN 1${keep} THEN excluded.src ELSE sub.src END`)
    .bind(pk, t, days * DAY, src, ...(g ? [g.oid] : []));
}
const subUntil = async (S, pk) =>
  Number((await S.db.prepare('SELECT until FROM sub WHERE pk = ?').bind(pk).first())?.until || 0);
// v14: qaytarish (Payme refund) — manba (src, masalan 'trial') o'zgarmaydi; v21: to'liq qaytarilgan obunaga imtiyoz (grace) berilmaydi
const refundStmt = (S, pk, days, extra = '', ...bind) =>
  S.db
    .prepare(`UPDATE sub SET until = MAX(0, until + ?2), ts = ?3,
  src = CASE WHEN MAX(0, until + ?2) <= ?3 AND src <> 'trial' THEN 'refund' ELSE src END WHERE pk = ?1${extra}`)
    .bind(pk, days * DAY, now(), ...bind);
export async function grantDays(S, pk, days, src) {
  await (days < 0 ? refundStmt(S, pk, days) : grantStmt(S, pk, days, src)).run();
  apSyncPk(S, pk, days < 0);
  return subUntil(S, pk);
}

// Buyurtma bajarildi (har qanday usul): obuna uzaytiriladi, talabaga (Telegram bo'lsa) xabar
// 26.11 (egasi): coin paketlari — id «T…», gr 'coin', note 'coin:<soni>'; to'langach coin bir marta qo'shiladi
// 28.11 (egasi 20-poll): kirish paketi + bonusli paketlar — [coin (bonus bilan), so'm, bonus %]
export const COIN_PACKS = {
  300: [30, 4900], // 28.11 (egasi): narxlar ÷10 — paketlardagi coin ham ÷10 (so'm o'zgarmaydi)
  '1k': [100, 14900], // 29.11 (egasi poll): har katta paketda bitta coin arzonroq (163 → 149 → 127 → 111 so‘m)
  '5k': [550, 69900, 10],
  '12k': [1440, 159900, 20],
};
// 12.12 (Sultan, J8): coin paketlari Telegram Stars bilan (Mini App ichida) — taxminan 1 ⭐ ≈ 200 so'm
export const COIN_STARS = { 300: 25, '1k': 75, '5k': 350, '12k': 800 };
export async function starsCoinOrder(S, o) {
  const env = S.env || {},
    plan = await planOf(S);
  if (!starsOn(plan, env) || !o.stars) return { err: 'method' };
  const id = 'T' + rnd(9);
  await S.db
    .prepare(
      "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, ?, 'coin', ?, 'stars', ?, 0, 'new', ?, ?)",
    )
    .bind(id, o.pk, o.name, o.stars, 'coin:' + o.n, now())
    .run();
  const r = await tgApi(env, 'createInvoiceLink', {
    title: o.n + ' Doyse coin',
    description: 'Doyse coin paketi',
    payload: id,
    currency: 'XTR',
    prices: [{ label: o.n + ' coin', amount: o.stars }],
  });
  if (!r.ok) {
    await orderCancel(S, { id }, 'invoice: ' + (r.description || ''));
    return { err: 'tg' };
  }
  return { ok: 1, id, invoice: r.result };
}
export const FIRST_BONUS = 0.5; // birinchi coin xaridi +50%
export const isCoinOrder = o => o?.gr === 'coin' && /^coin:\d+$/.test(o.note || '');
async function coinPaid(S, o, ext) {
  const r = await S.db
    .prepare(
      "UPDATE pay SET status = 'paid', ext = COALESCE(?, ext), done = ? WHERE id = ? AND status IN ('new', 'pending')",
    )
    .bind(ext || null, now(), o.id)
    .run();
  if (!r.meta?.changes) return { ...((await orderGet(S, o.id)) || o), dup: 1 };
  const { giveCoins } = await import('./v33.mjs'); // statik import aylanma bog'liqlik beradi
  const n = Number(o.note.slice(5)),
    first = !(await S.db
      .prepare("SELECT 1 FROM pay WHERE pk = ? AND gr = 'coin' AND status = 'paid' AND id <> ? LIMIT 1")
      .bind(o.pk, o.id)
      .first());
  await giveCoins(S, o.pk, first ? Math.round(n * (1 + FIRST_BONUS)) : n, 'Coin xaridi'); // 28.11: birinchi xarid bonusi
  // 28.11: taklif qilgan do'stga xariddan 10% coin
  const ref = await S.db
    .prepare('SELECT u.pk FROM ref r JOIN tg_user u ON u.tg = r.by_tg WHERE r.pk = ? LIMIT 1')
    .bind(o.pk)
    .first();
  if (ref?.pk && ref.pk !== o.pk) await giveCoins(S, ref.pk, Math.floor(n * 0.1));
  return { ...o, status: 'paid' };
}
// 28.11: Sertifikat Pass — to'langach shu mavsum uchun pullik qator ochiladi
async function passPaid(S, o, ext) {
  const [, until, uid] = String(o.note).split(':'),
    r = await S.db
      .prepare(
        "UPDATE pay SET status = 'paid', ext = COALESCE(?, ext), done = ? WHERE id = ? AND status IN ('new', 'pending')",
      )
      .bind(ext || null, now(), o.id)
      .run();
  // takroriy chaqiruvda ham belgi yoziladi (zararsiz) — orada uzilgan bo'lsa tiklanadi
  await S.set('y10own_' + until + '_' + uid, now());
  return r.meta?.changes ? { ...o, status: 'paid' } : { ...((await orderGet(S, o.id)) || o), dup: 1 };
}
export async function orderPaid(S, o, ext) {
  if (o.status === 'paid') return o;
  if (isCoinOrder(o)) return coinPaid(S, o, ext); // 26.11: coin paketi
  if (o.gr === 'pass' && /^pass:/.test(o.note || '')) return passPaid(S, o, ext);
  if (isXizmatOrder(o)) return xizmatPaid(S, o, ext); // 16.12: doyse.uz/400
  if (isKbOrder(o)) return kbPaid(S, o, ext); // 12.12: elektron kitob
  if (isKbbOrder(o)) return kbbPaid(S, o, ext); // 12.12: bosma kitob (Payme)
  if (isAkOrder(o)) return akPaid(S, o, ext); // 10.11: Akademiya kursi — Premium kunlari emas; kurs avval ochiladi, keyin buyurtma yopiladi
  if (isVipOrder(o)) {
    const v = await vipPaid(S, o, ext);
    if (!v.dup) apSyncPk(S, o.pk, false, o.id);
    return v;
  } // 5-bosqich: VIP ustoz
  const cur = o.days > 0 ? await S.db.prepare('SELECT until, src FROM sub WHERE pk = ?').bind(o.pk).first() : null;
  const early =
    cur && cur.until > now() && cur.src !== 'trial' && o.amount > 0 && o.method !== 'admin' && o.method !== 'stripe'
      ? EARLY_BONUS
      : 0; // 12.12: Stripe avtoyangilanishi — bonus kunsiz // v21: muddatidan oldin uzaytirdi
  // atomar (16.11 audit): holat «paid» + obuna + pg_<id> belgisi — bitta db.batch (bitta tranzaksiya). Oradagi xatoda hech biri yozilmaydi,
  // Payme/Click qayta so'raydi. Faqat bitta chaqiruv o'tadi (ikki marta ✅, ✅ + ❌ bir vaqtda, Click qayta so'rovi).
  const t = now();
  const [r] = await S.db.batch([
    S.db
      .prepare(
        "UPDATE pay SET status = 'paid', ext = COALESCE(?, ext), done = ? WHERE id = ? AND status IN ('new', 'pending')",
      )
      .bind(ext || null, t, o.id),
    grantStmt(S, o.pk, o.days + early, o.method, { oid: o.id, t }),
    S.db
      .prepare(
        "INSERT OR IGNORE INTO kv (k, v) SELECT 'pg_' || ?1, ?2 WHERE EXISTS (SELECT 1 FROM pay WHERE id = ?1 AND status = 'paid' AND done = ?3)",
      )
      .bind(o.id, String(t), t),
  ]);
  if (!r.meta?.changes) {
    const c = await orderGet(S, o.id);
    return { ...(c || o), dup: 1 };
  }
  apSyncPk(S, o.pk, false, o.id);
  const yo = /^yo:([sf])$/.exec(o.note || '')?.[1],
    yil = Number(o.days) >= 365;
  await S.del('tp_' + o.pk).catch(() => {}); // v21: vaqtinchalik Premium — to'lov tasdiqlandi
  const until = await subUntil(S, o.pk);
  // 18.12: Premium yo'nalishi (to'lov bilan tanlangan); yillik — obuna tugaguncha ikkalasi ochiq (yil = tugash vaqti)
  if (yo || yil) {
    const c = (await S.get('yo_' + o.pk)) || {};
    await S.set('yo_' + o.pk, yil ? { ...c, y: c.y || '', t: c.t || now(), yil: until } : { ...c, y: yo, t: now() });
  }
  await S.del('of_' + o.pk).catch(() => {});
  const u = await S.db
    .prepare('SELECT tg, lang FROM tgu WHERE pk = ? AND blocked = 0')
    .bind(o.pk)
    .first()
    .catch(() => null);
  await ulush(S, o, u?.tg).catch(e => console.error('ulush', e?.stack || e)); // 5-bosqich: ustoz ulushi 20%
  if (o.method !== 'admin')
    ev(
      S,
      { tg: u?.tg, pk: o.pk },
      'payment.succeeded',
      {
        product: 'premium',
        plan: o.days + 'd',
        method: o.method === 'manual' ? 'card' : o.method,
        ...(o.method === 'stars' ? { amount_stars: o.amount } : { amount_uzs: o.amount }),
        is_renewal: cur?.src && cur.src !== 'trial' ? 1 : 0,
        $set: { plan_status: 'premium' },
      },
      'pay:' + o.id,
    ); // takror (Payme/Click qayta so'rovi) — bitta hodisa
  const msg = { uz: '✅ Premium faollashdi: ', ru: '✅ Премиум активирован до ', en: '✅ Premium is active until ' };
  const d = new Date(until + 5 * 3600e3).toISOString().slice(0, 10);
  if (u && S.env?.OUTBOX)
    enqueue(S, [
      {
        m: 'sendMessage',
        p: {
          chat_id: u.tg,
          text: (msg[u.lang] || msg.uz) + d + (u.lang === 'uz' ? ' gacha' : ''),
          // 13.12 (Sultan poll): to'lovdan keyin «Ochish» tugmasi
          reply_markup: { inline_keyboard: [[{ text: 'Doyse’ni ochish', web_app: { url: miniUrl(S.env) } }]] },
        },
      },
    ]);
  // v30: do'st taklifi — taklif qilinган do'st birinchi marta to'lasa, taklif qilganga 7 kun −30% (bir marta, kv rf30_<pk>)
  try {
    const r = await S.db.prepare('SELECT by_tg FROM ref WHERE pk = ?').bind(o.pk).first();
    if (r && !(await S.get('rf30_' + o.pk))) {
      await S.set('rf30_' + o.pk, now());
      const inv = await S.db
        .prepare("SELECT tg, pk, lang, name, gr FROM tg_user WHERE tg = ? AND st = 'ok'")
        .bind(r.by_tg)
        .first();
      if (inv?.pk && !(await premiumOf(S, inv.gr, inv.pk)).on) {
        const of = await offerGive(S, inv.pk, 30, 7 * 864e5, 'ref30');
        if (of)
          enqueue(S, [
            {
              m: 'sendMessage',
              p: {
                chat_id: inv.tg,
                parse_mode: 'HTML',
                text:
                  '🎉 <b>Do‘stingiz Premium oldi!</b>\nRahmat — sizga ham <b>−30%</b>: Premium ' +
                  fmtSum(of.price) +
                  ' so‘m (7 kun amal qiladi).',
              },
            },
          ]);
      }
    }
  } catch (e) {
    console.error('ref30', e?.stack || e);
  }
  return { ...o, status: 'paid', until };
}
// ---------- jamoa chegirmasi: matnlar va jamoadoshlarga taklif ----------
const TTX = {
  uz: {
    line: '👥 Jamoa «{t}»: {n}/{need} — yana {r} kishi to‘lasa, jamoaga −{pct}%.',
    lineOn: '👥 <b>Jamoa chegirmasi −{pct}%</b> («{t}»: {n} kishi Premium’da): {f} → <b>{p}</b> so‘m.',
  },
  ru: {
    line: '👥 Команда «{t}»: {n}/{need} — ещё {r}, и команде −{pct}%.',
    lineOn: '👥 <b>Командная скидка −{pct}%</b> («{t}»: {n} с Premium): {f} → <b>{p}</b> сум.',
  },
  en: {
    line: '👥 Team «{t}»: {n}/{need} — {r} more and your team gets −{pct}%.',
    lineOn: '👥 <b>Team discount −{pct}%</b> («{t}»: {n} with Premium): {f} → <b>{p}</b> UZS.',
  },
};
const escT = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
export const ttx = (L, k, v = {}) =>
  ((TTX[L] || TTX.uz)[k] ?? TTX.uz[k]).replace(/\{(\w+)\}/g, (_, x) => (v[x] === undefined ? '' : escT(v[x])));
// v34 (15.10 poll): jamoadoshlarga avtomatik «chegirma ochildi / yana N kishi» xabari olib tashlandi; chegirma to'lov oynasida ko'rinadi
export async function orderGet(S, id) {
  return S.db
    .prepare('SELECT * FROM pay WHERE id = ?')
    .bind(String(id || ''))
    .first();
}
export async function orderCancel(S, o, note) {
  const r = await S.db
    .prepare("UPDATE pay SET status = 'cancel', note = ?, done = ? WHERE id = ? AND status IN ('new', 'pending')")
    .bind(str(note, 200), now(), o.id)
    .run();
  if (r.meta?.changes && o.method === 'manual' && o.status === 'pending' && (await S.get('tp_' + o.pk))) {
    await S.del('tp_' + o.pk);
    await S.set('tpx_' + o.pk, now());
  } // v21: chek rad etildi — vaqtinchalik Premium o'chadi
  return !!r.meta?.changes;
}

async function teachersNotify(S, text, kb) {
  if (!S.env?.OUTBOX) return;
  const { results } = await S.db.prepare("SELECT tg FROM tg_user WHERE r = 't' AND blocked = 0").all();
  enqueue(
    S,
    results.map(t => ({ m: 'sendMessage', p: { chat_id: t.tg, text, ...(kb ? { reply_markup: kb } : {}) } })),
  );
}

// 09.10: Payme — asosiy to'lov usuli (sayt, Mini App va bot). Ko'rinadi: rejada yoqilgan + kassa ID + PAYME_LIVE=1 (kassa faol).
// 12.11 28-poll: saytda Payme — VIP va kurs buyurtmasi ham (pay qatori method 'payme', status 'new'; to'lov tasdig'i orderPaid → vipPaid/akPaid)
export async function paymeSiteOrder(S, o, back) {
  const plan = await planOf(S),
    env = S.env || {};
  if (!paymeOn(plan, env)) return { err: 'method' };
  await S.db
    .prepare(
      "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, ?, ?, ?, 'payme', ?, 0, 'new', ?, ?)",
    )
    .bind(o.id, o.pk, o.gr, o.name, o.amount, o.note, now())
    .run();
  return { ok: 1, id: o.id, url: payUrls(env, o, plan, back).payme, amount: o.amount };
}
export const paymeOn = (plan, env) => !!(plan.payme && env.PAYME_MERCHANT_ID && env.PAYME_LIVE);
export const starsOn = (plan, env) => !!(plan.stars_on && env.BOT_TOKEN && env.STARS_ON);
// Onlayn buyurtma ("D" + 9) — Mini App (pay.new) va bot («Payme orqali to'lash» tugmasi) uchun umumiy.
// w: { pk, gr, name }; k: 'm' | 'y'. Qaytaradi { ok, id, url, amount } | { err }.
export async function onlineOrder(S, w, method, k, site = false, yo = '') {
  const plan = await planOf(S),
    env = S.env || {};
  const pr = await priceFor(S, plan, w.pk, planKey(k) || 'm');
  const o = {
    id: 'D' + rnd(9),
    pk: w.pk,
    gr: w.gr,
    name: w.name,
    method,
    amount: method === 'stars' ? pr.stars : pr.price,
    days: pr.days,
    status: 'new',
    note: YO.includes(yo) ? 'yo:' + yo : null, // 18.12: Premium yo'nalishi — to'lov o'tganda yo_<pk> ga yoziladi
    ts: now(),
  };
  await S.db
    .prepare(
      'INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(o.id, o.pk, o.gr, o.name, o.method, o.amount, o.days, o.status, o.note, o.ts)
    .run();
  ev(S, w, 'checkout.started', {
    product: 'premium',
    plan: pr.k || k || 'm',
    method,
    ...(method === 'stars' ? { amount_stars: o.amount } : { amount_uzs: o.amount }),
  });
  if (method === 'stars') {
    const r = await tgApi(env, 'createInvoiceLink', {
      title: 'Doyse Premium',
      description: o.days + ' kun · yakka mashq va tahlil',
      payload: o.id,
      currency: 'XTR',
      prices: [{ label: 'Premium ' + o.days, amount: o.amount }],
    });
    if (!r.ok) {
      await orderCancel(S, o, 'invoice: ' + (r.description || ''));
      return { err: 'tg' };
    }
    return { ok: 1, id: o.id, invoice: r.result };
  }
  const urls = payUrls(env, o, plan, site ? '/kabinet/tolovlar?paid=' : null); // 13.12: eski /#/profil o'rniga
  if (!urls[method]) {
    await orderCancel(S, o, 'method off');
    return { err: 'method' };
  }
  return { ok: 1, id: o.id, url: urls[method], amount: o.amount };
}

// 16.11 (shartnoma): to'lovdan keyin Mini App'ga qaytish — bot havolasi startapp=paid_<id> (Mini App to'lov holatini tekshiradi)
export const payReturnUrl = (env, orderId) =>
  'https://t.me/' + (env?.BOT_USERNAME || 'doyse_uz_bot') + '?startapp=paid_' + orderId;
// path — saytga qaytish (masalan '/#/profil?paid='); berilmasa — Mini App (payReturnUrl)
export function payUrls(env, o, plan, path = null) {
  const back = path ? (env.APP_URL || 'https://doyse.uz') + path + o.id : payReturnUrl(env, o.id);
  const out = {};
  if (plan.payme && env.PAYME_MERCHANT_ID) {
    const q = 'm=' + env.PAYME_MERCHANT_ID + ';ac.order_id=' + o.id + ';a=' + o.amount * 100 + ';c=' + back;
    out.payme = (env.PAYME_TEST ? 'https://test.paycom.uz/' : 'https://checkout.paycom.uz/') + btoa(q);
  }
  if (plan.click && env.CLICK_SERVICE_ID && env.CLICK_MERCHANT_ID)
    out.click =
      'https://my.click.uz/services/pay?service_id=' +
      env.CLICK_SERVICE_ID +
      '&merchant_id=' +
      env.CLICK_MERCHANT_ID +
      '&amount=' +
      o.amount +
      '&transaction_param=' +
      o.id +
      '&return_url=' +
      encodeURIComponent(back);
  return out;
}

// ---------- tahlil (qoidaga asoslangan, AI siz) ----------
async function analysis(S, who, lang) {
  const L = langOf(lang),
    me = who.name.toLowerCase();
  const pr = await S.db.prepare('SELECT json FROM prog WHERE k = ?').bind(who.pk).first();
  let blob = {};
  try {
    blob = pr ? JSON.parse(pr.json) : {};
  } catch {}
  const { results } = await S.db.prepare('SELECT json FROM arch WHERE gr = ? ORDER BY ts').bind(who.gr).all();
  const M = {},
    m = mid =>
      (M[mid] = M[mid] || { mid, semOk: 0, semN: 0, sem: 0, stars: 0, maxStars: 0, done: 0, stages: 0, wrong: 0 });
  let sessions = 0,
    attended = 0;
  for (const r of results) {
    let rec;
    try {
      rec = JSON.parse(r.json);
    } catch {
      continue;
    }
    sessions++;
    const s = (rec.studs || []).find(x => String(x.n).toLowerCase() === me);
    if (!s || !isMission(rec.mid)) continue;
    attended++;
    const x = m(rec.mid);
    x.sem++;
    x.semOk += (s.ok.match(/1/g) || []).length;
    x.semN += (s.ok.match(/[01]/g) || []).length;
  }
  for (const [k, p] of Object.entries(blob.prog6 || {})) {
    const x = m(k.slice(0, 3));
    x.stages++;
    x.stars += p.stars || 0;
    x.maxStars += 3;
    if (p.done) x.done++;
  }
  const mist = Object.entries(blob.mist6 || {}).map(([k, v]) => ({ id: k.replace(/^(m\d\d)([a-z])_/, '$1$2_'), ...v }));
  for (const e of mist) m(e.id.slice(0, 3)).wrong += e.wrong || 0;
  const topics = Object.values(M)
    .map(x => {
      const parts = [];
      if (x.semN) parts.push(x.semOk / x.semN);
      if (x.maxStars) parts.push(x.stars / x.maxStars);
      return { ...x, score: parts.length ? Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100) : null };
    })
    .sort((a, b) => (a.mid < b.mid ? -1 : 1));
  const hard = mist
    .filter(e => Q[e.id])
    .sort((a, b) => b.wrong - a.wrong)
    .slice(0, 5)
    .map(e => ({
      id: e.id,
      wrong: e.wrong,
      t: String(localize(Q[e.id], L).t)
        .replace(/\[\[(.+?)\]\]/g, '$1')
        .slice(0, 140),
    }));
  const due = mist.filter(e => (e.step || 0) < 3 && (e.due || 0) <= now()).length;
  const scored = topics.filter(x => x.score != null);
  const weak = scored
    .slice()
    .sort((a, b) => a.score - b.score)
    .slice(0, 2)
    .filter(x => x.score < 75)
    .map(x => x.mid);
  const strong = scored
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .filter(x => x.score >= 75)
    .map(x => x.mid);
  const rec = []; // tavsiyalar (kodlar — ilovada matnga aylanadi)
  if (due) rec.push({ k: 'due', n: due });
  for (const mid of weak) rec.push({ k: 'weak', mid });
  const notDone = topics.filter(x => x.stages && x.done < x.stages).map(x => x.mid);
  if (notDone.length) rec.push({ k: 'finish', mid: notDone[0] });
  if (sessions && attended / sessions < 0.8) rec.push({ k: 'attend', a: attended, s: sessions });
  if (!rec.length) rec.push({ k: 'good' });
  return { topics, hard, due, weak, strong, sessions, attended, xp: blob.xp || 0, week: blob.wx || null, rec };
}

export const PUBLIC_PREMIUM = {
  // Talaba holati: premium, sinov, narx, mavjud to'lov usullari
  // 2026-10-04: Stars (15 kishi oyna ochdi, 0 to'lov) va Payme (kassa faol emas) yashirildi — faqat karta; qayta yoqish: env STARS_ON=1 / PAYME_LIVE=1
  async 'sub.status'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const p = await premiumOf(S, w.gr, w.pk),
      plan = await planOf(S),
      env = S.env || {},
      pr = await priceFor(S, plan, w.pk);
    const pend = await S.db
      .prepare("SELECT id, amount, days FROM pay WHERE pk = ? AND method = 'manual' AND status = 'pending' LIMIT 1")
      .bind(w.pk)
      .first();
    // v16: tariflar (oylik + yillik) — har biri o'z narxi bilan (taklif / jamoa chegirmasi hisobga olingan); manual — shu narx yozilgan yo'riqnoma
    const plans = [];
    for (const P of planList(plan)) {
      const x = P.k === 'm' ? pr : await priceFor(S, plan, w.pk, P.k);
      plans.push({
        k: P.k,
        price: x.price,
        full: x.full,
        was: P.k === 'm' ? plan.was || 0 : 0,
        days: x.days,
        credit: x.credit,
        creditDays: x.creditDays,
        stars: x.stars,
        offerUntil: x.until,
        team: x.teamOn,
        perMonth: Math.round(((x.price + x.credit) * 30) / (x.days + x.creditDays)),
        manual: plan.manual_on ? manualText(plan.manual, plan, x.price) : '',
      });
    }
    const team = pr.team
      ? {
          name: pr.team.name,
          n: pr.team.n,
          need: pr.team.need,
          left: pr.team.left,
          on: pr.team.on,
          me: pr.team.me,
          pct: pr.team.pct,
        }
      : null;
    return {
      ok: 1,
      ...p,
      price: pr.price,
      full: plan.price,
      offerUntil: pr.until,
      days: plan.days,
      stars: pr.stars,
      trialDays: plan.trial,
      manual: plan.manual_on ? manualText(plan.manual, plan, pr.price) : '',
      pending: pend ? 1 : 0,
      pendDays: pend?.days || 0,
      bot: env.BOT_USERNAME || '',
      plans,
      team,
      pick: await planChoice(S, w.pk),
      // P88 (12.12): talabaning o'z to'lovlar tarixi (chek o'rnida: id, usul, summa, kun, holat, vaqt)
      hist: (
        await S.db
          .prepare(
            "SELECT id, method, amount, days, status, ts, done FROM pay WHERE pk = ? AND status IN ('paid', 'pending', 'cancel', 'refund') ORDER BY ts DESC LIMIT 20",
          )
          .bind(w.pk)
          .all()
          .catch(() => ({ results: [] }))
      ).results,
      needPhone:
        w.tg && !(await S.db.prepare('SELECT phone FROM tg_user WHERE tg = ?').bind(w.tg).first())?.phone ? 1 : 0,
      methods: {
        click: !!(plan.click && env.CLICK_SERVICE_ID),
        payme: paymeOn(plan, env),
        stars: starsOn(plan, env),
        manual: !!(plan.manual_on && plan.manual),
      },
    };
  },

  // 13.12 (Sultan poll): mini ilovada «Sotib olish» — Payme tashqi brauzerda emas, bot chatiga tugmali xabar bo'lib keladi.
  // Faqat o'z buyurtmasi (pk tg ga tegishli), holati 'new', usuli payme. Havola qaytishda botga (startapp=paid_<id>) qaytadi.
  async 'pay.bot'(S, b) {
    let tg = 0,
      pk = '';
    const s = b.token ? await webWho(S, b).catch(() => null) : null;
    if (s?.tg) tg = Number(s.tg);
    if (b.stok) {
      const w = await whoAuth(S, b).catch(() => null);
      pk = w?.pk || '';
      if (!tg) tg = Number(w?.tg) || 0;
    }
    if (!tg) return { err: 'auth' };
    if (!rateOk('pb:' + tg, 10)) return { err: 'slow' };
    const o = await orderGet(S, b.id);
    const own = o && ((pk && o.pk === pk) || o.pk === 'tg:' + tg || String(o.pk).startsWith('u:' + tg + ':'));
    if (!own || o.status !== 'new' || o.method !== 'payme' || now() - o.ts > ORDER_TTL) return { err: 'order' };
    const env = S.env || {},
      url = payUrls(env, o, await planOf(S)).payme;
    if (!url) return { err: 'method' };
    const nom =
      o.gr === 'kb'
        ? 'Elektron kitob'
        : o.gr === 'kbb'
          ? 'Bosma kitob'
          : o.gr === 'coin'
            ? 'Doyse coin'
            : o.gr === 'vip'
              ? 'VIP'
              : o.days > 0
                ? 'Premium · ' + o.days + ' kun'
                : 'Buyurtma';
    const r = await tgApi(env, 'sendMessage', {
      chat_id: tg,
      parse_mode: 'HTML',
      text:
        '💳 <b>' +
        nom +
        '</b>\nSumma: <b>' +
        fmtSum(o.amount) +
        ' so‘m</b> · buyurtma №' +
        o.id +
        '\n\nPastdagi tugmani bosing, Payme sahifasi ochiladi. To‘lov o‘tgach hammasi o‘zi ochiladi va shu yerga xabar keladi.',
      reply_markup: { inline_keyboard: [[{ text: '💳 Payme orqali to‘lash', url }]] },
    });
    return r?.ok ? { ok: 1 } : { err: 'tg' };
  },

  async 'sub.trial'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (String(w.pk).startsWith('ko_')) return { err: 'ko' }; // 14.10: admin demo talaba — to'lov/sinov yo'q
    if (!rateOk('tr:' + w.pk, 5)) return { err: 'slow' };
    if (!w.tg && !(await tgLinked(S, w.pk))) return { err: 'tgonly' };
    const plan = await planOf(S),
      r = await S.db.prepare('SELECT trial, until FROM sub WHERE pk = ?').bind(w.pk).first();
    if (r?.trial) return { err: 'used' };
    // Xavfsizlik (09.11): sinov — Telegram akkauntga bir marta (har yangi fan profili bilan qayta olinmasin)
    if (
      await S.db
        .prepare(
          'SELECT 1 FROM sub s JOIN mem a ON a.pk = s.pk JOIN mem b ON b.tg = a.tg WHERE b.pk = ? AND s.trial = 1 LIMIT 1',
        )
        .bind(w.pk)
        .first()
    )
      return { err: 'used' };
    if (r && r.until > now()) return { err: 'active' }; // pullik obuna sinovga aylanmasin (aks holda «sinov tugadi» xabarlari ketadi)
    const until = now() + plan.trial * DAY;
    // atomar: bir vaqtdagi ikki so'rov 6 kun bermasin — faqat trial = 0 bo'lsa yoziladi
    const w2 = await S.db
      .prepare(
        "INSERT INTO sub (pk, until, trial, src, ts) VALUES (?, ?, 1, 'trial', ?) ON CONFLICT(pk) DO UPDATE SET until = excluded.until, trial = 1, src = 'trial', ts = excluded.ts WHERE sub.trial = 0",
      )
      .bind(w.pk, until, now())
      .run();
    if (!w2.meta?.changes) return { err: 'used' };
    apSyncPk(S, w.pk);
    ev(S, w, 'trial.started', { trigger: 'button', days: plan.trial, $set: { plan_status: 'trial' } });
    return { ok: 1, until };
  },

  // 18.12 (2-karta): Premium yo'nalishini almashtirish — oyda bir marta. Faqat to'langan, yo'nalishi bor Premium uchun
  async 'sub.yo'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const y = String(b.y || '');
    if (!YO.includes(y)) return { err: 'y' };
    const p = await premiumOf(S, w.gr, w.pk);
    if (!p.on || p.vip || !p.yo) return { err: 'none' };
    const pk = p.via || w.pk,
      cur = await S.get('yo_' + pk);
    if (cur?.y === y) return { ok: 1, yo: y };
    if (cur?.t && now() - cur.t < YO_ALMASH_MS) return { err: 'soon', at: cur.t + YO_ALMASH_MS };
    await S.set('yo_' + pk, { y, t: now() });
    return { ok: 1, yo: y };
  },

  // Buyurtma: method = click | payme | stars | manual
  async 'pay.new'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (String(w.pk).startsWith('ko_')) return { err: 'ko' }; // 14.10: admin demo talaba — to'lov/sinov yo'q
    if (!rateOk('pn:' + w.pk, 10)) return { err: 'slow' };
    const plan = await planOf(S),
      env = S.env || {},
      method = String(b.method || '');
    if (!['click', 'payme', 'stars', 'manual'].includes(method)) return { err: 'method' };
    if (method === 'stars' && !w.tg) return { err: 'tgonly' };
    const k = planKey(b.plan) || 'm'; // 'm' — oylik, 'y' — yillik
    if (method === 'manual') {
      const r = await manualOrder(S, w, b.note, null, k);
      return r.err ? r : { ok: 1, id: r.id, pending: 1, amount: r.amount, days: r.days };
    }
    return onlineOrder(S, w, method, k, b.site === 1, String(b.yo || '')); // 12.11 28-poll: saytdan — to'lovdan keyin saytga qaytadi
  },

  // v21 (poll #5–6): chek rasmi Mini App ichida — Telegram'ga yuklanadi (file_id), so'ng odatdagi qo'lda to'lov oqimi (ustozlarga ✅/❌)
  async 'pay.receipt'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (String(w.pk).startsWith('ko_')) return { err: 'ko' }; // 14.10: admin demo talaba — to'lov/sinov yo'q
    if (!rateOk('pr:' + w.pk, 4)) return { err: 'slow' };
    const plan = await planOf(S),
      env = S.env || {};
    if (!plan.manual_on || !plan.manual) return { err: 'method' };
    if ((await premiumOf(S, w.gr, w.pk)).free) return { err: 'free' };
    const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.img || ''));
    if (!m) return { err: 'img' };
    let bytes;
    try {
      bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
    } catch {
      return { err: 'img' };
    }
    if (bytes.length < 2000 || bytes.length > 1.4e6) return { err: bytes.length < 2000 ? 'img' : 'big' };
    const jpg = bytes[0] === 0xff && bytes[1] === 0xd8,
      png = bytes[0] === 0x89 && bytes[1] === 0x50,
      webp = bytes[8] === 0x57 && bytes[9] === 0x45;
    if (!(jpg || png || webp)) return { err: 'img' };
    const adm = (await adminRows(S))[0]; // chek rasmi admin chatiga vaqtincha yuklanadi
    if (!adm) return { err: 'noadmin' };
    const up = await tgApi(
      env,
      'sendPhoto',
      { chat_id: adm.tg, caption: '📥 chek: ' + w.name, disable_notification: true },
      { field: 'photo', name: 'chek.' + m[1], data: bytes, type: 'image/' + m[1] },
    );
    const ph = up.ok && up.result?.photo;
    if (!ph?.length) return { err: 'tg' };
    S.later(tgApi(env, 'deleteMessage', { chat_id: adm.tg, message_id: up.result.message_id }).catch(() => {})); // vaqtinchalik yuklash xabari
    const k = PLAN_KEYS.includes(b.plan) ? b.plan : null;
    if (k) await planChoice(S, w.pk, k);
    const r = await manualOrder(S, w, str(b.note, 200) || 'chek', ph[ph.length - 1].file_id, k);
    return r.err ? r : { ok: 1, id: r.id, pending: 1, dup: r.dup ? 1 : 0, temp: r.temp || 0 };
  },

  async 'pay.check'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const o = await orderGet(S, b.id);
    if (!o || o.pk !== w.pk) return { err: 'none' };
    return { ok: 1, status: o.status, ...(await premiumOf(S, w.gr, w.pk)) };
  },

  // Tahlil — faqat premium
  async tahlil(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!yoOchiq(await premiumOf(S, w.gr, w.pk), 'f')) return { err: 'premium' };
    if (!rateOk('th:' + w.pk, 10)) return { err: 'slow' };
    return { ok: 1, ...(await analysis(S, w, b.lang)) };
  },
};

// ---------- Telegram Stars (bot webhookidan chaqiriladi) ----------
export async function starsPreCheckout(S, env, q) {
  const o = await orderGet(S, q.invoice_payload);
  const ok =
    !!o &&
    o.method === 'stars' &&
    o.status === 'new' &&
    now() - o.ts <= ORDER_TTL &&
    q.currency === 'XTR' &&
    Number(q.total_amount) === o.amount;
  return tgApi(
    env,
    'answerPreCheckoutQuery',
    ok
      ? { pre_checkout_query_id: q.id, ok: true }
      : {
          pre_checkout_query_id: q.id,
          ok: false,
          error_message: 'Buyurtma topilmadi yoki eskirgan. / Заказ не найден.',
        },
  );
}
export async function starsPaid(S, env, chat, sp) {
  const o = await orderGet(S, sp.invoice_payload);
  if (!o || o.method !== 'stars') return;
  if (sp.currency !== 'XTR' || Number(sp.total_amount) !== o.amount) {
    await orderCancel(S, o, 'amount mismatch ' + sp.total_amount);
    return;
  }
  await orderPaid(S, o, sp.telegram_payment_charge_id);
}

// 13.12: onlayn to'lov o'tdi — adminlarga qisqa xabar (kim, nima, qancha)
async function payAdmin(S, o) {
  try {
    if (!S.env?.OUTBOX) return;
    const nima =
      o.gr === 'kb'
        ? 'Elektron kitob'
        : o.gr === 'kbb'
          ? 'Bosma kitob'
          : o.gr === 'coin'
            ? 'Coin'
            : o.gr === 'vip'
              ? 'VIP'
              : isXizmatOrder(o)
                ? XIZMAT
                : o.days > 0
                  ? 'Premium ' + o.days + ' kun'
                  : o.gr;
    const text =
      '💰 Payme to‘lovi: ' +
      fmtSum(o.amount) +
      ' so‘m\n' +
      nima +
      (o.note ? ' (' + o.note + ')' : '') +
      '\n' +
      (o.name || '') +
      ' · №' +
      o.id;
    enqueue(
      S,
      (await adminRows(S)).map(a => ({ m: 'sendMessage', p: { chat_id: a.tg, text } })),
    );
  } catch (e) {
    console.error('payAdmin', e?.stack || e);
  }
}

// ---------- Payme (Paycom Merchant API, JSON-RPC) — POST /api/pay/payme ----------
const PM_TIMEOUT = 12 * 3600e3;
// Shu kassadan foydalanadigan boshqa mahsulotlar: buyurtma prefiksi → Merchant API manzili + umumiy kalit (x-payme-forward)
export const PAY_TARGETS = [
  { prefix: 'A', name: 'A+ Huquq', url: 'APLUS_PAYME_URL', secret: 'APLUS_PAYME_SECRET' },
  { prefix: 'P', name: 'Ilmiy agent', url: 'ILMIY_PAYME_URL', secret: 'ILMIY_PAYME_SECRET' },
];
export const payTargets = env =>
  PAY_TARGETS.filter(t => env[t.url] && env[t.secret]).map(t => ({
    prefix: t.prefix,
    name: t.name,
    url: env[t.url],
    secret: env[t.secret],
    re: new RegExp('^' + t.prefix + '[A-Z0-9]{9}$'),
  }));
const pmErr = (id, code, msg, data) => ({
  jsonrpc: '2.0',
  id,
  error: { code, message: { uz: msg, ru: msg, en: msg }, ...(data ? { data } : {}) },
});
// Fiskal chek: Payme chekni shu ma'lumot bilan o'zi yaratadi va fiskallashtiradi (2026-10-08).
// IKPU 10899001001000000 «Прочие образовательные услуги», qadoq 1236092 «человек», QQS 0% (aylanma soliq). Chekdagi nom umumiy.
// pm_key: { base, h } — h = sha256(base + kalit); base — joriy PAYME_KEY secret izi (secret yangilansa, kv dagi kalit e'tiborsiz)
const pmHash = (base, key) => sha('pm:' + base + ':' + key);
async function pmKey(S, env) {
  const base = md5('doyse:' + env.PAYME_KEY),
    kr = await S.db.prepare("SELECT v FROM kv WHERE k = 'pm_key'").first();
  let kk = null;
  try {
    kk = kr && JSON.parse(kr.v);
  } catch {}
  return { base, kk: kk?.base === base && (kk.h || kk.key) ? kk : null };
}
const pmKeySave = async (S, base, key) =>
  S.db
    .prepare("INSERT INTO kv (k, v) VALUES ('pm_key', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
    .bind(JSON.stringify({ h: await pmHash(base, key), base, t: now() }))
    .run();
export const pmDetail = o => ({
  receipt_type: 0,
  items: [
    {
      title: "Ta'lim xizmati",
      price: o.amount * 100,
      count: 1,
      code: '10899001001000000',
      package_code: '1236092',
      vat_percent: 0,
    },
  ],
});
export async function paymeHandler(req, env, S) {
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json(pmErr(null, -32700, 'Parse error'));
  }
  const id = body?.id ?? null,
    p = body?.params || {};
  const auth = req.headers.get('Authorization') || '';
  // Kalit: ChangePassword bilan almashtirilgan bo'lsa — kv 'pm_key' (faqat shu PAYME_KEY secret uchun; secret yangilansa, u ustun)
  if (!env.PAYME_KEY) return Response.json(pmErr(id, -32504, 'Insufficient privilege'));
  const { base, kk } = await pmKey(S, env);
  let given = null;
  try {
    const s = auth.startsWith('Basic ') ? atob(auth.slice(6)) : '';
    if (s.startsWith('Paycom:')) given = s.slice(7);
  } catch {}
  // 16.11 audit: almashtirilgan kalit bazada faqat xesh (pmHash); eski ochiq yozuv birinchi to'g'ri so'rovda xeshga o'tkaziladi
  const authOk =
    given !== null && (kk?.h ? safeEq(await pmHash(base, given), kk.h) : safeEq(given, kk?.key || env.PAYME_KEY));
  if (!authOk) return Response.json(pmErr(id, -32504, 'Insufficient privilege'));
  if (kk?.key) await pmKeySave(S, base, given);
  const ok = result => Response.json({ jsonrpc: '2.0', id, result });
  const txOut = t => ({
    create_time: t.ctime || 0,
    perform_time: t.ptime || 0,
    cancel_time: t.xtime || 0,
    transaction: t.id,
    state: t.state,
    reason: t.reason ?? null,
  });
  const checkOrder = async () => {
    const o = await orderGet(S, p.account?.order_id);
    if (!o || o.method !== 'payme') return { e: pmErr(id, -31050, 'Order not found', 'order_id') };
    if (o.status !== 'new' || now() - o.ts > ORDER_TTL)
      return { e: pmErr(id, -31051, 'Order is not payable', 'order_id') }; // eski buyurtma (taklif narxi) keyin to'lanmasin
    if (Number(p.amount) !== o.amount * 100) return { e: pmErr(id, -31001, 'Wrong amount') };
    return { o };
  };
  const getTx = () =>
    S.db
      .prepare('SELECT * FROM ptx WHERE id = ?')
      .bind(String(p.id || ''))
      .first();

  // Bitta kassa — bir nechta mahsulot (2026-09-30 / 2026-10-09 qarorlari). Payme kalitini faqat Doyse tekshiradi, keyin:
  //   "A…" — A+ Huquq, "P…" — Ilmiy agent (prefiks + 9 belgi; "F…" Femida Edu 04.11 da olib tashlandi). Maqsad faqat url va secret ikkalasi bo'lsa faol.
  // Doyse'da topilmagan tranzaksiyalar faol maqsadlarga tartib bilan (A, P) so'raladi: birinchi -31003 bo'lmagan javob qaytadi.
  const targets = payTargets(env);
  const targetOf = oid => targets.find(t => t.re.test(String(oid || '')));
  const forward = async t => {
    try {
      const r = await fetch(t.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-payme-forward': t.secret },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      });
      const j = await r.json();
      if (j && j.jsonrpc === '2.0' && (j.result !== undefined || j.error)) return j;
    } catch {}
    return null;
  };
  const via = async t => {
    const j = await forward(t);
    return Response.json(j ? { ...j, id } : pmErr(id, -32400, 'System error'));
  };
  const viaAny = async () => {
    let reached = false;
    for (const t of targets) {
      const j = await forward(t);
      if (!j) continue;
      reached = true;
      if (j.error?.code !== -31003) return Response.json({ ...j, id });
    }
    return Response.json(reached ? pmErr(id, -31003, 'Transaction not found') : pmErr(id, -32400, 'System error'));
  };
  const m = body?.method;
  if (m === 'CheckPerformTransaction' || m === 'CreateTransaction') {
    const t = targetOf(p.account?.order_id);
    if (t && (m === 'CheckPerformTransaction' || !(await getTx()))) return via(t);
  }
  if (
    targets.length &&
    ['PerformTransaction', 'CancelTransaction', 'CheckTransaction', 'SetFiscalData'].includes(m) &&
    !(await getTx())
  )
    return viaAny();
  if (targets.length && m === 'GetStatement') {
    const { results } = await S.db
      .prepare('SELECT * FROM ptx WHERE time BETWEEN ? AND ? ORDER BY time')
      .bind(Number(p.from) || 0, Number(p.to) || 0)
      .all();
    const all = results.map(t => ({
      id: t.id,
      time: t.time,
      amount: t.amount,
      account: { order_id: t.oid },
      ...txOut(t),
    }));
    const js = await Promise.all(targets.map(forward));
    if (js.some(j => !j || j.error)) return Response.json(pmErr(id, -32400, 'System error'));
    for (const j of js) all.push(...(j.result?.transactions || []));
    return ok({ transactions: all.sort((a, b) => a.time - b.time) });
  }

  switch (body?.method) {
    case 'CheckPerformTransaction': {
      const c = await checkOrder();
      return c.e ? Response.json(c.e) : ok({ allow: true, detail: pmDetail(c.o) });
    }
    case 'CreateTransaction': {
      const t = await getTx();
      if (t) {
        if (t.state !== 1) return Response.json(pmErr(id, -31008, 'Transaction is not active'));
        if (now() - t.time > PM_TIMEOUT) {
          await S.db.prepare('UPDATE ptx SET state = -1, reason = 4, xtime = ? WHERE id = ?').bind(now(), t.id).run();
          return Response.json(pmErr(id, -31008, 'Timeout'));
        }
        return ok({ create_time: t.ctime, transaction: t.id, state: 1 });
      }
      const c = await checkOrder();
      if (c.e) return Response.json(c.e);
      // Payme spec: yangi tranzaksiya — Payme yaratgan vaqtdan 12 soat o'tgan bo'lsa yaratilmaydi (-31008)
      if (Number(p.time) && now() - Number(p.time) > PM_TIMEOUT) return Response.json(pmErr(id, -31008, 'Timeout'));
      const busy = await S.db.prepare('SELECT id FROM ptx WHERE oid = ? AND state = 1').bind(c.o.id).first();
      if (busy) return Response.json(pmErr(id, -31050, 'Order has pending transaction', 'order_id'));
      const ct = now();
      await S.db
        .prepare('INSERT INTO ptx (id, oid, amount, state, time, ctime) VALUES (?, ?, ?, 1, ?, ?)')
        .bind(String(p.id), c.o.id, Number(p.amount), Number(p.time) || ct, ct)
        .run();
      return ok({ create_time: ct, transaction: String(p.id), state: 1 });
    }
    case 'PerformTransaction': {
      const t = await getTx();
      if (!t) return Response.json(pmErr(id, -31003, 'Transaction not found'));
      if (t.state === 2) return ok({ transaction: t.id, perform_time: t.ptime, state: 2 });
      if (t.state !== 1) return Response.json(pmErr(id, -31008, 'Transaction is cancelled'));
      if (now() - t.time > PM_TIMEOUT) {
        await S.db.prepare('UPDATE ptx SET state = -1, reason = 4, xtime = ? WHERE id = ?').bind(now(), t.id).run();
        return Response.json(pmErr(id, -31008, 'Timeout'));
      }
      // 16.11 audit: avval buyurtma (orderPaid atomar va takrorda xavfsiz), keyin ptx = 2. Oradagi xatoda ptx 1 da qoladi,
      // Payme Perform'ni qayta yuboradi va Premium berilmay qolmaydi (avval ptx = 2 bo'lsa, qayta so'rov «bajarilgan» deb qaytardi)
      const o = await orderGet(S, t.oid);
      if (o) await orderPaid(S, o, t.id);
      if (o && o.status === 'new' && o.gr !== 'kbb') payAdmin(S, o); // 13.12 (Sultan poll): har onlayn to'lov haqida adminga xabar
      await S.db.prepare('UPDATE ptx SET state = 2, ptime = ? WHERE id = ? AND state = 1').bind(now(), t.id).run();
      const t2 = await getTx();
      return ok({ transaction: t.id, perform_time: t2.ptime, state: 2 });
    }
    case 'CancelTransaction': {
      const t = await getTx();
      if (!t) return Response.json(pmErr(id, -31003, 'Transaction not found'));
      if (t.state < 0) return ok({ transaction: t.id, cancel_time: t.xtime, state: t.state });
      const xt = now(),
        st = t.state === 2 ? -2 : -1,
        ptxSt = S.db
          .prepare('UPDATE ptx SET state = ?, xtime = ?, reason = ? WHERE id = ?')
          .bind(st, xt, Number(p.reason) || null, t.id);
      const o = await orderGet(S, t.oid);
      // 16.11 audit: bajarilgandan keyin bekor — ptx, buyurtma «refund» va obunadan kunlarni ayirish bitta batch'da (prf_<id> — bir marta)
      if (o && st === -2 && o.status === 'paid')
        await S.db.batch([
          ptxSt,
          S.db.prepare("UPDATE pay SET status = 'refund' WHERE id = ? AND status = 'paid'").bind(o.id),
          refundStmt(
            S,
            o.pk,
            -o.days,
            " AND EXISTS (SELECT 1 FROM pay WHERE id = ?4 AND status = 'refund') AND NOT EXISTS (SELECT 1 FROM kv WHERE k = 'prf_' || ?4)",
            o.id,
          ),
          S.db
            .prepare(
              "INSERT OR IGNORE INTO kv (k, v) SELECT 'prf_' || ?1, ?2 WHERE EXISTS (SELECT 1 FROM pay WHERE id = ?1 AND status = 'refund')",
            )
            .bind(o.id, String(xt)),
        ]);
      else {
        await ptxSt.run();
        if (o) await orderCancel(S, o, 'payme cancel ' + p.reason);
      }
      if (o && st === -2) apSyncPk(S, o.pk, true, o.id);
      return ok({ transaction: t.id, cancel_time: xt, state: st });
    }
    case 'CheckTransaction': {
      const t = await getTx();
      return t ? ok(txOut(t)) : Response.json(pmErr(id, -31003, 'Transaction not found'));
    }
    // Payme fiskallashtirgandan keyin chek ma'lumotini yuboradi — Doyse chekni saqlamaydi, faqat qabul qiladi
    case 'SetFiscalData': {
      const t = await getTx();
      return t ? ok({ success: true }) : Response.json(pmErr(id, -31003, 'Transaction not found'));
    }
    case 'GetStatement': {
      const { results } = await S.db
        .prepare('SELECT * FROM ptx WHERE time BETWEEN ? AND ? ORDER BY time')
        .bind(Number(p.from) || 0, Number(p.to) || 0)
        .all();
      return ok({
        transactions: results.map(t => ({
          id: t.id,
          time: t.time,
          amount: t.amount,
          account: { order_id: t.oid },
          ...txOut(t),
        })),
      });
    }
    case 'ChangePassword': {
      const pw = typeof p.password === 'string' ? p.password : '';
      if (pw.length < 8 || pw.length > 200) return Response.json(pmErr(id, -32400, 'Invalid password'));
      await pmKeySave(S, base, pw);
      return ok({ success: true });
    }
  }
  return Response.json(pmErr(id, -32601, 'Method not found'));
}

// ---------- Click (SHOP API) — POST /api/pay/click (action 0 = prepare, 1 = complete) ----------
export async function clickHandler(req, env, S) {
  const f = Object.fromEntries(new URLSearchParams(await req.text()));
  const out = (error, error_note, extra = {}) =>
    Response.json({
      click_trans_id: f.click_trans_id,
      merchant_trans_id: f.merchant_trans_id,
      error,
      error_note,
      ...extra,
    });
  if (!env.CLICK_SECRET) return out(-8, 'Not configured');
  const action = String(f.action);
  const sign = md5(
    f.click_trans_id +
      f.service_id +
      env.CLICK_SECRET +
      f.merchant_trans_id +
      (action === '1' ? f.merchant_prepare_id : '') +
      f.amount +
      f.action +
      f.sign_time,
  );
  if (!safeEq(sign, String(f.sign_string || '').toLowerCase())) return out(-1, 'SIGN CHECK FAILED!');
  if (String(f.service_id) !== String(env.CLICK_SERVICE_ID)) return out(-1, 'Wrong service');
  if (action !== '0' && action !== '1') return out(-3, 'Action not found');
  const o = await orderGet(S, f.merchant_trans_id);
  if (!o || o.method !== 'click') return out(-5, 'Order not found');
  if (Math.abs(Number(f.amount) - o.amount) > 0.01) return out(-2, 'Incorrect parameter amount');
  if (o.status === 'paid') return out(-4, 'Already paid');
  if (o.status === 'cancel') return out(-9, 'Transaction cancelled');
  const prep = Number(String(o.id).replace(/\D/g, '').slice(0, 9)) || o.ts % 1e9;
  if (action === '0') {
    if (now() - o.ts > ORDER_TTL) return out(-5, 'Order expired');
    await S.db.prepare('UPDATE pay SET ext = ? WHERE id = ?').bind(String(f.click_trans_id), o.id).run();
    return out(0, 'Success', { merchant_prepare_id: prep });
  }
  if (String(f.merchant_prepare_id) !== String(prep)) return out(-6, 'Transaction not found');
  if (Number(f.error) < 0) {
    await orderCancel(S, o, 'click error ' + f.error);
    return out(-9, 'Transaction cancelled');
  }
  await orderPaid(S, o, String(f.click_trans_id));
  return out(0, 'Success', { merchant_confirm_id: prep });
}

// ---------- shtab ----------
export const ADMIN_PREMIUM = {
  async 'plan.get'(S) {
    const env = S.env || {},
      { results: gr } = await S.db.prepare("SELECT k, v FROM kv WHERE (k >= 'cfg_' AND k < 'cfg_\uffff')").all();
    const c = await S.db
      .prepare(
        "SELECT (SELECT COUNT(*) FROM sub WHERE until > ?1) act, (SELECT COUNT(*) FROM sub WHERE until > ?1 AND trial = 1 AND src = 'trial') tri, (SELECT COALESCE(SUM(amount),0) FROM pay WHERE status = 'paid' AND method <> 'stars' AND COALESCE(gr, '') NOT IN ('ak', 'kb', 'kbb') AND method <> 'admin') sum, (SELECT COALESCE(SUM(amount),0) FROM pay WHERE status = 'paid' AND method = 'stars') stars",
      )
      .bind(now())
      .first();
    return {
      ok: 1,
      plan: await planOf(S),
      stat: c,
      prov: {
        click: !!(env.CLICK_SERVICE_ID && env.CLICK_MERCHANT_ID && env.CLICK_SECRET),
        payme: !!(env.PAYME_MERCHANT_ID && env.PAYME_KEY),
        stars: !!env.BOT_TOKEN,
        test: !!env.PAYME_TEST,
      },
    };
  },
  async 'plan.set'(S, b) {
    const p = await planOf(S),
      x = b.plan || {},
      int = (v, lo, hi, d) => {
        const n = Math.round(Number(v));
        return n >= lo && n <= hi ? n : d;
      };
    const np = {
      price: int(x.price, 1000, 10e6, p.price),
      days: int(x.days, 1, 366, p.days),
      stars: int(x.stars, 1, 10000, p.stars),
      trial: int(x.trial, 0, 60, p.trial),
      manual: str(x.manual ?? p.manual, 600),
      click: x.click == null ? p.click : x.click ? 1 : 0,
      payme: x.payme == null ? p.payme : x.payme ? 1 : 0,
      stars_on: x.stars_on == null ? p.stars_on : x.stars_on ? 1 : 0,
      manual_on: x.manual_on == null ? p.manual_on : x.manual_on ? 1 : 0,
      yr_price: int(x.yr_price, 1000, 10e6, p.yr_price),
      yr_days: int(x.yr_days, 1, 400, p.yr_days),
      yr_on: x.yr_on == null ? p.yr_on : x.yr_on ? 1 : 0,
      q_price: int(x.q_price, 1000, 10e6, p.q_price),
      q_days: int(x.q_days, 1, 200, p.q_days),
      q_on: x.q_on == null ? p.q_on : x.q_on ? 1 : 0,
      team_pct: int(x.team_pct, 0, 90, p.team_pct),
      team_min: int(x.team_min, 2, 30, p.team_min),
      sale_pct: int(x.sale_pct, 0, 90, p.sale_pct),
      sale_until: int(x.sale_until, 0, 5e12, p.sale_until),
      was: int(x.was, 0, 10e6, p.was),
      vip_was: int(x.vip_was, 0, 10e6, p.vip_was),
      vip_q_price: int(x.vip_q_price, 1000, 10e6, p.vip_q_price),
      vip_y_price: int(x.vip_y_price, 1000, 10e6, p.vip_y_price),
    };
    await S.set('plan', np);
    return { ok: 1, plan: np };
  },
  // Guruh bepulmi (standart — ha)
  async 'plan.free'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const c = await groupCfg(S, g);
    c.free = !!Number(b.free);
    await S.set('cfg_' + g, c);
    return { ok: 1, gr: g, free: c.free };
  },
  // Guruh «faqat premium» (jonli seminar ham obuna bilan; bepul belgisi olib tashlanadi)
  async 'plan.ponly'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const c = await groupCfg(S, g);
    c.ponly = !!Number(b.on);
    if (c.ponly) c.free = false;
    await S.set('cfg_' + g, c);
    return { ok: 1, gr: g, ponly: c.ponly, free: c.free === true };
  },
  async 'pay.list'(S, b) {
    const st = ['pending', 'paid', 'new', 'cancel', 'refund'].includes(b.status) ? b.status : null;
    const { results } = await S.db
      .prepare(
        `SELECT id, gr, name, method, amount, days, status, note, ts, done FROM pay ${st ? 'WHERE status = ?' : ''} ORDER BY ts DESC LIMIT 200`,
      )
      .bind(...(st ? [st] : []))
      .all();
    return { ok: 1, list: results };
  },
  // Qo'lda to'lovni tasdiqlash / rad etish
  async 'pay.approve'(S, b) {
    const o = await orderGet(S, b.id);
    if (!o || o.status !== 'pending') return { err: 'none' };
    if (Number(b.ok)) return { ok: 1, ...(await orderPaid(S, o, 'manual')) };
    await orderCancel(S, o, str(b.note || 'rad etildi', 200));
    const u = await S.db
      .prepare('SELECT tg, lang FROM tgu WHERE pk = ? AND blocked = 0')
      .bind(o.pk)
      .first()
      .catch(() => null); // v22: talabaga xabar (bot tugmasidagi kabi)
    if (u && S.env?.OUTBOX)
      enqueue(S, [
        {
          m: 'sendMessage',
          p: {
            chat_id: u.tg,
            text:
              {
                uz: '❌ To‘lov tasdiqlanmadi. Savol bo‘lsa — «💳 Premium» → «Savolim bor».',
                ru: '❌ Оплата не подтверждена. Есть вопрос — «💳 Премиум» → «Есть вопрос».',
                en: '❌ Payment was not confirmed. Questions — «💳 Premium» → «I have a question».',
              }[u.lang] || '❌ To‘lov tasdiqlanmadi.',
          },
        },
      ]);
    return { ok: 1, status: 'cancel' };
  },
  // Talabaga kun qo'shish / ayirish (sovg'a, tuzatish)
  async 'sub.grant'(S, b) {
    const g = String(b.gr || ''),
      pk = String(b.pk || '') || (await pkOfName(S, g, b.name));
    if (!pk) return { err: 'bad' }; // v31: pk (panel) yoki guruh+ism
    const days = Math.round(Number(b.days));
    if (!days || Math.abs(days) > 400) return { err: 'days' };
    const until = await grantDays(S, pk, days, 'admin');
    await S.db
      .prepare(
        "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts, done) VALUES (?, ?, ?, ?, 'admin', 0, ?, 'paid', ?, ?, ?)",
      )
      .bind('A' + rnd(9), pk, g, str(b.name, 40), days, str(b.note, 200), now(), now())
      .run();
    return { ok: 1, until };
  },
  // v16: Payme tayyorligi — konfiguratsiya, ichki o'z-o'zini tekshirish (Payme serveriga so'rov yuborilmaydi) va oxirgi ptx faolligi
  async 'pay.selftest'(S) {
    const env = S.env || {},
      t = now(),
      app = env.APP_URL || 'https://doyse.uz';
    const { kk } = env.PAYME_KEY ? await pmKey(S, env) : {},
      keyChanged = !!kk;
    const cfg = {
      merchant: !!env.PAYME_MERCHANT_ID,
      merchantId: env.PAYME_MERCHANT_ID ? String(env.PAYME_MERCHANT_ID).slice(0, 6) + '…' : '',
      key: !!env.PAYME_KEY,
      keyChanged,
      test: !!env.PAYME_TEST,
      live: !!env.PAYME_LIVE,
      planOn: !!(await planOf(S)).payme,
      aplusForward: !!(env.APLUS_PAYME_URL && env.APLUS_PAYME_SECRET),
      // har bir uzatish maqsadi: prefiks, nom, url/secret bormi, faolmi (ikkalasi ham bo'lsa)
      forward: PAY_TARGETS.map(t => ({
        prefix: t.prefix,
        name: t.name,
        url: !!env[t.url],
        secret: !!env[t.secret],
        on: !!(env[t.url] && env[t.secret]),
      })),
      endpoint: app.replace(/\/+$/, '') + '/api/pay/payme',
      checkout: env.PAYME_TEST ? 'https://test.paycom.uz/' : 'https://checkout.paycom.uz/',
      account: 'order_id',
    };
    cfg.visible = cfg.merchant && cfg.live && cfg.planOn; // Mini App/saytda Payme tugmasi ko'rinadimi (sub.status.methods.payme)
    // ichki tekshiruv: handler o'zi (tarmoqsiz) — noto'g'ri kalit → -32504; yo'q buyurtma → -31050; noma'lum metod → -32601
    const checks = [];
    const call = async (auth, body) => {
      const r = await paymeHandler(
        new Request('https://x/api/pay/payme', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) },
          body: JSON.stringify(body),
        }),
        env,
        S,
      );
      return r.json();
    };
    if (env.PAYME_KEY && kk?.h)
      checks.push({
        name: 'kalit Payme’da almashtirilgan (bazada faqat xeshi) — to‘g‘ri kalit bilan ichki tekshiruv o‘tkazilmadi',
        ok: 1,
        got: null,
      });
    else if (env.PAYME_KEY) {
      const key = kk?.key || env.PAYME_KEY,
        good = 'Basic ' + btoa('Paycom:' + key);
      let j = await call('Basic ' + btoa('Paycom:wrong-key-selftest'), {
        id: 1,
        method: 'CheckPerformTransaction',
        params: { amount: 100, account: { order_id: 'DSELFTEST0' } },
      });
      checks.push({
        name: 'auth: noto‘g‘ri kalit → -32504',
        ok: j?.error?.code === -32504 ? 1 : 0,
        got: j?.error?.code ?? null,
      });
      j = await call(good, {
        id: 2,
        method: 'CheckPerformTransaction',
        params: { amount: 100, account: { order_id: 'DSELFTEST0' } },
      });
      checks.push({
        name: 'CheckPerformTransaction: yo‘q buyurtma → -31050',
        ok: j?.error?.code === -31050 ? 1 : 0,
        got: j?.error?.code ?? null,
      });
      j = await call(good, { id: 3, method: 'SelfTestUnknown', params: {} });
      checks.push({
        name: 'noma’lum metod → -32601',
        ok: j?.error?.code === -32601 ? 1 : 0,
        got: j?.error?.code ?? null,
      });
      if (!cfg.forward.some(f => f.on)) {
        j = await call(good, { id: 4, method: 'CheckTransaction', params: { id: 'selftest-none' } });
        checks.push({
          name: 'CheckTransaction: yo‘q tranzaksiya → -31003',
          ok: j?.error?.code === -31003 ? 1 : 0,
          got: j?.error?.code ?? null,
        });
      }
    } else checks.push({ name: 'PAYME_KEY yo‘q — handler har so‘rovga -32504 qaytaradi', ok: 0, got: null });
    const st = await S.db
      .prepare(
        'SELECT COUNT(*) n, SUM(state = 1) s1, SUM(state = 2) s2, SUM(state = -1) c1, SUM(state = -2) c2, MAX(ctime) last FROM ptx',
      )
      .first();
    const last = await S.db
      .prepare(
        'SELECT id, oid, amount, state, time, ctime, ptime, xtime, reason FROM ptx ORDER BY COALESCE(xtime, ptime, ctime, time) DESC LIMIT 5',
      )
      .all();
    const ord = await S.db
      .prepare(
        "SELECT COUNT(*) n, SUM(status = 'paid') paid, SUM(status = 'new') nw, MAX(ts) last FROM pay WHERE method = 'payme' AND ts > ?",
      )
      .bind(t - 30 * DAY)
      .first();
    const ready = cfg.merchant && cfg.key && checks.every(c => c.ok);
    return {
      ok: 1,
      ready: ready ? 1 : 0,
      cfg,
      checks,
      ptx: {
        n: st?.n || 0,
        created: st?.s1 || 0,
        performed: st?.s2 || 0,
        cancelled: st?.c1 || 0,
        refunded: st?.c2 || 0,
        last: st?.last || 0,
        recent: last.results || [],
      },
      orders30: { n: ord?.n || 0, paid: ord?.paid || 0, new: ord?.nw || 0, last: ord?.last || 0 },
      todo: [
        'business.payme.uz → Kassa (Doyse) → «Sozlamalar» → Endpoint URL: ' + cfg.endpoint,
        'Hisob (account) maydoni: order_id (matn, majburiy) — boshqa maydon qo‘shmang',
        'Kassa kaliti: test kassada — test kaliti, faol kassada — asosiy kalit → `npx wrangler secret put PAYME_KEY` (kalit hech qayerga yozilmaydi)',
        'test.paycom.uz sandbox: barcha testlar (CheckPerform/Create/Perform/Cancel/CheckTransaction/GetStatement, noto‘g‘ri summa/kalit) — «yashil» bo‘lsin (sinov uchun vaqtincha PAYME_TEST=1)',
        'Payme’ga kassani moderatsiya/faollashtirishga yuborish (YURISTIM TEAM MCHJ shartnomasi, kassa «Faol» holatiga o‘tishi kerak)',
        'Faollashgach: PAYME_TEST ni olib tashlash, wrangler.toml [vars] ga PAYME_LIVE = "1" qo‘shish va deploy — shundagina Mini App/saytda Payme tugmasi chiqadi',
        'Birinchi haqiqiy to‘lovdan keyin shu sahifada «ptx» faolligi (performed ≥ 1) va pay.list da «paid» paydo bo‘lishini tekshiring',
      ],
    };
  },
  async 'sub.list'(S, b) {
    const g = String(b.gr || '');
    const [gs, ...gb] = isGroup(g) ? grSql('s.pk', g) : ['']; // v31: a'zolik
    const { results } = await S.db
      .prepare(
        `SELECT s.pk, s.until, s.trial, s.src, s.ts, m.gr mgr, m.fan, m.name FROM sub s LEFT JOIN mem m ON m.pk = s.pk ${gs ? 'WHERE ' + gs : ''} ORDER BY s.until DESC LIMIT 300`,
      )
      .bind(...gb)
      .all();
    return {
      ok: 1,
      now: now(),
      list: results.map(r => ({
        gr: r.fan ? contentGr({ fan: r.fan, gr: r.mgr }) : legacyGr(r.pk),
        name: r.name || legacyName(r.pk),
        until: r.until,
        trial: r.trial,
        src: r.src,
        on: r.until > now() ? 1 : 0,
      })),
    };
  },
};

// 06.10: guruhga muddatli bepul Premium (cfg.freeUntil) tugashidan ~2 kun oldin — shu guruh talabalariga bir marta eslatma va taklif.
// Kimga yuborilgani saqlanadi (fe_<gr>_<freeUntil>_rep: sent/capped) — keyin faqat olmaganlarga qayta yuborish mumkin bo'lsin.
export async function freeEndRemind(S) {
  const env = S.env || {};
  if (!env.BOT_TOKEN) return [];
  const { capTakeTg } = await import('./xabarcap.mjs'); // 16.11: Doyse + A+ umumiy kunlik me'yori (3 ta, tunda jim)
  const plan = await planOf(S),
    y = plan.yr_on ? fmtSum(plan.yr_price) : ''; // narxlar — reja jadvalidan
  const out = [],
    url = miniUrl(env, '?prem=1');
  for (const g of GROUPS) {
    const c = await groupCfg(S, g),
      fu = Number(c.freeUntil) || 0,
      left = fu - now();
    if (!fu || left <= 0 || left > 2.5 * 864e5 || c.free === true) continue;
    const mk = 'fe_' + g + '_' + fu;
    if (
      !(await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(mk, String(now())).run()).meta.changes
    )
      continue;
    const days = Math.max(1, Math.round(left / 864e5));
    const { results } = await S.db
      .prepare("SELECT tg, lang, pk FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND gr = ?")
      .bind(g)
      .all();
    const sent = [],
      capped = [],
      items = [];
    for (const u of results) {
      if (Number((await S.db.prepare('SELECT until FROM sub WHERE pk = ?').bind(u.pk).first())?.until) > fu) continue; // o'zi sotib olgan — kerak emas
      if (!(await capTakeTg(S, u.tg, 'norm'))) {
        capped.push(u.tg);
        continue;
      }
      sent.push(u.tg);
      const T =
        {
          uz: [
            '⏳ <b>Bepul Premium ' +
              days +
              ' kundan keyin tugaydi</b>\n\n' +
              g +
              '-guruhga berilgan Premium bilan yakka mashq, xatolar jildi, imtihon, duel va batafsil izohlardan foydalandingiz. Shu imkoniyatlar qolsin desangiz, Premiumni davom ettiring.\n\nOylik: ' +
              priceTag('uz', plan.price, plan.was) +
              (y ? '\nYillik: ' + y + ' so‘m' : ''),
            '⭐ Premiumni davom ettirish',
          ],
          ru: [
            '⏳ <b>Бесплатный Premium закончится через ' +
              days +
              ' дн.</b>\n\nPremium для группы ' +
              g +
              ' открыл вам практику, папку ошибок, экзамен, дуэли и подробные объяснения. Чтобы всё это осталось, продлите Premium.\n\nМесяц: ' +
              priceTag('ru', plan.price, plan.was) +
              (y ? '\nГод: ' + y + ' сум' : ''),
            '⭐ Продлить Premium',
          ],
          en: [
            '⏳ <b>Your free Premium ends in ' +
              days +
              ' day(s)</b>\n\nGroup ' +
              g +
              '’s Premium gave you practice, the mistakes folder, exams, duels and detailed explanations. To keep them, renew Premium.\n\nMonthly: ' +
              priceTag('en', plan.price, plan.was) +
              (y ? '\nYearly: ' + y + ' UZS' : ''),
            '⭐ Keep Premium',
          ],
        }[u.lang] || null;
      const x = T || ['⏳ <b>Bepul Premium ' + days + ' kundan keyin tugaydi</b>', '⭐ Premium'];
      items.push({
        m: 'sendMessage',
        p: {
          chat_id: u.tg,
          text: x[0],
          parse_mode: 'HTML',
          reply_markup: { inline_keyboard: [[{ text: x[1], web_app: { url } }]] },
        },
      });
    }
    if (items.length) await enqueue(S, items);
    await S.set(mk + '_rep', { t: now(), sent, capped });
    out.push({ g, sent: sent.length, capped: capped.length });
  }
  return out;
}
