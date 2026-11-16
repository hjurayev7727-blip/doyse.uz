import { approvePayment, refundPayment, rejectPayment } from "./actions";
import { ConfirmButton } from "../_ui/confirm";

/** Chek kichik rasmi — bosilsa to'liq ochiladi */
export function ReceiptThumb({ url, pdf, id }: { url: string | null; pdf: boolean; id: number }) {
  if (!url) return <span className="grid h-24 w-20 shrink-0 place-items-center rounded-lg border border-no/40 bg-no-soft text-center text-[.75rem] font-bold text-no">Chek yo‘q</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-line bg-bg" aria-label={`To‘lov #${id} chekini ochish`}>
      {pdf ? (
        <span className="grid h-full place-items-center text-xs font-extrabold text-navy">PDF</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- vaqtinchalik imzolangan havola
        <img src={url} alt="" className="h-full w-full object-cover" />
      )}
    </a>
  );
}

/** Tasdiqlash · Rad etish (sabab ochiladigan maydonda) — to'lovlar va Dars so'rovlarida bir xil */
export function PaymentActions({ id }: { id: number }) {
  return (
    <div className="flex w-full flex-wrap items-start gap-2">
      <form action={approvePayment} className="flex-1">
        <input type="hidden" name="id" value={id} />
        <button className="btn-primary w-full py-2.5! text-sm!">Tasdiqlash</button>
      </form>
      <details className="group">
        <summary className="btn-ghost cursor-pointer list-none py-2.5! text-sm! text-no!">Rad etish…</summary>
        <form action={rejectPayment} className="mt-2 flex w-[min(80vw,420px)] gap-2">
          <input type="hidden" name="id" value={id} />
          <input name="reason" required minLength={3} placeholder="Sabab (foydalanuvchiga boradi)"
            className="min-w-0 flex-1 rounded-xl border-2 border-line bg-card px-3 py-2 text-sm outline-none focus:border-no" />
          <button className="btn-ghost px-3! py-2! text-sm! text-no!">Yuborish</button>
        </form>
      </details>
    </div>
  );
}

/** Tasdiqlangan to'lovni qaytarish (sabab + tasdiq oynasi) */
export function RefundAction({ id }: { id: number }) {
  return (
    <details>
      <summary className="btn-ghost cursor-pointer list-none py-2! text-xs! text-no!">Qaytarish…</summary>
      <form action={refundPayment} className="mt-2 flex w-[min(80vw,420px)] gap-2">
        <input type="hidden" name="id" value={id} />
        <input name="reason" required minLength={3} placeholder="Sabab (foydalanuvchiga boradi)"
          className="min-w-0 flex-1 rounded-xl border-2 border-line bg-card px-3 py-2 text-sm outline-none focus:border-no" />
        <ConfirmButton message={`#${id} to‘lov qaytarilsinmi? Premium yoki guruh a’zoligi bekor qilinadi.`} yes="To‘lovni qaytarish" className="btn-ghost px-3! py-2! text-sm! text-no!">Qaytarish</ConfirmButton>
      </form>
    </details>
  );
}
