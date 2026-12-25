import { NextResponse, type NextRequest } from "next/server";
import { cronSecret } from "@/lib/env";
import { runTick } from "@/lib/guruh";
import { sendAdsNurture } from "@/lib/ads-nurture";
import { remindNoDiagnostic, remindUnfinishedDiagnostics } from "@/lib/diag-remind";
import { sendDiscountEndingReminders, sendPaymentNudges } from "@/lib/payment-nudges";
import { secretEquals } from "@/lib/secure-compare";
import { runOpsChecks } from "@/lib/ops";
import { recordFailure } from "@/lib/ops-log";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { botApi } from "@/lib/bot/server";
import { sendDueChannelPosts } from "@/lib/channel";
import { runWeeklyReports } from "@/lib/weekly";
import { runReengage } from "@/lib/reengage";
import { paused } from "@/lib/bot-pause";
import { processScheduled } from "@/lib/broadcast-server";
import { giperTick } from "@/lib/giper-yubor";
import { ulashYoqilgan } from "@/lib/doyse-ulash";
import { doyseKochish, menyuSinx } from "@/lib/doyse-kochish";
import { doyseAdminTekshir, doyseWebhookYangila } from "@/lib/doyse-guruh";
import { bahorTick } from "@/lib/bahor";
import { bahorXabar } from "@/lib/bahor-xabar";
import { instaXabar } from "@/lib/insta-xabar";

export const maxDuration = 60;

