import { NextResponse, type NextRequest } from "next/server";
import { openCourseDay } from "@/lib/course-server";
import { processBilling } from "@/lib/billing";
import { processScheduled } from "@/lib/broadcast-server";
import { cronSecret } from "@/lib/env";
import { secretEquals } from "@/lib/secure-compare";
import { recordFailure } from "@/lib/ops-log";

export const maxDuration = 300;

/** Vercel Cron (06:00 Toshkent): kurs rejasidagi bugungi topshiriqlar ochiladi va guruh a'zoligi muddatlari tekshiriladi (vercel.json). */
export async function GET(request: NextRequest) {
  const secret = cronSecret();
  if (!secret) return new NextResponse("sozlanmagan", { status: 503 });
  if (!secretEquals(request.headers.get("authorization")?.replace(/^Bearer /, ""), secret)) {
    return new NextResponse("forbidden", { status: 403 });
  }
  const course = await openCourseDay();
  const billing = await processBilling().catch(async (e) => (await recordFailure("cron billing", e), { error: (e as Error).message }));
  const broadcasts = await processScheduled(60_000).catch(async (e) => (await recordFailure("cron broadcast", e), 0));
  return NextResponse.json({ course, billing, broadcasts });
}
