/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// FAQAT A+ guruhida fikr so'rovi: a'zolarni belgilab chaqirish + anonim so'rovnomalar. Natija: scripts/guruh/sorovnoma-<sana>.json (stopPoll uchun)
import { readFileSync, writeFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const CHAT = -1004432841744;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const SKIP = new Set([1912830573, 553509989]); // ustoz hisoblari
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
async function tg(m: string, p: any) {
  const b = (await (await fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json()) as any;
  if (!b.ok) throw new Error(`${m}: ${b.description}`);
  return b.result;
}
const raw = readFileSync(process.argv[2], "utf8");
const members: any[] = JSON.parse(raw.slice(raw.indexOf("\n[") + 1));
const NAMES: Record<number, string> = { 1248079210: "Shukurova", 7280204317: "@yuristika_004", 5473942283: "@BaxtiyorlarJannatdadirlarrr" };
const tag = (u: any) => {
  if (NAMES[u.id]) return `<a href="tg://user?id=${u.id}">${esc(NAMES[u.id])}</a>`;
  const clean = u.name.replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\s'ʻʼ‘’-]/gu, "").replace(/\s+/g, " ").trim();
  const n = clean.length >= 2 && clean.length <= 40 ? clean : u.username ? `@${u.username}` : "do‘stimiz";
  return `<a href="tg://user?id=${u.id}">${esc(n.replace(/[.\s]+$/, ""))}</a>`;
};
const list = members.filter((u) => !u.bot && !SKIP.has(u.id)).map(tag).join(", ");

const intro = [
  "📣 <b>Aziz A+ guruhi, sizning fikringiz kerak!</b>",
  "",
  list + " va guruhdagi har bir a’zo 🙌",
  "",
  "Kelgusi haftalar rejasini <b>siz bilan birga</b> tuzmoqchimiz: nima yoqyapti, nimani qo‘shamiz, nimani kamaytiramiz.",
  "",
  "👇 Pastda <b>7 ta qisqa so‘rovnoma</b> — hammasi 1–2 daqiqa.",
  "🔒 Ovozlar <b>anonim</b> — bemalol ochiq belgilang.",
  "💬 Qo‘shimcha taklif bo‘lsa — shu xabarga javob (reply) qilib yozing.",
].join("\n");

const polls: { q: string; o: string[]; multi?: boolean }[] = [
  { q: "1/7. Hozirgi dars uslubi (o‘qish → kunlik test → uy vazifasi → 21:00 quiz) sizga qanday?", o: ["🔥 Juda yoqdi, shunday davom etsin", "👍 Yoqdi, lekin ba’zi narsalarni o‘zgartirish kerak", "😓 Og‘ir — yuklama ko‘p", "😐 Yengil — ko‘proq topshiriq kerak", "🤔 Hali to‘liq tushunmadim"] },
  { q: "2/7. Eng foydali qismi qaysi? (bir nechtasini belgilash mumkin)", multi: true, o: ["📄 O‘qish materiali (PDF)", "📝 Kunlik test", "✍️ Yozma (qisqa javobli) savollar", "⚡ 21:00 jonli quiz", "🏆 Reyting va ism-ism natijalar", "📱 Ilovadagi «Dars» bo‘limi"] },
  { q: "3/7. Nimalarni qo‘shaylik? (bir nechtasini belgilash mumkin)", multi: true, o: ["🎧 Mavzu bo‘yicha ustozning ovozli/video tushuntirishi", "🖥 Haftada 1 marta jonli onlayn dars", "🗺 Konspekt va sxemalar (1 varaqda mavzu)", "🎯 Haftalik to‘liq sinov — imtihon formatida", "🔍 Xatolar tahlili: nega shu javob to‘g‘ri", "🥇 Sovrinli mini-musobaqalar", "❓ Savol-javob vaqti (ustozga savol)"] },
  { q: "4/7. Nimalarni kamaytiraylik yoki olib tashlaylik? (bir nechtasini belgilash mumkin)", multi: true, o: ["✅ Hech narsani — hammasi joyida", "📄 O‘qish hajmini", "⚡ Quiz savollari sonini (30 → 20)", "✍️ Yozma savollarni", "🔔 Eslatma va xabarlar sonini", "⏰ Muddatlarni uzaytirish kerak (23:59 tez)"] },
  { q: "5/7. Jonli quiz uchun eng qulay vaqt?", o: ["21:00 — hozirgidek qulay", "20:00", "22:00", "Ertalab (07:00–08:00)", "Tushlikda (13:00–14:00)"] },
  { q: "6/7. Kuniga tayyorgarlikka qancha vaqt ajrata olasiz?", o: ["30 daqiqagacha", "≈ 1 soat", "≈ 2 soat", "3 soat va undan ko‘p"] },
  { q: "7/7. Milliy sertifikat imtihonigacha qancha vaqtingiz bor?", o: ["1 oydan kam", "1–2 oy", "3–4 oy", "5 oy va undan ko‘p", "Hali aniq emas"] },
];

if (process.argv.includes("--dry")) { console.log(intro); polls.forEach((p) => console.log("\n" + p.q + "\n - " + p.o.join("\n - "))); process.exit(0); }
const sent: any = { chat_id: CHAT, at: new Date().toISOString(), polls: [] };
const m = await tg("sendMessage", { chat_id: CHAT, text: intro, parse_mode: "HTML" });
sent.intro_id = m.message_id;
for (const p of polls) {
  await sleep(1200);
  const r = await tg("sendPoll", { chat_id: CHAT, question: p.q, options: p.o.map((text) => ({ text })), is_anonymous: true, allows_multiple_answers: !!p.multi });
  sent.polls.push({ message_id: r.message_id, poll_id: r.poll.id, q: p.q });
}
await sleep(1200);
await tg("sendMessage", { chat_id: CHAT, text: "🙏 Rahmat! Natijalarni jamlab, <b>juma kuni</b> yangilangan rejani shu yerda e’lon qilamiz. Har bir ovoz rejaga ta’sir qiladi 💪", parse_mode: "HTML", reply_to_message_id: sent.intro_id });
const f = `scripts/guruh/sorovnoma-${sent.at.slice(0, 10)}.json`;
writeFileSync(f, JSON.stringify(sent, null, 1));
console.log("yuborildi", f, sent.polls.length);
