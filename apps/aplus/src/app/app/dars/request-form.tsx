"use client";
import { useActionState, useState } from "react";
import { Check, Copy, Receipt } from "lucide-react";
import { PayMethods } from "@/components/pay-methods";
import { fitReceipt, safeAction } from "@/lib/receipt-client";
import { starsFor } from "@/lib/stars-price";
import { markGroupCardCheckout, paymeGroupUrl, requestGroup, starsInvoiceGroup } from "./actions";
import { SheetSelect } from "@/components/sheet-select";
import { Ico } from "@/components/ico";

type Group = { id: number; name: string; teacher_name: string };
type Option = { code: string; title: string; price_uzs: number; list_price_uzs?: number };
const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3.5 py-2.5 font-semibold outline-none focus:border-cyan";
const sum = (n: number) => `${new Intl.NumberFormat("ru-RU").format(n).replace(/ /g, " ")} so‘m`;

/** Dars: tarif → to'lov usuli (Payme — asosiy · Stars · Qo'lda). Qo'lda to'lovda — karta, chek va yuborish. */
export function RequestForm({ groups, options: common, optionsByGroup = {}, card, defaultGroup, hasPhone = false, credit = 0, payme = false }: {
  groups: Group[];
  options: Option[];
  optionsByGroup?: Record<number, Option[]>;
  /** Qo'lda to'lov kartasi; null — faqat Payme/Stars */
  card: { number: string; holder?: string } | null;
  defaultGroup: number | null;
  defaultName?: string;
  hasPhone?: boolean;
  credit?: number;
  payme?: boolean;
}) {
  const [state, action, pending] = useActionState(safeAction(requestGroup), null);
  const [group, setGroup] = useState<number>(defaultGroup ?? groups[0]?.id);
  const options = optionsByGroup[group] ?? common;
  const offOf = (o: Option) => (o.list_price_uzs ? Math.round((1 - o.price_uzs / o.list_price_uzs) * 100) : 0);
  // «Eng foydali» — chegirmasi eng katta tarif (teng bo'lsa — keyingisi); chegirma yo'q bo'lsa — oxirgisi
  const bestOf = (list: Option[]) => list.reduce<Option | undefined>((b, o) => (!b || offOf(o) >= offOf(b) ? o : b), undefined);
  const best = bestOf(options);
  const [option, setOption] = useState(best?.code ?? "oy");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [paymeErr, setPaymeErr] = useState(false);
  const payWithPayme = async () => {
    setPaymeErr(false);
    const { url } = await paymeGroupUrl(option, group).catch(() => ({ url: null }));
    if (url) window.location.href = url;
    else setPaymeErr(true);
  };
  const chosen = options.find((o) => o.code === option) ?? best;

  if (state?.ok) {
    return <p role="status" className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">{state.message}</p>;
  }
  return (
    <form action={action} className="space-y-4">
      {groups.length > 1 && (
        <div>
          <span className="text-sm font-bold">Guruh (ustoz)</span>
          <div className="mt-1.5">
            <SheetSelect label="Guruh (ustoz)" value={String(group)} options={groups.map((g) => ({ value: String(g.id), label: `${g.name} — ${g.teacher_name}` }))}
              onChange={(v) => { const g = Number(v); setGroup(g); setOption(bestOf(optionsByGroup[g] ?? common)?.code ?? "oy"); }} />
          </div>
        </div>
      )}
      <input type="hidden" name="group" value={group} />

      {credit > 0 && (
        <p className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">
          <Ico e="💎" /> Pulga olgan Premium’ingizning qolgan qismi ({sum(credit)}) Dars narxidan ayirildi — kuyib ketmaydi.
        </p>
      )}
      <fieldset>
        <legend className="eyebrow mb-2">1 · Tarifni tanlang</legend>
        <div className="grid gap-2">
          {options.map((o) => {
            const off = offOf(o);
            return (
              <label key={o.code} className="relative flex cursor-pointer items-center justify-between gap-3 rounded-[16px] border-2 border-line px-4 py-3.5 transition has-[:checked]:border-gold has-[:checked]:bg-gold-soft">
                {off > 0 && <span className="absolute -top-2.5 left-4 rounded-full bg-gold-grad px-2 py-0.5 text-[.75rem] font-extrabold text-navy">{o.code === best?.code ? "Eng foydali · " : ""}−{off}%</span>}
                <span className="flex min-w-0 items-center gap-2.5 font-bold">
                  <input type="radio" name="option" value={o.code} checked={option === o.code} onChange={() => setOption(o.code)} className="shrink-0 accent-amber-600" />
                  {/* «Nomi (izoh)» — izoh kichik qatorda */}
                  <span className="leading-tight">{o.title.replace(/\s*\(.*\)\s*$/, "")}{/\(.*\)\s*$/.test(o.title) && <small className="block text-xs font-semibold text-mute">{o.title.match(/\((.*)\)\s*$/)?.[1]}</small>}</span>
                </span>
                <span className="shrink-0 whitespace-nowrap text-right tabular-nums leading-tight">
                  {o.list_price_uzs ? <s className="block text-xs text-mute">{sum(o.list_price_uzs)}</s> : null}
                  <b className="text-[1.0625rem]">{sum(o.price_uzs)}</b>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {chosen && (
        <div>
          <p className="eyebrow mb-2">2 · To‘lov usuli — {sum(chosen.price_uzs)}</p>
          <PayMethods
            stars={starsFor(chosen.price_uzs)}
            getStarsUrl={() => starsInvoiceGroup(option, group)}
            paymeEnabled={payme}
            onPayme={() => void payWithPayme()}
            onManual={() => { void markGroupCardCheckout(option, group).catch(() => {}); }}
            manual={!card ? (
              <p className="rounded-xl bg-amber-soft px-4 py-3 text-sm">Qo‘lda to‘lov hozircha qabul qilinmayapti — Payme orqali to‘lang.</p>
            ) : (
              <div className="space-y-3">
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
                {!hasPhone && (
                  <label className="block">
                    <span className="text-sm font-bold">Telefon (bir marta)</span>
                    <input name="phone" required inputMode="tel" autoComplete="tel" placeholder="90 123 45 67" className={field} />
                  </label>
                )}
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
                <button className="btn-gold w-full disabled:cursor-not-allowed disabled:opacity-50" disabled={!fileName || pending}>
                  {pending ? "Yuborilmoqda…" : "So‘rov yuborish"}
                </button>
                {!fileName && <p className="-mt-1 text-center text-xs text-mute">Avval to‘lov chekini yuklang</p>}
                <p className="text-center text-[.75rem] text-mute">Admin chekni tekshiradi — tasdiqlansa guruhga, Telegram guruhga qo‘shilasiz va Premium yoqiladi. Soxta chek — blok.</p>
              </div>
            )}
          />
          {paymeErr && <p role="alert" className="mt-2 rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">Payme hozir ochilmadi — birozdan so‘ng qayta urinib ko‘ring yoki pastdagi boshqa usul bilan to‘lang.</p>}
        </div>
      )}
    </form>
  );
}
