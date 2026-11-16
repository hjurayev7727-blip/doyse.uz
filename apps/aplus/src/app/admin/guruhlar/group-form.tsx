"use client";
import { useActionState, useState } from "react";
import { SheetSelect } from "@/components/sheet-select";
import { createGroup, updateGroup, type GroupFormState } from "./actions";

const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 text-sm font-semibold outline-none focus:border-cyan";
type Opt = { title: string; price_uzs: number; months: number; list_price_uzs?: number; until?: string };
export type GroupValues = {
  id?: number; name: string; teacher_id: string | null; seats: number | null; options: Opt[]; tg_chat_id: number | null;
  plan_id: number | null; share: number | null; grants_premium: boolean; accepts_requests: boolean; billing_day: number | null;
};

/** Yangi guruh / tahrirlash: nom, ustoz, tariflar, o'rin, ulush, kurs rejasi, Telegram guruh */
export function GroupForm({ values, teachers, plans, chats }: {
  values: GroupValues;
  teachers: { id: string; name: string; role: string }[];
  plans: { id: number; title: string }[];
  chats: { chat_id: number; title: string | null }[];
}) {
  const [state, action, pending] = useActionState<GroupFormState, FormData>(values.id ? updateGroup : createGroup, null);
  const [other, setOther] = useState(false);
  const rows: (Opt | null)[] = [0, 1, 2].map((i) => values.options[i] ?? null);

  return (
    <form action={action} className="card space-y-3">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <label className="block text-sm font-bold">Guruh nomi
        <input name="name" required maxLength={80} defaultValue={values.name} className={field} />
      </label>
      <label className="block text-sm font-bold">Ustoz
        {!other ? (
          <SheetSelect name="teacher" label="Ustoz" defaultValue={values.teacher_id ?? ""} required className={field}
            onChange={(v) => { if (v === "__other") setOther(true); }} options={[
              { value: "", label: "Tanlang…", disabled: true },
              ...teachers.map((t) => ({ value: t.id, label: `${t.name} (${t.role === "admin" ? "admin" : "ustoz"})` })),
              { value: "__other", label: "+ Boshqa foydalanuvchini ustoz qilish…" },
            ]} />
        ) : (
          <span className="flex gap-2">
            <input name="teacher_q" required placeholder="@username yoki telefon" className={field} />
            <button type="button" onClick={() => setOther(false)} className="mt-1.5 shrink-0 text-xs font-bold text-mute">Ro‘yxat</button>
          </span>
        )}
      </label>

      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">Tariflar <small className="font-normal text-mute">(bo‘sh qoldirilsa — umumiy narxlar)</small></legend>
        <div className="grid grid-cols-[1.4fr_1fr_56px] gap-2 text-[.75rem] font-bold text-mute"><span>Nomi</span><span>Narx, so‘m</span><span>Oy</span></div>
        {rows.map((o, i) => (
          <div key={i} className="space-y-1.5 rounded-xl border border-line p-2">
            <div className="grid grid-cols-[1.4fr_1fr_56px] gap-2">
              <input name={`o${i}_title`} defaultValue={o?.title ?? ""} placeholder={i === 0 ? "1 oy" : i === 1 ? "Imtihongacha" : "—"} className={`${field} mt-0!`} />
              <input name={`o${i}_price`} inputMode="numeric" defaultValue={o?.price_uzs ?? ""} placeholder="149000" className={`${field} mt-0!`} />
              <input name={`o${i}_months`} type="number" min={1} max={12} defaultValue={o?.months ?? ""} className={`${field} mt-0! px-2!`} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[.75rem] font-bold text-mute">Chizilgan narx
                <input name={`o${i}_list`} inputMode="numeric" defaultValue={o?.list_price_uzs ?? ""} placeholder="—" className={`${field} mt-0.5!`} />
              </label>
              <label className="text-[.75rem] font-bold text-mute">Qaysi sanagacha
                <input name={`o${i}_until`} type="date" defaultValue={o?.until ?? ""} className={`${field} mt-0.5!`} />
              </label>
            </div>
          </div>
        ))}
      </fieldset>

      <label className="block text-sm font-bold">To‘lov kuni (oyning sanasi)
        <input name="billing_day" type="number" min={1} max={28} defaultValue={values.billing_day ?? ""} placeholder="bo‘sh — to‘lagan kundan +1 oy" className={field} />
        <small className="font-normal text-mute">Masalan 8: to‘lov tasdiqlansa muddat keyingi 8-sanagacha. Tarifda «qaysi sanagacha» bo‘lsa — aynan o‘sha sana.</small>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm font-bold">O‘rin soni
          <input name="seats" type="number" min={1} max={1000} defaultValue={values.seats ?? ""} placeholder="cheksiz" className={field} />
        </label>
        <label className="block text-sm font-bold">Ustoz ulushi, %
          <input name="share" type="number" min={0} max={100} defaultValue={values.share ?? ""} placeholder="—" className={field} />
        </label>
      </div>
      <label className="block text-sm font-bold">Kurs rejasi
        <SheetSelect name="plan" label="Kurs rejasi" defaultValue={String(values.plan_id ?? "")} className={field} options={[
          { value: "", label: "Rejasiz" },
          ...plans.map((p) => ({ value: String(p.id), label: p.title })),
        ]} />
      </label>
      <label className="block text-sm font-bold">Telegram guruh
        <SheetSelect name="tg" label="Telegram guruh" defaultValue={String(values.tg_chat_id ?? "")} className={field} options={[
          { value: "", label: "Bog‘lamaslik" },
          ...chats.map((c) => ({ value: String(c.chat_id), label: `${c.title ?? c.chat_id} (bot admin ✓)` })),
        ]} />
        <small className="font-normal text-mute">Botni Telegram guruhga admin qilsangiz — shu ro‘yxatda paydo bo‘ladi. To‘laganlarga shaxsiy havola beriladi.</small>
      </label>
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="premium" defaultChecked={values.grants_premium} className="h-4 w-4 accent-amber-600" />A’zolarga Premium beriladi</label>
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="accepts" defaultChecked={values.accepts_requests} className="h-4 w-4 accent-amber-600" />So‘rov qabul qilinadi (Dars sahifasida ko‘rinadi)</label>

      {state && <p role="status" className={`rounded-xl px-4 py-3 text-sm font-semibold ${state.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{state.message}</p>}
      <button className="btn-gold w-full" disabled={pending}>{pending ? "Saqlanmoqda…" : values.id ? "Saqlash" : "Guruhni ochish"}</button>
    </form>
  );
}
