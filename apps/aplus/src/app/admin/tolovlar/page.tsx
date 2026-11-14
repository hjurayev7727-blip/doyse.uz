import type { Metadata } from "next";
import Link from "next/link";
import { requirePerm } from "@/lib/auth";
import { formatUzs, receiptSignedUrl } from "@/lib/payments";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { FilterChips, PageHead, RecordCard } from "../_ui/blocks";
import { PaymentActions, ReceiptThumb, RefundAction } from "./parts";

export const metadata: Metadata = { title: "Admin · To‘lovlar" };

type Row = {
  id: number; user_id: string; amount_uzs: number; months: number; status: string; provider: string; created_at: string; paid_at: string | null;
  receipt_path: string | null; reject_reason: string | null; plan_code: string | null; group_request_id: number | null;
  profiles: { full_name: string; telegram_username: string | null } | null;
};

const FILTERS = [
  { value: "pending", label: "Kutilmoqda" },
  { value: "paid", label: "Tasdiqlangan" },
  { value: "rejected", label: "Rad etilgan" },
  { value: "refunded", label: "Qaytarilgan" },
  { value: "stars", label: "Stars" },
] as const;
const PROVIDER: Record<string, string> = { manual: "Qo‘lda · karta", stars: "Telegram Stars", payme: "Payme", click: "Click", uzum: "Uzum" };
const STATUS: Record<string, { label: string; tone: "wait" | "ok" | "no" }> = {
  pending: { label: "Kutilmoqda", tone: "wait" }, paid: { label: "Tasdiqlangan", tone: "ok" }, rejected: { label: "Rad etilgan", tone: "no" }, refunded: { label: "Qaytarilgan", tone: "no" },
};
const fmt = (s: string) => new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default async function AdminPayments({ searchParams }: PageProps<"/admin/tolovlar">) {
  await requirePerm("payments");
  const sp = await searchParams;
  const holat = FILTERS.some((f) => f.value === sp.holat) ? String(sp.holat) : "pending";
  const q = String(sp.q ?? "").trim().slice(0, 60);
  const admin = createSupabaseAdmin();
  const head = { count: "exact" as const, head: true };

  // Qidiruv: #raqam yoki ism/@username
  let userIds: string[] | null = null;
  const idMatch = q.match(/^#?(\d+)$/);
  if (q && !idMatch) {
    const safe = q.replace(/[,()*%\\]/g, " ").replace(/^@/, "").trim();
    const { data } = await admin.from("profiles").select("id").or(`full_name.ilike.*${safe}*,telegram_username.ilike.*${safe}*`).limit(50).returns<{ id: string }[]>();
    userIds = (data ?? []).map((u) => u.id);
  }

  let list = admin.from("payments")
    .select("id, user_id, amount_uzs, months, status, provider, created_at, paid_at, receipt_path, reject_reason, plan_code, group_request_id, profiles!payments_user_id_fkey(full_name, telegram_username)");
  list = holat === "stars" ? list.eq("provider", "stars") : list.eq("status", holat);
  if (idMatch) list = list.eq("id", Number(idMatch[1]));
  if (userIds) list = list.in("user_id", userIds.length ? userIds : ["00000000-0000-0000-0000-000000000000"]);
  list = holat === "pending" ? list.order("created_at") : list.order("created_at", { ascending: false });

  const [{ data: rows }, ...counts] = await Promise.all([
    list.limit(50).returns<Row[]>(),
    admin.from("payments").select("*", head).eq("status", "pending"),
    admin.from("payments").select("*", head).eq("status", "paid"),
    admin.from("payments").select("*", head).eq("status", "rejected"),
    admin.from("payments").select("*", head).eq("status", "refunded"),
    admin.from("payments").select("*", head).eq("provider", "stars"),
  ]);
  const urls = holat === "pending"
    ? await Promise.all((rows ?? []).map((p) => (p.receipt_path ? receiptSignedUrl(p.receipt_path) : null)))
    : [];
  const href = (h: string) => `/admin/tolovlar?holat=${h}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div className="space-y-4">
      <PageHead title="To‘lovlar" sub="Chekni bank ilovasi bilan solishtirib tasdiqlang"
        action={<Link href="/admin/sozlamalar" className="shrink-0 whitespace-nowrap text-sm font-bold text-navy dark:text-gold-text">Tariflar ›</Link>} />
      <FilterChips active={holat} items={FILTERS.map((f, i) => ({ value: f.value, label: f.label, count: counts[i].count ?? 0, href: href(f.value) }))} />
      <form className="flex gap-2">
        <input type="hidden" name="holat" value={holat} />
        <input name="q" defaultValue={q} placeholder="Ism, @username yoki #raqam"
          className="min-w-0 flex-1 rounded-xl border-2 border-line bg-card px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-cyan" />
        <button className="btn-ghost px-4! py-2! text-sm!">Qidirish</button>
      </form>

      {!rows?.length && <p className="card text-center text-sm text-mute">{holat === "pending" ? "Kutilayotgan to‘lov yo‘q 🎉" : "Topilmadi."}</p>}
      {(rows ?? []).map((p, i) => (
        <RecordCard key={p.id}
          title={p.profiles?.full_name || "Ismsiz"}
          sub={`${p.profiles?.telegram_username ? `@${p.profiles.telegram_username} · ` : ""}#${p.id} · ${fmt(p.created_at)}`}
          status={STATUS[p.status]}
          actions={p.status === "pending" ? <PaymentActions id={p.id} /> : p.status === "paid" ? <RefundAction id={p.id} /> : undefined}>
          <div className="flex items-start gap-3">
            {holat === "pending" && <ReceiptThumb url={urls[i] ?? null} pdf={Boolean(p.receipt_path?.endsWith(".pdf"))} id={p.id} />}
            <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
              <dt className="text-mute">Nima</dt>
              <dd className="font-semibold">{p.group_request_id ? `Dars · ${p.plan_code ?? ""}` : `Premium · ${p.plan_code ?? `${p.months} oy`}`}</dd>
              <dt className="text-mute">Summa</dt><dd className="font-extrabold tabular-nums">{formatUzs(p.amount_uzs)}</dd>
              <dt className="text-mute">Usul</dt><dd>{PROVIDER[p.provider] ?? p.provider}</dd>
              {p.paid_at && <><dt className="text-mute">Tasdiq</dt><dd>{fmt(p.paid_at)}</dd></>}
              {p.reject_reason && <><dt className="text-mute">Sabab</dt><dd className="text-no">{p.reject_reason}</dd></>}
            </dl>
          </div>
        </RecordCard>
      ))}
    </div>
  );
}
