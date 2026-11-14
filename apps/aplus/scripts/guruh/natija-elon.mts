/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// FAQAT A+: 07.10 so'rovnomalari va tartib so'rovnomasi natijasi e'loni (08.10)
import { writeFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const CHAT = -1004432841744;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const text = [
  "📊 <b>So‘rovnoma natijalari — rahmat, ovozingiz eshitildi!</b>",
  "",
  "<b>Dars uslubi</b>",
  "• Ko‘pchilikka uslub yoqdi, «og‘ir» degan bo‘lmadi",
  "• Eng foydali: <b>kunlik test</b>, keyin 21:00 quiz va reyting",
  "• Quiz vaqti — <b>21:00 hammaga qulay</b>, shunday qoladi",
  "• Ko‘pchilik kuniga ≈1 soat ajrata oladi",
  "",
  "<b>Sizning takliflaringiz bo‘yicha allaqachon qilinganlar</b>",
  "✅ Kechikkan vazifa ham hisoblanadi: 24 soat ichida — 80% ball, keyin — 50%",
  "✅ Quiz natijasi: guruhda top-10, har kimga o‘z natijasi shaxsan",
  "✅ Har kuni 06:00 da kun rejasi — nima, qachongacha, bitta tugma bilan",
  "",
  "<b>Qaysi tartibda davom etamiz?</b>",
  "• 2-tartib (150 000 / oy) — <b>4 ovoz</b>",
  "• 1-tartib (350 000 / oy) — 1 ovoz",
  "",
  "📚 Kitoblar va 🎥 videochat darslar kerak bo‘lganlarga <b>alohida</b> — xarajatidan kelib chiqib narxlanadi.",
  "",
  "Ovozlaringiz asosida yakuniy qaror va to‘lov tartibi tez orada shu yerda e’lon qilinadi. 💪",
].join("\n");
const b = (await (await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: CHAT, text, parse_mode: "HTML" }) })).json()) as any;
if (!b.ok) throw new Error(b.description);
writeFileSync("scripts/guruh/natija-elon-2026-10-08.json", JSON.stringify({ chat_id: CHAT, message_id: b.result.message_id, at: new Date().toISOString() }));
console.log("yuborildi", b.result.message_id);
