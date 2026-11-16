import { Bell, CalendarClock, FileText, Gem } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { fmtWhen } from "@/lib/dates";

export const metadata: Metadata = { title: "Bildirishnomalar" };

type Asg = { id: number; title: string; due_at: string | null; finished: boolean };
type Item = { icon: typeof Bell; title: string; sub: string; href: string; at: string };

/** Bildirishnomalar: muddatlar, sinov natijasi, Premium va chegirma muddati */
export default async function Xabarlar() {
  const { supabase, userId } = await requireUser();
  const now = new Date().toISOString();
  const [{ data: asg }, { data: mock }, { data: until }, { data: offer }] = await Promise.all([
    supabase.rpc("my_assignments"),
    supabase.from("attempts").select("id, finished_at, scaled_score, grade").eq("user_id", userId).eq("mode", "mock").not("finished_at", "is", null)
      .order("finished_at", { ascending: false }).limit(1).maybeSingle<{ id: string; finished_at: string; scaled_score: number; grade: string | null }>(),
    supabase.rpc("my_premium_until"),
    supabase.from("profiles").select("trial_offer_until").eq("id", userId).maybeSingle<{ trial_offer_until: string | null }>(),
  ]);
  const items: Item[] = [];
  for (const a of (asg ?? []) as Asg[]) {
    if (!a.finished && a.due_at && a.due_at > now) items.push({ icon: CalendarClock, title: a.title, sub: `${fmtWhen(a.due_at)} gacha`, href: "/app/dars", at: a.due_at });
  }
  if (offer?.trial_offer_until && offer.trial_offer_until > now) items.push({ icon: Gem, title: "Premium chegirmasi amal qilyapti", sub: `${fmtWhen(offer.trial_offer_until)} gacha`, href: "/app/premium", at: now });
  if (typeof until === "string" && until > now) items.push({ icon: Gem, title: "Premium faol", sub: `${fmtWhen(until)} gacha`, href: "/app/premium", at: until });
  if (mock) items.push({ icon: FileText, title: `Sinov natijasi: ${mock.grade ?? "—"} · ${Number(mock.scaled_score)}/75`, sub: fmtWhen(mock.finished_at), href: `/app/imtihon/${mock.id}/natija`, at: mock.finished_at });

  return (
    <div className="mx-auto max-w-lg space-y-3">
      <h1 className="text-2xl">Bildirishnomalar</h1>
      {items.length === 0 && <p className="card text-sm text-mute">Hozircha yangi xabar yo‘q.</p>}
      {items.map((i) => (
        <Link key={i.title + i.at} href={i.href} className="card flex items-center gap-3 py-3.5!">
          <span className="chip-icon"><i.icon size={18} strokeWidth={1.7} aria-hidden /></span>
          <span className="min-w-0"><b className="block truncate text-[.9062rem]">{i.title}</b><small className="text-mute">{i.sub}</small></span>
        </Link>
      ))}
    </div>
  );
}
