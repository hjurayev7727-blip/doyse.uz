/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// Kurs testi bo'yicha egaga hisobot (botdan shaxsan): kim topshirdi (baho, ball, vaqtida/kechikkan), kim boshlab tashladi, kim boshlamadi.
// npx tsx scripts/guruh/test-hisobot.mts <assignment_id> <owner_tg_id> [--at HH:MM]
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const T = process.env.TELEGRAM_BOT_TOKEN!;
const [aid, owner] = process.argv.slice(2).map(Number);
const atI = process.argv.indexOf("--at");
if (atI > 0) {
  const [h, m] = process.argv[atI + 1].split(":").map(Number);
  const t = new Date(); t.setHours(h, m, 0, 0); if (t.getTime() < Date.now()) t.setDate(t.getDate() + 1);
  await new Promise((r) => setTimeout(r, t.getTime() - Date.now()));
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const short = (s: string) => { const a = Array.from(s); return a.length > 24 ? a.slice(0, 23).join("") + "…" : s; };
const { data: asg } = await db.from("assignments").select("id, group_id, title, due_at, groups(name)").eq("id", aid).single();
const { data: mem } = await db.from("group_members").select("user_id, profiles(full_name)").eq("group_id", asg!.group_id);
const { data: att } = await db.from("attempts").select("id, user_id, finished_at, scaled_score, grade").eq("assignment_id", aid);
const done: string[] = [], late: string[] = [], empty: string[] = [], going: string[] = [], none: string[] = [];
for (const m of mem ?? []) {
  const name = esc(short((m as any).profiles?.full_name ?? "—"));
  const a = (att ?? []).find((x) => x.user_id === m.user_id);
  if (!a) { none.push(name); continue; }
  const { count } = await db.from("attempt_answers").select("question_id", { count: "exact", head: true }).eq("attempt_id", a.id);
  if (!a.finished_at) { going.push(`${name} (${count} javob)`); continue; }
  if (!count) { empty.push(name); continue; }
  const line = `${name} — <b>${a.grade ?? "—"}</b> · ${Number(a.scaled_score ?? 0)}/75`;
  (Date.parse(a.finished_at) > Date.parse(asg!.due_at!) ? late : done).push(line);
}
const total = (mem ?? []).length;
const text = [
  `📋 <b>Hisobot: ${esc(asg!.title)}</b>`,
  `${esc((asg as any).groups?.name ?? "")} · ${total} a’zo · topshirdi: <b>${done.length + late.length}/${total}</b>`,
  "",
  done.length ? `✅ <b>Vaqtida (${done.length}):</b>\n${done.join("\n")}` : "✅ Vaqtida: hech kim",
  late.length ? `\n⏰ <b>Kechikib — 23:59 dan keyin (${late.length}):</b>\n${late.join("\n")}` : "",
  going.length ? `\n🟡 <b>Boshlagan, tugatmagan (${going.length}):</b> ${going.join(", ")}` : "",
  empty.length ? `\n⚪️ <b>Ochib, javob bermagan (${empty.length}):</b> ${empty.join(", ")}` : "",
  none.length ? `\n❌ <b>Boshlamagan (${none.length}):</b> ${none.join(", ")}` : "",
].filter(Boolean).join("\n");
const r = await (await fetch(`https://api.telegram.org/bot${T}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: owner, parse_mode: "HTML", text, reply_markup: { inline_keyboard: [[{ text: "📊 Ustoz rejimi", web_app: { url: `https://aplushuquq.vercel.app/tg?keyin=${encodeURIComponent(`/ustoz/natija?g=${asg!.group_id}`)}` } }]] } }) })).json() as any;
console.log(r.ok ? "yuborildi" : r.description);
console.log(text.replace(/<[^>]+>/g, ""));
