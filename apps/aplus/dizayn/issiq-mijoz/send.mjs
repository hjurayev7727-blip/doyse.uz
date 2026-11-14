// Issiq mijozga shaxsiy xabar: chegirma kutib qolgan, javob kech qolgan. node send.mjs <telegram_id>
// Oluvchilar sent.json ga yoziladi, takror yuborilmaydi.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const DIR = dirname(fileURLToPath(import.meta.url));
for (const l of readFileSync(join(DIR, "../../.env.local"), "utf8").split("\n")) { const m = /^([A-Z_]+)=(.*)$/.exec(l.trim()); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, ""); }
const id = process.argv[2];
const logPath = join(DIR, "sent.json");
const sent = existsSync(logPath) ? JSON.parse(readFileSync(logPath, "utf8")) : [];
if (!id || sent.some((s) => s.id === id)) { console.log("yo'q yoki allaqachon yuborilgan"); process.exit(); }
const text = `Assalomu alaykum, Sardor! Sulton Juraevman 👋

Bugun 30% chegirma bilan Premium olmoqchi bo‘lib yozgan ekansiz, biz esa kech javob berdik — chegirma shu orada tugab qoldi. Uzr so‘rayman, bu bizning kamchiligimiz.

Shuning uchun chegirmangizni <b>yana 24 soatga</b> qayta yoqib qo‘ydim:
💎 Premium «Sertifikatgacha» — <s>99 000</s> <b>69 300 so‘m</b>
⏰ Ertaga, 11-oktabr soat 23:48 gacha amal qiladi

To‘lovni Payme orqali bir zumda qilsangiz bo‘ladi — Premium darhol ochiladi. Biror joyda qiyinchilik chiqsa, «Ustozga yozish» tugmasini bosing, o‘zim yordam beraman.`;
const reply_markup = { inline_keyboard: [
  [{ text: "💎 Premium’ni 30% chegirma bilan olish", url: "https://t.me/aplushuquq_bot?startapp=premium" }],
  [{ text: "✍️ Ustozga yozish", callback_data: "sp:op" }],
] };
const res = await (await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ chat_id: Number(id), text, parse_mode: "HTML", reply_markup }) })).json();
console.log(res.ok ? `yuborildi msg ${res.result.message_id}` : `xato: ${res.description}`);
if (res.ok) { sent.push({ id, at: new Date().toISOString(), msg: res.result.message_id }); writeFileSync(logPath, JSON.stringify(sent, null, 1)); }
