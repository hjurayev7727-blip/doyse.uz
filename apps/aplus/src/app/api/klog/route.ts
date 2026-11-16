import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { clientIp, rateTake } from "@/lib/rate";
import { isSameOrigin } from "@/lib/supabase/cookies";
import { createSupabase, createSupabaseAdmin } from "@/lib/supabase/server";

/** extra (JSON) hajmi — undan kattasi kesiladi */
const EXTRA_MAX = 4096;

const Body = z.object({
  kind: z.string().max(40),
  url: z.string().max(500).optional(),
  message: z.string().max(2000).optional(),
  extra: z.record(z.string(), z.unknown()).optional(),
});

/** Mijoz xatolari va Mini App diagnostikasi — client_logs jadvaliga yoziladi. */
export async function POST(request: NextRequest) {
  // faqat o'z sahifalarimizdan (huquq.doyse.uz yoki so'rov kelgan manzil — workers.dev sinovi); IP bo'yicha daqiqasiga 30 ta
  if (!isSameOrigin(request, env().NEXT_PUBLIC_SITE_URL)) return NextResponse.json({ ok: false }, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 16_384) return NextResponse.json({ ok: false }, { status: 413 });
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ ok: false }, { status: 400 });
  if (!(await rateTake(`klog:${clientIp(request)}`, 30))) return NextResponse.json({ ok: false }, { status: 429 });
  const extraJson = body.data.extra ? JSON.stringify(body.data.extra) : "";
  const { data } = await (await createSupabase()).auth.getClaims();
  await createSupabaseAdmin().from("client_logs").insert({
    user_id: data?.claims?.sub ?? null,
    kind: body.data.kind,
    url: body.data.url ?? null,
    ua: request.headers.get("user-agent")?.slice(0, 300) ?? null,
    message: body.data.message ?? null,
    extra: !extraJson ? null : extraJson.length > EXTRA_MAX ? { cut: extraJson.slice(0, EXTRA_MAX) } : body.data.extra,
  });
  return NextResponse.json({ ok: true });
}
