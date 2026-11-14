import type { Metadata } from "next";
import Link from "next/link";
import { getAdmin } from "@/lib/session.ts";
import "./globals.css";

export const metadata: Metadata = { title: "DOYSE · Shtab", robots: { index: false, follow: false } };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  return (
    <html lang="uz" data-theme="light">
      <body>
        {admin ? (
          <>
            <header className="top">
              <Link href="/" className="brand">DOYSE<i>shtab</i></Link>
              <nav>
                <Link href="/">Ko&apos;rsatkichlar</Link>
                <Link href="/foydalanuvchi">Foydalanuvchi</Link>
              </nav>
              <span className="who">{admin.email}{admin.dev && <span className="dev">DEV</span>}</span>
            </header>
            <main>{children}</main>
          </>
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
