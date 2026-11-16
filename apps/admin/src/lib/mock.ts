// Lokal ko'rinish uchun soxta ma'lumot (ADMIN_MOCK=1, faqat production bo'lmagan rejim).
import type { AplusOverview, AplusUserHit, AplusUserStatus, DoyseOverview, DoyseUserHit, DoyseUserStatus, UserQuery } from "@doyse/api";
import { V2A, V2D } from "./mock-v2.ts";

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
    groups: [{ id: "104", name: "104", paid_until: null, pk: `a:104:${p.name}` }], pks: [`a:104:${p.name}`], blocked: false,
    act14: [42, 55, 31, 0, 0, 48, 36, 61, 29, 44, 52, 38, 40, 57].map((n, i) => ({ d: `2026-11-${String(2 + i).padStart(2, "0")}`, n })),
    payments: [{ id: "981", amount_uzs: 99_000, status: "paid", created_at: "2026-11-01", method: "payme", days: 30, gr: "104" }, { id: "702", amount_uzs: 50_000, status: "refund", created_at: "2026-10-06", method: "click", days: 30, gr: "104" }] } as DoyseUserStatus;
}

export function aplusUser(tg: number): AplusUserStatus | null {
  const p = aplusSearch({ tg })[0];
  return p ? { ...p, role: "student", blocked: false, created_at: "2026-05-02", premium_until: "2026-12-24",
    groups: [{ id: 12, name: "LEADER", paid_until: "2026-12-05" }],
    payments: [{ id: "a1f0c2d4-0000-4000-8000-000000000001", amount_uzs: 149_000, status: "paid", provider: "payme", created_at: "2026-10-15" }, { id: "a1f0c2d4-0000-4000-8000-000000000002", amount_uzs: 149_000, status: "pending", provider: "manual", created_at: "2026-11-13" }] } : null;
}

