/* eslint-disable @typescript-eslint/no-explicit-any -- Telegram API javoblari, bir martalik skript */
// 7-oktabr: «FAQAT A+» guruhiga e'lon + vazifa (pin) + o'qish/takrorlash PDF
import { readFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const T = process.env.TELEGRAM_BOT_TOKEN!;
const cfg = JSON.parse(readFileSync("scripts/guruh/2026-10-07.json", "utf8"));
const CHAT = cfg.chat_id;
const DIR = "../HUQUQSHUNOSLIK KURSI/09_DARS_MATERIALLARI/05-hafta/";
async function tg(m: string, p: Record<string, unknown>) {
  const b = (await (await fetch(`https://api.telegram.org/bot${T}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json()) as any;
  if (!b.ok) throw new Error(`${m}: ${b.description}`);
  return b.result;
}
async function doc(file: string, name: string, caption: string) {
  const f = new FormData();
  f.set("chat_id", String(CHAT)); f.set("caption", caption); f.set("parse_mode", "HTML");
  f.set("document", new Blob([readFileSync(DIR + file)], { type: "application/pdf" }), name);
  const b = (await (await fetch(`https://api.telegram.org/bot${T}/sendDocument`, { method: "POST", body: f })).json()) as any;
  if (!b.ok) throw new Error(`sendDocument: ${b.description}`);
}
const BOT = [[{ text: "✍️ Vazifani botga topshirish", url: "https://t.me/aplushuquq_bot?start=vazifa" }]];

await tg("sendMessage", {
  chat_id: CHAT, parse_mode: "HTML", reply_markup: { inline_keyboard: BOT },
  text: `📢 <b>Diqqat, «FAQAT A+» ishtirokchilari!</b>

Bugundan guruhda <b>A+ Huquq boti</b> ishlaydi.

<b>Bugun:</b>
📝 Vazifa — keyingi postda (pin qilinadi). Muddat: <b>bugun 23:59</b>
🧠 <b>21:00 — jonli quiz</b>: 30 savol, №34 + №35. Oxirida hammaning natijasi ism-ism e’lon qilinadi

<b>Qoidalar:</b>
• Quiz paytida guruhga yozmang — bot xabarlarni o‘chiradi
• Quizda har savolga bitta javob, o‘zgartirib bo‘lmaydi
• Savollarning kamida yarmiga javob bergan — qatnashgan hisoblanadi
• Yozma vazifa botga shaxsan yuboriladi — pastdagi tugmani bir marta bosib, botni oching 👇`,
});

const vazifa = await tg("sendMessage", {
  chat_id: CHAT, parse_mode: "HTML", reply_markup: { inline_keyboard: BOT },
  text: `📌 <b>7-oktabr — O‘zini o‘zi boshqarish + Mahalliy hokimiyat</b>
📝 <b>VAZIFA</b> · muddat: <b>bugun 23:59</b>

<b>1. O‘qing</b> — №34 «Fuqarolarning o‘zini o‘zi boshqarish organlari to‘g‘risida» va №35 «Mahalliy davlat hokimiyati to‘g‘risida» qonunlar, 9-sinf darsligi 31–32-darslar (PDF pastda).

<b>2. Yozma — 5 ta kazus</b> (javob botga):
${cfg.homework.body}

👉 Tugmani bosing → bot savollarni beradi → javobni <b>matn</b> qilib yozasiz → /tayyor

<b>3. Takrorlang</b> — shu haftadagi hujjatlar; quizlarda xato qilgan savollaringizni qayta yeching; tushunmagan joylarni yozib keling.

🗓 <b>Ertaga (8-okt):</b> savol-javob + 2-modul umumiy takrorlash
⚠️ <b>Juma (9-okt): ★ 2-MODUL YAKUNIY TEST</b> — 60 savol, o‘tish chegarasi 70% (42 ta)
🧠 <b>Bugun 21:00</b> — jonli quiz`,
});
await tg("pinChatMessage", { chat_id: CHAT, message_id: vazifa.message_id });
await doc("07-okt_OQISH.pdf", "07-okt_OQISH_34-35.pdf", "📄 <b>7-okt · O‘qish materiali</b> — №34, №35 qonunlar + darslik 31–32-dars (32 bet)");
await doc("08-okt_TAKRORLASH.pdf", "08-okt_TAKRORLASH.pdf", "📄 <b>8-okt · Takrorlash</b> — savol-javob to‘plami + memorika (15 bet). Juma testiga tayyorgarlik");
console.log("yuborildi, pin:", vazifa.message_id);
