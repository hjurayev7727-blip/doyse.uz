import type { Metadata } from "next";
import { can } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { LinkList, PageHead, StatGroup, TodayTasks, type Task } from "./_ui/blocks";
import { adminCounts, requireStaff } from "./_ui/data";
import { tabsFor } from "./_ui/sections";

export const metadata: Metadata = { title: "Admin · Bugun" };

type S = Record<string, number>;
const n = (v: number) => new Intl.NumberFormat("ru-RU").format(v).replace(/ /g, " ");
const pct = (a: number, b: number) => (b ? `${(Math.round((1000 * a) / b) / 10).toString().replace(".", ",")}%` : "—");
const ago = (iso: string) => {
  const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 60 ? `${m} daqiqa oldin` : m < 1440 ? `${Math.round(m / 60)} soat oldin` : `${Math.round(m / 1440)} kun oldin`;
};

/** Bugun: avval kutilayotgan ishlar, ostida raqamlar (faqat admin) */
export default async function AdminToday() {
  const { profile, userId } = await requireStaff();
  const admin = createSupabaseAdmin();
  const isAdmin = profile.role === "admin";
  const [c, oldestPay, oldestReq, stats] = await Promise.all([
    adminCounts(profile, userId),
    can(profile, "payments") ? admin.from("payments").select("created_at").eq("status", "pending").is("group_request_id", null).order("created_at").limit(1).maybeSingle<{ created_at: string }>() : null,
    admin.from("group_requests").select("created_at").eq("status", "pending").order("created_at").limit(1).maybeSingle<{ created_at: string }>(),
    isAdmin ? admin.rpc("admin_stats") : null,
  ]);
  const s = (stats?.data ?? {}) as S;
  const tasks: Task[] = [
    { key: "payments", count: c.payments, href: "/admin/tolovlar", oldest: oldestPay?.data ? ago(oldestPay.data.created_at) : undefined },
    { key: "requests", count: c.requests, href: "/admin/sorovlar", oldest: c.requests && oldestReq.data && isAdmin ? ago(oldestReq.data.created_at) : undefined },
    { key: "reports", count: c.reports, href: "/admin/shikoyatlar" },
  ];
  const today = new Date().toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="space-y-6">
      <PageHead title="Bugun" sub={today} />
      <section className="space-y-2">
        <h2 className="eyebrow">Bugun qilish kerak</h2>
        <TodayTasks tasks={tasks} />
      </section>

      {isAdmin ? (
        <>
          <StatGroup title="Odamlar · bugun" stats={[
            { label: "Faol (javob bergan)", value: n(s.active_today ?? 0), sub: `kecha ${n(s.active_yesterday ?? 0)}` },
            { label: "Yangi", value: n(s.new_today ?? 0), sub: s.new_not_onboarded ? `${s.new_not_onboarded} tasi hali hech narsa qilmagan` : "hammasi tanishtiruvdan o‘tdi", tone: "gold" },
            { label: "Jami", value: n(s.users_total ?? 0) },
            { label: "Premium faol", value: n(s.premium_active ?? 0), tone: "ok" },
          ]} />
          <StatGroup title="Daromad" stats={[
            { label: "Bugun", value: n(s.rev_today ?? 0), sub: `so‘m · ${s.rev_today_n ?? 0} to‘lov` },
            { label: "Shu oy", value: n(s.rev_month ?? 0), sub: `so‘m · ${s.rev_month_n ?? 0} to‘lov`, tone: "ok" },
            { label: "Stars", value: `${s.stars_month_n ?? 0} ta`, sub: "shu oy to‘lovlar" },
            { label: "Dars (guruh)", value: n(s.group_month ?? 0), sub: `so‘m · ${s.group_month_n ?? 0} kishi` },
          ]} />
          <StatGroup title="Faollik · bugun" stats={[
            { label: "Javoblar", value: n(s.answers_today ?? 0) },
            { label: "Testlar", value: n(s.attempts_today ?? 0), sub: `tugatilgan ${n(s.finished_today ?? 0)}` },
            { label: "Kunlik test", value: n(s.daily_today ?? 0) },
            { label: "Blits", value: n(s.blitz_today ?? 0) },
          ]} />
          <StatGroup title="Konversiya" stats={[
            { label: "To‘lov qilganlar", value: pct(s.payers_total ?? 0, s.users_total ?? 0), sub: `${n(s.payers_total ?? 0)} / ${n(s.users_total ?? 0)}` },
            { label: "Tanishtiruv tugadi", value: pct(s.new_30_onboarded ?? 0, s.new_30 ?? 0), sub: "30 kunda kelganlar" },
            { label: "Diagnostika o‘tdi", value: pct(s.new_30_diag ?? 0, s.new_30 ?? 0), sub: "30 kunda kelganlar" },
            { label: "Dars so‘rovi → guruh", value: `${s.req_30_joined ?? 0} / ${s.req_30 ?? 0}`, sub: "30 kun" },
          ]} />
        </>
      ) : (
        <section className="space-y-2">
          <h2 className="eyebrow">Bo‘limlaringiz</h2>
          <LinkList links={tabsFor(profile.role, profile.perms).flatMap((t) => t.links)} counts={c} />
        </section>
      )}
    </div>
  );
}
