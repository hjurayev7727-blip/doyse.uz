/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// SUPER 10.10 start (12-poll): 1) tanishtiruv (pin) 2) dastur albomi + PDF (pin) 3) bilim darajasi testi 4) bugungi dars posti + PDF
// 5) 09:00/14:00 topshiriq postlari (muddat yakshanba 23:59) 6) mavjud a'zolarga shaxsiy reja (lib/care.ts welcomeCare).
// Avval: migratsiya 101 + super-setup.mts. --dry: Telegram'ga hech narsa ketmaydi va bazaga yozilmaydi, matnlar konsolda.
// NEXT_PUBLIC_SITE_URL=https://aplushuquq.vercel.app npx tsx --conditions=react-server scripts/guruh/super-start.mts [--dry]
import { readFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const DRY = process.argv.includes("--dry");
// G=5 — LEADER (MAGIC kabi, shaxsiy e'tiborsiz); standart 4 — SUPER
const GROUP = Number(process.env.G ?? 4), DAY = "2026-10-10";
const CARE = GROUP === 4, NAME = CARE ? "SUPER" : "LEADER";
const CHAT = ({ 4: -1004487824847, 5: -1004437523854 } as Record<number, number>)[GROUP];
if (!CHAT) throw new Error("G faqat 4 yoki 5");
const BOT = "https://t.me/aplushuquq_bot";
const T = process.env.TELEGRAM_BOT_TOKEN!;
const plain = (t: string) => t.replace(/<a href="tg:\/\/user\?id=\d+">([^<]*)<\/a>/g, "@$1").replace(/<[^>]+>/g, "");
if (DRY) {
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: any, init?: any) => {
    const url = String(input instanceof Request ? input.url : input);
    const method = (init?.method ?? "GET").toUpperCase();
    const m = url.match(/api\.telegram\.org\/bot[^/]+\/(\w+)/);
    if (m && !/^(getChatAdministrators|getChatMember|getChat)$/.test(m[1])) {
      const body = init?.body instanceof FormData ? Object.fromEntries([...init.body.entries()].map(([k, v]: any) => [k, typeof v === "string" ? v : `<fayl ${v.name ?? ""}>`])) : JSON.parse(init?.body ?? "{}");
      const kb = body.reply_markup?.inline_keyboard ?? (typeof body.reply_markup === "string" ? JSON.parse(body.reply_markup).inline_keyboard : null);
      console.log(`\n──────── ${m[1]} ────────\n${plain(body.text ?? body.caption ?? body.media ?? "")}${body.document ? `\n[PDF ${body.document}]` : ""}${kb ? `\n[tugmalar: ${kb.flat().map((b: any) => `${b.text} → ${b.url}`).join(" | ")}]` : ""}`);
      return new Response(JSON.stringify({ ok: true, result: m[1] === "sendMediaGroup" ? [] : { message_id: 1, invite_link: "https://t.me/+x" } }), { headers: { "content-type": "application/json" } });
    }
    if (/\/rest\/v1\//.test(url) && method !== "GET") return new Response(method === "POST" ? "[]" : null, { status: method === "POST" ? 201 : 204 });
    if (/\/storage\/v1\/object\/materials\//.test(url)) return new Response(new Blob(["%PDF"]), { headers: { "content-type": "application/pdf" } });
    return real(input, init);
  }) as typeof fetch;
}
const { createClient } = await import("@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const G = await import("../../src/lib/guruh");
const { botApi } = await import("../../src/lib/bot/server");
const care = await import("../../src/lib/care");
const api = botApi()!;
const { data: g } = await db.from("groups").select("id, name, tg_chat_id, free_code, teacher_id, quiz_days").eq("id", GROUP).single();
let { data: tasks } = await db.from("assignments").select("id, kind, title, due_at, question_count, written_count, guide, course_item_id, course_items!inner(day)").eq("group_id", GROUP).eq("course_items.day", DAY);
const { data: bil } = await db.from("assignments").select("id").eq("group_id", GROUP).eq("title", care.BILIM_TITLE).maybeSingle();
// dry, setup'dan oldin: matnni ko'rish uchun MAGIC'dagi o'sha topshiriqlar (muddat yakshanba)
if (DRY && !tasks?.length) tasks = ((await db.from("assignments").select("id, kind, title, due_at, question_count, written_count, guide, course_item_id, course_items!inner(day)").eq("group_id", 3).eq("course_items.day", DAY)).data ?? []).map((t: any) => ({ ...t, due_at: "2026-10-11T18:59:59+00:00" }));
if (!tasks?.length || !bil) { console.error("Avval super-setup.mts (bugungi topshiriqlar / bilim testi yo'q)"); if (!DRY) process.exit(1); }
const { data: mem } = await db.from("group_members").select("user_id").eq("group_id", GROUP);
const { data: tgm } = await db.from("tg_group_members").select("tg_user_id, name").eq("chat_id", CHAT).eq("status", "member");
const STAFF = new Set([1912830573, 553509989]);
const all = (tgm ?? []).filter((r) => !STAFF.has(Number(r.tg_user_id))).map((r) => `<a href="tg://user?id=${r.tg_user_id}">${String(r.name).replace(/[<>&]/g, "")}</a>`).join(", ");
// 10.10 qarori: postlar birdaniga emas — har biri orasida 2 daqiqa
const gap = () => (DRY ? Promise.resolve() : new Promise((r) => setTimeout(r, 120_000)));
const send = (text: string, kb?: any[][]) => api.call<{ message_id: number }>("sendMessage", { chat_id: CHAT, text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}) });

