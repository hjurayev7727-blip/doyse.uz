"use client";
import { useConfirm } from "@/components/confirm";
import { useActionState, useEffect, useRef, useState } from "react";
import { SheetSelect } from "@/components/sheet-select";
import { deleteSentBatch, saveBroadcast, scheduleBroadcast, sendBatch } from "./actions";

const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 outline-none focus:border-cyan";
export type BroadcastValues = { id: number; segment: string; body: string; button_text: string | null; button_path: string | null; photo_file_id: string | null; status: string; total: number };

/** Yuborish yoki o'chirish sikli: 40 tadan, sahifa yopilsa — yuborish fonda davom etadi */
export function Runner({ id, kind, total, autoStart = false }: { id: number; kind: "send" | "delete"; total: number; autoStart?: boolean }) {
  const [state, setState] = useState<{ n: number; done: boolean; error?: string } | null>(null);
  const [running, setRunning] = useState(false);
  const cf = useConfirm();
  const stop = useRef(false);
  useEffect(() => () => { stop.current = true; }, []);
  async function run() {
    setRunning(true);
    stop.current = false;
    try {
      for (;;) {
        const r = kind === "send" ? await sendBatch(id) : await deleteSentBatch(id);
        const n = "sent" in r ? r.sent + r.failed : r.deleted;
        if (r.message === "busy") { await new Promise((x) => setTimeout(x, 3000)); if (stop.current) break; continue; }
        setState({ n, done: r.done, error: r.ok ? undefined : r.message });
        if (!r.ok || r.done || stop.current) break;
      }
    } catch {
      setState((s) => ({ n: s?.n ?? 0, done: false, error: "Aloqa uzildi — davom ettirish uchun qayta bosing" }));
    } finally {
      setRunning(false);
    }
  }
  useEffect(() => {
    if (!autoStart) return;
    const t = setTimeout(() => void run(), 0);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (state?.done) return <p role="status" className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">{kind === "send" ? `Yuborildi ✅ ${state.n} kishi` : `O‘chirildi ✅ ${state.n} ta xabar`}</p>;
  return (
    <div className="space-y-2">
      {cf.node}
      {state && <p role="status" className="rounded-xl bg-cyan-soft px-4 py-3 text-sm font-semibold">{kind === "send" ? "Yuborilmoqda" : "O‘chirilmoqda"}… {state.n}{kind === "send" ? ` / ${total}` : ""}{kind === "send" && " · sahifani yopsangiz ham fonda davom etadi"}</p>}
      {state?.error && <p role="alert" className="rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">{state.error}</p>}
      {!running && (
        <button type="button" className={kind === "send" ? "btn-gold w-full" : "w-full rounded-xl bg-no py-3 font-bold text-white"}
          onClick={() => { if (state) void run(); else cf.ask(kind === "send" ? { text: `Xabar ${total} kishiga yuborilsinmi?`, yes: "Yuborish" } : { text: "Xabar hammaning chatidan o‘chirilsinmi?", yes: "Hammadan o‘chirish", danger: true }, () => void run()); }}>
          {state ? "Davom ettirish" : kind === "send" ? `${total} kishiga yuborish` : "Hammadan o‘chirish"}
        </button>
      )}
    </div>
  );
}

/** Ommaviy xabar: matn, rasm, tugma → saqlash / o'zimga namuna → hozir yoki vaqtini belgilab yuborish */
export function Composer({ segments, values }: { segments: { value: string; label: string; count: number }[]; values?: BroadcastValues }) {
  const [state, action, pending] = useActionState(saveBroadcast, null);
  const [dirty, setDirty] = useState(false);
  const [at, setAt] = useState("");
  const [sched, setSched] = useState<{ ok: boolean; message: string } | null>(null);
  const [sendNow, setSendNow] = useState(false);
  const cf2 = useConfirm();
  const id = state?.id ?? values?.id;
  const tested = !dirty && (state ? state.ok && state.tested : values?.status === "tested" || values?.status === "scheduled");
  const total = state?.total ?? values?.total ?? 0;
  const touched = () => { setDirty(true); setSched(null); };

  if (sendNow && id) return <Runner id={id} kind="send" total={total} autoStart />;
  return (
    <form action={action} onChange={touched} onSubmit={() => setDirty(false)} className="space-y-3">
      {id && <input type="hidden" name="id" value={id} />}
      {values?.photo_file_id && <input type="hidden" name="photo_file_id" value={values.photo_file_id} />}
      <label className="block text-sm font-bold">Kimga
        <SheetSelect name="segment" label="Kimga" className={`${field} font-semibold`} defaultValue={values?.segment ?? "all"} onChange={touched}
          options={segments.map((s) => ({ value: s.value, label: `${s.label} — ${s.count}` }))} />
      </label>
      <label className="block text-sm font-bold">Matn
        <textarea name="body" required rows={6} maxLength={3500} defaultValue={values?.body} placeholder="*qalin* yozish uchun yulduzcha ichiga oling" className={`${field} font-normal`} />
      </label>
      <label className="block text-sm font-bold">Rasm (ixtiyoriy)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className={`${field} py-2! text-sm font-normal`} />
        {values?.photo_file_id && <span className="mt-1 flex items-center gap-2 text-xs font-normal text-mute">Rasm biriktirilgan · <label className="flex items-center gap-1"><input type="checkbox" name="remove_photo" value="1" />olib tashlash</label></span>}
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm font-bold">Tugma nomi<input name="button_text" maxLength={40} defaultValue={values?.button_text ?? ""} placeholder="Ixtiyoriy" className={`${field} font-semibold`} /></label>
        <label className="block text-sm font-bold">Ochiladigan sahifa<input name="button_path" maxLength={200} defaultValue={values?.button_path ?? ""} placeholder="/app/musobaqa" className={`${field} font-semibold`} /></label>
      </div>

      {state && <p role="status" className={`rounded-xl px-4 py-3 text-sm font-semibold ${state.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{state.message}</p>}
      {dirty && (state?.tested || values?.status === "tested") && <p className="rounded-xl bg-amber-soft px-4 py-2.5 text-sm font-semibold text-amber">Matn o‘zgardi — qaytadan namuna yuboring.</p>}

      <div className="grid grid-cols-2 gap-2">
        <button name="intent" value="save" className="btn-ghost" disabled={pending}>Saqlash</button>
        <button name="intent" value="test" className="btn-ghost" disabled={pending}>{pending ? "…" : "O‘zimga namuna"}</button>
      </div>
      {tested && id ? (
        <div className="space-y-2 rounded-2xl border border-gold/50 bg-gold-soft p-3">
          {cf2.node}
          <button type="button" className="btn-gold w-full" onClick={() => cf2.ask({ text: `Xabar hozir ${total} kishiga yuborilsinmi?`, yes: "Yuborish" }, async () => {
            const r = await scheduleBroadcast(id, null);
            if (r.ok) setSendNow(true); else setSched(r);
          })}>Hozir {total} kishiga yuborish</button>
          <div className="flex gap-2">
            <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} aria-label="Yuborish vaqti (Toshkent)" className="min-w-0 flex-1 rounded-xl border-2 border-line bg-card px-2 py-2 text-sm" />
            <button type="button" disabled={!at} className="btn-ghost shrink-0 px-3! py-2! text-sm!" onClick={async () => setSched(await scheduleBroadcast(id, at))}>Rejalashtirish</button>
          </div>
          {sched && <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${sched.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{sched.message}</p>}
        </div>
      ) : (
        <p className="text-center text-xs text-mute">Yuborish tugmasi namuna kelgach chiqadi · bir kishiga ikki marta bormaydi</p>
      )}
    </form>
  );
}
