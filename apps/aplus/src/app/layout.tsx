import type { Metadata, Viewport } from "next";
import { Baloo_2, Inter, Nunito } from "next/font/google";
import { ClientLog } from "@/components/client-log";
import { PendingGuard } from "@/components/pending-guard";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { TelegramInit } from "@/components/telegram-init";
import { V6Sprite } from "@/components/v6/sprite";
import { LiveMotion } from "@/components/v6/motion";
import { DoyseGlass } from "@/components/doyse-glass";
import { LITE_SCRIPT, RS_GUARD, STYLE_SCRIPT } from "@/lib/head-scripts";
import "./globals.css";
import "./v8.css";
import "./doyse-ios27.css";
import "../../../../packages/ui/glass.css";

// 16.11 audit: Onest va Unbounded olib tashlandi — glass.css (tizim shrifti, !important) ostida hech qachon chizilmasdi.
// v8 (16.11 prototip): 1-uslub — Baloo 2 + Nunito, 2-uslub — Inter. Baloo 2 da kirill yo'q — kirillda zaxira shrift.
const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin"], weight: ["600", "700", "800"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "cyrillic"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  // 21.11 (egasi, 4 poll): platforma yopiq — qidiruv tizimlari indekslamasin (robots.ts, next.config X-Robots-Tag)
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } },
  applicationName: "DOYSE",
  appleWebApp: { capable: true, title: "DOYSE", statusBarStyle: "default" },
  title: { default: "DOYSE — huquqdan milliy sertifikatga tayyorgarlik", template: "%s · DOYSE" },
  description:
    "Huquq fanidan milliy sertifikat imtihoniga tayyorgarlik: mavzu bo'yicha mashq, to'liq sinov imtihoni, xatolar ustida ishlash va qonun moddalari bilan izohlar.",
  // A+ domeni (612dc52): muhitda berilmasa — huquq.doyse.uz (env() standarti localhost — ulashilgan havola rasmi buzilmasin)
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://huquq.doyse.uz"),
  openGraph: {
    siteName: "DOYSE",
    locale: "uz_UZ",
    type: "website",
    images: [{ url: "/doyse/og.jpg", width: 1600, height: 900, alt: "DOYSE — huquqdan milliy sertifikatga tayyorgarlik" }],
  },
  twitter: { card: "summary_large_image", images: ["/doyse/og.jpg"] },
};

export const viewport: Viewport = {
  // tema majburan yorug' (egasi qarori)
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz" className={`${baloo.variable} ${nunito.variable} ${inter.variable} h-full`} data-s="1" data-theme="light" suppressHydrationWarning>
      <head>
        {/* $RS himoyasi (oqim bo'lagi kechiksa qotmasin) va .lite — birinchi chizilishdan oldin: kuchsiz telefon, reduced-motion yoki ?lite */}
        <script dangerouslySetInnerHTML={{ __html: `${RS_GUARD};${LITE_SCRIPT};${STYLE_SCRIPT}` }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <V6Sprite />
        {children}
        <ServiceWorkerRegister />
        <ClientLog />
        <TelegramInit />
        <PendingGuard />
        <LiveMotion />
        <DoyseGlass />
      </body>
    </html>
  );
}
