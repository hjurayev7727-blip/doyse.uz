import { NextResponse, type NextRequest } from "next/server";
import { BILIM_TITLE, ensureBilimAttempt } from "@/lib/care";
import { existingCourseMock } from "@/lib/mock-server";
import { createSupabase, createSupabaseAdmin } from "@/lib/supabase/server";

/** Guruh postidagi tugma (t.me/bot?startapp=t_<id>): aynan shu topshiriqni bitta bosishda ochadi. A'zo bo'lmasa — Dars sahifasi (to'lov). */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const id = Number(request.nextUrl.searchParams.get("id"));
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.redirect(new URL("/app/dars", origin));
  const supabase = await createSupabase();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return NextResponse.redirect(new URL(`/kirish?keyin=${encodeURIComponent(`/api/topshiriq?id=${id}`)}`, origin));

  const admin = createSupabaseAdmin();
  const { data: asg } = await admin.from("assignments").select("kind, title, group_id").eq("id", id).maybeSingle<{ kind: string | null; title: string; group_id: number }>();
  if (!asg) return NextResponse.redirect(new URL("/app/dars", origin));
  // Haftalik / modul testi — sertifikat formatidagi sinov oynasi
  if (asg.kind === "haftalik" || asg.kind === "modul") {
    // Taymer faqat tasdiqdan keyin boshlanadi: avval «90 daqiqa, chiqib bo'lmaydi — boshlaymizmi?» ekrani
    const ex = await existingCourseMock(userId, id);
    return NextResponse.redirect(new URL(ex ? (ex.finished ? `/app/imtihon/${ex.id}/natija` : `/app/imtihon/${ex.id}`) : `/app/imtihon/boshlash/${id}`, origin));
  }
  // Bilim darajasi testi: mavzusiz topshiriq — a'zoga aynan o'sha 30 savollik urinish shu yerda ochiladi (yangi a'zo darhol bossa ham)
  if (asg.title === BILIM_TITLE) {
    const { data: m } = await admin.from("group_members").select("user_id").eq("group_id", asg.group_id).eq("user_id", userId).maybeSingle();
    if (m) await ensureBilimAttempt(asg.group_id, userId);
  }
  const { data: r } = await admin.rpc("start_assignment", { p_user: userId, p_assignment: id });
  const res = r as { ok: boolean; id?: string } | null;
  return NextResponse.redirect(new URL(res?.ok && res.id ? `/app/mashq/s/${res.id}` : "/app/dars", origin));
}
