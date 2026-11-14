import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { isSameOrigin } from "@/lib/supabase/cookies";
import { createSupabase, createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * Mini App: foydalanuvchi botga xabar yozishga ruxsat bergan (requestWriteAccess yoki allows_write_to_pm) —
 * bot eslatma/takliflarni yubora olishi uchun bot_enabled yoqiladi. Mini App'ni /start'siz ochganlar uchun.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request, env().NEXT_PUBLIC_SITE_URL)) return NextResponse.json({ ok: false }, { status: 403 });
  const supabase = await createSupabase();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (!sub) return NextResponse.json({ ok: false }, { status: 401 });
  await createSupabaseAdmin().from("profiles").update({ bot_enabled: true }).eq("id", sub).not("telegram_id", "is", null).eq("bot_enabled", false);
  return NextResponse.json({ ok: true });
}
