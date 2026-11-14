import type { Metadata } from "next";
import Link from "next/link";
import { can, requirePerm } from "@/lib/auth";
import { UserList } from "./list";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { FilterChips, PageHead } from "../_ui/blocks";

export const metadata: Metadata = { title: "Admin · Foydalanuvchilar" };

type Row = { id: string; full_name: string; telegram_username: string | null; role: string; region: string | null; created_at: string; blocked_at: string | null; fake_receipts: number };

const FILTERS = [
  { value: "hammasi", label: "Hammasi" },
  { value: "premium", label: "Premium" },
  { value: "tugayapti", label: "Tugayapti (7 kun)" },
  { value: "bepul", label: "Bepul" },
  { value: "bugun", label: "Bugun faol" },
  { value: "yoq7", label: "7 kundan beri yo‘q" },
  { value: "xodim", label: "Xodimlar" },
  { value: "blok", label: "Bloklangan" },
] as const;
const PAGE = 40;

export default async function AdminUsers({ searchParams }: PageProps<"/admin/foydalanuvchilar">) {
  const { profile: me } = await requirePerm("premium");
  const sp = await searchParams;
  const f = FILTERS.some((x) => x.value === sp.f) ? String(sp.f) : "hammasi";
  const q = String(sp.q ?? "").trim().slice(0, 60);
  const page = Math.max(0, Number(sp.sahifa ?? 0) || 0);
  const { data } = await createSupabaseAdmin().rpc("admin_users", { p_filter: f, p_q: q.replace(/[%_\\]/g, ""), p_offset: page * PAGE, p_limit: PAGE });
  const rows = (data ?? []) as (Row & { total: number })[];
  const { data: groups } = await createSupabaseAdmin().from("groups").select("id, name").is("archived_at", null).order("name").returns<{ id: number; name: string }[]>();
  const count = Number(rows[0]?.total ?? 0);
  const href = (p: Record<string, string | number>) => {
    const u = new URLSearchParams({ f, ...(q ? { q } : {}), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) });
    return `/admin/foydalanuvchilar?${u}`;
  };

  return (
    <div className="space-y-4">
      <PageHead title="Foydalanuvchilar" sub={`${count} ta topildi · bosing — profil va amallar`} />
      <form className="flex gap-2">
        <input type="hidden" name="f" value={f} />
        <input name="q" defaultValue={q} placeholder="Ism, @username yoki telefon"
          className="min-w-0 flex-1 rounded-xl border-2 border-line bg-card px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-cyan" />
        <button className="btn-ghost px-4! py-2! text-sm!">Qidirish</button>
      </form>
      <FilterChips active={f} items={FILTERS.map((x) => ({ value: x.value, label: x.label, href: href({ f: x.value }) }))} />
      <UserList rows={rows} groups={groups ?? []} excel={`/admin/foydalanuvchilar/excel?f=${f}&q=${encodeURIComponent(q)}`}
        can={{ broadcast: can(me, "broadcast"), premium: can(me, "premium"), groups: can(me, "groups") }} />
      <div className="flex justify-between text-sm font-bold">
        {page > 0 ? <Link href={href({ sahifa: page - 1 })}>← Oldingi</Link> : <span />}
        {count > (page + 1) * PAGE ? <Link href={href({ sahifa: page + 1 })}>Keyingi →</Link> : <span />}
      </div>
    </div>
  );
}
