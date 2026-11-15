import Link from "next/link";
import { BottomNav, SideNav } from "@/components/app-nav";
import { Logo } from "@/components/logo";
import { ModeMark, ModeSwitch } from "@/components/rejim";
import { availableModes } from "@/lib/rejim";
import { ScriptSwitch } from "@/components/script-switch";
import { MobileTop } from "@/components/v6/top";
import { OpenInTelegram } from "@/components/open-in-telegram";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/auth";
import { isWallet, walletOf } from "@/lib/doyse-wallet";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const { profile } = await requireUser();
  const extra = [
    { href: "/app/takrorlash", label: "Xatolar ustida ishlash" },
    { href: "/app/reyting", label: "Reyting" },
    { href: "/app/musobaqa", label: "Musobaqa" },
    { href: "/app/premium", label: "Premium" },
    { href: "/app/yordam", label: "Yordam" },
  ];
  // Rejimlar (docs/ROLLAR.md): ustoz va admin — alohida joylar, almashtirgich orqali
  const [modes, wallet] = await Promise.all([availableModes(profile), walletOf(profile.telegram_id).catch(() => null)]);
  const initial = (profile.full_name || "?").trim().charAt(0).toUpperCase();

  return (
    <div className="flex flex-1">
      {/* Kompyuter: chap panel */}
      <aside className="bg-hero sticky top-0 hidden h-dvh w-64 shrink-0 flex-col px-4 py-5 lg:flex">
        <div className="px-2 pb-5">
          <Logo href="/app" />
        </div>
        {modes.length > 1 && <div className="mb-5"><ModeSwitch mode="talaba" modes={modes} dark /></div>}
        <SideNav extra={extra} />
        <div className="mt-4 border-t border-white/10 pt-4">
          <Link href="/app/profil" className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gold-grad font-display text-sm font-bold text-navy">{initial}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-white">{profile.full_name || "Profil"}</span>
              <span className="block text-xs text-slate-400">Profil va sozlamalar</span>
            </span>
          </Link>
          <form action="/auth/chiqish" method="post">
            <button className="mt-1 w-full rounded-xl px-2 py-2 text-left text-sm text-slate-400 hover:bg-white/5 hover:text-white">Chiqish</button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <OpenInTelegram bot={env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot"} />
        {/* Telefon: yuqori panel — logo · lotin/kirill · bildirishnomalar (Ilmiy agent uslubi) */}
        <ModeMark mode="talaba" />
        <MobileTop script={profile.script === "cyrillic" ? "cyrillic" : "latin"} framed={modes.length > 1} coins={isWallet(wallet) ? wallet.coin : null} />
        {modes.length > 1 && <div className="px-4 pb-2.5 lg:hidden"><ModeSwitch mode="talaba" modes={modes} /></div>}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-2 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">{children}</main>
        <BottomNav />
        <ScriptSwitch script={profile.script === "cyrillic" ? "cyrillic" : "latin"} />
      </div>
    </div>
  );
}
