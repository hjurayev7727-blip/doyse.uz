import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ModeBadge, ModeMark, ModeSwitch } from "@/components/rejim";
import { availableModes } from "@/lib/rejim";
import { adminCounts, requireStaff } from "./_ui/data";
import { AdminBottomNav, AdminSideNav } from "./_ui/nav";
import { tabsFor } from "./_ui/sections";

const ROLE_BADGE: Record<string, string> = { admin: "Admin", teacher: "Ustoz", author: "Muallif", reviewer: "Ekspert" };

/** Admin panel (v2, 2026-10-07): telefonda pastki tab-bar, kompyuterda chap panel; har kim faqat o'z bo'limlarini ko'radi */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // Birinchi to'siq; har bir sahifa va amal o'z rolini qayta tekshiradi
  const { profile, userId } = await requireStaff();
  const tabs = tabsFor(profile.role, profile.perms);
  const c = await adminCounts(profile, userId);
  const badges = { bugun: c.payments + c.requests + c.reports, pul: c.payments, odamlar: c.requests, kontent: c.reports };
  const modes = await availableModes(profile);

  return (
    <div className="flex flex-1 bg-bg">
      <aside className="bg-hero sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto px-4 py-5 lg:flex">
        <div className="flex items-center gap-2 px-2 pb-6">
          <Logo href="/admin" />
        </div>
        <span className="mx-2 mb-5 flex w-fit items-center gap-1 rounded-[8px] border border-gold/50 px-2 py-0.5 text-[.75rem] font-extrabold uppercase tracking-wider text-gold-2">
          <ShieldCheck size={12} aria-hidden />{ROLE_BADGE[profile.role] ?? "Xodim"}
        </span>
        <div className="mb-5"><ModeSwitch mode="admin" modes={modes} dark /></div>
        <AdminSideNav tabs={tabs} badges={badges} linkBadges={c} />
        <Link href="/app" className="mt-auto flex items-center gap-2 rounded-xl px-3 py-2 pt-6 text-sm text-slate-400 hover:text-white">
          <ArrowLeft size={15} aria-hidden />Ilovaga qaytish
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <ModeMark mode="admin" />
        <header className="sticky top-0 z-20 border-b border-line bg-card lg:hidden" style={{ borderTop: "4px solid #c9a227" }}>
          <div className="flex items-center justify-between px-4 py-2.5">
            <Logo href="/admin" tone="dark" />
            <ModeBadge mode="admin" />
          </div>
          <div className="px-4 pb-2.5"><ModeSwitch mode="admin" modes={modes} /></div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-28 lg:px-8 lg:pt-8 lg:pb-12">{children}</main>
        <AdminBottomNav tabs={tabs} badges={badges} />
      </div>
    </div>
  );
}
