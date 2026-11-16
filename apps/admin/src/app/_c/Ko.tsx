"use client";
// v3: «Uning ko'zi bilan» / «Uning nomidan kirish» — tasdiqdan keyin Mini App panel ichida telefon o'lchamidagi oynada ochiladi.
// Ustida «kim nomidan» belgisi turadi; har kirish jurnalga yoziladi (ko.start).
import { useEffect, useRef, useState } from "react";
import { koStart } from "../actions.ts";
import { Confirm } from "./Confirm.tsx";
import { Svg } from "./Ic.tsx";

export function Ko({ gr, pk, name, full }: { gr: string; pk: string; name: string; full?: boolean }) {
  const [dlg, setDlg] = useState(false);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (url) ref.current?.showModal(); }, [url]);
  async function run() {
    setBusy(true);
    const r = await koStart(gr, pk, name, !!full);
    setBusy(false); setDlg(false);
    if (r.err || !r.url) setErr("Xato: " + (r.err ?? "havola olinmadi")); else { setErr(null); setUrl(r.url); }
  }
  const label = full ? "Uning nomidan kirish" : "Uning ko'zi bilan";
  return (
    <>
      <button type="button" className={full ? "d" : ""} onClick={() => setDlg(true)}>{label}</button>
      {err && <span className="chip c-bad" role="status">{err}</span>}
      {dlg && (
        <Confirm title={`${name}: ${full ? "uning nomidan kirilsinmi" : "uning ko'zi bilan ko'rilsinmi"}`} ok={label} danger={full ? { t: "Haqiqiy amallar", c: "x-ochir" } : { t: "Shaxsiy ma'lumot", c: "x-pii" }} params={{}} busy={busy} onOk={run} onCancel={() => setDlg(false)}
          preview={{ after: full
            ? { rejim: "uning nomidan — to'liq kirish", diqqat: "ilovada qilgan har amalingiz haqiqiy bo'ladi va jurnalga yoziladi", muddat: "2 soat" }
            : { rejim: "uning ko'zi bilan — faqat ko'rish", natija: "hech narsa yozilmaydi: natija, to'lov, shikoyat o'chiq", muddat: "12 soat" } }} />
      )}
      {url && (
        <dialog ref={ref} className="phone" onClose={() => setUrl(null)} aria-label={`${name}: ${label}`}>
          <div className="fr">
            <p className="who"><b className={full ? "full" : ""}>{full ? "Uning nomidan" : "Uning ko'zi bilan"}</b><span>{name} · {full ? "har amal jurnalga yoziladi" : "faqat ko'rish"}</span>
              <button type="button" className="x" onClick={() => ref.current?.close()} aria-label="Yopish"><Svg n="x" /></button></p>
            <iframe src={url} title={`${name} — Mini App`} referrerPolicy="no-referrer" />
          </div>
        </dialog>
      )}
    </>
  );
}
