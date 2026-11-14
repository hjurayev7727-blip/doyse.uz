"use client";
import { useActionState } from "react";
import { BOT_TEXT_INFO, type BotTexts } from "@/lib/bot-texts";
import { saveBotTexts } from "./actions";

export function BotTextsForm({ values }: { values: BotTexts }) {
  const [state, action, pending] = useActionState(saveBotTexts, null);
  return (
    <form action={action} className="space-y-3">
      {(Object.keys(BOT_TEXT_INFO) as (keyof BotTexts)[]).map((k) => (
        <label key={k} className="card block space-y-1.5">
          <b className="block text-sm">{BOT_TEXT_INFO[k].label}</b>
          <small className="block text-mute">O‘zgaruvchilar: {BOT_TEXT_INFO[k].vars} · *qalin* · bo‘sh qoldirilsa — standart matn</small>
          <textarea name={k} rows={5} maxLength={1500} defaultValue={values[k] ?? ""} placeholder={BOT_TEXT_INFO[k].example}
            className="w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 text-sm outline-none focus:border-cyan" />
        </label>
      ))}
      {state && <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${state.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{state.message}</p>}
      <button className="btn-gold w-full" disabled={pending}>{pending ? "Saqlanmoqda…" : "Saqlash"}</button>
    </form>
  );
}
