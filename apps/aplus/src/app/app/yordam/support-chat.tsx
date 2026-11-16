"use client";
import { Bot, Headset, Send, UserRound } from "lucide-react";
import { useRef, useState } from "react";

export type ChatMsg = { id: number | string; role: "user" | "ai" | "operator"; body: string; handoff?: boolean; created_at?: string };

const QUICK = ["Premium qancha turadi?", "Qanday to‘lasam bo‘ladi?", "Dars guruhiga qanday yoziladi?", "Sinovdan chiqib ketsam nima bo‘ladi?"];

/** Yordam chati: AI javobi, kerak bo'lsa operatorga; «Operator» rejimida xabar to'g'ridan operatorga */
export function SupportChat({ initial }: { initial: ChatMsg[] }) {
  const [msgs, setMsgs] = useState<ChatMsg[]>(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [toOperator, setToOperator] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const push = (m: ChatMsg) => {
    setMsgs((x) => [...x, m]);
    setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
  };

  async function send(raw: string) {
    const q = raw.trim();
    if (!q || busy) return;
    setText("");
    setBusy(true);
    push({ id: `m${++seq.current}`, role: "user", body: q });
    try {
      const res = await fetch("/api/yordam", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: q, operator: toOperator }) });
      const r = (await res.json().catch(() => ({}))) as { answer?: string; relayed?: boolean; limited?: boolean; handoff?: boolean; operator?: "ok" | "limit" | "off" };
      if (toOperator) {
        setToOperator(false);
        push({ id: `m${++seq.current}`, role: "operator", body: r.operator === "ok" ? "Xabaringiz operatorga yuborildi. Javob shu yerda va botda ko‘rinadi." : r.operator === "limit" ? "Bugun operatorga xabarlar limiti tugadi. Ertaga yozing." : "Hozir yuborib bo‘lmadi. Birozdan keyin urinib ko‘ring." });
      } else if (r.answer) {
        push({ id: `m${++seq.current}`, role: "ai", body: r.answer + (r.relayed ? "\n\n📨 Savolingiz operatorga yuborildi — javob shu yerda va botda ko‘rinadi." : ""), handoff: r.relayed });
        if ((r.limited || r.handoff) && !r.relayed) setToOperator(true);
      } else {
        push({ id: `m${++seq.current}`, role: "ai", body: "Javob olib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring." });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="card space-y-2.5 p-3!" aria-live="polite">
        {!msgs.length && (
          <div className="space-y-2 p-1">
            <p className="text-sm text-mute">Tez savollar:</p>
            <div className="flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q} type="button" onClick={() => send(q)} className="rounded-full border border-line bg-bg px-3 py-1.5 text-[.8125rem] font-semibold">{q}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${m.role === "user" ? "bg-navy text-white" : m.role === "operator" ? "bg-ok-soft text-ok" : "bg-gold-grad text-navy"}`} aria-hidden>
              {m.role === "user" ? <UserRound size={15} /> : m.role === "operator" ? <Headset size={15} /> : <Bot size={15} />}
            </span>
            <p className={`max-w-[82%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[.9062rem] ${m.role === "user" ? "bg-navy text-white" : "bg-bg"}`}>
              {m.role === "operator" && <b className="block text-xs text-ok">Operator</b>}
              {m.body}
            </p>
          </div>
        ))}
        {busy && <p className="pl-9 text-sm text-mute">Yozmoqda…</p>}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="card flex items-end gap-2 p-2!">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={1000} required
          placeholder={toOperator ? "Operatorga xabaringiz…" : "Savolingizni yozing…"} aria-label="Xabar"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(text); } }}
          className="min-h-11 flex-1 resize-none rounded-xl bg-bg px-3 py-2 text-[.9375rem] outline-none" />
        <button disabled={busy || !text.trim()} aria-label="Yuborish" className="btn-primary grid h-11 w-11 place-items-center p-0! disabled:opacity-50">
          <Send size={18} aria-hidden />
        </button>
      </form>
      <button type="button" onClick={() => setToOperator((v) => !v)} aria-pressed={toOperator}
        className={`w-full rounded-xl border px-4 py-2.5 text-sm font-bold ${toOperator ? "border-navy bg-navy text-white" : "border-line bg-card text-ink"}`}>
        {toOperator ? "✓ Keyingi xabar operatorga boradi (bekor qilish)" : "👤 Operator bilan bog‘lanish"}
      </button>
      <p className="text-center text-xs text-mute">Huquq fanidan savollar — Tayyorlov bo‘limidagi mashq va savol ostidagi ustoz izohida.</p>
    </div>
  );
}
