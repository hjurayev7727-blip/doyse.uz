import { redirect } from "next/navigation";

/** «Guruh nazorati» — Ustoz rejimiga ko'chdi (Guruh + Natija, docs/ROLLAR.md #17) */
export default async function OldControl({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  redirect(Number.isInteger(id) ? `/ustoz/natija?g=${id}` : "/ustoz");
}
