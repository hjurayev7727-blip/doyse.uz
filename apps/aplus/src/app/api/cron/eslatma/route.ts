import { track } from "@/lib/analytics";
import { FREE_DAILY_LIMIT } from "@/lib/practice";
import { NextResponse, type NextRequest } from "next/server";
import { BotApiError, esc } from "@/lib/bot/api";
import { broadcast } from "@/lib/bot/broadcast";
import { openApp, planButtonText } from "@/lib/bot/handler";
import { botApi, flushReferralNotices, notifyUser } from "@/lib/bot/server";
import { sendDueChannelPosts } from "@/lib/channel";
import { PAYME_LINE, trialOfferText, trialProgressText, type TrialProgress } from "@/lib/marketing-text";
import { broadcastTodaysContests, ensureWeeklyContest, queueContestResults, sendDailyReport, syncBotCommands } from "@/lib/marketing";
import { finishMock } from "@/lib/mock-server";
import { paymeActive } from "@/lib/payme";
import { cronSecret, env } from "@/lib/env";
import { secretEquals } from "@/lib/secure-compare";
import { renderBotText } from "@/lib/bot-texts";
import { botTexts } from "@/lib/bot-texts-server";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { paused } from "@/lib/bot-pause";
import { markBotBlocked } from "@/lib/bot-blocked";

export const maxDuration = 300;

type Row = { telegram_id: number; full_name: string; streak_days: number; questions_today: number; review_due: number };

