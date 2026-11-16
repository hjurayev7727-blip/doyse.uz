"use client";
import { useActionState, useRef, useState } from "react";
import { Check, Copy, Receipt } from "lucide-react";
import { PayMethods } from "@/components/pay-methods";
import { fitReceipt, safeAction } from "@/lib/receipt-client";
import { planAudience } from "@/lib/plan-audience";
import { starsFor } from "@/lib/stars-price";
import { markCardCheckout, payManually, payWithPayme, starsInvoicePlan } from "./actions";

type Plan = { code: string; title: string; price: string; priceUzs: number; months: number; oldPrice?: string | null; saleUntil?: string | null };

/** Premium: tarif → to'lov usuli (Payme · Stars · Qo'lda to'lov) */
export function PayForm({ plans, payme, card, manualPending }: {
  plans: Plan[];
  payme: boolean;
  card: { number: string; holder?: string; note?: string } | null;
  manualPending: boolean;
}) {
  const [state, action, pending] = useActionState(safeAction(payManually), null);
  const [plan, setPlan] = useState(plans[0]?.code);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const paymeForm = useRef<HTMLFormElement>(null);
  const manualForm = useRef<HTMLFormElement>(null);
  const chosen = plans.find((p) => p.code === plan) ?? plans[0];

  if (state?.ok) {
    return <p role="status" className="rounded-xl bg-ok-soft px-4 py-3 font-semibold text-ok">{state.message}</p>;
  }

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="sr-only">1 · Tarif</legend>
        {/* v6g: tarif kartalari; «Eng foydali» — imtihon kunigacha (Sertifikatgacha) tarif */}
        <div className="plans" role="radiogroup">
          {plans.map((p) => {
            const on = plan === p.code;
            const best = /sertifikat/i.test(p.title);
            return (
              <label key={p.code} className={`plan ${on ? "on" : ""}`}>
                <input type="radio" name="plan-choice" checked={on} onChange={() => setPlan(p.code)} className="sr-only" />
                {best && <span className="tagg">Eng foydali</span>}
                <span className="rd" aria-hidden>{on && <svg><use href="#v6-check" /></svg>}</span>
                <span className="min-w-0">
                  <b>{p.title}</b>
                  <small>{best ? "imtihon kunigacha" : /oy/i.test(p.title) ? `${p.months * 30} kun` : `${p.months} oy`}{p.saleUntil ? ` · chegirma ${p.saleUntil}` : ""}</small>
                  <small className="block">{planAudience(p)}</small>
                </span>
                <span className="pr">
                  {p.oldPrice && <s className="block text-[.75rem] font-semibold text-mute">{p.oldPrice}</s>}
                  {p.price.replace(/\s*so[‘'’]m$/, "")}
                  <small>so‘m</small>
                </span>
              </label>
            );
          })}
        </div>
        {/* bitta xavotirni oluvchi satr — shartlar (texnik nosozlikda qaytarish) bilan bir xil */}
        <p className="mt-2 text-xs text-mute">To‘lovdan keyin Premium darhol yoqiladi. Texnik nosozlik tufayli xizmat ishlamasa — pul qaytariladi (foydalanish shartlari).</p>
      </fieldset>

      {chosen && (
        <div>
          <p className="eyebrow mb-2">2 · To‘lov usuli — {chosen.price}</p>
          {/* Payme: mavjud server amali (buyurtma → Payme sahifasi) */}
          <form ref={paymeForm} action={payWithPayme} className="hidden"><input type="hidden" name="plan" value={chosen.code} /></form>
          <PayMethods
            stars={starsFor(chosen.priceUzs)}
            getStarsUrl={() => starsInvoicePlan(chosen.code)}
            paymeEnabled={payme}
            onPayme={() => paymeForm.current?.requestSubmit()}
            onManual={() => { void markCardCheckout(chosen.code).catch(() => {}); }}
            manual={
              !card ? (
                <p className="rounded-xl bg-amber-soft px-4 py-3 text-sm">Qo‘lda to‘lov hozircha qabul qilinmayapti.</p>
              ) : manualPending ? (
                <p className="rounded-xl bg-amber-soft px-4 py-3 text-sm font-semibold">Chekingiz tekshirilmoqda. Tasdiqlangach Premium avtomatik yoqiladi.</p>
              ) : (
                <form ref={manualForm} action={action} className="space-y-3">
                  <input type="hidden" name="plan" value={chosen.code} />
                  <div className="flex items-center justify-between gap-3 rounded-[16px] bg-bg px-4 py-3">
                    <span className="min-w-0">
                      <b className="block font-mono text-[1.0625rem] tracking-wider">{card.number}</b>
                      {card.holder && <small className="text-mute">{card.holder}</small>}
                    </span>
                    <button type="button" onClick={() => { void navigator.clipboard?.writeText(card.number.replace(/\s/g, "")); setCopied(true); }}
                      className="flex shrink-0 items-center gap-1.5 rounded-xl border border-line bg-card px-3 py-2 text-xs font-bold">
                      {copied ? <Check size={14} className="text-ok" aria-hidden /> : <Copy size={14} aria-hidden />}{copied ? "Nusxalandi" : "Nusxa"}
                    </button>
                  </div>
                  {card.note && <p className="text-sm text-mute">{card.note}</p>}
                  <label className={`flex cursor-pointer items-center gap-3 rounded-[16px] border-2 border-dashed px-4 py-4 transition ${fileName ? "border-ok/60 bg-ok-soft" : "border-gold/60 hover:border-gold"}`}>
                    {fileName ? <Check size={22} className="text-ok" aria-hidden /> : <Receipt size={22} strokeWidth={1.6} className="text-gold-text" aria-hidden />}
                    <span className="min-w-0 text-sm font-semibold">
                      <span className="block truncate">{fileName ?? "To‘lov chekini tanlang"}</span>
                      {!fileName && <small className="font-normal text-mute">Skrinshot yoki PDF, 5 MB gacha</small>}
                    </span>
                    <input type="file" name="receipt" required accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only"
                      onChange={async (e) => { const el = e.currentTarget; const err = await fitReceipt(el); setFileErr(err); setFileName(el.files?.[0]?.name ?? null); }} />
                  </label>
                  {fileErr && <p role="alert" className="rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">{fileErr}</p>}
                {state && !state.ok && <p role="alert" className="rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">{state.message}</p>}
                  <button className="btn gold disabled:cursor-not-allowed disabled:opacity-50" disabled={!fileName || pending}>
                    {pending ? "Yuborilmoqda…" : "Chekni yuborish"}
                  </button>
                  {!fileName && <p className="-mt-1 text-center text-xs text-mute">Avval to‘lov chekini yuklang</p>}
                </form>
              )
            }
          />
        </div>
      )}
    </div>
  );
}