/** Har daqiqalik tick (Supabase pg_cron → pg_net): 06:00 kun posti, 12:00 havolalar, 20:00 ro'yxat/qarzlar/juma reytingi, 21:00 jonli quiz */
export async function POST(request: NextRequest) {
  const secret = cronSecret();
  if (!secret) return new NextResponse("sozlanmagan", { status: 503 });
  if (!secretEquals(request.headers.get("authorization")?.replace(/^Bearer /, ""), secret)) return new NextResponse("forbidden", { status: 403 });
  // chegirma muddati tugagan narxlar — har daqiqada (to'lov amalida emas: u yerda har bosishda yozish bo'lardi)
  await createSupabaseAdmin().rpc("end_expired_sales");
  const tick = await runTick().catch(async (e) => (await recordFailure("tick", e), { error: true }));
  // 11.10: rejalashtirilgan kanal postlari daqiqasida chiqsin (kanal cron’i faqat 12:00/13:00 da edi)
  const api = botApi(); if (api) await sendDueChannelPosts(api).catch((e) => recordFailure("kanal", e));
  // 11.11: rejalashtirilgan ommaviy xabar bot trafigini kutmasin (22:30 dagi eslatma shu sabab ketmagan)
  const broadcasts = ulashYoqilgan() ? null : await processScheduled(20_000).catch((e) => recordFailure("cron broadcast", e));
  // Har 10 daqiqada: diagnostikani tashlab ketganlarga bir martalik eslatma
  const diag = new Date().getMinutes() % 10 === 0 && !(await paused("diag")) ? await remindUnfinishedDiagnostics().catch(() => 0) : 0;
  // 09.10: diagnostikani umuman boshlamaganlarga — ro'yxatdan 24 soat o'tgach bir marta (har 10 daqiqada ko'pi bilan 30 kishi)
  const diag0 = new Date().getMinutes() % 10 === 5 && !(await paused("diag")) ? await remindNoDiagnostic().catch(() => 0) : 0;
  // 10.10 (Ads voronka): reklama/hamkor kogortasiga 10 kunlik isitish — har 10 daqiqada, kuniga 1 xabar
  const ads = new Date().getMinutes() % 10 === 8 && !(await paused("ads")) ? await sendAdsNurture().catch((e) => recordFailure("adsNurture", e)) : null;
  // Har 5 daqiqada: to'lovni boshlab to'lamaganlarga (1 soat / 24 soat + QAYT10) va chegirmasi tugayotganlarga eslatma (08–22)
  // 20.12: A+ bot yopiq (DOYSE_ULASH=1) bo'lsa ham guruh to'lovini boshlab to'lamaganlarga eslatma ketadi (sendPaymentNudges faqat dars'ni oladi)
  const nudge = new Date().getMinutes() % 5 === 2 && (ulashYoqilgan() || !(await paused("payNudge"))) ? { pay: await sendPaymentNudges().catch((e) => recordFailure("payNudge", e)), ending: ulashYoqilgan() ? 0 : await sendDiscountEndingReminders().catch((e) => recordFailure("discountEnding", e)) } : null;
  // Har 5 daqiqada: ops ogohlantirishlari (cheklar, xatolar, quiz, Mini App xatolari) — admin chatiga
  const ops = new Date().getMinutes() % 5 === 0 ? await runOpsChecks().catch((e) => recordFailure("ops", e)) : null;
  // Har soatda: o'tgan haftalik liga yakunlanadi (takroriy chaqiruv xavfsiz; my_league() ham dangasa yakunlaydi). Migratsiya 098 bo'lmasa — jim.
  const league = new Date().getMinutes() === 7 ? (await createSupabaseAdmin().rpc("league_rollover", { p_week: null })).data ?? null : null;
  // v7: yakshanba 20:00–22:00 — haftalik shaxsiy tahlil (har daqiqada ≤ 6 talaba)
  const weekly = ulashYoqilgan() ? null : await runWeeklyReports().catch((e) => recordFailure("weekly", e));
  // v7 AI sotuvchi: 11:00–11:20 — sovigan talabalarga 1/3/7-kun qaytarish (1-kun avtomatik, 3/7 — qoralama, operator tasdiqlaydi)
  const reengage = (await paused("reengage")) ? null : await runReengage().catch((e) => recordFailure("reengage", e));
  // 12.12 (Sultan): A+ foydalanuvchilariga bir martalik «endi Doyse'damiz» xabari — app_settings.doyse_kochish.on bo'lsa (src/lib/doyse-kochish.ts)
  const menyu = await menyuSinx(api).catch((e) => recordFailure("doyse_menyu", e));
  const kochish = await doyseKochish(api).catch((e) => recordFailure("doyse_kochish", e));
  // 12.12 (2-bosqich): Doyse boti A+ chatlarida adminmi (soatiga 1 marta) + Doyse webhookiga edited_message (bir marta)
  const doyseAdmin = await doyseAdminTekshir().catch((e) => recordFailure("doyse_admin", e));
  const webhook = await (async () => {
    const db = createSupabaseAdmin();
    if ((await db.from("bot_notices").insert({ key: "doyse_webhook:edited" })).error) return null; // allaqachon
    const r = (await doyseWebhookYangila().catch(() => null)) as { ok?: boolean } | null;
    if (!r?.ok) await db.from("bot_notices").delete().eq("key", "doyse_webhook:edited"); // keyingi tick qayta urinadi
    return r;
  })().catch(() => null);
  // 20.12 (A+ BAHOR 2027): haftalik avto-oqim — soatiga bir marta (:13), app_settings.bahor.on bo'lsa (src/lib/bahor.ts)
  const bahor = new Date().getMinutes() === 13 ? await bahorTick().catch((e) => recordFailure("bahor", e)) : null;
  // 20.12 (Sultan): A+ BAHOR 2027 sotuv e'loni A+ bot foydalanuvchilariga bir marta, 22:00 Toshkentdan (src/lib/bahor-xabar.ts)
  const bahorX = await bahorXabar(api).catch((e) => recordFailure("bahor_xabar", e));
  // 25.12 (Sultan): «Instagramda kuzating, bonus oling» — A+ bot foydalanuvchilariga bir marta, 19:00 Toshkent (src/lib/insta-xabar.ts)
  const instaX = await instaXabar(api).catch((e) => recordFailure("insta_xabar", e));
  // 11.12 (APL-0008): GIPER material, quiz, test, kalit va natija. Oxirida: quiz to'lqini ~30 s oladi, boshqa ishlar kutmasin
  const giper = await giperTick(api).catch((e) => recordFailure("giper", e));
  return NextResponse.json({ ...(typeof tick === "object" && tick ? tick : { tick }), diag, diag0, ads, ...(nudge ? { nudge } : {}), ops, league, weekly, reengage, broadcasts, giper, kochish, menyu, doyseAdmin, webhook, bahor, bahorX, instaX });
}
