// v1 manzili — v2 «Odamlar» ga
import { redirect } from "next/navigation";
export default async function Old({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q;
  redirect(q ? `/odam?q=${encodeURIComponent(q)}` : "/odam");
}
