import { FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { dayLabel, loadDars } from "@/lib/dars";
import { darsGroupIds } from "@/lib/dars-roles";
import { taskStep } from "../v2/steps";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "O‘tgan kunlar" };

/** O'tgan dars kunlari: material, topshiriqlar natijasi (oxirgi 3 hafta) */
export default async function PastDays() {
  const { userId, profile } = await requireUser();
  const groups = await darsGroupIds(userId);
  if (!groups.length) redirect("/app/dars");
  const d = await loadDars(userId, profile.telegram_id ?? null, groups);
  return (
    <div className="mx-auto max-w-lg space-y-3">
      <Link href="/app/dars" className="text-sm text-mute"><Ico e="←" /> Dars</Link>
      <h1 className="text-2xl">O‘tgan kunlar</h1>
      {d.pastDays.length === 0 && <p className="card text-sm text-mute">Hali o‘tgan dars kunlari yo‘q.</p>}
      {d.pastDays.map((p) => (
        <section key={p.day} className="card space-y-2">
          <p className="eyebrow">{dayLabel(p.day)}</p>
          {p.material?.topic && <b className="block leading-snug">{p.material.topic}</b>}
          {p.material && p.material.materials.length > 0 && (
            <Link href={`/app/dars/oqish/${p.material.id}`} className="flex items-center gap-2 text-sm font-semibold text-gold-text"><FileText size={16} aria-hidden /> O‘qish materiali</Link>
          )}
          <ul className="divide-y divide-line">
            {p.tasks.map((t, i) => {
              const s = taskStep(t, i + 1);
              return (
                <li key={t.assignmentId} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="min-w-0"><b className="block">{s.title}</b><small className={s.state === "late" ? "text-no" : "text-mute"}>{s.sub}</small></span>
                  {s.score && <b className="text-ok">{s.score}</b>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
