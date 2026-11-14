import type { Metadata } from "next";
import { reopenReport, resolveReport } from "@/app/app/kontent/actions";
import { QuestionPreview, type PreviewQ } from "@/app/app/kontent/question-preview";
import { EDIT_COLS, toEditable } from "@/app/app/kontent/savollar/[id]/editable";
import { QuestionEditor } from "@/app/app/kontent/savollar/[id]/editor";
import { requireRole } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { FilterChips, PageHead, RecordCard } from "../_ui/blocks";
import { RowMenu, type MenuItem } from "../_ui/menu";

export const metadata: Metadata = { title: "Admin · Shikoyatlar" };

type Q = PreviewQ & { version: number; status: string };
type Row = { id: number; message: string; status: string; rewarded: boolean; created_at: string; questions: Q | null; profiles: { full_name: string; telegram_username: string | null } | null };

const FILTERS = [
  { value: "open", label: "Ochiq" },
  { value: "accepted", label: "Tasdiqlangan" },
  { value: "rejected", label: "Rad etilgan" },
] as const;
const STATUS: Record<string, { label: string; tone: "wait" | "ok" | "no" }> = {
  open: { label: "Ochiq", tone: "wait" }, accepted: { label: "Xato bor edi", tone: "ok" }, rejected: { label: "Savol to‘g‘ri", tone: "no" },
};
const fmt = (s: string) => new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Shikoyatlar: qaror (xato bor / savol to'g'ri), savolni joyida tuzatish, qarorni bekor qilish */
export default async function AdminReports({ searchParams }: PageProps<"/admin/shikoyatlar">) {
  const { profile } = await requireRole("admin", "author", "reviewer");
  const canDecide = profile.role !== "author";
  const sp = await searchParams;
  const holat = FILTERS.some((f) => f.value === sp.holat) ? String(sp.holat) : "open";
  const admin = createSupabaseAdmin();
  const head = { count: "exact" as const, head: true };
  const [{ data: rows }, ...counts] = await Promise.all([
    admin.from("reports").select(`id, message, status, rewarded, created_at, questions(${EDIT_COLS}, source), profiles!reports_user_id_fkey(full_name, telegram_username)`)
      .eq("status", holat).order("created_at", { ascending: holat === "open" }).limit(40).returns<Row[]>(),
    ...FILTERS.map((f) => admin.from("reports").select("*", head).eq("status", f.value)),
  ]);

  return (
    <div className="space-y-4">
      <PageHead title="Shikoyatlar" sub="«Xato bor» — savol yashiriladi, xabar egasiga +3 kun Premium (birinchisiga). «…» — savolni shu yerda tuzatish." />
      <FilterChips active={holat} items={FILTERS.map((f, i) => ({ value: f.value, label: f.label, count: counts[i].count ?? 0, href: `/admin/shikoyatlar?holat=${f.value}` }))} />
      {!rows?.length && <p className="card text-center text-sm text-mute">{holat === "open" ? "Ochiq shikoyat yo‘q 🎉" : "Hali yo‘q."}</p>}
      {(rows ?? []).map((r) => {
        const items: MenuItem[] = [
          ...(r.questions && canDecide ? [{ label: "Savolni tuzatish", title: `Savol #${r.questions.id}`, sheet: <QuestionEditor q={toEditable(r.questions)} /> }] : []),
          ...(r.questions ? [{ label: "To‘liq sahifada ochish", href: `/app/kontent/savollar/${r.questions.id}` }] : []),
          ...(canDecide && r.status !== "open" ? [{ label: "Qarorni bekor qilish", action: reopenReport, fields: { id: r.id }, confirm: "Shikoyat qayta ochiladi (savol yashirilgan bo‘lsa — qaytariladi). Davom etasizmi?" }] : []),
        ];
        return (
          <RecordCard key={r.id}
            title={`Savol #${r.questions?.id ?? "?"}`}
            sub={`${r.profiles?.full_name || "O‘quvchi"}${r.profiles?.telegram_username ? ` @${r.profiles.telegram_username}` : ""} · ${fmt(r.created_at)}${r.rewarded ? " · +3 kun berilgan" : ""}`}
            status={STATUS[r.status]}
            actions={
              <div className="flex w-full items-center gap-2">
                {canDecide && r.status === "open" && (
                  <>
                    <form action={resolveReport} className="flex-1">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="decision" value="accepted" />
                      <button className="btn-primary w-full py-2.5! text-sm!">Xato bor</button>
                    </form>
                    <form action={resolveReport}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="decision" value="rejected" />
                      <button className="btn-ghost py-2.5! text-sm!">Savol to‘g‘ri</button>
                    </form>
                  </>
                )}
                <span className="ml-auto"><RowMenu label="Shikoyat amallari" items={items} /></span>
              </div>
            }>
            <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm">{r.message}</p>
            {r.questions && (
              <details className="rounded-xl border border-line px-3 py-2">
                <summary className="cursor-pointer text-sm font-bold">Savolni ko‘rish</summary>
                <div className="mt-2"><QuestionPreview q={r.questions} /></div>
              </details>
            )}
          </RecordCard>
        );
      })}
    </div>
  );
}
