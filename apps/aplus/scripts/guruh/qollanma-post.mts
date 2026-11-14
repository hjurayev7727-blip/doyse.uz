/* eslint-disable @typescript-eslint/no-explicit-any -- Telegram API javoblari, bir martalik skript */
// Guruhga «Dars bo'limi» qo'llanmasi: 8 rasmli albom + tugmali post (pin), eski vazifa postini yangilash.
// npx tsx scripts/guruh/qollanma-post.mts <albom_papka> [--chat ID] [--old-pin MSG_ID]
import { readFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const T = process.env.TELEGRAM_BOT_TOKEN!;
const dir = process.argv[2];
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const CHAT = Number(arg("--chat") ?? -1004432841744);
const OLD = arg("--old-pin");
const JOIN = "https://t.me/aplushuquq_bot?start=q_f46e0d4846db";
async function tg(m: string, p: Record<string, unknown>) {
  const b = (await (await fetch(`https://api.telegram.org/bot${T}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json()) as any;
  if (!b.ok) throw new Error(`${m}: ${b.description}`);
  return b.result;
}
const f = new FormData();
f.set("chat_id", String(CHAT));
const media = Array.from({ length: 8 }, (_, i) => {
  const name = `f0${i + 1}.jpg`;
  f.set(name, new Blob([readFileSync(`${dir}/${name}`)], { type: "image/jpeg" }), name);
  return { type: "photo", media: `attach://${name}`, ...(i === 0 ? { caption: "📚 <b>Yangilik: endi hammasi «Dars» bo‘limida</b>\n\n8 rasmda qisqa qo‘llanma — varaqlab ko‘ring 👉", parse_mode: "HTML" } : {}) };
});
f.set("media", JSON.stringify(media));
const r = (await (await fetch(`https://api.telegram.org/bot${T}/sendMediaGroup`, { method: "POST", body: f })).json()) as any;
if (!r.ok) throw new Error(`sendMediaGroup: ${r.description}`);

const post = await tg("sendMessage", {
  chat_id: CHAT, parse_mode: "HTML", link_preview_options: { is_disabled: true },
  reply_markup: { inline_keyboard: [[{ text: "📚 Darsni ochish", url: JOIN }]] },
  text: `📌 <b>Bugundan ish tartibi</b>

1️⃣ Pastdagi tugmani bosing → botda «📚 Darsni ochish» → ilova ochiladi (parol kerak emas)
2️⃣ <b>Dars</b> bo‘limida kun kartasi: O‘qish → Kunlik test → Uy vazifasi → Jonli quiz
3️⃣ Uy vazifasi: <b>50 test + 20 yozma</b> — imtihonning 36–45-topshiriqlari kabi qisqa javobli savollar
4️⃣ Muddat o‘tsa — «Qarzlar»da ochiq turadi, lekin ball yarmi yoziladi
5️⃣ 21:00 — jonli quiz shu guruhda, natija Dars bo‘limida ham chiqadi
6️⃣ Juma 20:00 — haftalik guruh reytingi

⏰ <b>Bugun:</b> Kunlik test (35 savol) — 23:59 gacha · Uy vazifasi — ertaga 23:59 gacha
⚠️ <b>Juma, 9-okt:</b> ★ 2-modul yakuniy testi

ℹ️ Kechagi postdagi 5 ta kazus bekor qilindi — yozma qism endi Uy vazifasi ichida. Javob yozganlar, rahmat: javoblaringiz saqlangan.`,
});
if (OLD) await tg("unpinChatMessage", { chat_id: CHAT, message_id: Number(OLD) }).catch(() => {});
await tg("pinChatMessage", { chat_id: CHAT, message_id: post.message_id });
if (OLD) {
  await tg("editMessageText", {
    chat_id: CHAT, message_id: Number(OLD), parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "📚 Darsni ochish", url: JOIN }]] },
    text: "📌 <b>7-oktabr — O‘zini o‘zi boshqarish + Mahalliy hokimiyat</b>\n\nBu postdagi vazifa yangilandi: hammasi endi ilovaning <b>Dars</b> bo‘limida (O‘qish, Kunlik test, Uy vazifasi, Jonli quiz). Pin qilingan yangi postni o‘qing 👇",
  }).catch((e) => console.error("edit old", (e as Error).message));
}
console.log("albom", r.result.length, "post", post.message_id);
