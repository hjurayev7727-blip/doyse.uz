/* eslint-disable @typescript-eslint/no-explicit-any -- Telegram API javobi, bir martalik skript */
// Telegram guruhi a'zolari ro'yxatini (admin Telegram Web'dan olingan ID'lar) bot orqali tekshirib bazaga yozadi:
// hisobi borlar ilovadagi guruhga qo'shiladi, yo'qlari «ulanmagan» bo'lib 06:00/20:00 postlarda eslatiladi.
// npx tsx --conditions=react-server scripts/guruh/azolar-import.mts <chat_id> <tg_id,...>
process.loadEnvFile(".env.local");
process.env.NEXT_PUBLIC_SITE_URL = "https://aplushuquq.vercel.app";
const { seeTgMember } = await import("../../src/lib/guruh.ts");
const { createClient } = await import("@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const chat = Number(process.argv[2]);
const ids = process.argv[3].split(",").map(Number);
for (const id of ids) {
  const r = await (await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/getChatMember`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, user_id: id }) })).json() as any;
  if (!r.ok) { console.log(id, "xato", r.description); continue; }
  const st = r.result.status as string;
  if (r.result.user.is_bot) continue;
  const status = st === "administrator" || st === "creator" ? "admin" : ["member", "restricted"].includes(st) ? "member" : st === "kicked" ? "kicked" : "left";
  await seeTgMember(chat, r.result.user, status, "admin-list");
  const { data: p } = await db.from("profiles").select("id, full_name").eq("telegram_id", id).maybeSingle();
  console.log(id, st, r.result.user.first_name, r.result.user.username ? `@${r.result.user.username}` : "", p ? `✓ hisob: ${p.full_name}` : "✗ HISOB YO'Q");
}
console.log("ilova guruhida:", (await db.from("group_members").select("user_id", { count: "exact", head: true }).eq("group_id", 1)).count);
