import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { can, requireUser } from "@/lib/auth";
import { groupCourseSettings } from "@/lib/group-request";
import { formatUzs, receiptSignedUrl } from "@/lib/payments";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { FilterChips, PageHead, RecordCard } from "../_ui/blocks";
import { PaymentActions, ReceiptThumb } from "../tolovlar/parts";

export const metadata: Metadata = { title: "Admin · Dars so‘rovlari" };

type Row = {
  id: number; user_id: string; group_id: number; full_name: string; phone: string; status: string; option_code: string; created_at: string; decided_at: string | null;
  groups: { name: string } | null;
  payments: { id: number; amount_uzs: number; status: string; provider: string; receipt_path: string | null; reject_reason: string | null } | null;
  profiles: { telegram_username: string | null } | null;
};

const FILTERS = [
  { value: "pending", label: "Kutilmoqda" },
  { value: "joined", label: "Qo‘shilgan" },
  { value: "rejected", label: "Rad etilgan" },
] as const;
const STATUS: Record<string, { label: string; tone: "wait" | "ok" | "no" }> = {
  pending: { label: "Kutilmoqda", tone: "wait" }, joined: { label: "Guruhda", tone: "ok" }, rejected: { label: "Rad etilgan", tone: "no" },
};
const SELECT = "id, user_id, group_id, full_name, phone, status, option_code, created_at, decided_at, groups(name), payments!group_requests_payment_id_fkey(id, amount_uzs, status, provider, receipt_path, reject_reason), profiles(telegram_username)";
const fmt = (s: string) => new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Guruhga yozilish so'rovlari: admin — hammasi va tasdiq; ustoz — faqat o'z guruhlari (ko'rish) */
export default async function GroupRequests({ searchParams }: PageProps<"/admin/sorovlar">) {
  const { profile, userId } = await requireUser();
  const isAdmin = can(profile, "payments");
  if (!isAdmin && profile.role !== "teacher") redirect("/admin");
  const sp = await searchParams;
  const holat = FILTERS.some((f) => f.value === sp.holat) ? String(sp.holat) : "pending";
  const admin = createSupabaseAdmin();

  let groupIds: number[] | null = null;
  if (!isAdmin) {
    const { data } = await admin.from("groups").select("id").eq("teacher_id", userId).returns<{ id: number }[]>();
    groupIds = (data ?? []).map((g) => g.id);
  }
  const ids = groupIds ? (groupIds.length ? groupIds : [0]) : null;
  const head = { count: "exact" as const, head: true };

  const [{ data: rows }, settings, ...counts] = await Promise.all([
    (ids ? admin.from("group_requests").select(SELECT).in("group_id", ids) : admin.from("group_requests").select(SELECT))
      .eq("status", holat)
      .order("created_at", { ascending: holat === "pending" })
      .limit(50)
      .returns<Row[]>(),
    groupCourseSettings(),
    ...FILTERS.map((f) => (ids ? admin.from("group_requests").select("*", head).in("group_id", ids) : admin.from("group_requests").select("*", head)).eq("status", f.value)),
  ]);
  const optTitle = new Map(settings.options.map((o) => [o.code, o.title]));
  const urls = holat === "pending"
    ? await Promise.all((rows ?? []).map((r) => (r.payments?.receipt_path ? receiptSignedUrl(r.payments.receipt_path) : null)))
    : [];

  return (
    <div className="space-y-4">
      <PageHead title="Dars so‘rovlari" sub={isAdmin ? "Chek tasdiqlansa — o‘quvchi guruhga va Telegram guruhga avtomatik qo‘shiladi" : "O‘z guruhlaringizga yozilganlar · chekni tekshirib tasdiqlang"} />
      <FilterChips active={holat} items={FILTERS.map((f, i) => ({ value: f.value, label: f.label, count: counts[i].count ?? 0, href: `/admin/sorovlar?holat=${f.value}` }))} />
      {!rows?.length && <p className="card text-center text-sm text-mute">{holat === "pending" ? "Yangi so‘rov yo‘q." : "Hali yo‘q."}</p>}
      {(rows ?? []).map((r, i) => (
        <RecordCard key={r.id}
          title={r.full_name}
          sub={`${r.profiles?.telegram_username ? `@${r.profiles.telegram_username} · ` : ""}${fmt(r.created_at)}`}
          status={STATUS[r.status]}
          actions={r.status === "pending" && r.payments?.status === "pending" ? <PaymentActions id={r.payments.id} /> : undefined}>
          <div className="flex items-start gap-3">
            {holat === "pending" && <ReceiptThumb url={urls[i] ?? null} pdf={Boolean(r.payments?.receipt_path?.endsWith(".pdf"))} id={r.payments?.id ?? r.id} />}
            <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
              <dt className="text-mute">Guruh</dt><dd className="font-semibold">{r.groups?.name ?? `#${r.group_id}`}</dd>
              <dt className="text-mute">Tarif</dt><dd>{optTitle.get(r.option_code) ?? r.option_code}</dd>
              {r.payments && <><dt className="text-mute">Summa</dt><dd className="font-extrabold tabular-nums">{formatUzs(r.payments.amount_uzs)}</dd></>}
              <dt className="text-mute">Telefon</dt><dd><a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-navy dark:text-gold-text">{r.phone}</a></dd>
              {r.payments?.reject_reason && <><dt className="text-mute">Sabab</dt><dd className="text-no">{r.payments.reject_reason}</dd></>}
            </dl>
          </div>
        </RecordCard>
      ))}
    </div>
  );
}
