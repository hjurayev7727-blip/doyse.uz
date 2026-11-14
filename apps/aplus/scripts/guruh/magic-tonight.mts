/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// MAGIC 09.10 kechqurun: tanishtiruv (pin) → dastur album + PDF (pin) → shaxsiy xabarlar → (bilim darajasi quizi alohida: --quiz)
// npx tsx --conditions=react-server scripts/guruh/magic-tonight.mts [--dry] [--quiz]
process.loadEnvFile(".env.local");
const DRY = process.argv.includes("--dry");
const GROUP = 3, CHAT = -1004370276193, TODAY = "2026-10-09";
const STAFF = new Set([1912830573, 553509989]);
const BOT = "https://t.me/aplushuquq_bot";
const { createClient } = await import("@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clean = (name: string, username?: string | null) => {
  const c = name.split(/\d/)[0].replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\s'ʻʼ‘’-]/gu, "").replace(/\s+-?\s*$/, "").replace(/\s+/g, " ").trim();
  return c.length >= 2 && c.length <= 40 && c.length >= [...name.trim()].length * 0.5 ? c : username ? `@${username}` : c || "do‘stimiz";
};
const tag = (id: number, n: string) => `<a href="tg://user?id=${id}">${esc(n)}</a>`;
const show = (t: string) => console.log("\n──────── " + t.split("\n")[0].replace(/<[^>]+>/g, "") + " ────────\n" + t.replace(/<a href="tg:\/\/user\?id=\d+">([^<]*)<\/a>/g, "@$1").replace(/<[^>]+>/g, ""));

// Kimlar: ilovadagi a'zolar + Telegram guruhidagilar (ustozsiz)
const { data: mem } = await db.from("group_members").select("user_id, profiles!inner(full_name, telegram_id, telegram_username, diagnostic_at)").eq("group_id", GROUP);
const { data: tgm } = await db.from("tg_group_members").select("tg_user_id, name, username").eq("chat_id", CHAT).eq("status", "member");
const people = new Map<number, string>();
for (const m of mem ?? []) { const p = (m as any).profiles; if (p.telegram_id && !STAFF.has(Number(p.telegram_id))) people.set(Number(p.telegram_id), clean(p.full_name, p.telegram_username)); }
for (const r of tgm ?? []) if (!STAFF.has(Number(r.tg_user_id))) people.set(Number(r.tg_user_id), clean(r.name, r.username));
const all = [...people].map(([id, n]) => tag(id, n)).join(", ");

const intro = [
  "📌 <b>Xush kelibsiz, A+ chilar!</b>",
  all,
  "",
  "Siz <b>A+ Huquqshunoslik kursi</b>dasiz — milliy sertifikatga 23-dekabrgacha birga tayyorlanamiz.",
  "",
  "<b>Dastur — 4 modul, 22-dekabrgacha</b>",
  "1. 8-sinf: davlat ramzlari, partiyalar, Vazirlar Mahkamasi, advokatura, fuqarolik",
  "2. 9-sinf: Konstitutsiya, saylov, prokuratura, sudlar, o‘zini o‘zi boshqarish",
  "3. 10-sinf: fuqarolik va oila huquqi, iste’molchi va mualliflik huquqi, inson huquqlari, ombudsman",
  "4. 11-sinf: mehnat, ma’muriy va jinoyat huquqi, jinoyat protsessi, tabiat muhofazasi, budjet va soliq",
  "Har shanba — sertifikat formatidagi test, modul oxirida yakuniy test. Oxirgi kunlar — to‘liq sinovlar va xatolar ustida ishlash.",
  "",
  "<b>Kunlik tartib (Du–Ju)</b>",
  "06:00 — kun rejasi va o‘qish materiali (qo‘llanma + kitob)",
  "09:00 — kunlik test",
  "14:00 — uy vazifasi",
  "20:00 — kim bajardi, kim yo‘q",
  "21:00 — jonli quiz shu guruhda",
  "Shanba — haftalik test. Yakshanba — dam.",
  "",
  "<b>Qoidalar</b>",
  "• Har topshiriq o‘sha kuni 23:59 gacha. O‘tib ketsa — qarz.",
  "• Bajarmaganlar ismi bilan e’lon qilinadi. Bunga yo‘l qo‘ymang 😉",
  "• Hammasi ilovada — har post tagidagi tugma bitta bosishda ochadi.",
  "",
  "📄 Kunma-kun dastur — keyingi xabarda: har kuni qaysi qonun, darslikning qaysi darslari va kitobning qaysi betlari. Mavzularni birma-bir ko‘rib chiqing.",
  "",
  "Diagnostikani yechmagan bo‘lsangiz — pastdagi tugma ochadi; yechgan bo‘lsangiz — natijangiz va zaif mavzularingizni ko‘rsatadi.",
  "",
  "<b>Bugun</b> — bilim darajasi quizi: butun kursdan 30 savol. Kurs oxirida xuddi shu savollar bilan o‘sishingizni o‘lchaymiz.",
  "<b>Ertaga 06:00</b> — birinchi dars: №2 Davlat bayrog‘i + №3 Davlat gerbi. Boshladik! 💪",
  "",
  "— A+ jamoasi",
].join("\n");

