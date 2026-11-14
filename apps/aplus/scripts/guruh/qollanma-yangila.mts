/* eslint-disable @typescript-eslint/no-explicit-any -- Telegram API javoblari, bir martalik skript */
// Pin qilingan qo'llanma postini bitta bosishda ochiladigan Mini App havolasiga o'tkazish (asosiy Mini App yoqilgach),
// albomning 2- va 8-kadrlarini almashtirish. npx tsx scripts/guruh/qollanma-yangila.mts <albom_papka>
import { readFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const T = process.env.TELEGRAM_BOT_TOKEN!;
const CHAT = -1004432841744, POST = 3373, OLD = 3358, FIRST = 3365;
const APP = "https://t.me/aplushuquq_bot?startapp=q_f46e0d4846db";
const kb = { inline_keyboard: [[{ text: "📚 Darsni ochish", url: APP }]] };
async function tg(m: string, p: Record<string, unknown> | FormData) {
  const isForm = p instanceof FormData;
  const b = (await (await fetch(`https://api.telegram.org/bot${T}/${m}`, { method: "POST", ...(isForm ? { body: p } : { headers: { "content-type": "application/json" }, body: JSON.stringify(p) }) })).json()) as any;
  if (!b.ok) throw new Error(`${m}: ${b.description}`);
  return b.result;
}
// Albom birinchi rasmi (caption faqat unda) — id to'g'riligini tekshirish
const first = await tg("editMessageCaption", { chat_id: CHAT, message_id: FIRST, parse_mode: "HTML", caption: "📚 <b>Yangilik: endi hammasi «Dars» bo‘limida</b>\n\n8 rasmda qisqa qo‘llanma — varaqlab ko‘ring 👉\nPin qilingan postdagi tugma — bir bosishda." });
if (!first.media_group_id) throw new Error("3365 albom emas");
for (const [id, file] of [[FIRST + 1, "f02.jpg"], [FIRST + 7, "f08.jpg"]] as const) {
  const f = new FormData();
  f.set("chat_id", String(CHAT)); f.set("message_id", String(id));
  f.set("pic", new Blob([readFileSync(`${process.argv[2]}/${file}`)], { type: "image/jpeg" }), file);
  f.set("media", JSON.stringify({ type: "photo", media: "attach://pic" }));
  const r = await tg("editMessageMedia", f);
  if (r.media_group_id !== first.media_group_id) throw new Error(`${id} boshqa albom`);
}
await tg("editMessageText", {
  chat_id: CHAT, message_id: POST, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: kb,
  text: `📌 <b>Bugundan ish tartibi</b>

1️⃣ Pastdagi tugmani bosing — ilova darhol <b>Dars</b> bo‘limida ochiladi (parol kerak emas)
2️⃣ Kun kartasi: O‘qish → Kunlik test → Uy vazifasi → Jonli quiz
3️⃣ Uy vazifasi: <b>50 test + 20 yozma</b> — imtihonning 36–45-topshiriqlari kabi qisqa javobli savollar
4️⃣ Muddat o‘tsa — «Qarzlar»da ochiq turadi, lekin ball yarmi yoziladi
5️⃣ 21:00 — jonli quiz shu guruhda, natija Dars bo‘limida ham chiqadi
6️⃣ Juma 20:00 — haftalik guruh reytingi

⏰ <b>Bugun:</b> Kunlik test (35 savol) — 23:59 gacha · Uy vazifasi — ertaga 23:59 gacha
⚠️ <b>Juma, 9-okt:</b> ★ 2-modul yakuniy testi

ℹ️ Kechagi postdagi 5 ta kazus bekor qilindi — yozma qism endi Uy vazifasi ichida. Javob yozganlar, rahmat: javoblaringiz saqlangan.`,
});
await tg("editMessageReplyMarkup", { chat_id: CHAT, message_id: OLD, reply_markup: kb }).catch((e) => console.error("old", (e as Error).message));
console.log("yangilandi");
