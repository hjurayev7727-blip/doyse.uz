import "server-only";
import { adsReportLine } from "@/lib/ads-nurture";
import type { BotApi } from "@/lib/bot/api";
import { broadcast } from "@/lib/bot/broadcast";
import { ALLOWED_UPDATES, BOT_COMMANDS, GROUP_COMMANDS } from "@/lib/bot/commands";
import { openApp } from "@/lib/bot/handler";
import { botApi, notifyUser } from "@/lib/bot/server";
import { markBotBlocked } from "@/lib/bot-blocked";
import { esc } from "@/lib/bot/api";
import { botEnv, env } from "@/lib/env";
import { finalizeIfEnded } from "@/lib/contest-server";
import { CHANNEL } from "@/lib/channel";
import { contestResultsText, contestTodayText, dailyReportText, type ContestSummary, type DailyReport } from "@/lib/marketing-text";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Tugagan musobaqalar natijasini kanal navbatiga qo‘yadi (12:00 dan oldin bo‘lsa — 12:00 ga). Hech qachon xato tashlamaydi. */
export async function queueContestResults(): Promise<number> {
  let queued = 0;
  try {
    const admin = createSupabaseAdmin();
    const { data } = await admin.rpc("contests_to_announce");
    for (const c of (data ?? []) as { id: number; title: string }[]) {
      await finalizeIfEnded(Number(c.id));
      // Haftalik chempionat: g‘olib(lar)ga 1 oylik Premium (bir marta)
      const { data: winners } = await admin.rpc("award_weekly_prize", { p_contest: c.id });
      for (const w of (winners ?? []) as string[]) {
        await notifyUser(w, `🏆 <b>Tabriklaymiz — siz g‘olibsiz!</b>\n\n🎁 Sovrin: <b>1 oylik Premium</b> hisobingizga qo‘shildi.`, { text: "💎 Premium", path: "/app/premium" }, [], "pay");
      }
      await notifyFlaggedWinners(Number(c.id), c.title);
      const { data: kind } = await admin.from("contests").select("kind").eq("id", c.id).maybeSingle<{ kind: string | null }>();
      const { data: s } = await admin.rpc("contest_summary", { p_contest: c.id });
      const summary = s ? { ...(s as ContestSummary), prize: kind?.kind === "weekly" } : null;
      // Belgilab qo‘yamiz — qatnashchi bo‘lmasa ham qayta urinmasin
      const { data: claimed } = await admin.from("contests").update({ results_posted_at: new Date().toISOString() }).eq("id", c.id)
        .is("results_posted_at", null).select("id");
      if (!claimed?.length || !summary || Number(summary.participants) === 0) continue;
      const tashkentHour = (new Date().getUTCHours() + 5) % 24;
      const sendAt = tashkentHour < 12 ? new Date(new Date().setUTCHours(7, 0, 0, 0)) : new Date();
      await admin.from("channel_posts").insert({
        chat: CHANNEL,
        send_at: sendAt.toISOString(),
        text: contestResultsText({ ...summary, participants: Number(summary.participants) }),
        buttons: [[{ text: "🎯 Mashq qilishni boshlash", url: "https://t.me/aplushuquq_bot?startapp=src_kanal_natija" }]],
      });
      queued++;
    }
  } catch (e) {
    console.error("queueContestResults", (e as Error).message);
  }
  return queued;
}

/** Shubhali haftalik g‘olib(lar) — sovrin avtomatik berilmaydi, adminga qaror tugmasi bilan xabar */
async function notifyFlaggedWinners(contestId: number, title: string): Promise<void> {
  const admin = createSupabaseAdmin();
  const { data: c } = await admin.from("contests").select("kind").eq("id", contestId).maybeSingle<{ kind: string | null }>();
  if (c?.kind !== "weekly") return;
  const { data: rows } = await admin.from("contest_entries").select("user_id, correct, prize_manual_at, attempts(flagged, leaves), profiles(full_name)")
    .eq("contest_id", contestId).eq("rank", 1)
    .returns<{ user_id: string; correct: number | null; prize_manual_at: string | null; attempts: { flagged: boolean; leaves: number } | null; profiles: { full_name: string } | null }[]>();
  const flagged = (rows ?? []).filter((r) => r.attempts?.flagged && !r.prize_manual_at);
  if (!flagged.length) return;
  const api = botApi();
  const { data: admins } = await admin.from("profiles").select("telegram_id").eq("role", "admin").not("telegram_id", "is", null).returns<{ telegram_id: number }[]>();
  if (!api) return;
  for (const w of flagged) {
    const html = `⚠️ <b>${esc(title)}</b> — g‘olib shubhali\n\n${esc(w.profiles?.full_name ?? "Ishtirokchi")}: ${w.correct ?? 0} ta to‘g‘ri, test vaqtida ilovadan <b>${w.attempts?.leaves ?? 0} marta</b> chiqqan.\n\nSovrin (1 oylik Premium) avtomatik berilmadi. Berasizmi?`;
    for (const a of admins ?? []) {
      try {
        await api.sendMessage(Number(a.telegram_id), html, { reply_markup: { inline_keyboard: [[{ text: "✅ Sovrinni berish", callback_data: `pz:${contestId}_${w.user_id}` }]] } });
      } catch {
        // keyingi admin
      }
    }
  }
}

