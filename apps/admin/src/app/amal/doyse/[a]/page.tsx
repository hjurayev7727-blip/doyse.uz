import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session.ts";
import { BOLIMLAR, PARAM, XAVF, amal, needsConfirm } from "@/lib/sections.ts";
import { AmalForm } from "../../../_c/AmalForm.tsx";

export default async function Amal({ params }: { params: Promise<{ a: string }> }) {
  await requireAdmin();
  const x = amal(decodeURIComponent((await params).a));
  if (!x) notFound();
  const b = BOLIMLAR.find((y) => y.s === x.s)!;
  return (
    <>
      <p className="crumb"><Link href={`/b/${x.s}`}>{b.t}</Link> · {x.g}</p>
      <h1>{x.t}</h1>
      <p className="sub"><span className="tag">DOYSE</span> <code>{x.a}</code>{x.n && ` — ${x.n}`}</p>
      <AmalForm x={x} labels={PARAM} danger={XAVF[x.x]} confirm={needsConfirm(x)} />
    </>
  );
}
