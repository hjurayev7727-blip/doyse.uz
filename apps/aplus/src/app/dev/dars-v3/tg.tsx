// Namuna: Telegram guruh/bot xabarlari maketi (docs/KURS-REJA-TG-DARS-v3.md). Faqat ko'rinish.
import type { ReactNode } from "react";

export function TgChat({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-[22px] border border-line bg-[#cfe3c4] dark:bg-[#161513]">
      <div className="flex items-center gap-3 bg-[#7e786d] px-4 py-2.5 text-white dark:bg-[#21201d]">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-navy text-sm font-black text-gold-text">A+</span>
        <span className="min-w-0 flex-1"><b className="block text-[15px] leading-tight">{title}</b><small className="text-white/70">{sub}</small></span>
      </div>
      <div className="space-y-2.5 p-3">{children}</div>
    </section>
  );
}

export function TgMsg({ time, pinned, buttons, children }: { time: string; pinned?: boolean; buttons?: string[]; children: ReactNode }) {
  return (
    <div className="max-w-[92%]">
      <div className="rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[14px] leading-snug text-[#111] shadow-sm dark:bg-[#252421] dark:text-white">
        <b className="block text-[13px] text-[#7b766b]">A+ Huquq bot</b>
        <div className="space-y-1.5">{children}</div>
        <small className="mt-1 block text-right text-[11px] text-[#9c978e]">{pinned && "📌 "}{time}</small>
      </div>
      {buttons && (
        <div className="mt-1 grid gap-1">
          {buttons.map((b) => <span key={b} className="rounded-xl bg-black/25 px-3 py-2 text-center text-[13.5px] font-semibold text-white">{b}</span>)}
        </div>
      )}
    </div>
  );
}