/** Adminlarga kunlik marketing hisoboti. Hech qachon xato tashlamaydi. */
export async function sendDailyReport(api: BotApi): Promise<void> {
  try {
    const admin = createSupabaseAdmin();
    const [{ data: r }, { data: admins }] = await Promise.all([
      admin.rpc("admin_daily_report"),
      admin.from("profiles").select("telegram_id").eq("role", "admin").not("telegram_id", "is", null).returns<{ telegram_id: number }[]>(),
    ]);
    if (!r) return;
    const html = dailyReportText(r as DailyReport) + (await adsReportLine().catch(() => ""));
    for (const a of admins ?? []) {
      try {
        await api.sendMessage(Number(a.telegram_id), html, { disable_notification: true });
      } catch {
        // admin botni bloklagan — muhim emas
      }
    }
  } catch (e) {
    console.error("sendDailyReport", (e as Error).message);
  }
}

/** Bot menyusini (buyruqlar) yangilaydi — bot:setup’ni qo‘lda ishga tushirish shart emas. Hech qachon xato tashlamaydi. */
export async function syncBotCommands(api: BotApi): Promise<void> {
  try {
    await api.call("setMyCommands", { commands: BOT_COMMANDS });
    await api.call("setMyCommands", { commands: GROUP_COMMANDS, scope: { type: "all_group_chats" } });
  } catch (e) {
    console.error("setMyCommands", (e as Error).message);
  }
}

/**
 * Webhook allowed_updates ro'yxati eskirgan bo'lsa, serverning o'z siri bilan yangilaydi. Manzil o'zgarmaydi
 * (Telegram'dagi joriy url qayta beriladi), kutilayotgan yangilanishlar o'chirilmaydi. Hech qachon xato tashlamaydi.
 */
export async function syncWebhookUpdates(api: BotApi): Promise<void> {
  try {
    const secret = botEnv()?.TELEGRAM_WEBHOOK_SECRET;
    const info = await api.call<{ url?: string; allowed_updates?: string[] }>("getWebhookInfo", {});
    if (!secret || !info.url?.endsWith("/api/bot")) return;
    if (ALLOWED_UPDATES.every((u) => info.allowed_updates?.includes(u))) return;
    await api.call("setWebhook", { url: info.url, secret_token: secret, allowed_updates: ALLOWED_UPDATES });
  } catch (e) {
    console.error("setWebhook", (e as Error).message);
  }
}

/** Keyingi yakshanba 20:00 chempionatini yaratadi (kerak bo‘lsa) va kanal e’lonini navbatga qo‘yadi */
export async function ensureWeeklyContest(): Promise<number | null> {
  try {
    const { data } = await createSupabaseAdmin().rpc("ensure_weekly_contest", { p_chat: CHANNEL });
    return data ? Number(data) : null;
  } catch (e) {
    console.error("ensureWeeklyContest", (e as Error).message);
    return null;
  }
}

/** Bugun bo‘ladigan musobaqani bot foydalanuvchilariga bir marta e’lon qiladi (ertalabki cron) */
export async function broadcastTodaysContests(api: BotApi): Promise<number> {
  let sent = 0;
  try {
    const admin = createSupabaseAdmin();
    const { data } = await admin.rpc("contests_to_broadcast");
    for (const c of (data ?? []) as { id: number; title: string; starts_at: string; questions: number; is_premium: boolean; kind: string | null }[]) {
      if (c.is_premium) continue; // Premium musobaqalar hammaga e’lon qilinmaydi
      const { data: claimed } = await admin.from("contests").update({ announced_at: new Date().toISOString() }).eq("id", c.id).is("announced_at", null).select("id");
      if (!claimed?.length) continue;
      const { data: rec } = await admin.from("profiles").select("telegram_id").eq("bot_enabled", true).not("telegram_id", "is", null)
        .returns<{ telegram_id: number }[]>();
      const time = new Date(c.starts_at).toLocaleTimeString("uz-UZ", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit", hour12: false });
      const html = contestTodayText({ title: c.title, time, questions: Number(c.questions), weekly: c.kind === "weekly" });
      const res = await broadcast(api, (rec ?? []).map((r) => ({ telegram_id: Number(r.telegram_id) })), () => ({
        html,
        opts: { reply_markup: { inline_keyboard: openApp(env().NEXT_PUBLIC_SITE_URL, "🏁 Musobaqa sahifasi", `/app/musobaqa/${c.id}`) } },
      }));
      sent += res.sent;
      await markBotBlocked(res.blocked, "contest");
    }
  } catch (e) {
    console.error("broadcastTodaysContests", (e as Error).message);
  }
  return sent;
}
