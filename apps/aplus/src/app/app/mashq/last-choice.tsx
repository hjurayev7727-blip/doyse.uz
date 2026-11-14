"use client";
// Oxirgi tanlangan mashq (mavzu yoki rejim) — Telegram CloudStorage'da (Telegram'dan tashqarida — localStorage).
// Tayyorlov sahifasida «Davom ettirish» kartasi va mavzular ro'yxatida o'sha mavzu ochib, belgilab qo'yiladi.
// Tanlov `data-choice` atributli formalar yuborilganda yoziladi (page.tsx, prep-list.tsx).
import { History } from "lucide-react";
import { useEffect, useState } from "react";
import { cloudGet, cloudSet } from "@/components/mini-app/cloud";
import { useTelegramWebApp } from "@/components/mini-app/main-button";
import { choiceAttr, decodeChoice, encodeChoice, LAST_CHOICE_KEY, type PracticeChoice, type PracticeMode } from "@/lib/miniapp";
import { startBlitz, startDaily, startDiagnostic, startPractice, startReview, startSmart } from "./actions";

const MODE_ACTION: Record<PracticeMode, () => Promise<void>> = {
  smart: startSmart,
  daily: startDaily,
  review: startReview,
  blitz: startBlitz,
  diagnostic: startDiagnostic,
};

export function LastChoice() {
  const app = useTelegramWebApp();
  const [choice, setChoice] = useState<PracticeChoice | null>(null);

  // Yozish: data-choice'li forma yuborilganda
  useEffect(() => {
    const onSubmit = (e: Event) => {
      const raw = (e.target as HTMLElement | null)?.closest?.("form")?.getAttribute("data-choice");
      if (!raw) return;
      try {
        const c = decodeChoice(JSON.stringify({ ...JSON.parse(raw), at: Date.now() }));
        if (c) cloudSet(LAST_CHOICE_KEY, encodeChoice(c));
      } catch {
        // buzilgan atribut — e'tiborsiz
      }
    };
    document.addEventListener("submit", onSubmit, true);
    return () => document.removeEventListener("submit", onSubmit, true);
  }, []);

  // O'qish (SDK tayyor bo'lgach — bulutdan qayta)
  useEffect(() => {
    let alive = true;
    void cloudGet(LAST_CHOICE_KEY).then((raw) => {
      const c = decodeChoice(raw);
      if (!alive || !c) return;
      setChoice(c);
      if (c.k !== "topic") return;
      // Mavzular ro'yxatida o'sha mavzuni ochib, belgilab qo'yamiz
      const row = document.querySelector<HTMLElement>(`[data-topic="${CSS.escape(c.slug)}"]`);
      for (let d = row?.closest("details"); d; d = d.parentElement?.closest("details")) d.open = true;
      row?.classList.add("ring-2", "ring-gold", "rounded-xl");
    });
    return () => {
      alive = false;
    };
  }, [app]);

  if (!choice) return null;
  return (
    <form action={choice.k === "topic" ? startPractice : MODE_ACTION[choice.mode]} data-choice={choiceAttr(choice.k === "topic" ? { k: "topic", slug: choice.slug, title: choice.title } : { k: "mode", mode: choice.mode, title: choice.title })}>
      {choice.k === "topic" && <input type="hidden" name="slug" value={choice.slug} />}
      <button className="card flex w-full items-center gap-3.5 p-3.5! text-left transition hover:border-gold">
        <span className="chip-icon"><History size={19} strokeWidth={1.7} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <small className="block text-[12px] font-semibold text-mute">Oxirgi tanlovingiz</small>
          <b className="block truncate text-[15px]">{choice.title}</b>
        </span>
        <span className="shrink-0 rounded-full bg-gold-grad px-3 py-1.5 text-xs font-bold text-navy">Davom ettirish</span>
      </button>
    </form>
  );
}
