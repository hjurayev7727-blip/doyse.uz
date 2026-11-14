"use client";
import { useActionState } from "react";
import { SheetSelect } from "@/components/sheet-select";
import { uploadMaterial } from "../actions";

/** Kun materiali (PDF) yuklash */
export function MaterialForm({ group, days }: { group: number; days: { day: string; label: string }[] }) {
  const [state, run, pending] = useActionState(uploadMaterial, null);
  const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2 text-sm font-semibold outline-none focus:border-[#0f8f7e]";
  return (
    <form action={run} className="space-y-2">
      <input type="hidden" name="group" value={group} />
      <label className="block text-sm font-bold">Kun
        <SheetSelect name="day" label="Kun" required className={`${field} py-2!`} defaultValue={days[0]?.day} options={days.map((d) => ({ value: d.day, label: d.label }))} />
      </label>
      <label className="block text-sm font-bold">Nomi
        <input name="title" required maxLength={120} placeholder="Masalan: O‘qish — №10 Fuqarolik kodeksi I qism" className={field} />
      </label>
      <input name="file" type="file" accept="application/pdf" required className="block w-full text-sm" />
      <button disabled={pending} className="w-full rounded-[12px] py-2.5 text-sm font-bold text-white disabled:opacity-60" style={{ background: "#0f8f7e" }}>{pending ? "Yuklanmoqda…" : "PDF yuklash"}</button>
      {state && <p role="status" className={`text-xs font-semibold ${state.ok ? "text-ok" : "text-no"}`}>{state.message}</p>}
    </form>
  );
}
