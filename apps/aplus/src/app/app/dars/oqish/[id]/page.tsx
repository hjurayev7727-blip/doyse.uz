import { FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dayLabel, signMaterials } from "@/lib/dars";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { darsGroupIds } from "@/lib/dars-roles";
import { markRead } from "../../actions";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "O‘qish" };

/** 1-qadam: kun materiali (PDF) */
export default async function Reading({ params }: { params: Promise<{ id: string }> }) {
  const id = z.coerce.number().int().positive().safeParse((await params).id);
  if (!id.success) notFound();
  const { userId } = await requireUser();
  const admin = createSupabaseAdmin();
  const { data: hw } = await admin.from("group_homeworks").select("id, group_id, day, topic, materials").eq("id", id.data)
    .maybeSingle<{ id: number; group_id: number | null; day: string; topic: string | null; materials: { title: string; path: string }[] }>();
  if (!hw?.group_id || !(await darsGroupIds(userId)).includes(hw.group_id)) notFound();
  const [urls, { data: read }] = await Promise.all([
    signMaterials(hw.materials.map((m) => m.path)),
    admin.from("dars_reads").select("read_at").eq("user_id", userId).eq("homework_id", hw.id).maybeSingle(),
  ]);
  return (
    <div className="mx-auto max-w-lg space-y-3">
      <Link href="/app/dars" className="text-sm text-mute"><Ico e="←" /> Dars</Link>
      <div>
        <h1 className="text-2xl">O‘qish</h1>
        <p className="text-sm text-mute">{dayLabel(hw.day)} · {hw.topic}</p>
      </div>
      {hw.materials.map((m, i) => urls[i] && (
        <a key={m.path} href={urls[i]} target="_blank" rel="noopener" className="card flex items-center gap-3 py-3.5!">
          <span className="chip-icon"><FileText size={19} strokeWidth={1.7} aria-hidden /></span>
          <span className="min-w-0 flex-1"><b className="block text-[.9062rem]">{m.title}</b><small className="text-mute">PDF · ochish</small></span>
        </a>
      ))}
      {read ? (
        <p className="rounded-xl bg-ok-soft px-4 py-3 text-center text-sm font-semibold text-ok"><Ico e="✓" /> O‘qilgan deb belgilangan</p>
      ) : (
        <form action={markRead}>
          <input type="hidden" name="id" value={hw.id} />
          <button className="btn-gold w-full"><Ico e="✓" /> O‘qidim — keyingi qadamga</button>
        </form>
      )}
    </div>
  );
}
