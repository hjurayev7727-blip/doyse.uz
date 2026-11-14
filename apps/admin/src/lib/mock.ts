// Lokal ko'rinish uchun soxta ma'lumot (ADMIN_MOCK=1, faqat production bo'lmagan rejim).
import type { AplusOverview, AplusUserHit, AplusUserStatus, DoyseOverview, DoyseUserHit, DoyseUserStatus, UserQuery } from "@doyse/api";

export const doyseOverview: DoyseOverview = { users_total: 18_432, users_new_today: 57, premium_active: 1_204, payments_month_uzs: 41_250_000, payments_month_n: 312, groups_active: 23 };
export const aplusOverview: AplusOverview = { users_total: 9_871, new_today: 31, premium_active: 2_140, rev_month: 96_400_000, rev_month_n: 418, active_today: 1_366, groups_active: 17 };

const people = [
  { tg: 1912830573, name: "Sardor Karimov", username: "sardor_k" },
  { tg: 700100200, name: "Madina Yusupova", username: "madina_y" },
  { tg: 650400300, name: "Sardorbek Aliyev", username: null },
];

const hit = (q: UserQuery) => people.filter((p) => ("tg" in q ? p.tg === q.tg : `${p.name} ${p.username ?? ""}`.toLowerCase().includes(q.name.toLowerCase())));
export const doyseSearch = (q: UserQuery): DoyseUserHit[] => hit(q);
export const aplusSearch = (q: UserQuery): AplusUserHit[] => hit(q).filter((p) => p.tg !== 650400300).map((p, i) => ({ id: `0b9c1a2e-3d4f-4a5b-8c6d-7e8f9a0b1c2${i}`, ...p }));

export function doyseUser(tg: number): DoyseUserStatus | null {
  const p = people.find((x) => x.tg === tg);
  return !p ? null : { ...p, rol: "abituriyent", tarif: "premium", premium_until: "2026-12-31", created_at: "2026-03-14", last_seen: "2026-11-14",
    groups: [{ id: 4, name: "LEADER — DHN", paid_until: "2026-12-23" }],
    payments: [{ id: 981, amount_uzs: 99_000, status: "paid", created_at: "2026-11-01" }, { id: 702, amount_uzs: 99_000, status: "paid", created_at: "2026-10-01" }] };
}

export function aplusUser(tg: number): AplusUserStatus | null {
  const p = aplusSearch({ tg })[0];
  return p ? { ...p, role: "student", blocked: false, created_at: "2026-05-02", premium_until: "2027-01-15",
    groups: [{ id: 12, name: "Huquq 11-sinf", paid_until: "2026-12-05" }],
    payments: [{ id: "a1f0c2d4-0000-4000-8000-000000000001", amount_uzs: 149_000, status: "paid", provider: "payme", created_at: "2026-10-15" }, { id: "a1f0c2d4-0000-4000-8000-000000000002", amount_uzs: 149_000, status: "pending", provider: "manual", created_at: "2026-11-13" }] } : null;
}

