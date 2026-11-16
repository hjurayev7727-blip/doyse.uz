import type { Metadata } from "next";
import Link from "next/link";
import { PERMS, requireRole } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { PageHead, RecordCard } from "../_ui/blocks";
import { setStaff } from "../foydalanuvchilar/actions";

export const metadata: Metadata = { title: "Admin · Xodimlar" };

type Row = { id: string; full_name: string; telegram_username: string | null; role: string; perms: string[]; teacher_share: number | null; groups: { count: number }[] };
const ROLE: Record<string, string> = { student: "O‘quvchi", teacher: "Ustoz", author: "Muallif", reviewer: "Ekspert", admin: "Admin" };

/** Xodimlar: rol asosiy, qo'shimcha huquqlar va ustoz ulushi (faqat admin) */
export default async function Staff() {
  await requireRole("admin");
  const { data } = await createSupabaseAdmin().from("profiles")
    .select("id, full_name, telegram_username, role, perms, teacher_share, groups!groups_teacher_id_fkey(count)")
    .or("role.neq.student,perms.neq.{}").order("role").returns<Row[]>();

  return (
    <div className="space-y-4">
      <PageHead title="Xodimlar va huquqlar" sub="Yangi xodim: Foydalanuvchilar → profil → «Rol» yoki «Ustoz qilish»"
        action={<Link href="/admin/foydalanuvchilar" className="btn-primary shrink-0 px-3! py-2! text-sm!">+ Qo‘shish</Link>} />
      {(data ?? []).map((s) => {
        const isAdmin = s.role === "admin";
        return (
          <RecordCard key={s.id} title={<Link href={`/admin/foydalanuvchilar/${s.id}`}>{s.full_name || "Ismsiz"}</Link>}
            sub={`${s.telegram_username ? `@${s.telegram_username} · ` : ""}${s.role === "teacher" || s.groups[0]?.count ? `${s.groups[0]?.count ?? 0} guruh` : ""}`}
            status={{ label: ROLE[s.role] ?? s.role, tone: "ok" }}>
            {isAdmin ? <p className="text-sm text-mute">Admin — barcha huquqlar.</p> : (
              <form action={setStaff} className="space-y-2">
                <input type="hidden" name="user" value={s.id} />
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(PERMS).map(([k, label]) => (
                    <label key={k} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-[.7812rem] font-bold has-[:checked]:border-ok/40 has-[:checked]:bg-ok-soft">
                      <input type="checkbox" name="perms" value={k} defaultChecked={s.perms.includes(k)} className="h-4 w-4 accent-green-700" />{label}
                    </label>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {s.role === "teacher" && (
                    <label className="flex flex-1 items-center gap-2 text-sm font-bold">Ulush
                      <input name="share" type="number" min={0} max={100} defaultValue={s.teacher_share ?? ""} placeholder="—" className="w-20 rounded-xl border-2 border-line bg-card px-2 py-1.5" />%
                    </label>
                  )}
                  <button className="btn-primary ml-auto px-4! py-2! text-sm!">Saqlash</button>
                </div>
              </form>
            )}
          </RecordCard>
        );
      })}
    </div>
  );
}
