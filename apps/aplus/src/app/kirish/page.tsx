import type { Metadata } from "next";
import Link from "next/link";
import { GoogleLogin } from "@/components/google-login";
import { Logo } from "@/components/logo";
import { TelegramBotLogin } from "@/components/telegram-bot-login";
import { env, isConfigured } from "@/lib/env";
import { safeNext } from "@/lib/redirect";
import { dbMode } from "@/lib/d1/mode";

export const metadata: Metadata = { title: "Kirish" };

const ERRORS: Record<string, string> = {
  telegram_imzo: "Telegram ma'lumotini tasdiqlab bo'lmadi. Qaytadan urinib ko'ring.",
  google: "Google orqali kirish yakunlanmadi. Qaytadan urinib ko'ring.",
  server: "Serverda xatolik. Birozdan keyin urinib ko'ring.",
  sessiya: "Kirish sessiyasi eskirgan. Sahifani yangilab, qayta urinib ko'ring.",
};

export default async function LoginPage({ searchParams }: PageProps<"/kirish">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = safeNext(one(sp.keyin));
  const error = ERRORS[one(sp.xato) ?? ""];
  const showGoogle = one(sp.google) === "1" || one(sp.xato) === "google";

  return (
    <main className="bg-hero flex flex-1 flex-col items-center justify-center px-4 py-10">
      <Logo />
      <div className="card mt-6 w-full max-w-sm p-6!">
        <h1 className="text-center text-2xl font-bold text-navy ">Kirish</h1>
        <p className="mt-1 text-center text-sm text-mute">Parol kerak emas — bir bosishda kiring</p>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-no/30 bg-no-soft px-4 py-3 text-sm font-medium text-no">
            {error}
          </p>
        )}

        {!isConfigured ? (
          <p className="mt-5 rounded-xl bg-amber-soft px-4 py-3 text-sm">
            Platforma hali sozlanmagan: <code>.env.local</code> faylini to&apos;ldiring (README.md, 1-qadam).
          </p>
        ) : (
          <div className="mt-6 space-y-4">
            {env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ? (
              <TelegramBotLogin next={next} />
            ) : (
              <p className="text-center text-sm text-mute">Telegram bot hali ulanmagan</p>
            )}
            {/* Asosiy yo'l — faqat Telegram. Google faqat oldin shu orqali ro'yxatdan o'tganlar uchun, yashirin havola */}
            {showGoogle ? (
              <GoogleLogin next={next} d1={dbMode() === "d1"} />
            ) : (
              <p className="text-center text-xs text-mute">
                <Link href={`/kirish?google=1&keyin=${encodeURIComponent(next)}`} className="underline">Oldin Google orqali ro&apos;yxatdan o&apos;tganmisiz?</Link>
              </p>
            )}
            <p className="text-center text-xs leading-relaxed text-mute">
              Kirish orqali <Link href="/shartlar" className="underline">foydalanish shartlari</Link> va{" "}
              <Link href="/maxfiylik" className="underline">maxfiylik siyosati</Link>ga rozilik bildirasiz.
            </p>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-mute">
          <Link href="/" className="underline">Bosh sahifaga qaytish</Link>
        </p>
      </div>
    </main>
  );
}
