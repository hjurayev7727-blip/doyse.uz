import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabase, createSupabaseAdmin } from "@/lib/supabase/server";

const Body = z.object({
  kind: z.string().max(40),
  url: z.string().max(500).optional(),
  message: z.string().max(2000).optional(),
  extra: z.record(z.string(), z.unknown()).optional(),
});

/** Mijoz xatolari va Mini App diagnostikasi — client_logs jadvaliga yoziladi. */
export async function POST(request: NextRequest) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { data } = await (await createSupabase()).auth.getClaims();
  await createSupabaseAdmin().from("client_logs").insert({
    user_id: data?.claims?.sub ?? null,
    kind: body.data.kind,
    url: body.data.url ?? null,
    ua: request.headers.get("user-agent")?.slice(0, 300) ?? null,
    message: body.data.message ?? null,
    extra: body.data.extra ?? null,
  });
  return NextResponse.json({ ok: true });
}
