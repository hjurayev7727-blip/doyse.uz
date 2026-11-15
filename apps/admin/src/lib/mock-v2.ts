// v2 ekranlari (Guruhlar, Kontent, Xabarlar, Statistika, Sozlamalar) uchun lokal namunalar (ADMIN_MOCK=1). Ism va raqamlar o'ylab topilgan.
const T0 = 1794700000000, ago = (h: number) => T0 - h * 3600e3, iso = (h: number) => new Date(ago(h)).toISOString();
type P = Record<string, unknown>;
export type Mk = P | ((p: P) => P);

export const V2D: Record<string, Mk> = {
  cfg: { groups: { "104": { teams: ["Adolat", "Qonun"], masof: false, free: false, ponly: true, tmax: 6, live: null }, "105": { teams: ["Huquq", "Burch"], masof: true, free: false, ponly: false, tmax: 0, live: { room: "R5" } }, MEHMON: {} } },
  "mem.list": (p) => ({ gr: p.gr, tmax: 6, teams: [{ t: "Adolat", n: 2, list: [{ pk: "a:104:Madina Rahimova", name: "Madina Rahimova" }, { pk: "a:104:Sardor Karimov", name: "Sardor Karimov" }] }, { t: "Qonun", n: 1, list: [{ pk: "a:104:Bekzod Nazarov", name: "Bekzod Nazarov" }] }],
    none: [{ pk: "a:104:Laylo Qodirova", name: "Laylo Qodirova" }], req: [{ pk: "a:104:Zarina Yusupova", name: "Zarina Yusupova", from: "104", to: "105" }], jreq: [{ id: "q1", pk: "x", tg: 700100200, name: "Dilnoza Karimova", gr: p.gr, ts: ago(2) }] }),
  "grp.link": (p) => ({ gr: p.gr, code: "abc123", url: "https://t.me/doyse_uz_bot?startapp=j_abc123", tmax: 6, masof: p.gr === "105" ? 1 : 0 }),
  "stud.list": { list: [{ name: "Madina Rahimova", sem: 9, pts: 1240, flags: [] }, { name: "sardor karimov", sem: 7, pts: 980, flags: ["fmt"] }] },
  "sub.list": { list: [{ gr: "104", name: "Madina Rahimova", until: T0 + 39 * 864e5, src: "payme", on: 1 }] },
  "tch.list": { list: [{ id: "t1", name: "Fayzbek Tursunov", groups: ["104", "105"], on: 1, tg: 650400300 }, { id: "t2", name: "Gulnora Aliyeva", groups: ["103"], on: 0 }] },
  "tch.reqs": { list: [{ tg: 650400301, name: "Nodira Saidova", src: "sayt", ish: "TDYU o'qituvchisi", ts: ago(26), groups: [] }, { tg: 650400302, name: "Akmal Ergashev", ts: ago(50), groups: ["104"] }] },
  "ust.list": { list: [{ tg: 650400300, ism: "Fayzbek Tursunov", ish: "TDYU", holat: "ok", cls: 3, vip_until: T0 + 20 * 864e5 }, { tg: 650400303, ism: "Olim Usmonov", ish: "Maktab №12", holat: "kut", cls: 0, vip_until: 0 }] },
  "dhn.topics.get": (p) => ({ fan: p.fan, open: ["d01", "d02"], all: [{ t: "d01", n: "Davlat tushunchasi" }, { t: "d02", n: "Huquq manbalari" }, { t: "d03", n: "Huquqiy munosabatlar" }] }),
  "qz.list": { total: 2, page: 1, per: 30, items: [
    { id: "q12", t: "m02", q: "Jinoyat qonunining vaqt bo'yicha amal qilishi qaysi moddada?", o: ["13-modda", "12-modda", "14-modda", "11-modda"], e: "JK 13-moddasi qonunning vaqt bo'yicha amal qilishini belgilaydi.", s: "13", l: 2, st: "" },
    { id: "qe7", t: "m05", q: "Zaruriy mudofaa chegarasidan chiqish qachon bo'ladi?", o: ["Tajovuzga mutanosib bo'lmaganda", "Har doim", "Hech qachon", "Faqat kechasi"], e: "Mudofaa tajovuz xavfiga mutanosib bo'lishi kerak.", l: 3, st: "new" }] },
  "qr.list": { open: 1, list: [{ k: "qr_1", t: ago(3), name: "Laylo Qodirova", gr: "104", id: "q12", q: "Jinoyat qonunining vaqt bo'yicha amal qilishi…", txt: "Javob 13-modda emas, 14 bo'lishi kerak", st: "new" }] },
  "ug.cat": { list: [{ id: "u1", title: "Konstitutsiya viktorinasi", type: "quiz", by: "Akmal", p: 412, feat: 1, rep: null }, { id: "u2", title: "Huquq atamalari", type: "pair", by: "Sevara", p: 88, feat: 0, rep: { n: 2, L: [{ why: "xato javob" }] } }] },
  "news.get": { list: [{ id: "n1", t: "Yangi fan: Konstitutsiyaviy huquq", d: "Bugundan ochiq — 947 ta savol.", tag: "Yangilik", until: 0 }] },
  "news.drafts": { list: [{ id: "d1", t: "Yakshanba chempionati g'olibi — Madina", d: "1240 ball bilan birinchi o'rin", kind: "win", ts: ago(20) }] },
  "g31.adm": { games: [{ id: "yomgir", n: "Yomg'ir", st: "open", at: "" }, { id: "zanjir", n: "Zanjir", st: "soon", at: "2026-11-25" }] },
  "ug.queue": { list: [{ id: "u3", title: "Mehnat huquqi juftliklari", type: "pair", by: "Sevara", c: ago(5) }] },
  "vid.queue": { list: [{ id: "v1", title: "Jinoyat tarkibi — 8 daqiqada", key: "jh-m03", by: "Fayzbek", qs: [{}, {}, {}] }] },
  "bc.list": { list: [{ id: "bc_1", text: "Ertaga 10:00 da jonli seminar — kechikmang!", aud: "Premium", sent: 1204, skipped: 12, ts: ago(30), last: ago(30) }] },
  "dhn.gp.status": { on: 1 },
  "dhn.back.list": { kicked: 14, list: [{ id: 700100211, nm: "Kamola Rasulova" }], text: "Assalomu alaykum, {ism}! DHN guruhiga qaytishingiz mumkin.", sent: null },
  "pn.today": { day: "2026-11-15", active: 480, prem: 25, newU: 31, revDay: 392000, revMon: 41250000, qr: 1, alerts: { err: 2, rr: 0, req: 0, obLeft: 0 },
    a7: [310, 352, 401, 380, 455, 470, 480].map((n, i) => ({ day: `2026-11-${9 + i}`, n })), live: [{ gr: "105", room: "R5", pend: [{}] }], sems: [{ id: 1, gr: "104", ts: ago(4), mid: "m03", n: 18 }] },
  "teacher.daily": { day: "2026-11-15", msgs: ["<b>104-guruh</b>: 18/22 faol, 1 seminar (o'rtacha 71%)", "<b>105-guruh</b>: 12/15 faol"] },
  "act.report": { rows: [{ name: "Madina Rahimova", tg: 700100200, team: "Adolat", att: 9, total: 11, rate: 82, semAvg: 74, acc: 81, status: "faol" }, { name: "Bekzod Nazarov", team: "Qonun", att: 4, total: 11, rate: 36, semAvg: 41, acc: 55, status: "nofaol" }] },
  "act.inactive": { list: [{ name: "Bekzod Nazarov", team: "Qonun", idle: 9, why: ["2 seminar qoldirgan", "9 kun kirmagan"] }] },
  "dhn.report": { rows: [{ name: "Madina Rahimova", n: 412, acc: 81, done: 6, level: "B" }] },
  "srv.stat": { d1ms: 14, limits: { req: 48211, d1r: 912000, d1w: 21000 }, counts: { a: 380, s: "2026-11-15" }, rooms: [{ gr: "105", room: "R5", joined: 12, idle: 1 }], errs: [{ t: ago(1), w: "tg", m: "429 Too Many Requests" }] },
  "al.list": { list: [{ k: "al_1", t: ago(2), who: "Fayzbek Tursunov", a: "ses.open", d: { gr: "104" }, ok: 1 }] },
  "sayt.stats": { games: 120, pub: 84, wait: 1, newDay: 3, ugPlays: 9120, reports: 2, ai: { usd: 4.2, n: 311 } },
  "liga.rebuild": { dry: 1, diff: { Adolat: { old: 1240, new: 1260, delta: 20 }, Qonun: { old: 980, new: 980, delta: 0 } } },
  "arch.list": { list: [{ id: 1, gr: "104", d: "2026-11-14", mnom: "Jinoyat tarkibi", room: "R4" }] },
  "arch.orphans": { list: [] },
  "bk.snaps": { list: [{ day: "2026-11-15-auto-0300", k: 412, a: 380, p: 2210 }] },
  "tg.status": { token: 1, wh: { url: "https://doyse.uz/api/tg", pending: 0 }, queue: 0, req: 1, users: { s: 1834, t: 6, b: 112 }, chats: [{ gr: "104", title: "DOYSE 104" }] },
  "pay.selftest": { ready: 1, cfg: { merchant: true, key: true, live: true, visible: true, endpoint: "https://doyse.uz/api/pay/payme" } },
};

