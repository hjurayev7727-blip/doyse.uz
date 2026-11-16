// Admin panel bloklari: «Bugun qilish kerak», raqamlar, bo'lim ro'yxati, filtr chiplari, yozuv kartasi
import { CheckCircle2, ChevronRight, CreditCard, Flag, UserPlus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { AdminLink } from "./sections";

export type Task = { key: "payments" | "requests" | "reports"; count: number; href: string; oldest?: string };
const TASK: Record<Task["key"], { label: string; icon: LucideIcon; verb: string }> = {
  payments: { label: "To‘lov cheklari", icon: CreditCard, verb: "tasdiqlash" },
  requests: { label: "Dars so‘rovlari", icon: UserPlus, verb: "ko‘rib chiqish" },
  reports: { label: "Savol shikoyatlari", icon: Flag, verb: "tekshirish" },
};

/** Bugun qilish kerak — kutilayotgan ishlar; hammasi bajarilgan bo'lsa yashil karta */
export function TodayTasks({ tasks }: { tasks: Task[] }) {
  const open = tasks.filter((t) => t.count > 0);
  if (!open.length) {
    return (
      <div className="card flex items-center gap-3 border-ok/40! bg-ok-soft!">
        <CheckCircle2 size={26} className="shrink-0 text-ok" aria-hidden />
        <span><b className="block">Hammasi bajarilgan</b><small className="text-mute">Kutilayotgan to‘lov, so‘rov yoki shikoyat yo‘q</small></span>
      </div>
    );
  }
  return (
    <ul className="space-y-2.5">
      {open.map((t) => {
        const m = TASK[t.key];
        return (
          <li key={t.key}>
            <Link href={t.href} className="flex items-center gap-3 rounded-[18px] bg-navy px-4 py-3.5 text-white shadow-[0_10px_24px_-14px_rgba(23,22,20,.7)] active:scale-[.99]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-gold-text"><m.icon size={22} aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <b className="block text-[.9375rem]">{m.label}</b>
                <small className="text-slate-300">{t.oldest ? `Eng eskisi: ${t.oldest}` : `Bosing — ${m.verb}`}</small>
              </span>
              <span className="grid h-9 min-w-9 place-items-center rounded-full bg-gold-grad px-2 font-extrabold tabular-nums text-navy">{t.count}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export type Stat = { label: string; value: string | number; sub?: string; tone?: "ok" | "no" | "gold" };
/** Raqamlar guruhi: sarlavha + 2 ustunli ixcham kartalar */
export function StatGroup({ title, stats }: { title: string; stats: Stat[] }) {
  const tone = { ok: "text-ok", no: "text-no", gold: "text-gold-text" };
  return (
    <section>
      <h2 className="eyebrow mb-2">{title}</h2>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[16px] border border-line bg-card px-3.5 py-3">
            <p className="text-[.75rem] font-semibold text-mute">{s.label}</p>
            <p className={`mt-0.5 text-[1.375rem] font-extrabold tabular-nums leading-tight ${s.tone ? tone[s.tone] : ""}`}>{s.value}</p>
            {s.sub && <p className="text-[.75rem] text-mute">{s.sub}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Bo'lim ichidagi sahifalar ro'yxati (Odamlar, Kontent, Yana) */
export function LinkList({ links, counts = {} }: { links: AdminLink[]; counts?: Record<string, number> }) {
  return (
    <ul className="card divide-y divide-line p-0!">
      {links.map((l) => {
        const n = l.badge ? counts[l.badge] : 0;
        return (
          <li key={l.href}>
            <Link href={l.href} className="flex items-center gap-3 px-4 py-3.5">
              <span className="min-w-0 flex-1"><b className="block text-[.9375rem]">{l.label}</b>{l.hint && <small className="text-mute">{l.hint}</small>}</span>
              {n ? <span className="rounded-full bg-no px-2 py-0.5 text-xs font-extrabold text-white">{n}</span> : null}
              <ChevronRight size={18} className="text-mute" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Holat filtrlari: Kutilmoqda · Tasdiqlangan · Rad etilgan ... (URL ?holat=) */
export function FilterChips({ items, active }: { items: { value: string; label: string; count?: number; href: string }[]; active: string }) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {items.map((i) => (
        <Link key={i.value} href={i.href} aria-current={active === i.value ? "true" : undefined}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[.8125rem] font-bold ${active === i.value ? "border-navy bg-navy text-white" : "border-line bg-card text-mute"}`}>
          {i.label}{i.count != null && <span className="ml-1 opacity-70">{i.count}</span>}
        </Link>
      ))}
    </div>
  );
}

/** Sahifa sarlavhasi: nom + izoh + o'ngda amal */
export function PageHead({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[1.375rem] font-extrabold tracking-tight">{title}</h1>
        {sub && <p className="text-sm text-mute">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** Yozuv kartasi (to'lov, so'rov, shikoyat): sarlavha, holat belgisi, ma'lumot qatorlari, amallar */
export function RecordCard({ title, sub, status, children, actions }: {
  title: ReactNode; sub?: ReactNode; status?: { label: string; tone: "wait" | "ok" | "no" }; children?: ReactNode; actions?: ReactNode;
}) {
  const tone = { wait: "bg-amber-soft text-amber", ok: "bg-ok-soft text-ok", no: "bg-no-soft text-no" };
  return (
    <article className="card space-y-3 p-4!">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0"><b className="block truncate text-[.9375rem]">{title}</b>{sub && <small className="text-mute">{sub}</small>}</div>
        {status && <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[.75rem] font-extrabold ${tone[status.tone]}`}>{status.label}</span>}
      </header>
      {children}
      {actions && <div className="flex flex-wrap gap-2 border-t border-line pt-3">{actions}</div>}
    </article>
  );
}
