import { doyse } from "@/lib/doyse.ts";
import { Table } from "../_c/Result.tsx";

type Rec = { k: string; t: number; side: string; who?: { email?: string; tg?: number }; a: string; p?: unknown; j?: { before?: unknown; after?: unknown; n?: number; sample?: string }; ok: number; err?: string };

export default async function Jurnal() {
  const r = await doyse("adm.journal");
  const list = (r.list as Rec[] | undefined) ?? [];
  const rows = list.map((x) => ({
    vaqt: new Date(x.t).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent" }),
    tomon: x.side === "aplus" ? "A+" : "DOYSE",
    kim: `${x.who?.email ?? "?"} (${x.who?.tg ?? "?"})`,
    amal: x.a,
    natija: x.ok ? "bajarildi" : `xato: ${x.err ?? ""}`,
    qabul: x.j?.n ?? "",
    oldin: x.j?.before === undefined ? "" : JSON.stringify(x.j.before),
    keyin: x.j?.after === undefined ? "" : JSON.stringify(x.j.after),
    parametrlar: JSON.stringify(x.p ?? {}),
  }));
  return (
    <>
      <h1>Jurnal</h1>
      <p className="sub">Panel orqali bajarilgan har bir o&apos;zgartirish: kim, qachon, nima, oldin/keyin. Oxirgi 100 ta.</p>
      {r.err ? <div className="err">Jurnal o&apos;qilmadi: {String(r.err)}</div> : <Table rows={rows} />}
    </>
  );
}