/** Vercel Cron: /api/cron/eslatma?slot=morning (08:00) | evening (20:00) — vercel.json */
export async function GET(request: NextRequest) {
  const secret = cronSecret();
  const api = botApi();
  if (!secret || !api) return new NextResponse("sozlanmagan", { status: 503 });
  if (!secretEquals(request.headers.get("authorization")?.replace(/^Bearer /, ""), secret)) {
    return new NextResponse("forbidden", { status: 403 });
  }
  const slot = request.nextUrl.searchParams.get("slot");
  if (slot !== "morning" && slot !== "evening") return new NextResponse("slot", { status: 400 });

  const admin = createSupabaseAdmin();
  // Chegirma muddati o‘tgan tariflar asosiy narxga qaytadi
  await admin.rpc("end_expired_sales");
  if (slot === "morning") {
    await syncBotCommands(api);
    await ensureWeeklyContest();
    if (!(await paused("contest"))) await broadcastTodaysContests(api);
  }
  // Tugagan musobaqa natijalari kanal navbatiga, keyin kanal postlari (08:00 va 20:00; kanal cron’i — 12:00/13:00)
  await queueContestResults();
  const channel = await sendDueChannelPosts(api);
  // Uzilgan streak’lar nollanadi — eslatma va /natija eskirgan raqamni ko‘rsatmasin
  if (slot === "morning") await admin.rpc("reset_stale_streaks");
  const { data, error } = await admin.rpc("bot_recipients", { p_slot: slot });
  if (error) return new NextResponse(error.message, { status: 500 });
  const site = env().NEXT_PUBLIC_SITE_URL;
  const first = (r: Row) => esc(r.full_name.split(" ")[0] || "do‘st");
  const custom = await botTexts();
  const vars = (r: Row) => ({ ism: r.full_name.split(" ")[0] || "do‘st", takrorlash: r.review_due, streak: r.streak_days, bugun: r.questions_today, qoldi: Math.max(0, 10 - r.questions_today) });

  const result = await broadcast(api, ((await paused("daily")) ? [] : data ?? []) as Row[], (r) =>
    slot === "morning"
      ? {
          html: custom.morning ? renderBotText(custom.morning, vars(r)) : `Xayrli tong, ${first(r)}! ☀️\n\nBugungi <b>kunlik test</b> tayyor — 10 ta savol, 5 daqiqa.${r.review_due ? `\n🔁 Takrorlash: ${r.review_due} ta savol kutmoqda.` : ""}`,
          opts: { reply_markup: { inline_keyboard: openApp(site, "📝 Kunlik test", "/api/kunlik") }, disable_notification: true },
        }
      : {
          html: custom.evening ? renderBotText(custom.evening, vars(r)) : r.streak_days > 0
            ? `🔥 ${first(r)}, <b>${r.streak_days} kunlik streak</b>ingiz xavf ostida!\n\nBugun ${r.questions_today}/10 savol — yana ${10 - r.questions_today} ta yeching.`
            : `${first(r)}, bugun hali ${r.questions_today}/10 savol. 10 ta savol yechsangiz — streak boshlanadi 🔥`,
          opts: { reply_markup: { inline_keyboard: openApp(site, "🎯 Mashq qilish", "/app/mashq") } },
        },
  );

  // 3 kunlik sinov: 1 kun qolganda va tugaganda — bir martadan
  const trials = (await paused("daily")) ? [] : (await admin.rpc("trial_notices")).data;
  // Sotuvdagi ommaviy tariflar (chegirma va uning muddati bilan) — sinov tugashi eslatmasida
  const { data: offers } = await admin.from("plans").select("title, price_uzs, list_price_uzs, sale_until, ends_on, offer_until, sort")
    .eq("is_active", true).is("offer_until", null).order("sort")
    .returns<{ title: string; price_uzs: number; list_price_uzs: number | null; sale_until: string | null; ends_on: string | null }[]>();
  const live = (offers ?? []).filter((p) => !p.ends_on || Date.parse(p.ends_on) > Date.now());
  // Payme — asosiy usul (09.10): yoqilgan bo'lsa birinchi tugma Mini App'dagi Payme to'loviga, karta + chek — ikkinchi
  const payme = (trials ?? []).length ? await paymeActive().catch(() => false) : false;
  const offerLine = live.length ? `\n\n${live.map((p) => `💎 ${esc(planButtonText(p))}`).join("\n")}${payme ? `\n\n${PAYME_LINE}` : ""}` : "";
  // Sinov tugaganlarga 24 soatlik shaxsiy taklif (tariflar admin yoqqanda faol)
  const { data: trialOffers } = await admin.from("plans").select("title, price_uzs, list_price_uzs")
    .eq("is_active", true).eq("offer_trial", true).order("sort")
    .returns<{ title: string; price_uzs: number; list_price_uzs: number | null }[]>();
  for (const t of (trials ?? []) as { user_id: string; telegram_id: number; full_name: string; kind: "1d" | "end" }[]) {
    if (t.kind === "end") track(t.user_id, "trial.expired", { $set: { plan_status: "free" } }, `trial_end:${t.user_id}`);
    const name = esc(t.full_name.split(" ")[0] || "do‘st");
    const html = t.kind === "1d"
      ? `${name}, bepul Premium sinovingiz <b>ertaga tugaydi</b> ⏳\n\nBugun ulgurib qoling: sinov variantlari, javob va izohlar. Davom ettirish uchun Premium’ni oling.`
      : `${name}, 3 kunlik bepul sinov tugadi. Hisobingiz bepul tarifga o‘tdi — kunlik test va kuniga ${FREE_DAILY_LIMIT} ta mashq savoli ochiq qoladi.\n\nTo‘liq tayyorgarlik uchun Premium’ni oling 👇`;
    const { data: progress } = await admin.rpc("trial_progress", { p_user: t.user_id });
    let offer = offerLine;
    if (t.kind === "end" && trialOffers?.length) {
      const until = new Date(Date.now() + 24 * 3600_000);
      await admin.from("profiles").update({ trial_offer_until: until.toISOString() }).eq("id", t.user_id);
      offer = trialOfferText(trialOffers, until, payme);
    } else if (t.kind === "end" && live.length) {
      // 08.10 qarori: sinov tugaganda 24 soatlik shaxsiy −30% (Premium) — to'lov summalariga avtomatik qo'llanadi
      const until = new Date(Date.now() + 24 * 3600_000);
      await admin.from("profiles").update({ discount_code: "SINOV30", discount_pct: 30, discount_scope: "premium", discount_until: until.toISOString() }).eq("id", t.user_id);
      offer = trialOfferText(live.map((p) => ({ title: p.title, price_uzs: Math.round((p.price_uzs * 0.7) / 1000) * 1000, list_price_uzs: p.price_uzs })), until, payme)
        .replace("Faqat siz uchun, 24 soat", "Faqat siz uchun, 24 soat — −30%");
    }
    try {
      await api.sendMessage(t.telegram_id, html + trialProgressText(progress as TrialProgress | null) + offer, {
        reply_markup: {
          inline_keyboard: payme
            ? [...openApp(site, "💳 Payme orqali olish", "/app/premium"), [{ text: "🧾 Karta + chek (botda)", callback_data: "pm:" }]]
            : [[{ text: "💎 Botda olish", callback_data: "pm:" }], ...openApp(site, "🌐 Saytda olish", "/app/premium")],
        },
      });
      await admin.from("profiles").update({ trial_notice: t.kind }).eq("id", t.user_id);
    } catch (e) {
      // keyingi safar ham urinmaymiz; bot_enabled faqat haqiqiy blokda o'chadi (boshqa xatoda emas)
      await admin.from("profiles").update({ trial_notice: t.kind }).eq("id", t.user_id);
      if (e instanceof BotApiError && e.isBlocked) await markBotBlocked([Number(t.telegram_id)], "trial");
    }
  }

  // Tarif tanlab chek yubormaganlar — 09.10 dan /api/cron/tick → sendPaymentNudges (1 soat / 24 soat, src/lib/payment-nudges.ts)

  // Vaqti tugab tashlab ketilgan sinovlar: 10+ javob — natija hisoblanib yuboriladi; kamroq — qayta urinishga chaqiriladi
  const { data: expired } = await admin.rpc("expired_mocks", { p_limit: 100 });
  for (const m of (expired ?? []) as { attempt_id: string; user_id: string; answers: number }[]) {
    try {
      const enough = m.answers >= 10;
      await finishMock(m.user_id, m.attempt_id, { notify: enough });
      if (!enough) {
        await notifyUser(
          m.user_id,
          `⏱ Sinov imtihonini boshlagan edingiz, lekin vaqt tugadi (${m.answers} ta javob).\n\nKeyingi safar 90 daqiqani oldindan ajrating — javoblar avtomatik saqlanadi, sahifani yopsangiz ham davom ettirsa bo‘ladi.`,
          { text: "⏱ Sinov imtihoni", path: "/app/imtihon" },
        );
      }
    } catch (e) {
      console.error("expired mock", m.attempt_id, (e as Error).message);
    }
  }

  // Referal mukofotlari: yo‘lda qolib ketgan xabarlar (masalan, server xatosi tufayli)
  await flushReferralNotices();

  await markBotBlocked(result.blocked, "daily");
  // Egasiga kunlik hisobot — kechqurun
  if (slot === "evening") {
    await sendDailyReport(api);
  }

  return NextResponse.json({ slot, ...result, blocked: result.blocked.length, channel });
}
