import { NextResponse, type NextRequest } from "next/server";
import { can, requireUser } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const ROLE: Record<string, string> = { student: "O‘quvchi", teacher: "Ustoz", author: "Muallif", reviewer: "Ekspert", admin: "Admin" };

/** Foydalanuvchilar — Excel (CSV): belgilanganlar (?ids=) yoki filtr natijasi (?f=&q=) */
export async function GET(req: NextRequest) {
  const { profile } = await requireUser();
  if (!can(profile, "premium")) return new NextResponse("forbidden", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const admin = createSupabaseAdmin();
  const ids = (sp.get("ids") ?? "").split(",").filter((x) => /^[0-9a-f-]{36}$/.test(x));
  let rows: { id: string }[] = [];
  if (ids.length) rows = ids.map((id) => ({ id }));
  else {
    const { data } = await admin.rpc("admin_users", { p_filter: sp.get("f") ?? "hammasi", p_q: (sp.get("q") ?? "").replace(/[%_\\]/g, ""), p_offset: 0, p_limit: 100 });
    rows = (data ?? []) as { id: string }[];
  }
  const { data } = await admin.from("profiles").select("full_name, telegram_username, phone, region, role, created_at, blocked_at").in("id", rows.map((r) => r.id).slice(0, 1000))
    .returns<{ full_name: string; telegram_username: string | null; phone: string | null; region: string | null; role: string; created_at: string; blocked_at: string | null }[]>();
  const lines = [["Ism", "Telegram", "Telefon", "Hudud", "Rol", "Ro‘yxatdan", "Holat"],
    ...(data ?? []).map((u) => [u.full_name, u.telegram_username ? `@${u.telegram_username}` : "", u.phone ?? "", u.region ?? "", ROLE[u.role] ?? u.role,
      new Date(u.created_at).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent" }), u.blocked_at ? "bloklangan" : ""])];
  return new NextResponse("﻿" + lines.map((l) => l.map(cell).join(";")).join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=foydalanuvchilar.csv" },
  });
}
