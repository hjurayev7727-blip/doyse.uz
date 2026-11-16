"use client";
import { useActionState } from "react";
import { saveCourseOptions } from "./actions";

const field = "w-full rounded-xl border-2 border-line bg-card px-2.5 py-2 text-sm font-semibold outline-none focus:border-cyan";
type Opt = { title: string; price_uzs: number; months: number; list_price_uzs?: number };

/** Dars umumiy tariflari: qator bo'shatilsa — o'chadi */
export function CourseForm({ options }: { options: Opt[] }) {
  const [state, action, pending] = useActionState(saveCourseOptions, null);
  return (
    <form action={action} className="space-y-2">
      <div className="grid grid-cols-[1.3fr_1fr_1fr_52px] gap-1.5 text-[.75rem] font-bold text-mute"><span>Nomi</span><span>Narx</span><span>Asosiy narx</span><span>Oy</span></div>
      {[0, 1, 2].map((i) => {
        const o = options[i];
        return (
          <div key={i} className="grid grid-cols-[1.3fr_1fr_1fr_52px] gap-1.5">
            <input name={`o${i}_title`} defaultValue={o?.title ?? ""} placeholder={i === 2 ? "+ qo‘shish" : ""} className={field} />
            <input name={`o${i}_price`} inputMode="numeric" defaultValue={o?.price_uzs ?? ""} className={field} />
            <input name={`o${i}_list`} inputMode="numeric" defaultValue={o?.list_price_uzs ?? ""} placeholder="—" className={field} />
            <input name={`o${i}_months`} type="number" min={1} max={12} defaultValue={o?.months ?? ""} className={field} />
          </div>
        );
      })}
      <p className="text-xs text-mute">Qatorni o‘chirish uchun nomini bo‘shating. Guruhning o‘z tarifi bo‘lsa — o‘shasi ustun.</p>
      {state && <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${state.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{state.message}</p>}
      <button className="btn-gold w-full" disabled={pending}>{pending ? "…" : "Saqlash"}</button>
    </form>
  );
}
