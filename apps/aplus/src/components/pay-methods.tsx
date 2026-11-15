"use client";
import { useState, useTransition, type ReactNode } from "react";
import { ChevronRight, CreditCard, Star, Wallet } from "lucide-react";
import { haptic } from "@/lib/haptic";
import { PAYME_HINT, PAYME_RECOMMENDED, payMethodLayout, type PayMethodKey } from "@/lib/pay-methods";

type TgWebApp = { openInvoice?: (url: string, cb?: (status: string) => void) => void };

/**
 * To'lov usullari: Payme (ASOSIY — yoqilgan bo'lsa birinchi, ajratilgan, «Tavsiya etiladi») · Telegram Stars · Qo'lda to'lov.
 * Tartib — src/lib/pay-methods.ts (testlangan).
 * Stars — Mini App ichida Telegram oynasi (openInvoice), brauzerda — t.me havola. Qo'lda — `manual` paneli ochiladi.
 */
export function PayMethods({ stars, getStarsUrl, paymeEnabled = false, onPayme, onManual, manual }: {
  stars: number;
  getStarsUrl: () => Promise<{ url: string | null }>;
  paymeEnabled?: boolean;
  onPayme?: () => void;
  /** «Qo'lda to'lov» ochilganda (to'lov boshlandi — eslatmalar uchun) */
  onManual?: () => void;
  manual: ReactNode;
}) {
  const [open, setOpen] = useState<"manual" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const payStars = () =>
    start(async () => {
      setMsg(null);
      const { url } = await getStarsUrl();
      if (!url) return setMsg({ ok: false, text: "Stars to‘lovini ochib bo‘lmadi. Qayta urinib ko‘ring." });
      const tg = (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;
      if (tg?.openInvoice) {
        tg.openInvoice(url, (status) => {
          if (status === "paid") {
            haptic.success();
            setMsg({ ok: true, text: "To‘lov qabul qilindi! Bir necha soniyada hammasi yoqiladi." });
            window.setTimeout(() => window.location.reload(), 2500);
          } else if (status === "failed") {
            haptic.error();
            setMsg({ ok: false, text: "To‘lov amalga oshmadi." });
          }
        });
      } else window.open(url, "_blank");
    });

  const starsText = new Intl.NumberFormat("ru-RU").format(stars).replace(/ /g, " ");
  const layout = payMethodLayout(paymeEnabled);

  const btn = "flex w-full items-center gap-3 rounded-[16px] border-2 px-4 py-3.5 text-left transition";
  const items: Record<PayMethodKey, ReactNode> = {
    // Payme — asosiy usul: to'q ko'k (navy) ajratilgan karta, oltin «Tavsiya etiladi» belgisi (narx — sarlavhada)
    payme: paymeEnabled ? (
      <button key="payme" type="button" onClick={() => { haptic.tap(); onPayme?.(); }}
        className="relative flex w-full items-center gap-3 rounded-[18px] border-2 border-gold bg-[#201f1c] px-4 pb-3.5 pt-5 text-left text-white shadow-[0_10px_24px_-12px_rgba(32,31,28,.7)] transition hover:brightness-110 active:scale-[0.99]">
        <span className="absolute -top-2.5 left-4 rounded-full bg-gold-grad px-2.5 py-0.5 text-[10.5px] font-extrabold tracking-wide text-navy">★ {PAYME_RECOMMENDED}</span>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#00CCCC] text-white"><Wallet size={22} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <b className="block text-[16px]">Payme orqali to‘lash</b>
          <small className="block leading-snug text-white/75">{PAYME_HINT}</small>
        </span>
        <ChevronRight size={20} className="-mr-1 shrink-0 text-[#F6C163]" aria-hidden />
      </button>
    ) : (
      <button key="payme" type="button" disabled className={`${btn} cursor-not-allowed border-line bg-bg opacity-60`}>
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#00CCCC]/15 text-[#00a3a3]"><Wallet size={20} aria-hidden /></span>
        <span className="flex-1"><b className="block">Payme</b><small className="text-mute">Tez orada</small></span>
      </button>
    ),
    stars: (
      <button key="stars" type="button" onClick={payStars} disabled={pending}
        className={`${btn} border-line bg-card hover:border-gold disabled:opacity-60`}>
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold-soft text-gold-text"><Star size={20} fill="currentColor" aria-hidden /></span>
        <span className="flex-1"><b className="block">Telegram Stars</b><small className="text-mute">{pending ? "Ochilmoqda…" : "Darhol, avtomatik tasdiq"}</small></span>
        <b className="shrink-0 tabular-nums">{starsText}⭐</b>
      </button>
    ),
    manual: (
      <button key="manual" type="button" onClick={() => { if (open !== "manual") onManual?.(); setOpen(open === "manual" ? null : "manual"); }} aria-expanded={open === "manual"}
        className={`${btn} ${open === "manual" ? "border-navy bg-card" : "border-line bg-card hover:border-navy"}`}>
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy/10 text-navy dark:text-ink"><CreditCard size={20} aria-hidden /></span>
        <span className="flex-1"><b className="block">Qo‘lda to‘lov</b><small className="text-mute">Kartaga o‘tkazma + chek (tekshiruv bir necha soat)</small></span>
      </button>
    ),
  };

  return (
    <div className="space-y-2">
      {layout.order.map((k, i) => (
        <div key={k} className={i === 0 && paymeEnabled ? "pt-1.5" : undefined}>
          {items[k]}
          {/* Payme'dan keyin: qolganlari — ikkinchi darajali */}
          {i === 0 && paymeEnabled && <p className="eyebrow mt-3 text-mute">Boshqa usullar</p>}
        </div>
      ))}

      {msg && <p role="status" className={`rounded-xl px-4 py-3 text-sm font-semibold ${msg.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{msg.text}</p>}
      {open === "manual" && <div className="pt-2">{manual}</div>}
    </div>
  );
}