export const V2A: Record<string, Mk> = {
  "r.group": { members: [{ user_id: "u4", name: "Madina Rahimova", paid_until: "2026-12-05", last_day: "2026-11-15", done: 7, avg: 78 }, { user_id: "u1", name: "Jasur Tursunov", paid_until: "2026-11-18", last_day: "2026-11-10", done: 3, avg: 52 }], active7: 1, done7: 10, expiring: 1 },
  "r.requests": { list: [{ id: 5, full_name: "Zarina Yusupova", groups: { name: "MAGIC" }, option_code: "oy1", created_at: iso(1) }] },
  "r.staff": { list: [{ id: "t1", full_name: "Fayzbek Tursunov", role: "teacher", perms: ["support"], teacher_share: 30 }] },
  "r.contests": { list: [{ id: 3, title: "Yakshanba chempionati", starts_at: "2026-11-22T15:00:00Z", ends_at: "2026-11-22T15:30:00Z", duration_min: 30, is_premium: false },
    { id: 2, title: "Haftalik blits", starts_at: "2026-11-08T15:00:00Z", ends_at: "2026-11-08T15:30:00Z", duration_min: 30, is_premium: true, results_posted_at: "2026-11-08T16:00:00Z" }] },
  "r.announcements": { list: [{ id: 4, title: "Sertifikatgacha tarif — 20% chegirma", body: "Faqat shu hafta", tag: "aksiya", audience: "free", status: "active", views: 1840, color: "gold" }] },
  "r.leads": { list: [{ id: 9, name: "Sardor", temp: "hot", summary: "Premium narxi va to'lov usuli", draft: "Assalomu alaykum! Premium oyiga 99 000 so'm, Payme yoki karta orqali…", status: "pending" }] },
  "r.support": { list: [{ id: 1, created_at: iso(1), role: "user", body: "Testim saqlanmadi", handoff: true, profiles: { full_name: "Laylo Qodirova" } }] },
  "r.partners": { sources: [{ source: "tg_kanal", users: 120, payers: 9, revenue: 891000 }], referrers: [{ user_id: "u4", full_name: "Madina Rahimova", invited: 6, paid: 2, partner: false }], spend: [{ source: "tg_kanal", amount_uzs: 500000 }] },
  "r.settings": { list: [{ key: "manual_payment", value: { card: "8600 **** **** 1234", holder: "S. Jurayev" } }, { key: "payme", value: { enabled: true } }, { key: "billing", value: { test: true } }, { key: "exam_date", value: "2027-03-15" }] },
  "r.log": { list: [{ id: 1, created_at: iso(3), action: "payment.approve", target_id: "412", meta: { amount: 99000 } }] },
};
