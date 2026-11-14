import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { botApi } from "@/lib/bot/server";
import { env } from "@/lib/env";
import { askSupport, messageOperator, userFromProfile } from "@/lib/support-server";
import { createSupabase } from "@/lib/supabase/server";

const Body = z.object({
  text: z.string().trim().min(1).max(1000),
  operator: z.boolean().optional(),
});

/** Mini App «Yordam»: AI yordamchi (kuniga 15 ta) yoki operatorga xabar. Faqat kirgan foydalanuvchi, faqat o'z saytimizdan */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin && origin !== new URL(env().NEXT_PUBLIC_SITE_URL).origin) {
    return NextResponse.json({ ok: false, error: "origin" }, { status: 403 });
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  const { data } = await (await createSupabase()).auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return NextResponse.json({ ok: false, error: "auth" }, { status: 401 });

  const user = await userFromProfile(userId);
  if (body.data.operator) {
    const res = await messageOperator(botApi(), user, body.data.text);
    return NextResponse.json({ ok: res === "ok", operator: res });
  }
  const r = await askSupport(botApi(), user, body.data.text);
  return NextResponse.json({ ok: true, ...r });
}