// Gateway o'rinbosari: adm.* — yuqoridagi ma'lumot; boshqa amallar — namunaviy jadval (ekranni ko'rish uchun)
export function doyseCall(a: string, p: Record<string, unknown>): Record<string, unknown> {
  if (a === "adm.overview") return { ok: 1, ...doyseOverview };
  if (a === "adm.users") return { ok: 1, list: doyseSearch(p.tg ? { tg: Number(p.tg) } : { name: String(p.q ?? "") }) };
  if (a === "adm.user") return { ok: 1, user: doyseUser(Number(p.tg)) };
  if (a === "adm.journal") return { ok: 1, list: journal };
  if (a === "adm.home") return { ok: 1, day: "2026-11-15", rev: 392000, rev_n: 5, rev_y: 330000, new: 31, new_y: 24, prem: 25, active: 480, active_y: 452,
    rev14: [220, 260, 180, 310, 340, 270, 240, 330, 590, 280, 300, 320, 330, 392].map((k, i) => ({ d: `2026-11-${String(2 + i).padStart(2, "0")}`, s: k * 1000 })) };
  if (a === "adm.queue") return { ok: 1,
    pays: [{ id: "m81", pk: "a:104:Dilnoza Karimova", gr: "104", name: "Dilnoza Karimova", amount: 99000, days: 30, ts: Date.now() - 40 * 60e3, photos: 1 },
      { id: "m82", pk: "a:105:Bekzod Nazarov", gr: "105", name: "Bekzod Nazarov", amount: 50000, days: 30, ts: Date.now() - 70 * 60e3, photos: 0 }],
    hist: [{ pk: "a:105:Bekzod Nazarov", status: "cancel", n: 1 }],
    jreq: [{ id: "q1", pk: "a:105:Zarina", tg: 700100200, name: "Zarina Yusupova", gr: "105", ts: Date.now() - 2 * 3600e3 }],
    tq: [{ tg: 650400300, name: "Nodira Saidova", src: "sayt", ish: "TDYU o'qituvchisi", tel: "+··········17", ts: Date.now() - 26 * 3600e3, groups: [] }],
    ak: [{ id: "A1", tg: 1912830573, name: "Sardor Karimov", kurs: "Jinoyat huquqi", matn: "Sertifikat so'rayman", ts: Date.now() - 5 * 3600e3, st: "new" }] };
  if (a === "adm.groups") return { ok: 1, list: ["103", "104", "105", "dhn"] };
  if (a === "ust.pul") return { ok: 1, list: [{ tg: 650400300, ism: "Fayzbek Tursunov", bal: 214000, n: 6 }] };
  if (a === "pay.photo") return { ok: 1, n: 1, img: CHEK };
  const M = V2D[a]; if (M) return { ok: 1, ...(typeof M === "function" ? M(p) : M) };
  if (a === "fan.st") return { ok: 1, list: [{ id: "jh", n: "Jinoyat huquqi", st: "open" }, { id: "dhn", n: "Davlat va huquq nazariyasi", st: "open" }, { id: "kh", n: "Konstitutsiyaviy huquq", st: "soon" }] };
  if (a === "adm.bot.list") return { ok: 1, langs: ["uz", "ru", "en"], list: [
    { k: "menu", uz: { def: "📋 Asosiy menyu", cur: null }, ru: { def: "📋 Главное меню", cur: null }, en: { def: "📋 Main menu", cur: null } },
    { k: "done", uz: { def: "✅ Tayyor! {n} · {g} guruh.\n\nSeminar boshlanganda shu yerga xabar keladi.", cur: "✅ Tayyor, {n}! {g} guruhiga qo'shildingiz." }, ru: { def: "✅ Готово! {n} · группа {g}.", cur: null }, en: { def: "✅ Done! {n} · group {g}.", cur: null } },
    { k: "askName", uz: { def: "✍️ Familiya va ismingizni yozing (masalan: <i>Karimov Aziz</i>).", cur: null }, ru: { def: "✍️ Напишите фамилию и имя.", cur: null }, en: { def: "✍️ Type your last and first name.", cur: null } },
  ] };
  if (a === "adm.bot.set") return p.v === "faqat {n}" ? { err: "o'rinbosarlar: kerak {g,n}, bor {n}" } : { ok: 1, cur: p.v || null };
  if (a === "bc.count") return { ok: 1, n: 1834, off: 112 };
  if (a === "plan.get") return { ok: 1, plan: { price: 19990, was: 100000, vip_was: 300000, vip_price: 49990, days: 30, yr_price: 690000, yr_days: 365, yr_on: 1, trial: 3, stars: 500, sale_pct: 0, sale_until: 0, payme: 1, click: 0, manual_on: 1, stars_on: 1, manual: "Karta: 8600 **** **** 1234 (Sulton J.)" }, stat: { act: 1204, tri: 88, sum: 41250000, stars: 12 } };
  if (a === "pay.list" && p.status === "paid") return { ok: 1, list: [{ id: "m80", gr: "dhn", name: "Sardor Karimov", method: "payme", amount: 99000, days: 30, status: "paid", ts: Date.now() - 864e5, done: Date.now() - 864e5 }] };
  if (a === "pay.list" && p.status) return { ok: 1, list: [] };
  if (a === "pay.list") return { ok: 1, list: [
    { id: "m81", gr: "101", name: "Madina Yusupova", method: "manual", amount: 99000, days: 30, status: "pending", note: "chek", ts: 1794600000000, done: null },
    { id: "m80", gr: "dhn", name: "Sardor Karimov", method: "payme", amount: 99000, days: 30, status: "paid", note: "", ts: 1794500000000, done: 1794500100000 },
  ] };
  return { ok: 1, mock: 1, a, list: [{ id: 1, nomi: "Namuna yozuv", holat: "faol" }, { id: 2, nomi: "Ikkinchi yozuv", holat: "o'chiq" }] };
}

// chek rasmi o'rnida: sodda SVG (lokal ko'rinish)
const CHEK = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="300" height="420" fill="#fff"/><text x="20" y="40" font-size="20" font-family="sans-serif">CHEK (namuna)</text><text x="20" y="90" font-size="16" font-family="sans-serif">99 000 so\'m</text><text x="20" y="120" font-size="14" font-family="sans-serif">8600 **** 1234</text></svg>');

const journal = [
  { k: "aj_2", t: 1794673900000, side: "doyse", who: { email: "egasi@doyse.uz", tg: 1912830573 }, a: "sub.grant", p: { pk: "a:104:Sardor Karimov", days: 7, note: "yakshanba chempionati" }, j: { before: { premium: "yo'q" }, after: { premium: "+7 kun" } }, ok: 1 },
  { k: "aj_1", t: 1794670000000, side: "aplus", who: { email: "egasi@doyse.uz", tg: 1912830573 }, a: "approvePayment", p: { id: "a1f0…" }, ok: 1 },
  { k: "aj_0", t: 1794660000000, side: "doyse", who: { email: "egasi@doyse.uz", tg: 1912830573 }, a: "bc.send", p: { aud: "prem", text: "Ertaga 10:00 da jonli seminar…" }, j: { n: 1204, sample: "Ertaga 10:00 da jonli seminar…" }, ok: 1 },
];

