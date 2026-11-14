/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// Bilim darajasi testini ilovada ochish: guruhga topshiriq + har a'zoga aynan o'sha 30 savollik urinish (Telegram'da ishlamaganlarga).
// npx tsx scripts/guruh/bilim-ilovada.mts <group_id> <bilim-darajasi-*.json>
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const [GROUP, FILE] = [Number(process.argv[2]), process.argv[3]];
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const ids: number[] = JSON.parse(readFileSync(FILE, "utf8")).map((q: any) => q.id);
let { data: asg } = await db.from("assignments").select("id").eq("group_id", GROUP).eq("title", "Bilim darajasi testi (30 savol)").maybeSingle();
if (!asg) ({ data: asg } = await db.from("assignments").insert({ group_id: GROUP, title: "Bilim darajasi testi (30 savol)", mode: "assignment", question_count: ids.length }).select("id").single());
const { data: mem } = await db.from("group_members").select("user_id, profiles!inner(full_name, telegram_id)").eq("group_id", GROUP);
const { data: q } = await db.from("group_quizzes").select("id").eq("group_id", GROUP).eq("day", "2026-10-09").maybeSingle();
const { data: polls } = q ? await db.from("group_quiz_polls").select("poll_id").eq("quiz_id", q.id) : { data: [] };
const { data: ans } = polls?.length ? await db.from("group_quiz_answers").select("tg_user_id").in("poll_id", polls.map((p) => p.poll_id)) : { data: [] };
const did = new Set((ans ?? []).map((a) => Number(a.tg_user_id)));
for (const m of mem ?? []) {
  const p = (m as any).profiles;
  if (did.has(Number(p.telegram_id))) { console.log("Telegramda ishlagan:", p.full_name); continue; }
  const { data: ex } = await db.from("attempts").select("id").eq("user_id", m.user_id).eq("assignment_id", asg!.id).maybeSingle();
  if (ex) { console.log("bor:", p.full_name); continue; }
  await db.from("attempts").insert({ user_id: m.user_id, mode: "assignment", assignment_id: asg!.id, question_ids: ids }).throwOnError();
  console.log("ochildi:", p.full_name);
}
console.log("topshiriq", asg!.id, "havola: https://t.me/aplushuquq_bot?startapp=t_" + asg!.id);
