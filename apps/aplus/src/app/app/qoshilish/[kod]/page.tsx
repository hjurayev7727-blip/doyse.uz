import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { joinGroup } from "./actions";
import { Users } from "lucide-react";

export const metadata: Metadata = { title: "Guruhga qo'shilish" };

type Info = { id: number; name: string; teacher_name: string; members: number; grants_premium: boolean; is_free: boolean };

export default async function JoinGroup({ params, searchParams }: PageProps<"/app/qoshilish/[kod]">) {
  const { kod } = await params;
  if (!z.string().regex(/^[a-f0-9]{6,32}$/).safeParse(kod).success) notFound();
  const { supabase, userId } = await requireUser();
  const sp = await searchParams;

  const { data } = await supabase.rpc("group_by_invite", { p_code: kod });
  const info = ((data ?? []) as Info[])[0];
  if (!info) {
    return (
      <div className="card mx-auto max-w-md text-center">
        <p className="font-bold">Havola noto&apos;g&apos;ri yoki eskirgan</p>
        <p className="mt-1 text-sm text-mute">O&apos;qituvchingizdan yangi havola so&apos;rang.</p>
        <Link href="/app" className="btn-ghost lg-b mt-4">Bosh sahifa</Link>
      </div>
    );
  }
  // O'z guruhi ustozi «qo'shilish» o'rniga — shu guruhning Ustoz ko'rinishi (docs/ROLLAR.md)
  const { data: own } = await supabase.from("groups").select("id").eq("id", info.id).eq("teacher_id", userId).maybeSingle();
  if (own) redirect(`/ustoz?g=${info.id}`);
  // Oddiy taklif havolasi — to'lov va so'rov sahifasiga; to'lovsiz qo'shilish faqat ustozning maxsus havolasi orqali
  if (!info.is_free) redirect(`/app/dars?guruh=${info.id}`);
  const { data: member } = await supabase.from("group_members").select("group_id").eq("group_id", info.id).eq("user_id", userId).maybeSingle();
  // Allaqachon a'zo — to'g'ri Dars tabiga (guruh postidagi bitta tugma hamma uchun ishlaydi)
  if (member) redirect("/app/dars");

  return (
    <div className="card mx-auto max-w-md space-y-4 text-center">
      <Users size={40} strokeWidth={1.5} className="mx-auto text-gold-text" aria-hidden />
      <div>
        <h1 className="text-xl font-bold">{info.name}</h1>
        <p className="text-sm text-mute">O&apos;qituvchi: {info.teacher_name} · {info.members} o&apos;quvchi</p>
      </div>
      {info.grants_premium && <p className="rounded-xl bg-cyan-soft px-4 py-2 text-sm font-semibold">Guruh a&apos;zolari Premium oladi</p>}
      <p className="text-sm text-mute">Qo&apos;shilsangiz, o&apos;qituvchi mashq natijalaringizni ko&apos;radi va sizga vazifa bera oladi.</p>
      {sp.xato === "own" && <p className="text-sm font-semibold text-no">Bu sizning guruhingiz.</p>}
      {sp.xato === "chat" && <p className="text-sm font-semibold text-no">Bu guruh yopiq: avval o&apos;qituvchidan Telegram guruhiga kirish havolasini oling yoki quyida so&apos;rov yuboring.</p>}
      {sp.xato && sp.xato !== "own" && sp.xato !== "chat" &&<p className="text-sm font-semibold text-no">Qo&apos;shilib bo&apos;lmadi. Qayta urinib ko&apos;ring.</p>}
      {member ? (
        <Link href="/app" className="btn-ghost lg-b">Siz allaqachon a&apos;zosiz — bosh sahifa</Link>
      ) : (
        <form action={joinGroup}>
          <input type="hidden" name="code" value={kod} />
          <button className="btn-primary w-full">Guruhga qo&apos;shilish</button>
        </form>
      )}
    </div>
  );
}
