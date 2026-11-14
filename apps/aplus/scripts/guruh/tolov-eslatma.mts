/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// FAQAT A+: to'lov eslatmasi (09.10 18:00) — hamma @, to'laganlar maqtovi (ismi bilan), muddat 12.10. --dry: faqat matnni chiqaradi
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const CHAT = -1004432841744, GROUP = 1;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const LINK = "https://t.me/aplushuquq_bot?startapp=dars";
const SKIP = new Set([1912830573, 553509989]); // ustoz hisoblari
const NAMES: Record<number, string> = { 1248079210: "Shukurova", 7280204317: "@yuristika_004", 5473942283: "@BaxtiyorlarJannatdadirlarrr" };
const DRY = process.argv.includes("--dry");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
async function tg(m: string, p: any): Promise<any> {
  for (let i = 0; ; i++) {
    try {
      const b = (await (await fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json()) as any;
      if (!b.ok) throw new Error(`${m}: ${b.description}`);
      return b.result;
    } catch (e) { if (i >= 4) throw e; await new Promise((r) => setTimeout(r, 2000)); }
  }
}
const short = (name: string) => name.replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\s'ʻʼ‘’-]/gu, "").replace(/\s+/g, " ").trim();
const label = (id: number, name: string, username?: string | null) => {
  const c = short(name);
  return NAMES[id] ?? (c.length >= 2 && c.length <= 40 ? c : username ? `@${username}` : "do‘stimiz");
};
const tag = (id: number, n: string) => `<a href="tg://user?id=${id}">${esc(n)}</a>`;

// Guruhdagi hamma (bot ko'rganlar), hozir ham a'zo ekani tekshiriladi
const { data: tgm } = await db.from("tg_group_members").select("tg_user_id, name, username").eq("chat_id", CHAT).in("status", ["member", "admin"]);
const people: { id: number; n: string }[] = [];
for (const r of tgm ?? []) {
  const id = Number(r.tg_user_id);
  if (SKIP.has(id)) continue;
  const st = (await tg("getChatMember", { chat_id: CHAT, user_id: id }).catch(() => null))?.status;
  if (!st || st === "left" || st === "kicked" || (await tg("getChatMember", { chat_id: CHAT, user_id: id })).user?.is_bot) continue;
  people.push({ id, n: label(id, r.name ?? "", r.username) });
}

// To'laganlar: 08.10 dan keyin tasdiqlangan Dars to'lovi (1-guruh)
const { data: reqs, error: reqErr } = await db.from("group_requests").select("id").eq("group_id", GROUP);
if (reqErr) throw new Error(reqErr.message);
const { data: pays, error: payErr } = await db.from("payments").select("user_id, status").in("group_request_id", (reqs ?? []).map((r: any) => r.id)).gte("created_at", "2026-10-08T00:00:00+05:00").in("status", ["paid", "pending"]);
if (payErr) throw new Error(payErr.message);
const ids = [...new Set((pays ?? []).map((p: any) => p.user_id))];
const { data: profs } = ids.length ? await db.from("profiles").select("id, full_name, telegram_id").in("id", ids) : { data: [] as any[] };
const who = (status: string) => (pays ?? []).filter((p: any) => p.status === status).map((p: any) => (profs ?? []).find((x: any) => x.id === p.user_id)).filter(Boolean)
  .map((x: any) => (x.telegram_id ? tag(Number(x.telegram_id), label(Number(x.telegram_id), short(x.full_name).split(" ")[0] || x.full_name)) : esc(x.full_name)));
const paid = [...new Set(who("paid"))], pending = [...new Set(who("pending"))];
const and = (a: string[]) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} va ${a[a.length - 1]}`);

const text = [
  "<b>Azizlarim, bir daqiqa e’tibor!</b> ☝️",
  "",
  people.map((p) => tag(p.id, p.n)).join(", "),
  "",
  "Kecha ba’zilaringizni belgilashni unutibmiz — uzr, endi hammangiz shu yerdasiz 🙂",
  "",
  ...(paid.length === 1
    ? ["<b>Birinchi qaldirg‘och bor!</b>", `${paid[0]} birinchi bo‘lib to‘lovni qildi. Barakalla, mana bu — jiddiy yondashuv!`]
    : paid.length > 1
      ? ["<b>Qaldirg‘ochlarimiz bor!</b>", `${and(paid)} — to‘lovni qilib bo‘ldi. Barakalla, mana bu — jiddiy yondashuv!`]
      : []),
  ...(pending.length ? [`${and(pending)} — chekingiz keldi, tez orada tasdiqlanadi 👌`] : []),
  ...(paid.length || pending.length ? [""] : []),
  "<b>Qolganlarga:</b>",
  "Yangi o‘quv oyi 8-oktabrdan boshlandi. Narx 350 000 dan <b>149 000</b> ga tushdi — ikki baravardan ham arzon. To‘lov pastdagi tugma orqali, 2 daqiqalik ish.",
  "",
  "<b>12-oktabr, dushanba — oxirgi kun.</b> Shu kungacha to‘lamaganlarning ismi shu guruhda e’lon qilinadi. Bunga yo‘l qo‘ymaylik, kelishdikmi? 😉",
  "",
  "— A+ jamoasi",
].join("\n");

if (DRY) { console.log(text.replace(/<[^>]+>/g, ""), `\n\n[belgilangan: ${people.length}, to‘lagan: ${paid.length}, tekshiruvda: ${pending.length}]`); process.exit(0); }
const m = await tg("sendMessage", { chat_id: CHAT, text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: [[{ text: "📖 To‘lov qilish", url: LINK }]] } });
writeFileSync("scripts/guruh/tolov-eslatma-2026-10-09.json", JSON.stringify({ chat_id: CHAT, message_id: m.message_id, at: new Date().toISOString(), tagged: people.length, paid: paid.length }));
console.log("yuborildi", m.message_id);
