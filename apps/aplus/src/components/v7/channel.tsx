"use client";
// v7 kanal (@huquq_juraev) — 5-poll 14.10: Bosh qatori, A+ katta kartasi, natija va onboarding kartasi, mashqda 3-savoldan keyin darvoza.
import { useState, useTransition } from "react";
import { haptic } from "@/lib/haptic";
import { checkChannel } from "@/app/app/channel-actions";

const URL = "https://t.me/huquq_juraev";

function openChannel(href = URL) {
  haptic.tap();
  const app = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp;
  if (app?.openTelegramLink) app.openTelegramLink(href);
  else window.location.href = href;
}

function TgIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M20.7 4.3 3.6 11c-1.2.5-1.1 1.2-.2 1.5l4.4 1.4 1.7 5.2c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.1-2 4.4 3.2c.8.5 1.4.2 1.6-.8l2.9-13.6c.3-1.3-.5-1.8-1.6-1.4zM9.4 13.8l8.3-5.2c.4-.3.8-.1.5.2l-7 6.4-.3 3.2z" /></svg>
  );
}

/** Bosh: «Yangi:» qatori o'rnida (faqat a'zo bo'lmaganlarga) */
export function ChannelLine({ href = URL }: { href?: string }) {
  return (
    <button type="button" className="oneline w-full text-left" onClick={() => openChannel(href)}>
      <span className="dot" style={{ background: "#99948A" }} />
      <span><b>Kanalga a’zo bo‘ling</b> — +3 kun Premium sovg‘a</span>
      <svg viewBox="0 0 24 24" aria-hidden><path fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" d="m9 6 6 6-6 6" /></svg>
    </button>
  );
}

/** A+ tab (Yangiliklar ustida), test natijasi va onboarding oxiri: katta karta */
export function ChannelCard({ member, title = "Huquq kanalimiz", sub }: { member: boolean | null; title?: string; sub?: string }) {
  return (
    <div className="chcard">
      <span className="ci"><TgIcon /></span>
      <div className="min-w-0 flex-1">
        <b>{title}</b>
        <small>{sub ?? (member ? "Har kuni kazus va e’lonlar" : "Kazus va e’lonlar · +3 kun Premium")}</small>
      </div>
      <button type="button" className="cb" onClick={() => openChannel()}>{member ? "Ochish" : "A’zo bo‘lish"}</button>
    </div>
  );
}

/** Mashq: 3-savoldan keyin — a'zo bo'lmaguncha davom etilmaydi (Premium'ga yo'q) */
export function ChannelGate({ onPass }: { onPass?: () => void }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  return (
    <div className="chgate" role="dialog" aria-labelledby="chg-t">
      <span className="ci big"><TgIcon /></span>
      <h3 id="chg-t">Davom etish uchun kanalga a’zo bo‘ling</h3>
      <p>Har kuni yangi kazus, test va muhim e’lonlar shu yerda. A’zo bo‘lganingiz uchun <b>+3 kun Premium</b> sovg‘a.</p>
      <button type="button" className="btn gold" onClick={() => { setOpened(true); openChannel(); }}>Kanalga o‘tish</button>
      <button
        type="button"
        className="btn blue"
        disabled={pending}
        onClick={() => start(async () => {
          const r = await checkChannel();
          // null — tekshirib bo'lmadi (bot xatosi): talaba mashq o'rtasida qolmasin, o'tkazamiz (channel-gate.ts: null — darvoza yo'q)
          if (r === null || r?.member) {
            haptic.success();
            if (r?.bonus) setMsg("Rahmat! +3 kun Premium qo‘shildi.");
            onPass?.();
          } else {
            haptic.warning();
            setMsg(opened ? "Hali a’zo emassiz. Kanalda «Join» tugmasini bosing." : "Avval «Kanalga o‘tish»ni bosing.");
          }
        })}
      >
        {pending ? "Tekshirilmoqda…" : "A’zo bo‘ldim — davom etish"}
      </button>
      {msg && <p role="status" className="note">{msg}</p>}
    </div>
  );
}