// Shaxsiy: ism, diagnostika natijasi (zaif mavzular), bugungi birinchi qadam
async function weak(uid: string): Promise<{ pct: number | null; topics: string[] }> {
  const { data: at } = await db.from("attempts").select("id, raw_score").eq("user_id", uid).eq("label", "diagnostic").not("finished_at", "is", null).order("started_at", { ascending: false }).limit(1).maybeSingle();
  if (!at) return { pct: null, topics: [] };
  const { data: ans } = await db.from("attempt_answers").select("is_correct, questions!inner(topics(title))").eq("attempt_id", at.id);
  const by = new Map<string, { ok: number; n: number }>();
  for (const a of ans ?? []) { const t = (a as any).questions?.topics?.title; if (!t || /^[\d§]/.test(t)) continue; const v = by.get(t) ?? { ok: 0, n: 0 }; v.n++; if (a.is_correct) v.ok++; by.set(t, v); }
  const topics = [...by].filter(([, v]) => v.ok < v.n).sort((x, y) => x[1].ok / x[1].n - y[1].ok / y[1].n).slice(0, 3).map(([t]) => t);
  return { pct: Math.round(Number(at.raw_score ?? 0)), topics };
}
const personal: { uid: string; tg: number; text: string; inTg: boolean }[] = [];
const T = process.env.TELEGRAM_BOT_TOKEN!;
for (const m of mem ?? []) {
  const p = (m as any).profiles;
  if (!p.telegram_id || STAFF.has(Number(p.telegram_id))) continue;
  const st = (await (await fetch(`https://api.telegram.org/bot${T}/getChatMember`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: CHAT, user_id: p.telegram_id }) })).json() as any).result?.status;
  const inTg = st === "member" || st === "administrator" || st === "creator";
  const w = await weak(m.user_id);
  const name = clean(p.full_name, p.telegram_username);
  const text = [
    `👋 <b>${esc(name)}, A+ ga xush kelibsiz!</b>`,
    "",
    "Kursimiz boshlandi — «FAQAT A+ MAGIC GROUP».",
    ...(w.pct !== null ? ["", `📊 Diagnostikangiz: <b>${w.pct}%</b>.${w.topics.length ? ` Zaif mavzular: ${w.topics.map(esc).join(", ")} — kursda aynan shularga alohida e’tibor beramiz.` : ""}`] : ["", "📊 Diagnostikani hali yechmagansiz — 7 daqiqa, zaif mavzularingizni topadi."]),
    "",
    inTg ? "Guruhda kunma-kun dastur tashlandi — mavzularni ko‘rib chiqing." : "Birinchi qadam — Telegram guruhiga qo‘shiling (havola pastda), u yerda kunma-kun dastur bor.",
    "Bugun kechqurun — bilim darajasi quizi, ertaga 06:00 da birinchi dars. Kutaman!",
  ].join("\n");
  personal.push({ uid: m.user_id, tg: Number(p.telegram_id), text, inTg });
}

