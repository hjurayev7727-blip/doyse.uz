"use client";
// Telefon: yuqori paneldagi menyu — pastki 4 bo'limga sig'magan sahifalar (reyting, musobaqa, premium, ustoz/admin) va profil.
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export function MobileMenu({ extra, name }: { extra: { href: string; label: string }[]; name: string }) {
  const pathname = usePathname();
  // Menyu qaysi sahifada ochilgan bo'lsa, faqat o'sha sahifada ochiq turadi — havola bosilgach o'zi yopiladi
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;

  return (
    <>
      <button type="button" onClick={() => setOpenAt(open ? null : pathname)} aria-label={open ? "Menyuni yopish" : "Menyu"} aria-expanded={open}
        className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white">
        {open ? <X size={19} strokeWidth={1.8} aria-hidden /> : <Menu size={19} strokeWidth={1.8} aria-hidden />}
      </button>
      {open && (
        <nav className="bg-hero absolute inset-x-0 top-full border-t border-white/10 px-4 pt-2 pb-4 shadow-[0_18px_30px_-12px_rgba(32,31,28,.6)]">
          <ul>
            {extra.map((l) => {
              const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
              return (
                <li key={l.href}>
                  <Link href={l.href} className={`block rounded-xl px-3 py-3 text-[15px] ${active ? "bg-white/10 font-semibold text-gold-2" : "text-slate-200"}`}>
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3">
            <Link href="/app/profil" className="px-3 py-2 text-[15px] font-medium text-white">{name || "Profil"}</Link>
            <form action="/auth/chiqish" method="post">
              <button className="px-3 py-2 text-sm text-slate-400">Chiqish</button>
            </form>
          </div>
        </nav>
      )}
    </>
  );
}
