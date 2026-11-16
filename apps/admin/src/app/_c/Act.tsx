"use client";
// v2: kartadagi har tugma — bitta mavjud amal. Kerakli maydonlar (kunlar, sabab, guruh, matn) tasdiq oynasida so'raladi;
// oynada «hozir / keyin» chiqadi, amal jurnalga yoziladi (8-poll, 5-qaror). Muvaffaqiyatdan keyin sahifa yangilanadi.
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Side } from "@/lib/sections.ts";
import { runAmal, runMany } from "../actions.ts";
import { xato } from "@/lib/xato.ts";
import { Confirm } from "./Confirm.tsx";
import { Pick } from "./Pick.tsx";

export type Fld = { k: string; label: string; type?: "text" | "long" | "number" | "select" | "list" | "check" | "date" | "time"; options?: [string, string][]; value?: string; hint?: string; opt?: boolean };
export type ActSpec = {
  side: Side; a: string; label: string; kind?: "p" | "d" | ""; title: string; form?: Record<string, string | undefined>;
  before?: unknown; after?: unknown;          // after ichidagi «{k}» — maydon qiymati bilan almashtiriladi
  danger?: { t: string; c: string } | null; fields?: Fld[]; done?: string; ok?: string;   // ok — tasdiq tugmasi (yo'q bo'lsa label)
  many?: Record<string, string>[];            // v3: bir nechta odamga — har biriga alohida chaqiriladi (har biri jurnalga)
};

const fill = (v: unknown, f: Record<string, string>, labels: Record<string, string>): unknown =>
  typeof v === "string" ? v.replace(/\{([\w.]+)\}/g, (_, k: string) => labels[`${k}:${f[k]}`] ?? f[k] ?? "")
    : v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, f, labels)])) : v;

// Tasdiq tugmasi — fe'l: kartadagi ot-yorliqlar (tahrir oynasini ochadi) uchun aniq amal nomi
const OK: Record<string, string> = {
  Rol: "Rolni o'zgartirish", Nomi: "Nomini saqlash", Jamoasi: "Jamoani saqlash", Jamoalar: "Jamoalarni saqlash", Guruhlari: "Guruhlarni saqlash",
  "Jamoa sig'imi": "Sig'imni saqlash", "Ochiq mavzular": "Mavzularni saqlash", "Imtihon sanasi": "Sanani saqlash", "Karta rekvizitlari": "Rekvizitlarni saqlash",
  Tahrirlash: "Saqlash", Nusxa: "Nusxa olish", Xabar: "Yuborish", Qoralama: "Qoralamani saqlash", Arxivga: "Arxivga olish", Qabul: "Qabul qilish", Rad: "Rad etish", Ruxsat: "Ruxsat berish",
};
const okOf = (label: string) => { const l = label.replace(/^\d+\.\s*/, ""); return OK[l] ?? l; };

// tanlovda radio o'z yorlig'iga ega — tashqi <label> ichma-ich bo'lmasin
const Wrap = ({ pick, children }: { pick: boolean; children: React.ReactNode }) => (pick ? <div className="fld">{children}</div> : <label className="fld">{children}</label>);

export function Act({ s }: { s: ActSpec }) {
  const router = useRouter();
  const fields = s.fields ?? [];
  const init = Object.fromEntries(fields.map((x) => [x.k, x.value ?? x.options?.[0]?.[0] ?? ""]));
  const [dlg, setDlg] = useState(false);
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState<Record<string, string>>(init);
  const [st, setSt] = useState<string | null>(null);
  const labels = Object.fromEntries(fields.flatMap((x) => (x.options ?? []).map(([val, t]) => [`${x.k}:${val}`, t])));
  const ready = fields.every((x) => x.opt || x.type === "check" || (v[x.k] ?? "").trim().length > 0);
  // list — vergul bilan yozilgan qiymatlar massiv bo'lib ketadi; check — belgilansa "on" (A+ formasi kabi)
  const form: Record<string, string> = { ...(Object.fromEntries(Object.entries(s.form ?? {}).filter(([, x]) => x !== undefined)) as Record<string, string>), ...Object.fromEntries(fields.map((x) => [x.k, x.type === "list" ? JSON.stringify((v[x.k] ?? "").split(",").map((y) => y.trim()).filter(Boolean)) : v[x.k] ?? ""])) };
  const before = fill(s.before, v, labels), after = fill(s.after ?? form, v, labels);

  async function run() {
    setBusy(true);
    const r = (s.many ? await runMany(s.side, s.a, s.many.map((m) => ({ ...form, ...m })), { before, after, n: s.many.length }) : await runAmal(s.side, s.a, form, { before, after })) as { err?: string };
    setBusy(false); setDlg(false);
    if (r.err) setSt("Xato: " + xato(r.err));
    else { setSt("ok"); router.refresh(); }
  }
  if (st === "ok") return <span className="chip c-ok">{s.done ?? `${s.label}: bajarildi`}</span>;
  return (
    <>
      <button type="button" className={s.kind ?? ""} onClick={() => { setV(init); setDlg(true); }}>{s.label}</button>
      {st && <span className="chip c-bad" role="status">{st}</span>}
      {dlg && (
        <Confirm title={s.title} ok={s.ok ?? okOf(s.label)} danger={s.danger ?? null} params={{}} preview={{ before, after, n: s.many?.length }} busy={busy} ready={ready} onOk={run} onCancel={() => setDlg(false)}>
          {fields.map((x) => (
            <Wrap key={x.k} pick={x.type === "select"}>{x.type === "select" ? <span className="lbl">{x.label}</span> : x.label}{x.hint && <small>{x.hint}</small>}
              {x.type === "select" ? (
                <Pick name={`a-${x.k}`} label={x.label} value={v[x.k] ?? ""} options={x.options!} onChange={(val) => setV({ ...v, [x.k]: val })} />
              ) : x.type === "check" ? (
                <input type="checkbox" checked={v[x.k] === "on"} onChange={(e) => setV({ ...v, [x.k]: e.target.checked ? "on" : "" })} style={{ justifySelf: "start" }} />
              ) : x.type === "long" ? (
                <textarea rows={4} value={v[x.k]} onChange={(e) => setV({ ...v, [x.k]: e.target.value })} />
              ) : (
                <input type={x.type === "number" ? "number" : x.type === "date" ? "date" : x.type === "time" ? "time" : "text"} inputMode={x.type === "number" ? "numeric" : undefined} value={v[x.k]} onChange={(e) => setV({ ...v, [x.k]: e.target.value })} />
              )}
            </Wrap>
          ))}
        </Confirm>
      )}
    </>
  );
}

export const Acts = ({ list }: { list: ActSpec[] }) => <div className="acts">{list.map((s) => <Act key={s.side + s.a + s.label} s={s} />)}</div>;
