"use client";
import { useActionState, useState } from "react";
import { SheetSelect } from "@/components/sheet-select";
import { createPromo, updatePromo } from "./actions";

const field = "mt-1 w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 text-sm font-semibold outline-none focus:border-cyan";
export type PromoValues = { code: string; kind: "days" | "discount"; days: number | null; pct: number | null; scope: string; max_uses: number | null; expires_at: string | null; note: string | null; active: boolean };

/** Promo-kod formasi: yaratish yoki tahrirlash (kod o'zgarmaydi) */
export function PromoForm({ values }: { values?: PromoValues }) {
  const [state, action, pending] = useActionState(values ? updatePromo : createPromo, null);
  const [kind, setKind] = useState<"days" | "discount">(values?.kind ?? "days");
  const exp = values?.expires_at ? new Date(Date.parse(values.expires_at) + 5 * 3600_000).toISOString().slice(0, 10) : "";
  return (
    <form action={action} className="space-y-2.5">
      {values ? <input type="hidden" name="code" value={values.code} /> : (
        <label className="block text-sm font-bold">Kod<input name="code" required placeholder="KUZ2026" className={`${field} uppercase`} /></label>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm font-bold">Turi
          <SheetSelect name="kind" label="Turi" value={kind} onChange={(v) => setKind(v as "days" | "discount")} className={field} options={[
            { value: "days", label: "Bepul Premium (kun)" }, { value: "discount", label: "Chegirma (%)" },
          ]} />
        </label>
        <label className="block text-sm font-bold">{kind === "days" ? "Kun" : "Chegirma, %"}
          <input name="value" type="number" min={1} max={kind === "days" ? 365 : 90} required defaultValue={(kind === "days" ? values?.days : values?.pct) ?? (kind === "days" ? 7 : 20)} className={field} />
        </label>
      </div>
      {kind === "discount" && (
        <label className="block text-sm font-bold">Nimaga
          <SheetSelect name="scope" label="Nimaga" defaultValue={values?.scope ?? "all"} className={field} options={[
            { value: "all", label: "Premium va Dars" }, { value: "premium", label: "Faqat Premium" }, { value: "dars", label: "Faqat Dars (guruh)" },
          ]} />
        </label>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm font-bold">Necha marta<input name="max" type="number" min={1} defaultValue={values?.max_uses ?? ""} placeholder="cheksiz" className={field} /></label>
        <label className="block text-sm font-bold">Amal qiladi<input name="exp" type="date" defaultValue={exp} className={field} /></label>
      </div>
      <label className="block text-sm font-bold">Izoh<input name="note" maxLength={120} defaultValue={values?.note ?? ""} placeholder="masalan: kanal posti uchun" className={field} /></label>
      {values && <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="active" defaultChecked={values.active} className="h-4 w-4 accent-amber-600" />Faol</label>}
      {state && <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${state.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{state.message}</p>}
      <button className="btn-gold w-full" disabled={pending}>{pending ? "…" : values ? "Saqlash" : "Kod yaratish"}</button>
    </form>
  );
}
