import type { Metadata } from "next";
import { requirePerm } from "@/lib/auth";
import { BC_COLS, type Broadcast } from "@/lib/broadcast-server";
import { serverNow } from "@/lib/dates";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { FilterChips, PageHead, RecordCard } from "../_ui/blocks";
import { RowMenu, SheetButton, type MenuItem } from "../_ui/menu";
import { deleteDraft, duplicateBroadcast, unscheduleBroadcast } from "./actions";
import { Composer, Runner } from "./composer";

export const metadata: Metadata = { title: "Admin · Ommaviy xabar" };
export const maxDuration = 60;

const SEG: { value: string; label: string }[] = [
  { value: "all", label: "Hammaga" },
  { value: "free", label: "Faqat bepul" },
  { value: "premium", label: "Faqat Premium" },
  { value: "inactive3", label: "3 kundan beri javob bermaganlar" },
  { value: "not_onboarded", label: "Tanishtiruvni tugatmaganlar" },
  { value: "no_diagnostic", label: "Diagnostikani boshlamaganlar" },
];
const STATUS: Record<string, { label: string; tone: "wait" | "ok" | "no" }> = {
  draft: { label: "Qoralama", tone: "wait" }, tested: { label: "Namuna yuborilgan", tone: "wait" }, scheduled: { label: "Rejalashtirilgan", tone: "wait" },
  sending: { label: "Yuborilmoqda", tone: "ok" }, done: { label: "Yuborilgan", tone: "ok" }, deleting: { label: "O‘chirilmoqda", tone: "no" }, deleted: { label: "O‘chirilgan", tone: "no" },
};
const TABS = [{ value: "qoralama", label: "Qoralama va reja" }, { value: "yuborilgan", label: "Yuborilgan" }] as const;
const fmt = (s: string) => new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

type Row = Broadcast & { created_at: string; profiles: { full_name: string } | null };

/** Ommaviy xabar: «+ Yangi» (sheet), qoralamalar/rejalar va yuborilganlar; har birida «…» */
export default async function BroadcastPage({ searchParams }: PageProps<"/admin/xabar">) {
  await requirePerm("broadcast");
  const sp = await searchParams;
  const tab = sp.t === "yuborilgan" ? "yuborilgan" : "qoralama";
  const admin = createSupabaseAdmin();
  const open = ["draft", "tested", "scheduled"];
  const [counts, { data: rows }] = await Promise.all([
    Promise.all(SEG.map((s) => admin.rpc("broadcast_count", { p_segment: s.value }).then((r) => Number(r.data ?? 0)))),
    (tab === "qoralama" ? admin.from("broadcasts").select(`${BC_COLS}, created_at, profiles!broadcasts_created_by_fkey(full_name)`).in("status", open)
      : admin.from("broadcasts").select(`${BC_COLS}, created_at, profiles!broadcasts_created_by_fkey(full_name)`).not("status", "in", `(${open.join(",")})`))
      .order("created_at", { ascending: false }).limit(30).returns<Row[]>(),
  ]);
  const segments = SEG.map((s, i) => ({ ...s, count: counts[i] }));
  const label = new Map(SEG.map((s) => [s.value, s.label]));
  const now = serverNow();

  return (
    <div className="space-y-4">
      <PageHead title="Ommaviy xabar" sub="Saqlash → o‘zimga namuna → hozir yoki belgilangan vaqtda. Kimga yuborilgani saqlanadi."
        action={<SheetButton label="+ Yangi" title="Yangi xabar" className="btn-gold shrink-0 px-3.5! py-2! text-sm!"><Composer segments={segments} /></SheetButton>} />
      <FilterChips active={tab} items={TABS.map((t) => ({ value: t.value, label: t.label, href: t.value === "qoralama" ? "/admin/xabar" : "/admin/xabar?t=yuborilgan" }))} />
      {!rows?.length && <p className="card text-center text-sm text-mute">{tab === "qoralama" ? "Qoralama yo‘q — «+ Yangi» bosing." : "Hali yuborilmagan."}</p>}
      {(rows ?? []).map((b) => {
        const editable = open.includes(b.status);
        const canDelete = (b.status === "done" || b.status === "deleting") && b.finished_at && now - Date.parse(b.finished_at) < 47.5 * 3600_000;
        const items: MenuItem[] = [
          ...(editable ? [{ label: "Tahrirlash / yuborish", title: "Xabar", sheet: <Composer segments={segments} values={b} /> }] : []),
          ...(b.status === "sending" ? [{ label: "Yuborishni davom ettirish", title: "Yuborilmoqda", sheet: <Runner id={b.id} kind="send" total={b.total} /> }] : []),
          ...(b.status === "scheduled" ? [{ label: "Rejani bekor qilish", action: unscheduleBroadcast, fields: { id: b.id } }] : []),
          { label: "Nusxa olish", action: duplicateBroadcast, fields: { id: b.id } },
          ...(canDelete ? [{ label: "Hammadan o‘chirish", title: "Yuborilgan xabarni o‘chirish", sheet: <Runner id={b.id} kind="delete" total={b.sent} /> }] : []),
          ...(editable ? [{ label: "O‘chirish", action: deleteDraft, fields: { id: b.id }, confirm: "Qoralama o‘chiriladi. Rostdan ham?", danger: true }] : []),
        ];
        return (
          <RecordCard key={b.id}
            title={<span className="flex items-center gap-1.5">{b.photo_file_id && "🖼"} {b.body.split("\n")[0].slice(0, 60)}</span>}
            sub={`${fmt(b.created_at)} · ${label.get(b.segment) ?? b.segment}${b.profiles ? ` · ${b.profiles.full_name}` : ""}${b.status === "scheduled" && b.scheduled_at ? ` · ⏰ ${fmt(b.scheduled_at)}` : ""}`}
            status={b.status === "done" ? { label: `${b.sent} / ${b.total}`, tone: "ok" } : STATUS[b.status]}
            actions={<div className="flex w-full items-center justify-between gap-2">
              <small className="text-mute">{b.status === "done" ? `${b.failed ? `${b.failed} tasiga yetmadi` : "hammaga yetdi"}` : b.status === "deleted" ? `${b.deleted_count} ta o‘chirildi` : `${b.total} kishi`}</small>
              <RowMenu label="Xabar amallari" items={items} />
            </div>} />
        );
      })}
    </div>
  );
}
