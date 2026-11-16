"use client";
import { useEffect, useState } from "react";
import { haptic } from "@/lib/haptic";
import { DoyseFolder } from "@/components/logo";
import { Alobek } from "@/components/v6/alobek";
import { Ico } from "@/components/ico";

export type WelcomeQuestion = { stem: string; options: string[]; correct: number; explanation: string; source: string };

/** Yangi foydalanuvchi uchun 2 sahifali tanishtiruv: 1) emblema + va'da  2) bitta haqiqiy savol → diagnostika */
export function Welcome({ q, examAt, action }: { q: WelcomeQuestion; examAt: string; action?: (fd: FormData) => Promise<void> }) {
  const [page, setPage] = useState<1 | 2>(1);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState("");

  useEffect(() => {
    const tick = () => {
      const t = Math.max(0, Math.floor((Date.parse(examAt) - Date.now()) / 1000));
      const p = (n: number) => String(n).padStart(2, "0");
      setLeft(`${Math.floor(t / 86400)} kun ${p(Math.floor((t % 86400) / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [examAt]);

  const ok = picked === q.correct;
  return (
    <div className="onb fixed inset-0 z-40 overflow-x-hidden overflow-y-auto bg-[#191816] text-[#F2F2F0]">
      <div className="onb-mesh" style={page === 2 ? { animationDelay: "-6s" } : undefined} />
      <div className="relative mx-auto flex min-h-full max-w-md flex-col px-6 pt-[max(20px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-white"><DoyseFolder size={30} /><b className="text-[1.375rem] leading-none font-extrabold tracking-tight">Doyse</b></span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[.9375rem] text-[#D5D3CF] backdrop-blur">
            {page === 1 ? <>Imtihongacha <b className="font-bold text-gold-2 tabular-nums">{left}</b></> : "Namuna savol"}
          </span>
        </div>

        {page === 1 ? (
          <>
            {/* Yuqori yarmi: havodor emblema, muhrdek tushadi */}
            <div className="relative grid flex-1 place-items-center">
              <div className="onb-glow" />
              <div className="onb-ring2" />
              <Alobek mood="proud" calm className="onb-emblem" />
            </div>
            {/* Pastki qismi: sarlavha + bosh barmoq yetadigan tugma */}
            <div>
              <h1 className="text-[2.125rem] leading-[1.05] font-black tracking-tight text-white">
                Milliy sertifikat:<br /><em className="onb-foil not-italic">A+ sari reja</em>
              </h1>
              <p className="mt-3 mb-6 text-[.9375rem] leading-relaxed text-[#D5D3CF]">7 daqiqalik diagnostika — darajangiz va shaxsiy reja. Bepul.</p>
              <button type="button" onClick={() => setPage(2)} className="onb-cta">Darajamni bilish</button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col">
            <div className="mt-8">
              <p className="text-[.9375rem] font-extrabold tracking-[.1em] text-gold-2 uppercase">Hoziroq sinab ko‘ring</p>
              <p className="mt-3 font-serif text-[1.25rem] leading-snug text-white">{q.stem}</p>
              <p className="mt-2 mb-5 text-[.9375rem] text-[#B2AFA7]"><Ico e="📚" /> {q.source}</p>
              {q.options.map((o, i) => {
                const state = picked === null ? "" : i === q.correct ? "ok" : i === picked ? "no" : "";
                return (
                  <button key={i} type="button" disabled={picked !== null} onClick={() => { setPicked(i); if (i === q.correct) haptic.success(); else haptic.error(); setTimeout(() => document.querySelector(".onb-rise")?.scrollIntoView({ behavior: "smooth", block: "end" }), 60); }} className={`onb-op ${state}`}>
                    <span className="onb-c">{"ABCD"[i]}</span>{o}
                  </button>
                );
              })}
            </div>
            <div className="flex-1" />
            {picked !== null && (
              <form action={action} className="onb-rise">
                <p className="text-base font-extrabold text-white">{ok ? "To‘g‘ri! Yaxshi boshlanish." : "Bu savolda ko‘pchilik adashadi."}</p>
                <p className="mt-1 mb-4 text-[.9375rem] leading-relaxed text-[#D5D3CF]">{q.explanation}</p>
                <button type="button" onClick={() => { haptic.tap(); const a = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp; if (a?.openTelegramLink) a.openTelegramLink("https://t.me/huquq_juraev"); else window.open("https://t.me/huquq_juraev", "_blank"); }}
                  className="mb-3 flex w-full items-center gap-3 rounded-2xl border border-[#B2AEA6]/40 bg-[#99948A]/15 px-4 py-3 text-left">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#99948A] text-lg">✈️</span>
                  <span className="text-[.9375rem] leading-snug"><b className="block text-white">Kanalimizga a’zo bo‘ling</b>Har kuni kazus va e’lonlar · +3 kun Premium</span>
                </button>
                <button className="onb-cta">Diagnostikani boshlash · 12 savol</button>
              </form>
            )}
          </div>
        )}
        <div className="mt-4 flex justify-center gap-1.5">
          <i className={`h-1.5 rounded-full transition-all ${page === 1 ? "w-5 bg-gold-2" : "w-1.5 bg-white/25"}`} />
          <i className={`h-1.5 rounded-full transition-all ${page === 2 ? "w-5 bg-gold-2" : "w-1.5 bg-white/25"}`} />
        </div>
      </div>
    </div>
  );
}
