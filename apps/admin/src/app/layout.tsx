import type { Metadata } from "next";
import { getAdmin } from "@/lib/session.ts";
import { BOLIMLAR, bolimAmallari } from "@/lib/sections.ts";
import { Nav } from "./_c/Nav.tsx";
import "./globals.css";

export const metadata: Metadata = { title: "DOYSE · Shtab", robots: { index: false, follow: false } };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  const items = [
    { href: "/", t: "Bosh sahifa" },
    { href: "/foydalanuvchi", t: "Foydalanuvchini topish" },
    { href: "/tolovlar", t: "To'lovlar navbati" },
    ...BOLIMLAR.map((b) => ({ href: `/b/${b.s}`, t: b.t, n: bolimAmallari(b.s).length })),
    { href: "/matnlar", t: "Matnlar va sozlamalar" },
    { href: "/jurnal", t: "Jurnal" },
  ];
  return (
    <html lang="uz" data-theme="light">
      <body>
        {admin ? (
          <div className="app">
            <Nav items={items} who={admin.email} dev={admin.dev} sinov={process.env.ADMIN_MUHIT === "sinov"} />
            <main>{children}</main>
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