const intro = [
  `📌 <b>Xush kelibsiz, ${NAME} guruh!</b>`,
  ...(all ? [all] : []),
  "",
  ...(CARE ? [
    "Siz <b>A+ Huquqshunoslik kursi</b>ning SUPER guruhidasiz. Milliy sertifikatga 23-dekabrgacha birga tayyorlanamiz, bu guruhda esa ustoz har biringiz bilan shaxsan ishlaydi.",
    "",
    "<b>SUPER'da qo‘shimcha nima bor</b>",
    "• Yozma javoblaringizni ustoz o‘zi tekshiradi va har biriga izoh yozadi.",
    "• Har yakshanba kechqurun botda shaxsiy hisobot: nima bajarildi, qayerda adashdingiz, kelasi haftaga 3 maqsad.",
    "• Zaif mavzularingiz bo‘yicha shaxsiy reja, har hafta yangilanadi.",
    "• Juma kuni savollaringizni yig‘amiz, ustoz dam olish kuni ovozli xabarda javob beradi.",
    "• Har kecha 20:00 hisobida har biringizga alohida bir og‘iz gap.",
  ] : [
    "Siz <b>A+ Huquqshunoslik kursi</b>ning LEADER guruhidasiz. Milliy sertifikatga 23-dekabrgacha birga tayyorlanamiz: har kuni dars, test, uy vazifasi va jonli quiz.",
  ]),
  "",
  "<b>Dastur: 4 modul, 22-dekabrgacha</b>",
  "1. 8-sinf: davlat ramzlari, partiyalar, Vazirlar Mahkamasi, advokatura, fuqarolik",
  "2. 9-sinf: Konstitutsiya, saylov, prokuratura, sudlar, o‘zini o‘zi boshqarish",
  "3. 10-sinf: fuqarolik va oila huquqi, iste’molchi va mualliflik huquqi, inson huquqlari, ombudsman",
  "4. 11-sinf: mehnat, ma’muriy va jinoyat huquqi, jinoyat protsessi, tabiat muhofazasi, budjet va soliq",
  "Har shanba sertifikat formatidagi test, modul oxirida yakuniy test. Oxirgi kunlar to‘liq sinovlar va xatolar ustida ishlash.",
  "",
  "<b>Kunlik tartib (Du–Ju)</b>",
  "06:00 kun rejasi va o‘qish materiali",
  "09:00 kunlik test",
  "14:00 uy vazifasi",
  "20:00 kim bajardi, kim yo‘q",
  "21:00 jonli quiz shu guruhda",
  CARE ? "Shanba haftalik test. Yakshanba dam olish va shaxsiy hisobot." : "Shanba haftalik test. Yakshanba dam olish.",
  "",
  "<b>Qoidalar</b>",
  "• Har topshiriq o‘sha kuni 23:59 gacha. O‘tib ketsa, qarz.",
  "• Bajarmaganlar ismi bilan e’lon qilinadi.",
  "• Hammasi ilovada: har post tagidagi tugma bitta bosishda ochadi.",
  "",
  "📄 Kunma-kun dastur keyingi xabarda: har kuni qaysi qonun, darslikning qaysi darslari va kitobning qaysi betlari.",
  "",
  "<b>Bugun</b> birinchi dars: №2 Davlat bayrog‘i va №3 Davlat gerbi. Siz uchun muddat ertaga, yakshanba 23:59 gacha. Yana bilim darajasi testi bor: 30 savol, kurs oxirida shu savollar bilan o‘sishingizni o‘lchaymiz.",
  "<b>Dushanba 06:00</b> keyingi dars: №4 Davlat madhiyasi va №6 Siyosiy partiyalar.",
].join("\n");

