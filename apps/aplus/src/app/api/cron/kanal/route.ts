import { NextResponse, type NextRequest } from "next/server";
import { botApi } from "@/lib/bot/server";
import { sendDueChannelPosts } from "@/lib/channel";
import { cronSecret } from "@/lib/env";
import { secretEquals } from "@/lib/secure-compare";

/** Vercel Cron (12:00 va 13:00): vaqti kelgan kanal postlarini bot nomidan yuboradi (vercel.json). */
export async function GET(request: NextRequest) {
  const secret = cronSecret();
  const api = botApi();
  if (!secret || !api) return new NextResponse("sozlanmagan", { status: 503 });
  if (!secretEquals(request.headers.get("authorization")?.replace(/^Bearer /, ""), secret)) {
    return new NextResponse("forbidden", { status: 403 });
  }
  return NextResponse.json(await sendDueChannelPosts(api));
}
