"use client";
import { FileText, Home, MessageSquare, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { haptic } from "@/lib/haptic";

export type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

// v4 (2026-10-07): Bosh · Tayyorlov · [A+] · Dars · Profil — A+ markazda, biroz ko'tarilgan
export const MAIN_NAV: NavItem[] = [
  { href: "/app", label: "Bosh", icon: Home, exact: true },
  { href: "/app/mashq", label: "Tayyorlov", icon: FileText },
  { href: "/app/aplus", label: "DOYSE", icon: Sparkles },
  { href: "/app/dars", label: "Dars", icon: MessageSquare },
  { href: "/app/profil", label: "Profil", icon: UserRound },
];
/** Tayyorlov bo'limiga tegishli sahifalar (mashq, sinov, takrorlash, natijalar) */
const PREP = ["/app/mashq", "/app/takrorlash", "/app/natijalar"];
/** A+ bo'limi (v6g): sinov variantlari, musobaqa, liga/reyting, Premium */
const APLUS = ["/app/aplus", "/app/imtihon", "/app/musobaqa", "/app/reyting", "/app/premium"];

function isActive(path: string, item: { href: string; exact?: boolean }) {
  if (item.href === "/app/mashq") return PREP.some((p) => path === p || path.startsWith(`${p}/`));
  if (item.href === "/app/aplus") return APLUS.some((p) => path === p || path.startsWith(`${p}/`));
  return item.exact ? path === item.href : path === item.href || path.startsWith(`${item.href}/`);
}

/** Kompyuter: chap paneldagi asosiy bo'limlar */
export function SideNav({ extra }: { extra: { href: string; label: string }[] }) {
  const path = usePathname();
  const link = (active: boolean) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[.9375rem] font-medium transition ${
      active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
    }`;
  return (
    <nav aria-label="Asosiy" className="flex flex-1 flex-col gap-1">
      {MAIN_NAV.map((n) => {
        const active = isActive(path, n);
        return (
          <Link key={n.href} href={n.href} className={link(active)} aria-current={active ? "page" : undefined}>
            <n.icon size={19} strokeWidth={1.8} className={active ? "text-gold-2" : ""} aria-hidden />
            {n.label}
          </Link>
        );
      })}
      {extra.length > 0 && <p className="mt-6 mb-1 px-3.5 text-[.75rem] font-semibold uppercase tracking-[.14em] text-slate-400">Yana</p>}
      {extra.map((n) => {
        const active = isActive(path, n);
        return (
          <Link key={n.href} href={n.href} className={`${link(active)} py-2! text-sm!`} aria-current={active ? "page" : undefined}>
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Telefon: pastki tab-panel (v6g) — har bo'lim o'z rangida, faol tab rangli «kapsula» ichida; A+ — oltin yozuv */
const TAB_CLASS: Record<string, string> = { "/app": "t-bosh", "/app/mashq": "t-tay", "/app/aplus": "t-aplus", "/app/dars": "t-dars", "/app/profil": "t-prof" };
const TAB_ICON: Record<string, string> = { "/app": "home", "/app/mashq": "book", "/app/dars": "class", "/app/profil": "user" };

export function BottomNav({ activePath }: { activePath?: string } = {}) {
  const current = usePathname();
  const path = activePath ?? current; // namuna sahifalari uchun
  return (
    <nav aria-label="Asosiy (mobil)" className="A tab lg-s">
      {MAIN_NAV.map((n) => {
        const active = isActive(path, n);
        return (
          <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={`${TAB_CLASS[n.href]} ${active ? "on" : ""}`}
            onClick={() => { if (!active) haptic.select(); }}>
            <span className="icw">
              {n.href === "/app/aplus" ? <svg className="ic" viewBox="0 0 24 24" aria-hidden><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 11h18" /></svg> : <svg className="ic" aria-hidden><use href={`#v6-${TAB_ICON[n.href]}`} /></svg>}
            </span>
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