const bilimPost = [
  "🧭 <b>Bilim darajasi testi</b>",
  ...(all ? [all] : []),
  "",
  "Boshlashdan oldin qayerda turganingizni bilib olaylik: butun kursdan 30 ta qiyin savol, imtihon formatida. Kurs oxirida xuddi shu savollarni yana yechasiz va o‘sishingizni o‘zingiz ko‘rasiz.",
  "",
  CARE ? "Konspekt yopiq, shoshmang. Natijangizga qarab shaxsiy rejangizni tuzaman." : "Konspekt yopiq, shoshmang. Natija qaysi mavzularga ko‘proq vaqt ajratishingizni ko‘rsatadi.",
].join("\n");

const lesson = [
  "📚 <b>Birinchi dars: №2 Davlat bayrog‘i · №3 Davlat gerbi</b>",
  ...(all ? [all] : []),
  "",
  "1. O‘qish materiali (PDF, pastda): qonun matni, darslikning 1–6-darslari, kitobning 4–16-betlari",
  "2. Kunlik test (35 savol)",
  "3. Uy vazifasi (50 test + 20 yozma)",
  "",
  `Siz bugun qo‘shildingiz, shuning uchun muddat <b>ertaga, yakshanba 23:59 gacha</b>.${CARE ? " Yozma javoblaringizni o‘zim o‘qib, har biriga izoh yozaman." : ""} Yozma savollarga qisqa bo‘lsa ham o‘ylab yozing.`,
].join("\n");

// Ikkinchi marta ishga tushsa — hammasi qayta ketmasin
if (!DRY && (await db.from("bot_notices").insert({ key: `superstart:${GROUP}:${DAY}` })).error) { console.error("Allaqachon yuborilgan (bot_notices superstart)"); process.exit(1); }
const m1 = await send(intro, [[{ text: "🎯 Diagnostika / natijam", url: `${BOT}?startapp=diagnostika` }]]);
await api.call("pinChatMessage", { chat_id: CHAT, message_id: m1.message_id, disable_notification: false }).catch((e: Error) => console.error("pin", e.message));
await gap();
const DIR = CARE ? "dizayn/super-dastur/" : "dizayn/leader-dastur/";
const fd = new FormData();
fd.append("chat_id", String(CHAT));
fd.append("media", JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ({ type: "photo", media: `attach://p${i}`, ...(i === 1 ? { caption: "📅 <b>Kurs dasturi — kunma-kun</b> (10-oktabr – 22-dekabr)", parse_mode: "HTML" } : {}) }))));
for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9]) fd.append(`p${i}`, new Blob([readFileSync(`${DIR}dastur-${i}.png`)], { type: "image/png" }), `dastur-${i}.png`);
const alb = (await (await fetch(`https://api.telegram.org/bot${T}/sendMediaGroup`, { method: "POST", body: fd })).json()) as any;
console.log("album", alb.ok, alb.description ?? "");
await gap();
const fd2 = new FormData();
fd2.append("chat_id", String(CHAT));
fd2.append("caption", "📄 Dastur PDF: yuklab oling, telefoningizda saqlab qo‘ying.");
fd2.append("document", new Blob([readFileSync(`${DIR}${NAME}_DASTUR.pdf`)], { type: "application/pdf" }), `A+ ${NAME} — kurs dasturi.pdf`);
const doc = (await (await fetch(`https://api.telegram.org/bot${T}/sendDocument`, { method: "POST", body: fd2 })).json()) as any;
console.log("pdf", doc.ok, doc.description ?? "");
if (doc.ok) await api.call("pinChatMessage", { chat_id: CHAT, message_id: doc.result.message_id, disable_notification: true }).catch((e: Error) => console.error("pin2", e.message));
await gap();
await send(bilimPost, [[{ text: "▶️ Testni boshlash", url: `${BOT}?startapp=t_${bil?.id ?? 0}` }]]);
await gap();
const lm = await send(lesson, [[{ text: "📖 Bugungi dars", url: G.appLink(g as any) }]]);
const { data: hw } = await db.from("group_homeworks").select("topic, materials").eq("group_id", GROUP).eq("day", DAY).maybeSingle();
if (hw?.materials?.length) await G.sendMaterials(g as any, DAY, hw.topic, hw.materials, lm.message_id, Infinity);
for (const t of [...(tasks ?? [])].sort((a: any, b: any) => (a.kind === "quiz" ? 0 : 1) - (b.kind === "quiz" ? 0 : 1))) { await gap(); await G.taskPost(g as any, DAY, t as any); }
if (CARE) for (const m of mem ?? []) { await care.welcomeCare(GROUP, m.user_id); console.log("shaxsiy", m.user_id); }
console.log(DRY ? "\n(dry — hech narsa yuborilmadi)" : "tayyor");
