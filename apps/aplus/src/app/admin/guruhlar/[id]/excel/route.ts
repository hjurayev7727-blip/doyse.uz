import { NextResponse, type NextRequest } from "next/server";
import { can, requireUser } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { groupReport } from "../../report";

const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const d = (s: string | null) => (s ? new Date(s).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent" }) : "");

/** Guruh jurnali — Excel ochadigan CSV (UTF-8 BOM, nuqta-vergul) */
export async function GET(_req: NextRequest, ctx: RouteContext<"/admin/guruhlar/[id]/excel">) {
  const { profile, userId } = await requireUser();
  const id = Number((await ctx.params).id);
  const { data: g } = await createSupabaseAdmin().from("groups").select("name, teacher_id").eq("id", id).maybeSingle<{ name: string; teacher_id: string }>();
  if (!g || (!can(profile, "groups") && g.teacher_id !== userId)) return new NextResponse("forbidden", { status: 403 });
  const r = await groupReport(id);
  const rows = [
    ["Ism", "Telegram", "Telefon", "Qo‘shilgan", "To‘langan muddat", "Oxirgi faollik", "Bajarilgan vazifa", "O‘rtacha natija, %"],
    ...r.members.map((m) => [m.name, m.username ? `@${m.username}` : "", m.phone ?? "", d(m.joined_at), d(m.paid_until), m.last_day ?? "", m.done, m.avg ?? ""]),
  ];
  const csv = "﻿" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
  const file = `${g.name.replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "guruh"}-jurnal.csv`;
  return new NextResponse(csv, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file)}` },
  });
}
