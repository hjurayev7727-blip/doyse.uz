import { after, NextResponse, type NextRequest } from "next/server";
import { processScheduled } from "@/lib/broadcast-server";
import { BotApiError } from "@/lib/bot/api";
import { handleUpdate, type Update } from "@/lib/bot/handler";
import { botApi, botDeps } from "@/lib/bot/server";
import { botEnv } from "@/lib/env";
import { secretEquals } from "@/lib/secure-compare";
import { recordFailure } from "@/lib/ops-log";
import { guruhYoqilgan, ichkiKalit, togridanGuruh, viaDoyse } from "@/lib/doyse-guruh";

export const maxDuration = 60;

/** Telegram webhook. Faqat setWebhook'da berilgan secret_token bilan kelgan so'rovlar qabul qilinadi. */
export async function POST(request: NextRequest) {
  const cfg = botEnv();
  const api = botApi();
  if (!cfg || !api) return new NextResponse("bot sozlanmagan", { status: 503 });
  // 12.12 (2-bosqich): Doyse webhookidan uzatilgan A+ guruh yangilanishi — x-ichki kaliti (lib/doyse-guruh.ts, api/src/aplusko.mjs)
  const ichki = request.headers.get("x-ichki");
  const uzatilgan = !!ichki && ichki.length >= 32 && secretEquals(ichki, await ichkiKalit());
  if (!uzatilgan && !secretEquals(request.headers.get("x-telegram-bot-api-secret-token"), cfg.TELEGRAM_WEBHOOK_SECRET)) {
    return new NextResponse("forbidden", { status: 403 });
  }

  let update: Update;
  try {
    update = (await request.json()) as Update;
  } catch {
    return new NextResponse("bad request", { status: 400 });
  }

  // Kalit yoqilgan: guruh xabarlari endi Doyse boti orqali keladi — A+ ga to'g'ridan kelgan nusxasi e'tiborsiz (ikki marta javob bo'lmasin)
  if (!uzatilgan && togridanGuruh(update) && (await guruhYoqilgan())) return NextResponse.json({ ok: true });
  const ishApi = uzatilgan ? viaDoyse(api, true) : api;

  try {
    await handleUpdate(update, botDeps(ishApi));
  } catch (e) {
    // Telegram 200 olmasa bir xil yangilanishni qayta-qayta yuboradi — xatoni loglab, 200 qaytaramiz
    // Foydalanuvchi botni bloklagani — ops xatosi emas
    if (e instanceof BotApiError && (e.isBlocked || e.isStale)) console.error("bot update", update.update_id, e.message);
    else await recordFailure("bot update", e);
  }
  // Rejalashtirilgan ommaviy xabarlar — bot trafigi bilan fonda tekshiriladi (20 soniyada bir marta)
  try {
    after(() => processScheduled(25_000).catch((e) => console.error("scheduled broadcast", (e as Error).message)));
  } catch {
    // so'rov kontekstidan tashqarida (testlar) — o'tkazib yuboriladi
  }
  return NextResponse.json({ ok: true });
}
