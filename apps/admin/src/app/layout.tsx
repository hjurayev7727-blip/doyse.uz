import type { Metadata } from "next";
import { Suspense } from "react";
import { aplus } from "@/lib/aplus.ts";
import { doyse } from "@/lib/doyse.ts";
import { safe } from "@/lib/home.ts";
import { BOLIMLAR } from "@/lib/sections.ts";
import { getAdmin } from "@/lib/session.ts";
import { Nav, type NavItem } from "./_c/Nav.tsx";
import "./globals.css";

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
    { g: "Har kuni", href: "/", t: "Bugun", ic: "sun", pri: true },
    { g: "Har kuni", href: "/tolovlar", t: "Pul", ic: "coin", pri: true, n: <Suspense fallback={null}><PayBadge /></Suspense> },
    { g: "Har kuni", href: "/odam", t: "Odamlar", ic: "people", c: "k", pri: true, also: ["/guruhlar"] },
    { g: "Har kuni", href: "/kontent", t: "Kontent", ic: "doc", c: "w", pri: true },
    { g: "Har kuni", href: "/yana", t: "Yana", ic: "more", c: "k", pri: true },
    { g: "Yana", href: "/seminar", t: "Seminar va pult", ic: "play", c: "r" },
    { g: "Yana", href: "/xabarlar", t: "Xabarlar", ic: "send" },
    { g: "Yana", href: "/statistika", t: "Statistika va texnik", ic: "chart", c: "w" },
    { g: "Yana", href: "/matnlar", t: "Sozlamalar va matnlar", ic: "gear", c: "k" },
    { g: "Yana", href: "/jurnal", t: "Jurnal", ic: "list", c: "w" },
    ...BOLIMLAR.map((b) => ({ g: "Boshqa amallar", href: `/b/${b.s}`, t: b.t, old: true })),
  ];

  return (
    <html lang="uz" data-theme="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- next/font build vaqtida tarmoq so'raydi; panel shriftsiz ham ishlaydi */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700&family=Unbounded:wght@600;700&display=swap" />
      </head>
      <body>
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
