import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { can, requireUser } from "@/lib/auth";
import { formatUzs, receiptSignedUrl } from "@/lib/payments";
import { serverNow } from "@/lib/dates";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { FilterChips, RecordCard, StatGroup } from "../../_ui/blocks";
import { RowMenu } from "../../_ui/menu";
import { PaymentActions, ReceiptThumb } from "../../tolovlar/parts";
import { groupFormData } from "../form-data";
import { loadGroup } from "../load";
import { groupMenuItems } from "../menu-items";
import { groupReport } from "../report";
import { GroupTools, MemberMenu } from "./parts";

export const metadata: Metadata = { title: "Admin · Guruh" };

type G = {
  id: number; name: string; teacher_id: string; seats: number | null; options: { title: string; price_uzs: number; months: number; list_price_uzs?: number }[] | null;
  tg_chat_id: number | null; tg_title: string | null; grants_premium: boolean; accepts_requests: boolean; archived_at: string | null; invite_code: string;
  profiles: { full_name: string; teacher_share: number | null } | null; group_courses: { plan_id: number; course_plans: { title: string } | null } | null;
};
const TABS = [
  { value: "azo", label: "A’zolar" }, { value: "sorov", label: "So‘rovlar" }, { value: "natija", label: "Natijalar" }, { value: "tolov", label: "To‘lov" },
] as const;
const d = (s: string) => new Date(s).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit" });
const Chip = ({ children, tone }: { children: React.ReactNode; tone: string }) => <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[.75rem] font-extrabold ${tone}`}>{children}</span>;
const ago = (day: string | null) => {
  if (!day) return "hali yo‘q";
  const n = Math.round((Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })) - Date.parse(day)) / 86400_000);
  return n <= 0 ? "bugun" : n === 1 ? "kecha" : `${n} kun oldin`;
};

/** Guruh: a'zolar, so'rovlar, natijalar, to'lov holati va sozlamalar. Ustoz — o'z guruhida (sozlamalarsiz). */
export default async function AdminGroup({ params, searchParams }: PageProps<"/admin/guruhlar/[id]">) {
  const now = serverNow();
  const { profile, userId } = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const admin = createSupabaseAdmin();
  const { data: g } = await admin.from("groups")
    .select("id, name, teacher_id, seats, options, tg_chat_id, tg_title, grants_premium, accepts_requests, archived_at, invite_code, profiles!groups_teacher_id_fkey(full_name, teacher_share), group_courses(plan_id, course_plans(title))")
    .eq("id", id).maybeSingle<G>();
  if (!g) notFound();
  const full = can(profile, "groups");
  if (!full && g.teacher_id !== userId) redirect("/admin");
  const sp = await searchParams;
  const tab = TABS.some((t) => t.value === sp.t) ? String(sp.t) : "azo";
  const f = full ? await groupFormData() : null;
  const gm = f ? await loadGroup(id, f.common) : null;

  const [report, { data: others }, { data: reqs }] = await Promise.all([
    groupReport(id),
    admin.from("groups").select("id, name").is("archived_at", null).neq("id", id).order("name").returns<{ id: number; name: string }[]>(),
    admin.from("group_requests").select("id, full_name, phone, option_code, created_at, payments!group_requests_payment_id_fkey(id, amount_uzs, status, receipt_path)")
      .eq("group_id", id).eq("status", "pending").order("created_at")
      .returns<{ id: number; full_name: string; phone: string; option_code: string; created_at: string; payments: { id: number; amount_uzs: number; status: string; receipt_path: string | null } | null }[]>(),
  ]);
  const members = report.members;
  const tabHref = (t: string) => `/admin/guruhlar/${id}${t === "azo" ? "" : `?t=${t}`}`;
  const prices = (g.options ?? []).map((o) => `${o.title} ${formatUzs(o.price_uzs)}`).join(" · ");

  return (
    <div className="space-y-4">
      <Link href="/admin/guruhlar" className="text-sm font-bold text-mute">← Guruhlar</Link>
      <div className="card space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <b className="block text-[1.125rem]">{g.name}</b>
            <small className="text-mute">Ustoz: {g.profiles?.full_name ?? "—"}{g.profiles?.teacher_share != null && ` · ulush ${g.profiles.teacher_share}%`}</small>
          </div>
          {f && gm && <RowMenu label="Guruh amallari" items={groupMenuItems(gm, f)} />}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {g.archived_at ? <Chip tone="bg-bg text-mute">Arxivda</Chip> : <Chip tone={g.accepts_requests ? "bg-ok-soft text-ok" : "bg-bg text-mute"}>{g.accepts_requests ? "Qabul ochiq" : "Qabul yopiq"}</Chip>}
          <Chip tone="bg-bg text-mute">{members.length}{g.seats ? ` / ${g.seats}` : ""} o‘rin</Chip>
          {g.grants_premium && <Chip tone="bg-gold-soft text-gold-text">Premium beradi</Chip>}
          <Chip tone={g.tg_chat_id ? "bg-navy text-white" : "bg-bg text-mute"}>{g.tg_chat_id ? `Telegram: ${g.tg_title ?? "✓"}` : "Telegram yo‘q"}</Chip>
        </div>
        <p className="text-xs text-mute">Reja: {g.group_courses?.course_plans?.title ?? "yo‘q"} · Tarif: {prices || "umumiy narxlar"}</p>
        <Link href={`/ustoz?g=${id}`} className="block w-full rounded-[14px] py-2.5 text-center text-sm font-bold text-white" style={{ background: "#0f8f7e" }}>👥 Ustoz ko‘rinishi — bugun, guruh, natija, vazifa</Link>
      </div>

      <FilterChips active={tab} items={TABS.map((t) => ({
        value: t.value, label: t.label, href: tabHref(t.value),
        count: t.value === "azo" ? members.length : t.value === "sorov" ? reqs?.length ?? 0 : t.value === "tolov" ? report.expiring || undefined : undefined,
      }))} />

      {tab === "azo" && (
        <>
          <GroupTools group={id} full={full} excel={`/admin/guruhlar/${id}/excel`} />
          <ul className="card divide-y divide-line p-0!">
            {members.map((m) => {
              const left = m.paid_until ? Math.ceil((Date.parse(m.paid_until) - now) / 86400_000) : null;
              return (
                <li key={m.user_id} className="flex items-center gap-2 px-4 py-3">
                  <Link href={can(profile, "premium") ? `/admin/foydalanuvchilar/${m.user_id}` : "#"} className="min-w-0 flex-1">
                    <b className="block truncate text-[.9062rem]">{m.name}</b>
                    <small className="text-mute">faol: {ago(m.last_day)} · vazifa {m.done}{m.avg != null ? ` · ${m.avg}%` : ""}</small>
                  </Link>
                  {left != null && <Chip tone={left <= 3 ? "bg-no-soft text-no" : "bg-ok-soft text-ok"}>{left > 0 ? `${d(m.paid_until!)} gacha` : "o‘tgan"}</Chip>}
                  <MemberMenu group={id} user={m.user_id} name={m.name} groups={others ?? []} full={full} />
                </li>
              );
            })}
            {!members.length && <li className="px-4 py-4 text-sm text-mute">Hali a’zo yo‘q.</li>}
          </ul>
        </>
      )}

      {tab === "sorov" && (
        <>
          {!reqs?.length && <p className="card text-center text-sm text-mute">Kutilayotgan so‘rov yo‘q.</p>}
          {await Promise.all((reqs ?? []).map(async (r) => (
            <RecordCard key={r.id} title={r.full_name} sub={`${r.phone} · ${d(r.created_at)}`} status={{ label: "Kutilmoqda", tone: "wait" }}
              actions={r.payments?.status === "pending" ? <PaymentActions id={r.payments.id} /> : undefined}>
              <div className="flex items-center gap-3">
                <ReceiptThumb url={r.payments?.receipt_path ? await receiptSignedUrl(r.payments.receipt_path) : null} pdf={Boolean(r.payments?.receipt_path?.endsWith(".pdf"))} id={r.payments?.id ?? r.id} />
                <p className="text-sm">Tarif: <b>{r.option_code}</b>{r.payments && <> · <b>{formatUzs(r.payments.amount_uzs)}</b></>}</p>
              </div>
            </RecordCard>
          )))}
        </>
      )}

      {tab === "natija" && (
        <StatGroup title="Guruh · so‘nggi 7 kun" stats={[
          { label: "Davomat", value: members.length ? `${Math.round((100 * report.active7) / members.length)}%` : "—", sub: `${report.active7} / ${members.length} faol` },
          { label: "Vazifalar", value: report.assignments7 && members.length ? `${Math.round((100 * report.done7) / (report.assignments7 * members.length))}%` : "—", sub: `${report.assignments7} ta berildi` },
          { label: "O‘rtacha natija", value: report.avg != null ? `${report.avg}%` : "—", tone: "gold" },
          { label: "Muddati tugayapti", value: report.expiring, sub: "3 kun ichida", tone: report.expiring ? "no" : undefined },
        ]} />
      )}
      {tab === "natija" && (
        <ul className="card divide-y divide-line p-0!">
          {[...members].sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1)).map((m, i) => (
            <li key={m.user_id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
              <span><b className="mr-2 tabular-nums text-mute">{i + 1}.</b>{m.name}</span>
              <span className="tabular-nums">{m.avg != null ? `${m.avg}%` : "—"} · {m.done} vazifa</span>
            </li>
          ))}
        </ul>
      )}

      {tab === "tolov" && (
        <ul className="card divide-y divide-line p-0!">
          {[...members].sort((a, b) => (a.paid_until ?? "9999").localeCompare(b.paid_until ?? "9999")).map((m) => {
            const left = m.paid_until ? Math.ceil((Date.parse(m.paid_until) - now) / 86400_000) : null;
            return (
              <li key={m.user_id} className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="min-w-0"><b className="block truncate">{m.name}</b><small className="text-mute">{m.phone ?? (m.username ? `@${m.username}` : "")}</small></span>
                {left == null ? <Chip tone="bg-bg text-mute">muddatsiz</Chip>
                  : <Chip tone={left <= 3 ? "bg-no-soft text-no" : "bg-ok-soft text-ok"}>{left > 0 ? `${left} kun · ${d(m.paid_until!)}` : "muddati o‘tgan"}</Chip>}
              </li>
            );
          })}
          {!members.length && <li className="px-4 py-4 text-sm text-mute">A’zo yo‘q.</li>}
        </ul>
      )}

    </div>
  );
}
