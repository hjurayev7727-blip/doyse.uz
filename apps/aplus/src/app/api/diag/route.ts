import { NextResponse, type NextRequest } from "next/server";
import { createSupabase, createSupabaseAdmin } from "@/lib/supabase/server";

/** Aqlli diagnostika havolasi (t.me/bot?startapp=diagnostika): yechmagan — diagnostika ochiladi, chala — davom etadi, yechgan — natijasi. */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const supabase = await createSupabase();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return NextResponse.redirect(new URL(`/kirish?keyin=${encodeURIComponent("/api/diag")}`, origin));
  const admin = createSupabaseAdmin();
  const { data: last } = await admin.from("attempts").select("id, finished_at").eq("user_id", userId).eq("label", "diagnostic")
    .order("started_at", { ascending: false }).limit(1).maybeSingle<{ id: string; finished_at: string | null }>();
  if (last?.finished_at) return NextResponse.redirect(new URL(`/app/mashq/s/${last.id}/natija`, origin));
  if (last) return NextResponse.redirect(new URL(`/app/mashq/s/${last.id}`, origin));
  const { data: id, error } = await admin.rpc("start_diagnostic", { p_user: userId });
  return NextResponse.redirect(new URL(error ? "/app?xato=diagnostika" : `/app/mashq/s/${id as string}`, origin));
}
