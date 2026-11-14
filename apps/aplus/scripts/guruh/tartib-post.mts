/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// FAQAT A+ guruhi: yangi to'lov oyi — 1-tartib (350k) / 2-tartib (150k) posti + ochiq so'rovnoma. npx tsx scripts/guruh/tartib-post.mts <azolar.txt>
import { readFileSync, writeFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const CHAT = -1004432841744;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const SKIP = new Set([1912830573, 553509989]);
const NAMES: Record<number, string> = { 1248079210: "Shukurova", 7280204317: "@yuristika_004", 5473942283: "@BaxtiyorlarJannatdadirlarrr" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
async function tg(m: string, p: any) {
  const b = (await (await fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json()) as any;
  if (!b.ok) throw new Error(`${m}: ${b.description}`);
  return b.result;
}
const raw = readFileSync(process.argv[2], "utf8");
const members: any[] = JSON.parse(raw.slice(raw.indexOf("\n[") + 1));
const tag = (u: any) => {
  const clean = u.name.replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\s'ʻʼ‘’-]/gu, "").replace(/\s+/g, " ").trim();
  const n = NAMES[u.id] ?? (clean.length >= 2 && clean.length <= 40 ? clean : u.username ? `@${u.username}` : "do‘stimiz");
  return `<a href="tg://user?id=${u.id}">${esc(n)}</a>`;
};
const list = members.filter((u) => !u.bot && !SKIP.has(u.id)).map(tag).join(", ");
const text = [
  "📌 <b>Aziz A+ guruhi, yangi to‘lov oyiga keldik!</b>",
  "",
  list,
  "",
  "Shu vaqtgacha siz <b>ikki xil tartibni</b> sinab ko‘rdingiz:",
  "• avval ustoz to‘liq ishtirok etgan tartibda o‘qidingiz",
  "• keyin yangi tartibga o‘tdik: har kungi test, uy vazifasi, 21:00 quiz va reyting",
  "",
  "Endi bu oydan qaysi tartibda davom etishni <b>siz bilan birga</b> tanlaymiz.",
  "",
  "<b>1-tartib — 350 000 so‘m / oy</b>",
  "📚 o‘quv kitoblari",
  "🎥 videochat darslar",
  "👨‍🏫 ustozning to‘liq ishtiroki: mavzularni tushuntirish, savollarga javob, har bir topshiriqni tekshirish",
  "📝 kunlik test, uy vazifasi, 21:00 quiz, reyting",
  "📱 ilovada Premium",
  "",
  "<b>2-tartib (yangi) — 150 000 so‘m / oy</b>",
  "📄 har kuni o‘qish materiali (PDF)",
  "📝 kunlik test va uy vazifasi",
  "⚡ 21:00 da jonli quiz",
  "🏆 ism-ism reyting va natijalar",
  "📱 ilovada Premium",
  "👨‍🏫 ustoz kerakli joylarda nazorat qiladi",
  "",
  "⚠️ <b>2-tartibda quyidagilar narx ichida emas, alohida to‘lanadi:</b>",
  "📚 o‘quv kitoblari",
  "🎥 videochat darslar",
  "👨‍🏫 ustozning shaxsiy tushuntirishi va topshiriqlarni alohida tekshirishi",
  "",
  "💰 <b>150 000 qayerdan keldi?</b>",
  "O‘tgan oy 300 000 to‘lagan edingiz. Yangi tartibda jarayonning katta qismi avtomatik ishlaydi, shu tejov sizga qaytadi:",
  "• 300 000 → 150 000 — <b>siz uchun 50% chegirma</b>",
  "• boshlang‘ich 350 000 ga nisbatan — <b>≈57% arzon</b>",
  "",
  "ℹ️ So‘rovnoma ochiq: kim qaysi tartibni tanlagani ko‘rinadi. Ovozlaringizni hisobga olib, yakuniy qarorni ustoz e’lon qiladi.",
  "",
  "💬 Savolingiz bo‘lsa — shu postga javob (reply) qilib yozing.",
].join("\n");
const m = await tg("sendMessage", { chat_id: CHAT, text, parse_mode: "HTML" });
await new Promise((r) => setTimeout(r, 1200));
const p = await tg("sendPoll", {
  chat_id: CHAT, question: "Qaysi tartibda davom etasiz?", is_anonymous: false, allows_multiple_answers: false,
  options: ["1-tartib — 350 000 / oy (kitoblar + videochat + ustoz to‘liq)", "2-tartib — 150 000 / oy (50% chegirma, qo‘shimchalar alohida)", "Hozircha davom etmayman"].map((t) => ({ text: t })),
});
const out = { chat_id: CHAT, at: new Date().toISOString(), post_id: m.message_id, polls: [{ message_id: p.message_id, poll_id: p.poll.id, q: p.poll.question }] };
writeFileSync("scripts/guruh/tartib-2026-10-08.json", JSON.stringify(out, null, 1));
console.log("yuborildi", out);
