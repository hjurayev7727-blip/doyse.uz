/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// Topshiriq bo'yicha eslatma posti (ustoz ovozida): har topshiriqqa alohida post, aynan shu topshiriq havolasi,
// «Barakalla» / «Oz qoldi» / «Dangasalar» ismi bilan; ilovaga kirmaganlar ham @. --dry — faqat ko'rsatadi.
// npx tsx scripts/guruh/vazifa-eslatma.mts <assignment_id>... [--dry]
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const CHAT = -1004432841744, GROUP = 1;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const DRY = process.argv.includes("--dry");
const IDS = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
const STAFF = new Set([1912830573, 553509989]);
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clean = (name: string, username?: string | null) => {
  const c = name.split(/\d/)[0].replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\s'ʻʼ‘’-]/gu, "").replace(/\s+-?\s*$/, "").replace(/\s+/g, " ").trim();
  return c.length >= 2 && c.length <= 40 && c.length >= [...name.trim()].length * 0.5 ? c : username ? `@${username}` : c || "do‘stimiz";
};
const tag = (id: number, n: string) => `<a href="tg://user?id=${id}">${esc(n)}</a>`;
async function tg(m: string, p: any): Promise<any> {
  for (let i = 0; ; i++) {
    try {
      const b = (await (await fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json()) as any;
      if (!b.ok) throw new Error(`${m}: ${b.description}`);
      return b.result;
    } catch (e) { if (i >= 4) throw e; await new Promise((r) => setTimeout(r, 2000)); }
  }
}
const MONTH = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const uz = (iso: string) => new Date(new Date(iso).toLocaleString("en-US", { timeZone: "Asia/Tashkent" }));
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });

const { data: tgm } = await db.from("tg_group_members").select("tg_user_id, name, username").eq("chat_id", CHAT).eq("status", "member");
const uname = new Map((tgm ?? []).map((r: any) => [Number(r.tg_user_id), r.username as string | null]));
const { data: mem } = await db.from("group_members").select("user_id, profiles!inner(full_name, telegram_id)").eq("group_id", GROUP);
const members = (mem ?? []).map((m: any) => ({ uid: m.user_id as string, name: m.profiles.full_name as string, tg: m.profiles.telegram_id ? Number(m.profiles.telegram_id) : null }))
  .filter((m) => !(m.tg && STAFF.has(m.tg)));
const inApp = new Set(members.map((m) => m.tg).filter(Boolean));
const notInApp = (tgm ?? []).filter((r: any) => !STAFF.has(Number(r.tg_user_id)) && !inApp.has(Number(r.tg_user_id)));
const who = (m: (typeof members)[number]) => (m.tg ? tag(m.tg, clean(m.name, uname.get(m.tg))) : esc(clean(m.name)));

for (const id of IDS) {
  const { data: a } = await db.from("assignments").select("id, kind, title, due_at, question_count, written_count, course_items(day)").eq("id", id).single();
  if (!a) throw new Error(`topshiriq ${id} yo'q`);
  const total = (a.question_count ?? 0) + (a.written_count ?? 0);
  const done: string[] = [], near: string[] = [], started: string[] = [], lazy: string[] = [];
  for (const m of members) {
    const { data: at } = await db.from("attempts").select("id, finished_at").eq("user_id", m.uid).eq("assignment_id", id).order("started_at").limit(1).maybeSingle();
    if (at?.finished_at) done.push(who(m));
    else if (at) {
      const { count } = await db.from("attempt_answers").select("*", { count: "exact", head: true }).eq("attempt_id", at.id);
      const label = `${who(m)}${total && count ? ` (${count}/${total})` : ""}`;
      (total && (count ?? 0) >= total / 2 ? near : started).push(label);
    } else lazy.push(who(m));
  }
  const d = uz(a.due_at), dueDay = a.due_at && new Date(a.due_at).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const over = Date.parse(a.due_at) < Date.now();
  const day = (a as any).course_items?.day as string | undefined;
  const dayTxt = day ? `${Number(day.slice(8))}-${MONTH[Number(day.slice(5, 7)) - 1]}` : "";
  const name = a.kind === "quiz" ? "Kunlik test" : a.kind === "vazifa" ? "Uy vazifasi" : a.kind === "modul" ? "Modul yakuniy testi" : a.kind === "haftalik" ? "Haftalik test" : esc(a.title);
  const dueLine = over
    ? "⛔️ <b>Muddat o‘tgan — bu endi qarz.</b> Lekin hali ishlasa bo‘ladi, bugun yoping!"
    : dueDay === today
      ? `⏳ <b>Bugun 23:59 gacha</b> — ${Math.max(0, Math.round((Date.parse(a.due_at) - Date.now()) / 3600_000))} soatcha qoldi!`
      : `⏳ <b>Ertaga, ${d.getDate()}-${MONTH[d.getMonth()]} 23:59 gacha.</b> Oxirgi kunga qoldirmang!`;
  const text = [
    `☝️ <b>${over ? "Qarzlar haqida eslatma!" : "Bir daqiqa e’tibor qiling!"}</b>`,
    "",
    `<b>${name}${dayTxt ? ` · ${dayTxt}` : ""}</b>`,
    dueLine,
    "",
    ...(done.length ? [`✅ <b>Barakalla:</b> ${done.join(", ")} — ${done.length === 1 ? "bajarib qo‘ydi" : "bajarib qo‘yishdi"}. Mana shunaqa bo‘lsin!`, ""] : []),
    ...(near.length ? [`🔸 <b>Oz qoldi:</b> ${near.join(", ")} — oxiriga yetkazing, ozgina qoldi!`, ""] : []),
    ...(started.length ? [`🔸 <b>Boshlab qo‘yganlar:</b> ${started.join(", ")} — boshlash yaxshi, endi tezlashtiring!`, ""] : []),
    ...(lazy.length ? [`🔻 <b>Dangasalar:</b> ${lazy.join(", ")} — hali qo‘l ham tegizmagansiz. ${over ? "Bahona qabul qilinmaydi, bugun yopasiz!" : "Hozir oching va boshlang!"}`, ""] : []),
    ...(notInApp.length ? [`📲 Ilovaga hali kirmaganlar: ${notInApp.map((r: any) => tag(Number(r.tg_user_id), clean(r.name, r.username))).join(", ")} — tugmani bosing, ilova o‘zi ochiladi.`, ""] : []),
    "Pastdagi tugma — aynan shu topshiriq, bitta bosishda 👇",
  ].join("\n");
  if (DRY) { console.log("\n──────── POST ────────\n" + text.replace(/<a href="tg:\/\/user\?id=\d+">([^<]*)<\/a>/g, "@$1").replace(/<[^>]+>/g, "")); continue; }
  const msg = await tg("sendMessage", { chat_id: CHAT, text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: [[{ text: over ? "▶️ Qarzni yopish" : "▶️ Vazifani ishlash", url: `https://t.me/aplushuquq_bot?startapp=t_${id}` }]] } });
  console.log("yuborildi", id, msg.message_id);
  await new Promise((r) => setTimeout(r, 1500));
}
