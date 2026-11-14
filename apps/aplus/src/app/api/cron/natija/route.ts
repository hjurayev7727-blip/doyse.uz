import { NextResponse, type NextRequest } from "next/server";
import { botApi } from "@/lib/bot/server";
import { sendDueChannelPosts } from "@/lib/channel";
import { postInterim, sendContestCards } from "@/lib/contest-server";
import { cronSecret, env } from "@/lib/env";
import { queueContestResults } from "@/lib/marketing";
import { secretEquals } from "@/lib/secure-compare";
import { recordFailure } from "@/lib/ops-log";
import { paused } from "@/lib/bot-pause";

export const maxDuration = 300;

/**
 * Vercel Cron (20:30 va 21:45, vercel.json): musobaqa davomida — kanalga oraliq natija;
 * tugagach — natijalarni yakunlab kanalga chiqaradi va har bir ishtirokchiga natija kartochkasini yuboradi.
 */
export async function GET(request: NextRequest) {
  const secret = cronSecret();
  const api = botApi();
  if (!secret || !api) return new NextResponse("sozlanmagan", { status: 503 });
  if (!secretEquals(request.headers.get("authorization")?.replace(/^Bearer /, ""), secret)) {
    return new NextResponse("forbidden", { status: 403 });
  }
  const interim = await postInterim(api).catch(async (e) => (await recordFailure("cron interim", e), 0));
  const queued = await queueContestResults();
  const channel = await sendDueChannelPosts(api);
  const cards = (await paused("contest")) ? 0 : await sendContestCards(api, env().NEXT_PUBLIC_SITE_URL).catch(async (e) => (await recordFailure("cron cards", e), 0));
  return NextResponse.json({ interim, queued, channel, cards });
}
