import type { Metadata, Viewport } from "next";
import { Onest, Unbounded } from "next/font/google";
import { ClientLog } from "@/components/client-log";
import { PendingGuard } from "@/components/pending-guard";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { TelegramInit } from "@/components/telegram-init";
import { V6Sprite } from "@/components/v6/sprite";
import { LiveMotion } from "@/components/v6/motion";
import { DoyseGlass } from "@/components/doyse-glass";
import { LITE_SCRIPT, RS_GUARD } from "@/lib/head-scripts";
import "./globals.css";
import "./doyse-ios27.css";
import "../../../../packages/ui/glass.css";

// v6g: Onest — matn, Unbounded — raqamlar. O'zgaruvchan (variable) shriftlar: har tilga bitta fayl, barcha og'irliklar.
const onest = Onest({ variable: "--font-onest", subsets: ["latin", "cyrillic"] });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  applicationName: "A+ Huquq",
  appleWebApp: { capable: true, title: "A+ Huquq", statusBarStyle: "default" },
  title: { default: "A+ Huquq — milliy sertifikatga tayyorgarlik", template: "%s · A+ Huquq" },
  description:
    "Huquq fanidan milliy sertifikat imtihoniga tayyorgarlik: mavzu bo'yicha mashq, to'liq sinov imtihoni, xatolar ustida ishlash va qonun moddalari bilan izohlar.",
  metadataBase: new URL("https://aplushuquq.vercel.app"),
  openGraph: {
    siteName: "A+ Huquq",
    locale: "uz_UZ",
    type: "website",
    images: [{ url: "/logo/og.jpg", width: 1200, height: 630, alt: "A+ Huquq — milliy sertifikatdan A+ sari ishonchli yo'l" }],
  },
  twitter: { card: "summary_large_image", images: ["/logo/og.jpg"] },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#21201d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz" className={`${onest.variable} ${unbounded.variable} h-full`} suppressHydrationWarning>
      <head>
        {/* $RS himoyasi (oqim bo'lagi kechiksa qotmasin) va .lite — birinchi chizilishdan oldin: kuchsiz telefon, reduced-motion yoki ?lite */}
        <script dangerouslySetInnerHTML={{ __html: `${RS_GUARD};${LITE_SCRIPT}` }} />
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
