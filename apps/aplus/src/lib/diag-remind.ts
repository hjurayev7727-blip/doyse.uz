import "server-only";
import { capTake } from "@/lib/bot/cap";
import { esc } from "@/lib/bot/api";
import { openApp } from "@/lib/bot/handler";
import { botApi } from "@/lib/bot/server";
import { env } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * Diagnostikani boshlab, 2 soatda tugatmaganlarga bir martalik eslatma (08:00–22:00 Toshkent).
 * Tick cron'dan har ~10 daqiqada chaqiriladi.
 */
export async function remindUnfinishedDiagnostics(): Promise<number> {
  const hour = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", hour12: false }));
  if (hour < 8 || hour >= 22) return 0;
  const api = botApi();
  if (!api) return 0;
  const admin = createSupabaseAdmin();
  const now = Date.now();
  const { data } = await admin.from("attempts").select("id, user_id, question_ids, profiles!inner(full_name, telegram_id, bot_enabled, diagnostic_at, diag_reminded_at)")
    .eq("label", "diagnostic").is("finished_at", null)
    .lte("started_at", new Date(now - 2 * 3600_000).toISOString()).gte("started_at", new Date(now - 48 * 3600_000).toISOString())
    .is("profiles.diag_reminded_at", null).is("profiles.diagnostic_at", null).eq("profiles.bot_enabled", true).not("profiles.telegram_id", "is", null)
    .limit(30)
    .returns<{ id: string; user_id: string; question_ids: number[]; profiles: { full_name: string; telegram_id: number } }[]>();
  let sent = 0;
  for (const a of data ?? []) {
    const { count } = await admin.from("attempt_answers").select("*", { count: "exact", head: true }).eq("attempt_id", a.id);
    const total = a.question_ids.length || 12;
    const left = Math.max(1, total - (count ?? 0));
    const name = esc(a.profiles.full_name.split(" ")[0] || "do‘st");
    if (!(await capTake(Number(a.profiles.telegram_id)))) continue;
    await admin.from("profiles").update({ diag_reminded_at: new Date().toISOString() }).eq("id", a.user_id);
    await api.sendMessage(Number(a.profiles.telegram_id),
      `📊 ${name}, diagnostikangiz yarim yo‘lda qoldi — yana <b>${left} ta savol</b> (~${Math.max(1, Math.round(left * 0.5))} daqiqa).\n\nJavoblaringiz saqlangan. Tugatsangiz: zaif mavzularingiz va imtihongacha shaxsiy reja.`,
      { reply_markup: { inline_keyboard: openApp(env().NEXT_PUBLIC_SITE_URL, "📊 Diagnostikani tugatish", "/app") } }).catch(() => {});
    sent++;
  }
  return sent;
}

/**
 * 09.10 (o'sish v2, poll #6): diagnostikani umuman boshlamaganlarga — ro'yxatdan 24 soat o'tgach bir marta (diag_reminded_at bilan
 * umumiy: bitta foydalanuvchiga diagnostika haqida ko'pi bilan bitta eslatma). Faqat 08:00–22:00, oxirgi 7 kunda ro'yxatdan o'tganlar.
 */
export async function remindNoDiagnostic(): Promise<number> {
  const hour = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", hour12: false }));
  if (hour < 8 || hour >= 22) return 0;
  const api = botApi();
  if (!api) return 0;
  const admin = createSupabaseAdmin();
  const now = Date.now();
  const { data } = await admin.from("profiles").select("id, full_name, telegram_id, trial_used_at")
    .is("diagnostic_at", null).is("diag_reminded_at", null).eq("bot_enabled", true).not("telegram_id", "is", null).is("blocked_at", null)
    .lte("created_at", new Date(now - 24 * 3600_000).toISOString()).gte("created_at", new Date(now - 7 * 24 * 3600_000).toISOString())
    .limit(30)
    .returns<{ id: string; full_name: string; telegram_id: number; trial_used_at: string | null }[]>();
  let sent = 0;
  for (const p of data ?? []) {
    const { count } = await admin.from("attempts").select("*", { count: "exact", head: true }).eq("user_id", p.id).eq("label", "diagnostic");
    if (count) continue;   // boshlagan — remindUnfinishedDiagnostics o'zi eslatadi
    if (!(await capTake(Number(p.telegram_id)))) continue;
    const { data: upd } = await admin.from("profiles").update({ diag_reminded_at: new Date().toISOString() }).eq("id", p.id).is("diag_reminded_at", null).select("id");
    if (!upd?.length) continue;
    const name = esc((p.full_name || "").split(" ")[0] || "do‘st");
    await api.sendMessage(Number(p.telegram_id),
      `🎯 ${name}, huquqdan darajangiz qanday? <b>12 savol, ~7 daqiqa</b> — diagnostika zaif mavzularingizni topadi va imtihongacha shaxsiy reja tuzadi.` +
        (p.trial_used_at ? "" : "\n\n🎁 Diagnostikadan keyin — <b>3 kun Premium bepul</b>."),   // sinovni olganlarga va'da qilinmaydi
      { reply_markup: { inline_keyboard: openApp(env().NEXT_PUBLIC_SITE_URL, "🎯 Diagnostikani boshlash", "/app") } }).catch(() => {});
    sent++;
  }
  return sent;
}
