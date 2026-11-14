/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// FAQAT A+: yangi o'quv oyi to'lov posti (08.10) + to'lov nazoratini real rejimga o'tkazish. npx tsx scripts/guruh/tolov-post.mts <azolar.txt>
import { readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const CHAT = -1004432841744;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const LINK = "https://t.me/aplushuquq_bot?startapp=dars";
const SKIP = new Set([1912830573, 553509989]);
const NAMES: Record<number, string> = { 1248079210: "Shukurova", 7280204317: "@yuristika_004", 5473942283: "@BaxtiyorlarJannatdadirlarrr" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const raw = readFileSync(process.argv[2], "utf8");
const members: any[] = JSON.parse(raw.slice(raw.indexOf("\n[") + 1));
const tag = (u: any) => {
  const clean = u.name.replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\s'ʻʼ‘’-]/gu, "").replace(/\s+/g, " ").trim();
  const n = NAMES[u.id] ?? (clean.length >= 2 && clean.length <= 40 ? clean : u.username ? `@${u.username}` : "do‘stimiz");
  return `<a href="tg://user?id=${u.id}">${esc(n)}</a>`;
};
const list = members.filter((u) => !u.bot && !SKIP.has(u.id)).map(tag).join(", ");
const text = [
  "📌 <b>Yangi o‘quv oyi boshlandi!</b>",
  "",
  list,
  "",
  "Ovozlaringiz asosida yangi tartibda davom etamiz. O‘quv oyi: <b>8-oktabr – 8-noyabr</b>.",
  "",
  "💰 <b>Narxlar:</b>",
  "• 1 oy — <s>350 000</s> <b>149 000 so‘m</b>",
  "• Imtihongacha (23-dekabr) — <s>900 000</s> <b>299 000 so‘m</b>",
  "",
  "📲 <b>To‘lov quyidagi havola orqali:</b>",
  LINK,
  "Tarifni tanlang → kartaga o‘tkazing → chekni yuklang. Ustoz tasdiqlagach, muddat avtomatik qo‘yiladi ✅",
  "",
  "⏳ <b>Muddat: 12-oktabr, dushanba.</b>",
].join("\n");
const b = (await (await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
  chat_id: CHAT, text, parse_mode: "HTML", link_preview_options: { is_disabled: true },
  reply_markup: { inline_keyboard: [[{ text: "📖 To‘lov qilish", url: LINK }]] },
}) })).json()) as any;
if (!b.ok) throw new Error(b.description);
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const s = await db.from("app_settings").update({ value: { test: false } }).eq("key", "billing").select("value");
writeFileSync("scripts/guruh/tolov-post-2026-10-08.json", JSON.stringify({ chat_id: CHAT, message_id: b.result.message_id, at: new Date().toISOString() }));
console.log("yuborildi", b.result.message_id, "billing:", s.error?.message ?? JSON.stringify(s.data));
