import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session.ts";
import { BOLIMLAR, XAVF, bolimAmallari } from "@/lib/sections.ts";
import { AmalList, type Row } from "../../_c/AmalList.tsx";

export default async function Bolim({ params }: { params: Promise<{ s: string }> }) {
  await requireAdmin();
  const { s } = await params;
  const b = BOLIMLAR.find((x) => x.s === s);
  if (!b) notFound();
  const rows: Row[] = bolimAmallari(s).map((x) => ({ href: `/amal/${x.side}/${x.a}`, t: x.t, a: x.a, g: x.g, side: x.side, w: x.w, xv: XAVF[x.x] }));
  return (
    <>
      <h1>{b.t} <span className="chip">eski panel</span></h1>
      <p className="note">Eski panel: yangi bo&apos;limlar (Bugun, Pul, Odamlar, Kontent, Yana) bilan 2 hafta parallel ishlaydi, keyin o&apos;chiriladi. Kerakli ish yangi bo&apos;limda bo&apos;lmasa — egasiga ayting.</p>
      <p className="sub">{rows.length} ta amal. Xavfli amallar tasdiq oynasi bilan bajariladi va jurnalga yoziladi.</p>
      <AmalList rows={rows} />
    </>
  );
}
