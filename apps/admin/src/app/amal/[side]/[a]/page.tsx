import Link from "next/link";
import { notFound } from "next/navigation";
import { APLUS_OFF_MSG, aplusOff } from "@/lib/aplus.ts";
import { requireAdmin } from "@/lib/session.ts";
import { BOLIMLAR, PARAM, XAVF, amal, needsConfirm } from "@/lib/sections.ts";
import { AmalForm } from "../../../_c/AmalForm.tsx";

export default async function Amal({ params }: { params: Promise<{ side: string; a: string }> }) {
  await requireAdmin();
  const { side, a } = await params;
  const x = amal(side, decodeURIComponent(a));
  if (!x) notFound();
  const b = BOLIMLAR.find((y) => y.s === x.s)!;
  return (
    <>
      <p className="crumb"><Link href={`/b/${x.s}`}>{b.t}</Link> · {x.g}</p>
      <h1>{x.t}</h1>
      <p className="sub"><span className={x.side === "aplus" ? "tag ap" : "tag"}>{x.side === "aplus" ? "A+" : "DOYSE"}</span> <code>{x.a}</code>{x.n && ` — ${x.n.replace(/\*\*/g, "")}`}</p>
      {x.side === "aplus" && aplusOff() && <div className="err">{APLUS_OFF_MSG}</div>}
      <AmalForm x={x} labels={x.a === "adm.fan.name" ? { ...PARAM, n: "Yangi nomi" } : PARAM}danger={XAVF[x.x]} confirm={needsConfirm(x)} />
    </>
  );
}
