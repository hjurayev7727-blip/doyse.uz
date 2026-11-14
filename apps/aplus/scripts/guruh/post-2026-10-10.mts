/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// 10.10 tasdiqlangan postlar: 1-GROUP «2-modul yopildi» (#7 modul, #8 uy vazifasi), MAGIC «qalaysizlar» (#12 kunlik test).
// Ro'yxatlar yuborish paytidagi bazadan olinadi; hamma @ (ilovaga kirmaganlar ham). --dry — faqat ko'rsatadi.
// npx tsx scripts/guruh/post-2026-10-10.mts group1|magic [--dry]
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const BOT = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot";
const DRY = process.argv.includes("--dry");
const WHICH = process.argv[2];
const STAFF = new Set([1912830573, 553509989]);
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clean = (name: string, username?: string | null) => {
  const c = name.split(/\d/)[0].replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\s'ʻʼ‘’-]/gu, "").replace(/\s+-?\s*$/, "").replace(/\s+/g, " ").trim();
  return c.length >= 2 && c.length <= 40 && c.length >= [...name.trim()].length * 0.5 ? c : username ? `@${username}` : c || "do‘stimiz";
};
const tag = (id: number, n: string) => `<a href="tg://user?id=${id}">${esc(n)}</a>`;
async function tg(m: string, p: any): Promise<any> {
  const b = (await (await fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json()) as any;
  if (!b.ok) throw new Error(`${m}: ${b.description}`);
  return b.result;
}

async function people(chat: number, group: number) {
  const { data: tgm } = await db.from("tg_group_members").select("tg_user_id, name, username").eq("chat_id", chat).eq("status", "member");
  const uname = new Map((tgm ?? []).map((r: any) => [Number(r.tg_user_id), r.username as string | null]));
  const { data: mem } = await db.from("group_members").select("user_id, profiles!inner(full_name, telegram_id)").eq("group_id", group);
  const seen = new Set<number>();
  const members = (mem ?? []).map((m: any) => ({ uid: m.user_id as string, name: m.profiles.full_name as string, tg: m.profiles.telegram_id ? Number(m.profiles.telegram_id) : null }))
    .filter((m) => !(m.tg && STAFF.has(m.tg)) && !(m.tg && seen.has(m.tg)) && (m.tg ? seen.add(m.tg) : true));
  const who = (m: (typeof members)[number]) => (m.tg ? tag(m.tg, clean(m.name, uname.get(m.tg))) : esc(clean(m.name)));
  const extra = (tgm ?? []).filter((r: any) => !STAFF.has(Number(r.tg_user_id)) && !seen.has(Number(r.tg_user_id)));
  // Bir xil ismli ikkinchi akkaunt qayta ko'rinmasin (ism bo'yicha bitta @)
  const names = new Set(members.map((m) => clean(m.name, m.tg ? uname.get(m.tg) : null)));
  const all = [...members.map(who), ...extra.filter((r: any) => !names.has(clean(r.name, r.username))).map((r: any) => tag(Number(r.tg_user_id), clean(r.name, r.username)))].join(", ");
  const status = async (id: number) => {
    const done: string[] = [], started: string[] = [], none: string[] = [];
    for (const m of members) {
      const { data: at } = await db.from("attempts").select("finished_at").eq("user_id", m.uid).eq("assignment_id", id);
      if (at?.some((a: any) => a.finished_at)) done.push(who(m));
      else if (at?.length) started.push(who(m));
      else none.push(who(m));
    }
    return { done, started, none };
  };
  return { all, status };
}
const list = (a: string[]) => a.join(", ");

let chat: number, text: string, button: { text: string; url: string };
if (WHICH === "group1") {
  chat = -1004432841744;
  const p = await people(chat, 1);
  const modul = await p.status(7), hw = await p.status(8);
  const heroes = modul.done.filter((x) => hw.done.includes(x));
  text = [
    "🏆 <b>2-modul yopildi, A+ chilarim!</b>",
    p.all,
    "",
    `Modul yakuniy testini topshirganlar: ${list(modul.done)}. 90 daqiqalik testni oxirigacha o‘tirib ishladingiz, rahmat sizlarga.`,
    ...(heroes.length ? ["", `Kun qahramonlari: <b>${list(heroes)}</b>. Modul ham, 5-hafta uy vazifasi ham yopiq. Shunday davom etsangiz, dekabrda xavotirga o‘rin yo‘q 😊`] : []),
    "",
    "Uy vazifasi (5-hafta mavzulari) ertaga, yakshanba 23:59 gacha.",
    ...(hw.started.length ? [`Boshlab qo‘yganlar: ${list(hw.started)}. Ozgina qoldi, tugatib qo‘ying.`] : []),
    ...(hw.none.length ? [`Hali ochmaganlar: ${list(hw.none)}. Bugun boshlang.`] : []),
    ...([...modul.started, ...modul.none].length ? ["", `Modulni hali topshirmaganlar: ${list([...modul.started, ...modul.none])}. Muddat o‘tdi, lekin topshirsa bo‘ladi. Dam olish kunida yopib qo‘ying.`] : []),
  ].join("\n");
  button = { text: "▶️ Uy vazifasini ochish", url: `https://t.me/${BOT}?startapp=t_8` };
} else if (WHICH === "magic") {
  chat = -1004370276193;
  const p = await people(chat, 3);
  const t = await p.status(12);
  text = [
    "🌤 <b>Zulfiya, Musharrafxon, qalaysizlar?</b>",
    p.all,
    "",
    "Bugun birinchi to‘liq darsimiz: davlat bayrog‘i va gerbi. Ikkala qonun ham qisqa, bir o‘tirishda o‘qiladi.",
    "",
    "Kunlik test 35 savol, 23:59 gacha vaqt bor. Uy vazifasida nimani qanday yozishni postning o‘zida tushuntirib qo‘ydim, namunasi ham bor.",
    ...(t.done.length ? ["", `Testni tugatganlar: ${list(t.done)}. Barakalla!`] : []),
    "",
    "Birinchi bo‘lib tugatgan bugungi kun qahramoni bo‘ladi, kechqurun ismini shu yerda aytaman 😉",
  ].join("\n");
  button = { text: "▶️ Kunlik testni boshlash", url: `https://t.me/${BOT}?startapp=t_12` };
} else throw new Error("group1 | magic");

console.log(text.replace(/<a href="tg:\/\/user\?id=\d+">([^<]*)<\/a>/g, "@$1").replace(/<[^>]+>/g, ""), `\n[${button.text}]`);
if (!DRY) {
  const m = await tg("sendMessage", { chat_id: chat, text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: [[button]] } });
  console.log("YUBORILDI msg", m.message_id);
}
