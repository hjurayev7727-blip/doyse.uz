import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { sendGuideToMember } from "@/lib/group-server";
import { inTgGroup } from "@/lib/guruh";
import { createSupabase, createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * Guruh postidagi bitta tugma (t.me/bot?startapp=q_<kod>): Mini App kirgach shu yerga keladi —
 * ustozning to'lovsiz kodi bo'yicha guruhga avtomatik qo'shadi va Dars tabini ochadi (a'zo bo'lsa — to'g'ri Dars).
 */
export async function GET(request: NextRequest) {
  const site = request.nextUrl.origin;
  const kod = z.string().regex(/^[a-f0-9]{6,32}$/).safeParse(request.nextUrl.searchParams.get("kod"));
  if (!kod.success) return NextResponse.redirect(`${site}/app/dars`);
  const supabase = await createSupabase();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return NextResponse.redirect(`${site}/tg?keyin=${encodeURIComponent(`/api/guruh/qoshil?kod=${kod.data}`)}`);
  // Xavfsizlik (09.11): tugma forward qilinsa ham begona kirmasin — Telegram guruhi bor bo'lsa, faqat shu guruh a'zosi qo'shiladi
  const admin = createSupabaseAdmin();
  const { data: g } = await admin.from("groups").select("id, teacher_id, tg_chat_id").eq("free_code", kod.data).maybeSingle<{ id: number; teacher_id: string; tg_chat_id: number | null }>();
  if (g?.tg_chat_id && g.teacher_id !== userId) {
    const { data: already } = await admin.from("group_members").select("user_id").eq("group_id", g.id).eq("user_id", userId).maybeSingle();
    if (!already) {
      const { data: p } = await admin.from("profiles").select("telegram_id").eq("id", userId).maybeSingle<{ telegram_id: number | null }>();
      if (!p?.telegram_id || (await inTgGroup(g.tg_chat_id, p.telegram_id)) !== true) return NextResponse.redirect(`${site}/app/qoshilish/${kod.data}?xato=chat`);
    }
  }
  const { data } = await admin.rpc("join_group", { p_user: userId, p_code: kod.data });
  const r = data as { ok: boolean; reason?: string; group_id?: number } | null;
  if (r?.ok && r.group_id) {
    const { data: was } = await createSupabaseAdmin().from("group_members").select("joined_at").eq("group_id", r.group_id).eq("user_id", userId).maybeSingle<{ joined_at: string }>();
    const fresh = was && Date.now() - Date.parse(was.joined_at) < 60_000;
    if (fresh) await sendGuideToMember(r.group_id, userId);
    return NextResponse.redirect(`${site}/app/dars${fresh ? "?guruh=ok" : ""}`);
  }
  return NextResponse.redirect(`${site}${r?.reason === "own" ? "/ustoz" : `/app/qoshilish/${kod.data}?xato=${r?.reason ?? "server"}`}`);
}
