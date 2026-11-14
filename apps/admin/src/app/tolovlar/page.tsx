import { aplus } from "@/lib/aplus.ts";
import { doyse } from "@/lib/doyse.ts";
import { XAVF } from "@/lib/sections.ts";
import { RowAction } from "../_c/RowAction.tsx";
import { som } from "../ui.tsx";

type DPay = { id: string; gr?: string; name?: string; method: string; amount: number; days?: number; status: string; note?: string; ts: number };
type APay = { id: number; provider: string; amount_uzs: number; months?: number; plan_code?: string; status: string; created_at: string; profiles?: { full_name?: string; telegram_username?: string | null } | null };
const when = (t: number | string) => new Date(t).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", dateStyle: "short", timeStyle: "short" });

export default async function Tolovlar() {
  const [d, a] = await Promise.all([
    doyse("pay.list", { status: "pending" }).catch((e) => ({ err: String(e) })),
    aplus("r.payments", { status: "pending" }).catch((e) => ({ err: String(e) })),
  ]);
  const dl = ((d as { list?: DPay[] }).list ?? []).filter((x) => x.status === "pending");
  const al = (a as { list?: APay[] }).list ?? [];
  return (
    <>
      <h1>To&apos;lovlar navbati</h1>
      <p className="sub">Tekshirilishi kutilayotgan cheklar. Tasdiqlash Premium beradi va talabaga xabar yuboradi.</p>

      <h2><span className="tag">DOYSE</span> {dl.length} ta kutilmoqda</h2>
      {(d as { err?: string }).err ? <div className="err">{String((d as { err?: string }).err)}</div> : !dl.length ? <p className="sub">Navbat bo&apos;sh.</p> : (
        <div className="card tbl"><div className="scroll"><table>
          <thead><tr><th>Vaqt</th><th>Kim</th><th>Guruh</th><th>Summa</th><th>Usul</th><th></th></tr></thead>
          <tbody>{dl.map((x) => (
            <tr key={x.id}>
              <td>{when(x.ts)}</td><td>{x.name ?? "—"}</td><td>{x.gr ?? "—"}</td><td>{som(x.amount)}{x.days ? ` · ${x.days} kun` : ""}</td><td>{x.method}</td>
              <td className="acts">
                <RowAction side="doyse" a="pay.approve" label="Tasdiqlash" title={`To'lovni tasdiqlash: ${x.name ?? x.id}`} form={{ id: x.id, ok: "1" }} danger={XAVF.pul}
                  before={{ holat: "kutilmoqda", summa: som(x.amount) }} after={{ holat: "tasdiqlandi", premium: `+${x.days ?? "?"} kun` }} />
                <RowAction side="doyse" a="pay.approve" label="Rad etish" title={`To'lovni rad etish: ${x.name ?? x.id}`} form={{ id: x.id, ok: "0" }} danger={XAVF.ochir} reason
                  before={{ holat: "kutilmoqda" }} after={{ holat: "rad etildi" }} />
              </td>
            </tr>
          ))}</tbody>
        </table></div></div>
      )}

      <h2><span className="tag ap">A+</span> {al.length} ta kutilmoqda</h2>
      {(a as { err?: string }).err ? <div className="err">{String((a as { err?: string }).err)}</div> : !al.length ? <p className="sub">Navbat bo&apos;sh.</p> : (
        <div className="card tbl"><div className="scroll"><table>
          <thead><tr><th>Vaqt</th><th>Kim</th><th>Tarif</th><th>Summa</th><th>Usul</th><th></th></tr></thead>
          <tbody>{al.map((x) => (
            <tr key={x.id}>
              <td>{when(x.created_at)}</td><td>{x.profiles?.full_name ?? "—"}{x.profiles?.telegram_username ? ` @${x.profiles.telegram_username}` : ""}</td>
              <td>{x.plan_code ?? (x.months ? `${x.months} oy` : "—")}</td><td>{som(x.amount_uzs)}</td><td>{x.provider}</td>
              <td className="acts">
                <RowAction side="aplus" a="approvePayment" label="Tasdiqlash" title={`Chekni tasdiqlash: ${x.profiles?.full_name ?? x.id}`} form={{ id: String(x.id) }} danger={XAVF.pul}
                  before={{ holat: "kutilmoqda", summa: som(x.amount_uzs) }} after={{ holat: "tasdiqlandi", premium: x.months ? `+${x.months} oy` : x.plan_code }} />
                <RowAction side="aplus" a="rejectPayment" label="Rad etish" title={`Chekni rad etish: ${x.profiles?.full_name ?? x.id}`} form={{ id: String(x.id) }} danger={XAVF.ochir} reason
                  before={{ holat: "kutilmoqda" }} after={{ holat: "rad etildi" }} />
              </td>
            </tr>
          ))}</tbody>
        </table></div></div>
      )}
    </>
  );
}
