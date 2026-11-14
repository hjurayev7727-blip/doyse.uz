"use client";
import { useActionState } from "react";
import type { ManualPaymentSettings, Plan } from "@/lib/payments";
import { savePaymentSettings, savePlan, type SaveState, savePaymeSetting } from "./actions";

/** timestamptz → Toshkent bo'yicha YYYY-MM-DD (date input uchun) */
const tashkentDate = (iso: string) => new Date(Date.parse(iso) + 5 * 3600_000).toISOString().slice(0, 10);

const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3.5 py-2.5 font-semibold outline-none focus:border-cyan";

function Status({ state }: { state: SaveState }) {
  return state ? <span role="status" className={`text-sm font-semibold ${state.ok ? "text-ok" : "text-no"}`}>{state.message}</span> : null;
}

export function PaymentSettingsForm({ value }: { value: ManualPaymentSettings }) {
  const [state, action, pending] = useActionState(savePaymentSettings, null);
  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-bold">Qo&apos;lda to&apos;lov rekvizitlari</h2>
      <label className="block text-sm font-bold">
        Karta raqami (bo&apos;sh qoldirilsa — to&apos;lov formasi yopiladi)
        <input name="card" defaultValue={value.card} inputMode="numeric" placeholder="8600 1234 5678 9012" className={`${field} font-mono`} />
      </label>
      <label className="block text-sm font-bold">
        Karta egasi
        <input name="holder" defaultValue={value.holder} maxLength={80} className={field} />
      </label>
      <label className="block text-sm font-bold">
        Izoh (foydalanuvchiga ko&apos;rinadi)
        <textarea name="note" defaultValue={value.note} maxLength={300} rows={2} className={field} />
      </label>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>Saqlash</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function PaymeSettingsForm({ enabled, configured }: { enabled: boolean; configured: boolean }) {
  const [state, action, pending] = useActionState(savePaymeSetting, null);
  return (
    <form action={action} className="card space-y-3">
      <h2 className="font-bold">Payme</h2>
      {!configured ? (
        <p className="rounded-xl bg-amber-soft px-4 py-3 text-sm">Payme sozlanmagan: Vercel&apos;da PAYME_MERCHANT_ID va PAYME_FORWARD_SECRET kerak.</p>
      ) : (
        <p className="text-sm text-mute">
          Kassa Payme&apos;da faollashgach yoqing. Yoqishdan oldin tekshiring: Premium sahifasidagi Payme tugmasi «Поставщик не найден»
          xatosini bermasligi kerak.
        </p>
      )}
      <label className="flex items-center gap-2.5 text-sm font-bold">
        <input type="checkbox" name="enabled" defaultChecked={enabled} disabled={!configured} className="h-5 w-5 accent-cyan-600" />
        Talabalarga Payme tugmasini ko&apos;rsatish
      </label>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending || !configured}>Saqlash</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function PlanForm({ plan, isNew = false }: { plan: Plan; isNew?: boolean }) {
  const [state, action, pending] = useActionState(savePlan, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      {isNew ? (
        <label className="text-sm font-bold">
          Kod (lotin, raqam)
          <input name="code" required pattern="[a-z0-9_-]{1,32}" defaultValue={plan.code} className={`${field} w-32`} />
          <input type="hidden" name="new" value="1" />
        </label>
      ) : <input type="hidden" name="code" value={plan.code} />}
      <label className="text-sm font-bold">
        Nomi
        <input name="title" defaultValue={plan.title} className={`${field} w-28`} />
      </label>
      <label className="text-sm font-bold">
        Oy
        <input name="months" type="number" min={1} max={24} defaultValue={plan.months} className={`${field} w-20`} />
      </label>
      <label className="text-sm font-bold">
        Gacha (ixtiyoriy)
        <input name="ends_on" type="date" defaultValue={plan.ends_on ? tashkentDate(plan.ends_on) : ""} className={`${field} w-40`} />
      </label>
      <label className="text-sm font-bold">
        Narx (so&apos;m)
        <input name="price_uzs" inputMode="numeric" defaultValue={plan.price_uzs} className={`${field} w-32 tabular-nums`} />
      </label>
      <label className="text-sm font-bold">
        Asosiy narx
        <input name="list_price_uzs" inputMode="numeric" defaultValue={plan.list_price_uzs ?? ""} placeholder="chegirmasiz" className={`${field} w-32 tabular-nums`} />
      </label>
      <label className="flex items-center gap-2 pb-3 text-sm font-bold">
        <input type="checkbox" name="is_active" defaultChecked={plan.is_active} className="accent-cyan-600" /> Faol
      </label>
      <button className="btn-gold mb-0.5 w-full" disabled={pending}>{isNew ? "Qo‘shish" : "Saqlash"}</button>
      <Status state={state} />
    </form>
  );
}
