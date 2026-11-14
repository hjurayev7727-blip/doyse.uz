import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Ban } from "lucide-react";
import { createSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Hisob cheklangan" };

/** Bloklangan foydalanuvchi: sabab va murojaat (requireUser bu yerga yo'naltiradi) */
export default async function Blocked() {
  const supabase = await createSupabase();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/kirish");
  const { data: p } = await supabase.from("profiles").select("blocked_at, blocked_reason").eq("id", userId).maybeSingle<{ blocked_at: string | null; blocked_reason: string | null }>();
  if (!p?.blocked_at) redirect("/app");
  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-4">
      <div className="card max-w-sm space-y-3 text-center">
        <Ban size={40} className="mx-auto text-no" aria-hidden />
        <h1 className="text-xl font-extrabold">Hisobingiz vaqtincha cheklangan</h1>
        {p.blocked_reason && <p className="rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">Sabab: {p.blocked_reason}</p>}
        <p className="text-sm text-mute">Xato deb hisoblasangiz, murojaat qiling: <a href="https://t.me/Sulton_Jurayev" className="font-bold text-navy">@Sulton_Jurayev</a></p>
      </div>
    </main>
  );
}
