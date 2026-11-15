"use client";
import { BookOpen, LayoutGrid, Sun, Users, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { tabOf, type AdminTab } from "./sections";

const ICON: Record<AdminTab["key"], LucideIcon> = { bugun: Sun, pul: Wallet, odamlar: Users, kontent: BookOpen, yana: LayoutGrid };
export type Badges = Partial<Record<AdminTab["key"], number>>;

function Count({ n, className = "" }: { n?: number; className?: string }) {
  if (!n) return null;
  return <span className={`grid min-w-[18px] place-items-center rounded-full bg-no px-1 text-[10.5px] font-extrabold leading-[18px] text-white ${className}`}>{n > 99 ? "99+" : n}</span>;
}

/** Telefon: pastki shisha tab-bar (ilova uslubida), kutilayotganlar — qizil nishon */
export function AdminBottomNav({ tabs, badges = {}, activePath }: { tabs: AdminTab[]; badges?: Badges; activePath?: string }) {
  const current = usePathname();
  const active = tabOf(activePath ?? current);
  return (
    <nav aria-label="Admin bo'limlari"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-white/60 bg-card/80 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgba(23,22,20,.35)] backdrop-blur-xl backdrop-saturate-150 lg:hidden dark:border-white/10">
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((t) => {
          const on = active === t.key;
          const Icon = ICON[t.key];
          return (
            <li key={t.key}>
              <Link href={t.href} aria-current={on ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] transition ${on ? "font-bold text-navy dark:text-ink" : "font-medium text-mute"}`}>
                <span className="relative">
                  <Icon size={22} strokeWidth={on ? 2.1 : 1.7} className={on ? "text-gold-text" : ""} aria-hidden />
                  <Count n={badges[t.key]} className="absolute -top-1.5 -right-3" />
                </span>
                {t.label}
                <span aria-hidden className={`absolute bottom-1 h-1 w-1 rounded-full bg-gold ${on ? "opacity-100" : "opacity-0"}`} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Kompyuter: chap panel — guruhlar va ichidagi bo'limlar */
export function AdminSideNav({ tabs, badges = {}, linkBadges = {}, activePath }: { tabs: AdminTab[]; badges?: Badges; linkBadges?: Record<string, number>; activePath?: string }) {
  const current = usePathname();
  const path = activePath ?? current;
  const item = (on: boolean) => `flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition ${on ? "bg-white/10 font-bold text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"}`;
  return (
    <nav aria-label="Admin bo'limlari" className="space-y-5">
      {tabs.map((t) => {
        const Icon = ICON[t.key];
        if (!t.links.length) {
          return (
            <Link key={t.key} href={t.href} className={item(path === t.href)}>
              <span className="flex items-center gap-2.5"><Icon size={17} aria-hidden />{t.label}</span><Count n={badges[t.key]} />
            </Link>
          );
        }
        return (
          <div key={t.key}>
            <p className="mb-1 flex items-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-[.14em] text-slate-400"><Icon size={13} aria-hidden />{t.label}</p>
            {t.links.map((l) => (
              <Link key={l.href + t.key} href={l.href} className={item(path === l.href || (l.href !== "/admin" && path.startsWith(`${l.href}/`)))}>
                {l.label}<Count n={l.badge ? linkBadges[l.badge] : undefined} />
              </Link>
            ))}
          </div>
        );
      })}
    </nav>
  );
}
