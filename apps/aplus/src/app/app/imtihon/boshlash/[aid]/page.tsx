import { AlarmClock, LogOut, Timer, Wifi } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dueLabel } from "@/lib/dars";
import { serverNow } from "@/lib/dates";
import { existingCourseMock } from "@/lib/mock-server";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { confirmStart } from "./actions";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Testni boshlash" };

const KIND: Record<string, string> = { modul: "Modul yakuniy testi", haftalik: "Haftalik test" };

/** Kurs testi (haftalik/modul) — boshlashdan oldin tasdiq: taymer faqat «Boshlash»dan keyin ishga tushadi */
export default async function ConfirmStart({ params }: { params: Promise<{ aid: string }> }) {
  const id = z.coerce.number().int().positive().safeParse((await params).aid);
  if (!id.success) notFound();
  const { userId } = await requireUser();
  const admin = createSupabaseAdmin();
  const { data: a } = await admin.from("assignments").select("id, group_id, kind, title, due_at").eq("id", id.data)
    .maybeSingle<{ id: number; group_id: number; kind: string | null; title: string; due_at: string | null }>();
  if (!a || (a.kind !== "modul" && a.kind !== "haftalik")) redirect("/app/dars");
  const { data: member } = await admin.from("group_members").select("user_id").eq("group_id", a.group_id).eq("user_id", userId).maybeSingle();
  if (!member) redirect("/app/dars");
  const ex = await existingCourseMock(userId, a.id);
  if (ex) redirect(ex.finished ? `/app/imtihon/${ex.id}/natija` : `/app/imtihon/${ex.id}`);
  const late = a.due_at ? Date.parse(a.due_at) < serverNow() : false;

  const rules = [
    { icon: Timer, title: "90 daqiqa — to‘xtamaydi", text: "«Boshlash»ni bosgan lahzadan sanaladi. Ilovani yopsangiz ham vaqt ketaveradi." },
    { icon: LogOut, title: "Ilovadan 3 marta chiqsangiz — test yakunlanadi", text: "Boshqa ilova yoki chatga o‘tmang, telefon qo‘ng‘irog‘ini o‘chiring." },
    { icon: Wifi, title: "Internet barqaror bo‘lsin", text: "Javoblar har savoldan keyin saqlanadi." },
    { icon: AlarmClock, title: a.due_at ? `Muddat: ${dueLabel(a.due_at)}` : "Muddat yo‘q", text: late ? "Muddat o‘tgan — topshirsangiz, ball kamaytirib yoziladi." : "Kechiksangiz, ball kamaytirib yoziladi." },
  ];

  return (
    <div className="mx-auto max-w-lg space-y-3">
      <Link href="/app/dars" className="text-sm text-mute"><Ico e="←" /> Dars</Link>
      <section className="bg-hero rounded-[22px] p-5 text-white">
        <p className="eyebrow"><Ico e="★" /> {KIND[a.kind!] ?? "Test"} · sertifikat formati</p>
        <h1 className="mt-2 text-xl leading-snug font-extrabold text-white">{a.title}</h1>
        <p className="mt-2 text-sm text-slate-300">45 topshiriq · 90 daqiqa · 75 ballik shkala</p>
      </section>
      <section className="card space-y-3">
        <p className="font-bold">Boshlashdan oldin</p>
        <ul className="space-y-3">
          {rules.map((r) => (
            <li key={r.title} className="flex gap-3">
              <span className="chip-icon"><r.icon size={18} strokeWidth={1.8} aria-hidden /></span>
              <span className="text-sm"><b className="block">{r.title}</b><span className="text-mute">{r.text}</span></span>
            </li>
          ))}
        </ul>
      </section>
      <p className="rounded-xl bg-gold-soft px-4 py-3 text-sm font-semibold">Hozir 1,5 soat xotirjam vaqtingiz bormi? Bo‘lmasa — «Keyinroq»ni bosing, test shu yerda kutib turadi.</p>
      <form action={confirmStart}>
        <input type="hidden" name="id" value={a.id} />
        <button className="btn-gold w-full">Ha, tayyorman — boshlash (90 daqiqa)</button>
      </form>
      <Link href="/app/dars" className="btn-ghost lg-b w-full">Keyinroq</Link>
    </div>
  );
}
