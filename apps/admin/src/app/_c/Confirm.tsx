"use client";
// Umumiy tasdiq oynasi (8-poll, 5-qaror): nima o'zgarishi, kimga ketishi, oldin/keyin. Xavfli amalda «Tushundim» belgisi majburiy.
import { useEffect, useRef, useState } from "react";

export type Preview = { before?: unknown; after?: unknown; n?: number; sample?: string; warn?: string };
// oddiy obyekt — «nomi: qiymat» qatorlari (egasi dasturchi emas), qolgani — JSON
const show = (v: unknown) => typeof v === "string" ? v
  : v && typeof v === "object" && !Array.isArray(v) && Object.values(v).every((x) => x === null || typeof x !== "object")
    ? Object.entries(v).map(([k, x]) => `${k}: ${x ?? "—"}`).join("\n") || "—"
    : JSON.stringify(v, null, 2);

// Sarlavha — aniq savol («Premium berish?»), tugma — amalning o'z nomi (umumiy «Bajarish» emas)
export const savol = (t: string) => `${t.trim().replace(/[.:?!]+$/, "")}?`;

export function Confirm({ title, ok, danger, params, preview, busy, onOk, onCancel, children, ready = true }: {
  title: string; ok: string; danger?: { t: string; c: string } | null; params: Record<string, string>; preview: Preview | null; busy: boolean;
  onOk: () => void; onCancel: () => void; children?: React.ReactNode; ready?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [ack, setAck] = useState(false);
  const strict = danger && danger.c !== "x-yoz";
  useEffect(() => { ref.current?.showModal(); window.LG?.scan(ref.current!); }, []);   // oyna keyin chiziladi — linza qo'lda
  const filled = Object.entries(params).filter(([, v]) => v.trim());
  return (
    <dialog ref={ref} className="dlg lg-s lg-solid" onCancel={(e) => { e.preventDefault(); onCancel(); }} aria-labelledby="dlg-t">
      <h3 id="dlg-t">{savol(title)}</h3>
      {danger && <p><span className={`xv ${danger.c}`}>{danger.t}</span></p>}
      {typeof preview?.n === "number" && <p className="big">Qabul qiluvchilar: <b>{preview.n}</b> kishi</p>}
      {preview?.sample && <><div className="k">Xabar namunasi</div><pre className="sample">{preview.sample}</pre></>}
      {preview?.before !== undefined && (
        <div className="ba">
          <div><div className="k">Hozir</div><pre>{show(preview.before)}</pre></div>
          <div><div className="k">Keyin</div><pre>{show(preview.after)}</pre></div>
        </div>
      )}
      {preview?.before === undefined && preview?.after !== undefined && filled.length === 0 && (
        <><div className="k">Nima bo&apos;ladi</div><pre>{show(preview.after)}</pre></>
      )}
      {preview?.before === undefined && filled.length > 0 && (
        <><div className="k">Yuboriladigan qiymatlar</div><dl>{filled.map(([k, v]) => [<dt key={k + "t"}>{k}</dt>, <dd key={k}>{v.slice(0, 300)}</dd>])}</dl></>
      )}
      {children}
      {preview?.warn && <p className="warn">{preview.warn}</p>}
      {!preview && <p className="sub">Tayyorlanmoqda…</p>}
      <p className="sub">Amal jurnalga yoziladi: kim, qachon, nima.</p>
      {strict && <label className="ack"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} /> Nima bo&apos;lishini tushundim</label>}
      <div className="dlg-b">
        <button type="button" className="ghost lg-b" onClick={onCancel} disabled={busy}>Bekor qilish</button>
        <button type="button" className={strict ? "danger" : ""} onClick={onOk} disabled={busy || !ready || !preview || (!!strict && !ack)}>{busy ? "Bajarilmoqda…" : ok}</button>
      </div>
    </dialog>
  );
}
