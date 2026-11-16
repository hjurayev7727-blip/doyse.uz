"use client";
// Xato va «topilmadi» sahifalari uchun umumiy ko'rinish (o'zbekcha, bitta asosiy tugma).
import Link from "next/link";
import { useEffect } from "react";

export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-xl font-extrabold">Sahifani ochib bo‘lmadi</h1>
      <p className="text-sm text-mute">Bizda vaqtinchalik nosozlik. Qayta urinib ko‘ring — odatda shu yetarli.</p>
      <button type="button" className="btn-gold w-full" onClick={() => retry()}>Qayta urinish</button>
      {digest && <p className="text-xs text-mute">Xato kodi: {digest}</p>}
    </main>
  );
}

export function NotFoundView({ href = "/app", label = "Bosh sahifaga" }: { href?: string; label?: string }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-xl font-extrabold">Sahifa topilmadi</h1>
      <p className="text-sm text-mute">Havola eskirgan yoki noto‘g‘ri yozilgan bo‘lishi mumkin.</p>
      <Link href={href} className="btn-gold w-full">{label}</Link>
    </main>
  );
}
