import { redirect } from "next/navigation";

/** Eski «Ustoz paneli» (v1) — Ustoz rejimiga ko'chdi (docs/ROLLAR.md #17) */
export default async function OldUstoz({ params }: { params: Promise<{ rest?: string[] }> }) {
  const [id, sub, aid] = (await params).rest ?? [];
  if (sub === "vazifa" && aid && /^\d+$/.test(aid)) redirect(`/ustoz/vazifa/${aid}`);
  redirect(id && /^\d+$/.test(id) ? `/ustoz/guruh?g=${id}` : "/ustoz");
}
