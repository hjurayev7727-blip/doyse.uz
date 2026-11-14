import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatUzs } from "@/lib/payments";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { PageHead, RecordCard } from "../_ui/blocks";

export const metadata: Metadata = { title: "Admin · Ustozlar ulushi" };

type Pay = { amount_uzs: number; paid_at: string; status: string; group_requests: { groups: { name: string; teacher_id: string } | null } | null };

/** Ustozlar ulushi: oy davomida ustoz guruhlariga tushgan to'lovlar × ustoz foizi (qaytarilganlar hisobga olinmaydi) */
export default async function Shares({ searchParams }: PageProps<"/admin/ulush">) {
  await requireRole("admin");
  const sp = await searchParams;
  const cur = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }).slice(0, 7);
  const month = /^\d{4}-\d{2}$/.test(String(sp.oy)) ? String(sp.oy) : cur;
  const [y, m] = month.split("-").map(Number);
  const from = new Date(`${month}-01T00:00:00+05:00`);
  const to = new Date(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01T00:00:00+05:00`);
  const admin = createSupabaseAdmin();
  const [{ data: pays }, { data: teachers }] = await Promise.all([
    admin.from("payments").select("amount_uzs, paid_at, status, group_requests!payments_group_request_id_fkey(groups(name, teacher_id))")
      .eq("status", "paid").not("group_request_id", "is", null).gte("paid_at", from.toISOString()).lt("paid_at", to.toISOString()).returns<Pay[]>(),
    admin.from("profiles").select("id, full_name, teacher_share").in("role", ["teacher", "admin"]).returns<{ id: string; full_name: string; teacher_share: number | null }[]>(),
  ]);
  const by = new Map<string, { sum: number; n: number; groups: Set<string> }>();
  for (const p of pays ?? []) {
    const g = p.group_requests?.groups;
    if (!g) continue;
    const x = by.get(g.teacher_id) ?? { sum: 0, n: 0, groups: new Set<string>() };
    x.sum += p.amount_uzs; x.n++; x.groups.add(g.name);
    by.set(g.teacher_id, x);
  }
  const rows = (teachers ?? []).map((t) => ({ ...t, ...(by.get(t.id) ?? { sum: 0, n: 0, groups: new Set<string>() }) }))
    .filter((t) => t.n > 0 || t.teacher_share != null).sort((a, b) => b.sum - a.sum);
  const prev = new Date(from.getTime() - 86400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }).slice(0, 7);
  const total = rows.reduce((a, r) => a + Math.round((r.sum * (r.teacher_share ?? 0)) / 100), 0);

  return (
    <div className="space-y-4">
      <PageHead title="Ustozlar ulushi" sub={`${month} · jami to‘lanadigan: ${formatUzs(total)}`}
        action={<span className="flex gap-3 text-sm font-bold"><Link href={`/admin/ulush?oy=${prev}`}>← {prev}</Link>{month !== cur && <Link href="/admin/ulush">Joriy oy</Link>}</span>} />
      {!rows.length && <p className="card text-center text-sm text-mute">Bu oyda guruh to‘lovlari yo‘q.</p>}
      {rows.map((r) => (
        <RecordCard key={r.id} title={r.full_name || "Ismsiz"} sub={`${r.n} to‘lov · ${[...r.groups].join(", ") || "—"}`}
          status={r.teacher_share == null ? { label: "Foiz belgilanmagan", tone: "wait" } : { label: `${r.teacher_share}%`, tone: "ok" }}>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-bg px-3 py-2"><dt className="text-xs text-mute">Tushum</dt><dd className="font-extrabold tabular-nums">{formatUzs(r.sum)}</dd></div>
            <div className="rounded-xl bg-gold-soft px-3 py-2"><dt className="text-xs text-mute">Ustozga</dt><dd className="font-extrabold tabular-nums">{formatUzs(Math.round((r.sum * (r.teacher_share ?? 0)) / 100))}</dd></div>
          </dl>
        </RecordCard>
      ))}
      <p className="text-xs text-mute">Foizni «Xodimlar» yoki guruh sozlamalarida o‘zgartirish mumkin.</p>
    </div>
  );
}
