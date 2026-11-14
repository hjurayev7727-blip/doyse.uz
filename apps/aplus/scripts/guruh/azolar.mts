/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// FAQAT A+ guruhi a'zolarini aniqlash: bot ko'rgan TG hisoblar + platformadagi Telegram hisoblar → getChatMember
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const CHAT = -1004432841744;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const tg = async (m: string, p: any): Promise<any> => {
  for (let i = 0; ; i++) {
    try { return await (await fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json(); }
    catch (e) { if (i >= 4) throw e; await new Promise((r) => setTimeout(r, 1500)); }
  }
};
const ids = new Set<number>();
{ const { data } = await db.from("tg_group_members").select("tg_user_id").eq("chat_id", CHAT).in("status", ["member", "admin"]); data?.forEach((r: any) => ids.add(Number(r.tg_user_id))); }
for (const t of ["group_quiz_answers", "homework_answers"]) { const { data } = await db.from(t).select("tg_user_id").limit(5000); data?.forEach((r: any) => ids.add(Number(r.tg_user_id))); }
const { data: q } = await db.from("group_quizzes").select("id,status,started_at").order("id", { ascending: false }).limit(3);
console.log("quizzes", q);
const prof = await db.from("profiles").select("*").limit(1);
const tgCol = Object.keys(prof.data?.[0] ?? {}).filter((k) => /tg|telegram/i.test(k));
console.log("profile tg cols", tgCol);
for (const c of tgCol) { const { data } = await db.from("profiles").select(c).not(c, "is", null).limit(5000); data?.forEach((r: any) => { const v = Number(r[c]); if (v > 0) ids.add(v); }); }
console.log("count", (await tg("getChatMemberCount", { chat_id: CHAT })).result, "candidates", ids.size);
const out: any[] = [];
for (const id of ids) {
  const r = await tg("getChatMember", { chat_id: CHAT, user_id: id });
  const s = r.result?.status;
  if (s && !["left", "kicked"].includes(s)) out.push({ id, status: s, name: [r.result.user.first_name, r.result.user.last_name].filter(Boolean).join(" "), username: r.result.user.username, bot: r.result.user.is_bot });
  await new Promise((x) => setTimeout(x, 40));
}
console.log(JSON.stringify(out, null, 1));
