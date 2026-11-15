import type { Metadata } from "next";
import { Suspense } from "react";
import { aplus } from "@/lib/aplus.ts";
import { doyse } from "@/lib/doyse.ts";
import { safe } from "@/lib/home.ts";
import { BOLIMLAR } from "@/lib/sections.ts";
import { getAdmin } from "@/lib/session.ts";
import { Glass } from "./_c/Glass.tsx";
import { Nav, type NavItem } from "./_c/Nav.tsx";
import "./globals.css";
import "../../../../packages/ui/glass.css";   // 15.11: nisbiy — @doyse/ui symlinki worktree da asosiy checkoutga qaraydi

export const metadata: Metadata = { title: "DOYSE · Shtab", robots: { index: false, follow: false } };

// menyudagi raqam: tekshirilishi kutilayotgan cheklar (ikki tomon). Sahifani kutdirmaydi.
async function PayBadge() {
  const [d, a] = await Promise.all([safe(() => doyse("adm.queue")), safe(() => aplus("r.payments", { status: "pending" }))]);
  const n = ((d.pays as unknown[] | undefined)?.length ?? 0) + ((a.list as unknown[] | undefined)?.length ?? 0);
  return n ? <span className="n">{n}</span> : null;
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  const items: NavItem[] = [
    { g: "Har kuni", href: "/", t: "Bosh sahifa" },
    { g: "Har kuni", href: "/tolovlar", t: "To'lovlar", n: <Suspense fallback={null}><PayBadge /></Suspense> },
    { g: "Har kuni", href: "/odam", t: "Odamlar" },
    { g: "Boshqaruv", href: "/guruhlar", t: "Guruhlar va ustozlar" },
    { g: "Boshqaruv", href: "/kontent", t: "Kontent" },
    { g: "Boshqaruv", href: "/xabarlar", t: "Xabarlar" },
    { g: "Boshqaruv", href: "/statistika", t: "Statistika" },
    { g: "Boshqaruv", href: "/matnlar", t: "Sozlamalar va matnlar" },
    { g: "Boshqaruv", href: "/jurnal", t: "Jurnal" },
    ...BOLIMLAR.map((b) => ({ g: "Boshqa amallar", href: `/b/${b.s}`, t: b.t, old: true })),
  ];
  return (
    <html lang="uz" data-theme="light">
      <body>
        <Glass />
        {admin ? (
          <div className="app">
            <Nav items={items} who={admin.email} dev={admin.dev} sinov={process.env.ADMIN_MUHIT === "sinov"} />
            <main><div className="inner">
              <form className="top" action="/odam" role="search">
                <label className="search"><span aria-hidden="true">⌕</span><input name="q" placeholder="Ism, @username yoki Telegram ID" autoComplete="off" aria-label="Odamni qidirish" /></label>
              </form>
              {children}
            </div></main>
          </div>
        ) : (
          <main className="denied">
            <h1>Ruxsat yo&apos;q</h1>
            <p className="sub">Bu sahifa faqat DOYSE adminlari uchun. Cloudflare Access orqali kiring.</p>
          </main>
        )}
      </body>
    </html>
  );
}