// Gateway o'rinbosari: adm.* — yuqoridagi ma'lumot; boshqa amallar — namunaviy jadval (ekranni ko'rish uchun)
export function doyseCall(a: string, p: Record<string, unknown>): Record<string, unknown> {
  if (a === "adm.overview") return { ok: 1, ...doyseOverview };
  if (a === "adm.users") return { ok: 1, list: doyseSearch(p.tg ? { tg: Number(p.tg) } : { name: String(p.q ?? "") }) };
  if (a === "adm.user") return { ok: 1, user: doyseUser(Number(p.tg)) };
  if (a === "adm.journal") return { ok: 1, list: journal };
  if (a === "fan.st") return { ok: 1, list: [{ id: "jh", n: "Jinoyat huquqi", st: "open" }, { id: "dhn", n: "Davlat va huquq nazariyasi", st: "open" }, { id: "kh", n: "Konstitutsiyaviy huquq", st: "soon" }] };
  if (a === "adm.bot.list") return { ok: 1, langs: ["uz", "ru", "en"], list: [
    { k: "menu", uz: { def: "📋 Asosiy menyu", cur: null }, ru: { def: "📋 Главное меню", cur: null }, en: { def: "📋 Main menu", cur: null } },
    { k: "done", uz: { def: "✅ Tayyor! {n} · {g} guruh.\n\nSeminar boshlanganda shu yerga xabar keladi.", cur: "✅ Tayyor, {n}! {g} guruhiga qo'shildingiz." }, ru: { def: "✅ Готово! {n} · группа {g}.", cur: null }, en: { def: "✅ Done! {n} · group {g}.", cur: null } },
    { k: "askName", uz: { def: "✍️ Familiya va ismingizni yozing (masalan: <i>Karimov Aziz</i>).", cur: null }, ru: { def: "✍️ Напишите фамилию и имя.", cur: null }, en: { def: "✍️ Type your last and first name.", cur: null } },
  ] };
  if (a === "adm.bot.set") return p.v === "faqat {n}" ? { err: "o'rinbosarlar: kerak {g,n}, bor {n}" } : { ok: 1, cur: p.v || null };
  if (a === "bc.count") return { ok: 1, n: 1834, off: 112 };
  if (a === "plan.get") return { ok: 1, plan: { price: 99000, days: 30, yr_price: 690000, yr_days: 365, yr_on: 1, trial: 3, stars: 500, sale_pct: 0, sale_until: 0, payme: 1, click: 0, manual_on: 1, stars_on: 1, manual: "Karta: 8600 **** **** 1234 (Sulton J.)" }, stat: { act: 1204, tri: 88, sum: 41250000, stars: 12 } };
  if (a === "pay.list") return { ok: 1, list: [
    { id: "m81", gr: "101", name: "Madina Yusupova", method: "manual", amount: 99000, days: 30, status: "pending", note: "chek", ts: 1794600000000, done: null },
    { id: "m80", gr: "dhn", name: "Sardor Karimov", method: "payme", amount: 99000, days: 30, status: "paid", note: "", ts: 1794500000000, done: 1794500100000 },
  ] };
  return { ok: 1, mock: 1, a, list: [{ id: 1, nomi: "Namuna yozuv", holat: "faol" }, { id: 2, nomi: "Ikkinchi yozuv", holat: "o'chiq" }] };
}

const journal = [
  { k: "aj_2", t: 1794673900000, side: "doyse", who: { email: "egasi@doyse.uz", tg: 1912830573 }, a: "sub.grant", p: { pk: "a:101:Madina", days: 30 }, j: { before: { until: null }, after: { days: 30 } }, ok: 1 },
  { k: "aj_1", t: 1794670000000, side: "aplus", who: { email: "egasi@doyse.uz", tg: 1912830573 }, a: "approvePayment", p: { id: "a1f0…" }, ok: 1 },
  { k: "aj_0", t: 1794660000000, side: "doyse", who: { email: "egasi@doyse.uz", tg: 1912830573 }, a: "bc.send", p: { aud: "prem", text: "Ertaga 10:00 da jonli seminar…" }, j: { n: 1204, sample: "Ertaga 10:00 da jonli seminar…" }, ok: 1 },
];

export function aplusCall(a: string, p: Record<string, unknown>): Record<string, unknown> {
  if (a === "r.overview") return { ok: 1, ...aplusOverview };
  if (a === "r.find") return { ok: 1, list: aplusSearch(p.tg ? { tg: Number(p.tg) } : { name: String(p.q ?? "") }) };
  if (a === "r.bytg") return { ok: 1, user: aplusUser(Number(p.tg)) };
  if (a === "r.payments") return { ok: 1, list: [
    { id: 412, provider: "manual", amount_uzs: 149000, months: 1, status: "pending", plan_code: "oy", created_at: "2026-11-14T09:12:00Z", profiles: { full_name: "Madina Yusupova", telegram_username: "madina_y" } },
    { id: 411, provider: "manual", amount_uzs: 399000, months: 3, status: "pending", plan_code: "3oy", created_at: "2026-11-13T18:40:00Z", profiles: { full_name: "Jasur Toshev", telegram_username: null } },
  ] };
  if (a === "r.bottexts") return { ok: 1, texts: { welcome: "Assalomu alaykum! A+ Huquq ga xush kelibsiz." } };
  if (a === "r.broadcasts") return { ok: 1, list: [{ id: 7, title: "Imtihon oldidan", text: "Ertaga sinov imtihoni — 10:00 da boshlanadi.", status: "draft", target_count: 2140 }] };
  if (a.startsWith("r.")) return { ok: 1, mock: 1, list: [{ id: 1, nomi: "A+ namuna", holat: "faol" }] };
  return { ok: 1, result: null };
}
