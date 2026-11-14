import { LogOut, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { teacherGroups } from "@/lib/dars-roles";
import { availableModes } from "@/lib/rejim";
import { TEAL } from "../parts";

export const metadata: Metadata = { title: "Ustoz · Profil" };

/** Ustoz rejimi: profil, guruhlar, rejimlar */
export default async function UstozProfil() {
  const { profile, userId } = await requireUser();
  const [groups, modes] = await Promise.all([teacherGroups(userId), availableModes(profile)]);
  return (
    <div className="space-y-3">
      <section className="card flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-full text-lg font-bold text-white" style={{ background: TEAL }}><UserRound size={22} aria-hidden /></span>
        <span className="min-w-0"><b className="block truncate text-lg">{profile.full_name || "Ustoz"}</b><small className="text-mute">{profile.telegram_username ? `@${profile.telegram_username}` : "Ustoz"}</small></span>
      </section>
      <section className="card space-y-2">
        <p className="font-bold">Guruhlarim · {groups.length}</p>
        {!groups.length && <p className="text-sm text-mute">Sizga hali guruh biriktirilmagan. Guruhni admin ochib biriktiradi.</p>}
        <ul className="divide-y divide-line text-sm">
          {groups.map((g) => <li key={g.id} className="py-2"><Link href={`/ustoz?g=${g.id}`} className="flex justify-between font-semibold"><span>{g.name}</span><span style={{ color: TEAL }}>›</span></Link></li>)}
        </ul>
      </section>
      <section className="card space-y-2 text-sm">
        <p className="font-bold">Rejimlar</p>
        <p className="text-mute">Sizda: {modes.map((m) => ({ talaba: "Talaba", ustoz: "Ustoz", admin: "Admin" })[m]).join(" · ")}. Almashtirish — sahifa tepasidagi tugmalar orqali; ilova keyingi safar oxirgi rejimda ochiladi.</p>
        <Link href="/app/profil?rejim=talaba" className="font-bold" style={{ color: TEAL }}>Talaba profili va sozlamalar ›</Link>
      </section>
      <form action="/auth/chiqish" method="post">
        <button className="btn-ghost w-full text-sm"><LogOut size={15} aria-hidden /> Chiqish</button>
      </form>
    </div>
  );
}
