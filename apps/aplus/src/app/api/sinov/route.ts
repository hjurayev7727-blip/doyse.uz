import { track } from "@/lib/analytics";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/redirect";
import { createSupabase, createSupabaseAdmin } from "@/lib/supabase/server";

/** Bot havolasi (t.me/<bot>?start=sinov): 3 kunlik bepul Premium sinovini yoqadi va Premium sahifasiga (yoki ?keyin= dagi sahifaga) olib boradi. */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const keyin = request.nextUrl.searchParams.get("keyin");
  const next = keyin ? safeNext(keyin) : null;
  const supabase = await createSupabase();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return NextResponse.redirect(new URL(`/kirish?keyin=${encodeURIComponent(`/api/sinov${next ? `?keyin=${encodeURIComponent(next)}` : ""}`)}`, origin));

  const { data: r, error } = await createSupabaseAdmin().rpc("start_trial", { p_user: userId });
  const res = r as { ok: boolean; reason?: string } | null;
  const status = error ? "xato" : res?.ok ? "ok" : (res?.reason ?? "xato");
  if (status === "ok") track(userId, "trial.started", { trigger: "link", days: 3, $set: { plan_status: "trial" } });
  return NextResponse.redirect(new URL(next ?? `/app/premium?sinov=${status}`, origin));
}