if (DRY) {
  show(intro); console.log("[tugma: 🎯 Diagnostika / natijam] [PIN]");
  console.log("\n[album: dastur-1..9.png] [PDF: A+ MAGIC — kurs dasturi.pdf — PIN]");
  for (const p of personal) { show(p.text); console.log(p.inTg ? "[tugma: 📚 Dars bo‘limi]" : "[tugma: ➕ Guruhga qo‘shilish] [📚 Dars bo‘limi]"); }
  process.exit(0);
}

const G = await import("../../src/lib/guruh");
const { notifyUser, botApi } = await import("../../src/lib/bot/server");
const api = botApi()!;
const { data: g } = await db.from("groups").select("id, name, tg_chat_id, free_code, teacher_id, quiz_days").eq("id", GROUP).single();
if (process.argv.includes("--quiz")) { console.log("quiz", await G.startQuiz(g as any, TODAY)); process.exit(0); }
if (!process.argv.includes("--shaxsiy")) {
const m1 = await api.call<{ message_id: number }>("sendMessage", { chat_id: CHAT, text: intro, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: [[{ text: "🎯 Diagnostika / natijam", url: `${BOT}?startapp=diagnostika` }]] } });
await api.call("pinChatMessage", { chat_id: CHAT, message_id: m1.message_id, disable_notification: false }).catch((e: Error) => console.error("pin", e.message));
console.log("tanishtiruv", m1.message_id);
// Dastur: rasmlar (album) + PDF, PDF qadaladi
const { readFileSync } = await import("node:fs");
const DIR = "dizayn/magic-dastur/";
const fd = new FormData();
fd.append("chat_id", String(CHAT));
fd.append("media", JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ({ type: "photo", media: `attach://p${i}`, ...(i === 1 ? { caption: "📅 <b>Kurs dasturi — kunma-kun</b> (10-oktabr – 22-dekabr)", parse_mode: "HTML" } : {}) }))));
for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9]) fd.append(`p${i}`, new Blob([readFileSync(`${DIR}dastur-${i}.png`)], { type: "image/png" }), `dastur-${i}.png`);
const alb = (await (await fetch(`https://api.telegram.org/bot${T}/sendMediaGroup`, { method: "POST", body: fd })).json()) as any;
console.log("album", alb.ok, alb.description ?? "");
const fd2 = new FormData();
fd2.append("chat_id", String(CHAT));
fd2.append("caption", "📄 Dastur PDF — yuklab oling, telefoningizda saqlab qo‘ying.");
fd2.append("document", new Blob([readFileSync(`${DIR}MAGIC_DASTUR.pdf`)], { type: "application/pdf" }), "A+ MAGIC — kurs dasturi.pdf");
const doc = (await (await fetch(`https://api.telegram.org/bot${T}/sendDocument`, { method: "POST", body: fd2 })).json()) as any;
console.log("pdf", doc.ok, doc.description ?? "");
if (doc.ok) await api.call("pinChatMessage", { chat_id: CHAT, message_id: doc.result.message_id, disable_notification: true }).catch((e: Error) => console.error("pin2", e.message));
}
for (const p of personal) {
  let invite: string | null = null;
  if (!p.inTg) invite = (await api.call<{ invite_link: string }>("createChatInviteLink", { chat_id: CHAT, member_limit: 1, expire_date: Math.floor(Date.now() / 1000) + 3 * 86400, name: `magic-${p.tg}` }).catch(() => null))?.invite_link ?? null;
  const ok = await notifyUser(p.uid, p.text, { text: "📚 Dars bo‘limi", path: "/app/dars" }, invite ? [[{ text: "➕ Guruhga qo‘shilish", url: invite }]] : undefined);
  console.log("shaxsiy", p.tg, ok);
}
