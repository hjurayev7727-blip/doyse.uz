import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { dayLabel, loadDars, weekRating } from "@/lib/dars";
import { darsGroupIds } from "@/lib/dars-roles";
import { RankCard, WeekStrip } from "../v2/ui";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Hafta va reyting" };
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Hafta chizig'i va guruhning haftalik reytingi */
export default async function Week() {
  const { userId, profile } = await requireUser();
  const groups = await darsGroupIds(userId);
  if (!groups.length) redirect("/app/dars");
  const d = await loadDars(userId, profile.telegram_id ?? null, groups);
  const rating = await weekRating(groups[0], d.monday);
  const idx = rating.findIndex((r) => r.userId === userId);
  return (
    <div className="mx-auto max-w-lg space-y-3">
      <Link href="/app/dars" className="text-sm text-mute"><Ico e="←" /> Dars</Link>
      <h1 className="text-2xl">Hafta va reyting</h1>
      <WeekStrip title="Shu hafta" sub={`${dayLabel(d.week[0].day).split(", ")[1]} – ${dayLabel(d.week[4].day).split(", ")[1]}`} days={d.week} />
      <p className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-mute">
        <span><Ico e="✓" /> bajarildi</span><span>½ qisman yoki kechikkan</span><span>! qarz</span><span><Ico e="★" /> juma testi</span>
      </p>
      <RankCard
        title="Guruh reytingi · shu hafta"
        me={idx >= 0 ? `Siz: ${idx + 1}-o‘rin · ${fmt(rating[idx].total)} ball${idx > 0 ? ` · 1-o‘ringa ${fmt(rating[0].total - rating[idx].total)} ball` : ""}` : undefined}
        rows={rating.map((r) => ({ name: r.name, pts: fmt(r.total), me: r.userId === userId }))}
        note={<small className="block text-mute">Ball = kurs topshiriqlaridagi to‘g‘ri javoblar (kunlik test, uy vazifasi, juma testi; muddatdan keyin — yarmi) + jonli quizdagi to‘g‘ri javoblar. Juma 20:00 da guruhga e’lon qilinadi.</small>}
      />
    </div>
  );
}