export function aplusCall(a: string, p: Record<string, unknown>): Record<string, unknown> {
  if (a === "r.overview") return { ok: 1, ...aplusOverview };
  if (a === "r.find") return { ok: 1, list: aplusSearch(p.tg ? { tg: Number(p.tg) } : { name: String(p.q ?? "") }) };
  if (a === "r.bytg") return { ok: 1, user: aplusUser(Number(p.tg)) };
  if (a === "r.payments" && p.status && p.status !== "pending") return { ok: 1, list: p.status === "paid" ? [
    { id: 400, user_id: "u3", provider: "payme", amount_uzs: 99000, status: "paid", plan_code: "oy1", created_at: "2026-11-14T08:00:00Z", paid_at: "2026-11-14T08:01:00Z", profiles: { full_name: "Madina Yusupova", telegram_username: "madina_y", telegram_id: 700100200 } }] : [] };
  if (a === "r.payments") return { ok: 1, list: [
    { id: 412, user_id: "u1", provider: "manual", amount_uzs: 99000, months: 1, status: "pending", plan_code: "oy1", receipt_path: "u1/412.jpg", created_at: new Date(Date.now() - 14 * 60e3).toISOString(), profiles: { full_name: "Jasur Tursunov", telegram_username: "jasur_t", telegram_id: 1912830573, fake_receipts: 0 } },
    { id: 411, user_id: "u2", provider: "manual", amount_uzs: 49000, months: 1, status: "pending", plan_code: "oy3", receipt_path: "u2/411.jpg", created_at: new Date(Date.now() - 3600e3).toISOString(), profiles: { full_name: "Sardor Aliyev", telegram_username: null, telegram_id: null, fake_receipts: 1 } },
  ] };
  if (a === "r.stats") return { ok: 1, stats: { ...aplusOverview, rev_today: 882000, new_today: 15, premium_active: 293, active_today: 622, active_yesterday: 590 } };
  if (a === "r.daily") return { ok: 1, rev14: [420, 460, 400, 600, 700, 600, 520, 660, 1020, 600, 640, 690, 750, 882].map((k, i) => ({ d: `2026-11-${String(2 + i).padStart(2, "0")}`, s: k * 1000 })) };
  if (a === "r.plans") return { ok: 1, list: [{ code: "oy1", title: "1 oy", months: 1, price_uzs: 99000, is_active: true }, { code: "oy3", title: "3 oy", months: 3, price_uzs: 249000, is_active: true }, { code: "imtihongacha", title: "Sertifikatgacha", months: 6, price_uzs: 399000, is_active: false }] };
  if (a === "r.promo") return { ok: 1, list: [{ code: "YAKSHANBA7", kind: "days", days: 7, used: 41, max_uses: 100, active: true, expires_at: "2026-11-30T00:00:00Z" }, { code: "BAHOR20", kind: "discount", pct: 20, used: 12, active: false }] };
  if (a === "r.reports") return { ok: 1, list: [{ id: 31, message: "javob kaliti noto'g'ri", status: "open", question_id: 2318, created_at: new Date(Date.now() - 3 * 3600e3).toISOString(), profiles: { full_name: "Laylo Qodirova" } }] };
  if (a === "r.shares") return { ok: 1, month: "2026-11", list: [{ amount_uzs: 300000, group_requests: { groups: { name: "LEADER", teacher_id: "t1" } } }] };
  if (a === "r.groups") return { ok: 1, list: [{ id: 12, name: "LEADER" }, { id: 14, name: "MAGIC" }] };
  if (a === "r.receipt") return { ok: 1, url: CHEK, pdf: false };
  const M = V2A[a]; if (M) return { ok: 1, ...(typeof M === "function" ? M(p) : M) };
  if (a === "r.user") return { ok: 1, profile: { full_name: String(p.id).endsWith("29") ? "Jasur Tursunov" : "Madina Yusupova", telegram_id: String(p.id).endsWith("29") ? null : 700100200, telegram_username: "madina_y", role: "student", created_at: "2026-05-02", phone: "+998901234517", last_active_on: "2026-11-15", blocked_reason: null }, payments: [
    { id: 9, provider: "payme", amount_uzs: 99000, status: "paid", plan_code: "oy1", created_at: "2026-11-03T10:00:00Z" }, { id: 7, provider: "manual", amount_uzs: 49000, status: "paid", plan_code: "oy1", created_at: "2026-10-14T10:00:00Z" }] };
  if (a === "r.bottexts") return { ok: 1, texts: { welcome: "Assalomu alaykum! A+ Huquq ga xush kelibsiz." } };
  if (a === "r.broadcasts") return { ok: 1, list: [{ id: 7, title: "Imtihon oldidan", text: "Ertaga sinov imtihoni — 10:00 da boshlanadi.", status: "draft", target_count: 2140 }] };
  if (a.startsWith("r.")) return { ok: 1, mock: 1, list: [{ id: 1, nomi: "A+ namuna", holat: "faol" }] };
  return { ok: 1, result: null };
}
