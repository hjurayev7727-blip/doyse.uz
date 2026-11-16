"use client";
// Ustoz rejimi menyusi: Bugun · Guruh · Natija · Vazifa · Profil (tanlangan guruh ?g= saqlanadi)
import { BarChart3, ClipboardList, ListChecks, UserRound, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const TEAL = "#0f8f7e";
const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/ustoz", label: "Bugun", icon: ListChecks },
  { href: "/ustoz/guruh", label: "Guruh", icon: Users },
  { href: "/ustoz/natija", label: "Natija", icon: BarChart3 },
  { href: "/ustoz/vazifa", label: "Vazifa", icon: ClipboardList },
  { href: "/ustoz/profil", label: "Profil", icon: UserRound },
];
const active = (path: string, href: string) => (href === "/ustoz" ? path === "/ustoz" : path === href || path.startsWith(`${href}/`));

function useHref() {
  const g = useSearchParams().get("g");
  return (href: string) => (g && href !== "/ustoz/profil" ? `${href}?g=${g}` : href);
}

export function UstozBottomNav() {
  const path = usePathname();
  const to = useHref();
  return (
    <nav aria-label="Ustoz menyusi" className="lg-s fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5 py-1.5">
        {TABS.map((t) => {
          const on = active(path, t.href);
          return (
            <li key={t.href}>
              <Link href={to(t.href)} aria-current={on ? "page" : undefined} className="flex flex-col items-center gap-0.5 py-1 text-[.75rem] font-semibold" style={{ color: on ? TEAL : "var(--color-mute)" }}>
                <t.icon size={21} strokeWidth={on ? 2.2 : 1.8} aria-hidden />
                {t.label}
                <span className="h-1 w-1 rounded-full" style={{ background: on ? TEAL : "transparent" }} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function UstozSideNav() {
  const path = usePathname();
  const to = useHref();
  return (
    <nav aria-label="Ustoz menyusi" className="flex flex-1 flex-col gap-1">
      {TABS.map((t) => {
        const on = active(path, t.href);
        return (
          <Link key={t.href} href={to(t.href)} aria-current={on ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[.9375rem] font-medium ${on ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>
            <t.icon size={19} strokeWidth={1.8} style={on ? { color: "#5fd3c2" } : undefined} aria-hidden />{t.label}
          </Link>
        );
      })}
    </nav>
  );
}
