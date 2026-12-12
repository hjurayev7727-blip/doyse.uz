import type { Metadata } from "next";
import { LogoMark } from "@/components/logo";
import { safeNext } from "@/lib/redirect";
import { MiniAppLogin } from "./mini-app-login";
import { ulashYoqilgan } from "@/lib/doyse-ulash";

export const metadata: Metadata = { title: "Telegram orqali kirish" };

/** Telegram Mini App kirish nuqtasi (bot tugmalari va menyu shu yerga ochadi). */
export default async function TelegramEntry({ searchParams }: PageProps<"/tg">) {
  const sp = await searchParams;
  const next = safeNext(Array.isArray(sp.keyin) ? sp.keyin[0] : sp.keyin);
  return (
    <main className="bg-hero flex flex-1 flex-col items-center justify-center px-4 text-center text-white">
      <LogoMark size={64} className="rounded-[18px] ring-1 ring-white/10" />
      <MiniAppLogin next={next} doyse={ulashYoqilgan()} />
    </main>
  );
}
