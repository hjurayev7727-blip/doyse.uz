"use client";
// Doyse bot matnlari: qidiruv, til, har kalitda tahrir / asl holiga qaytarish (tasdiq oynasi — hozir/keyin, jurnal)
import { useState } from "react";
import { runAmal } from "../actions.ts";
import { Confirm } from "./Confirm.tsx";
import { xato } from "@/lib/xato.ts";

type Row = { k: string } & Record<string, { def: string | null; cur: string | null }>;

export function BotTexts({ list, langs }: { list: Row[]; langs: string[] }) {
  const [rows, setRows] = useState(list);
  const [L, setL] = useState(langs[0] ?? "uz");
  const [q, setQ] = useState("");
  const [only, setOnly] = useState(false);
  const [ed, setEd] = useState<{ k: string; v: string } | null>(null);
  const [dlg, setDlg] = useState<{ k: string; v: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Record<string, string>>({});
  const shown = rows.filter((r) => (!only || r[L]?.cur) && (!q || `${r.k} ${r[L]?.cur ?? ""} ${r[L]?.def ?? ""}`.toLowerCase().includes(q.toLowerCase())));

  async function save() {
    if (!dlg) return;
    setBusy(true);
    const r = (await runAmal("doyse", "adm.bot.set", { lang: L, k: dlg.k, v: dlg.v })) as { err?: string; cur?: string | null };
    setBusy(false);
    if (r.err) setMsg({ ...msg, [dlg.k]: "Xato: " + xato(r.err) });
    else {
      setRows(rows.map((x) => (x.k === dlg.k ? { ...x, [L]: { def: x[L]!.def, cur: r.cur ?? null } } : x)));
      setMsg({ ...msg, [dlg.k]: dlg.v ? "Saqlandi ✓" : "Asl holiga qaytdi ✓" });
      setEd(null);
    }
    setDlg(null);
  }
  const cur = (r: Row) => r[L]?.cur ?? r[L]?.def ?? "";
  return (
    <>
      <div className="flt">
        <input type="search" placeholder="Kalit yoki matn bo'yicha qidirish…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Qidirish" />
        {langs.map((x) => <button key={x} type="button" className={x === L ? "pill on" : "pill"} aria-pressed={x === L} onClick={() => { setL(x); setEd(null); }}>{x}</button>)}
        <button type="button" className={only ? "pill on" : "pill"} aria-pressed={only} onClick={() => setOnly(!only)}>Faqat o&apos;zgartirilgan</button>
      </div>
      <p className="sub">{shown.length} ta matn. {"{n}"} kabi o&apos;rinbosarlar va &lt;b&gt; teglari o&apos;z joyida qolishi shart — aks holda saqlanmaydi.</p>
      <div className="card list">
        {shown.map((r) => (
          <div key={r.k} className="bt">
            <div className="bt-h"><code>{r.k}</code>{r[L]?.cur && <span className="xv x-yoz">o&apos;zgartirilgan</span>}{msg[r.k] && <span className={msg[r.k]!.startsWith("Xato") ? "no" : "ok"}>{msg[r.k]}</span>}</div>
            {ed?.k === r.k ? (
              <>
                <textarea rows={Math.min(10, cur(r).split("\n").length + 2)} value={ed.v} onChange={(e) => setEd({ k: r.k, v: e.target.value })} />
                <div className="ec-b">
                  <button type="button" className="sm" disabled={ed.v === cur(r)} onClick={() => setDlg(ed)}>Saqlash</button>
                  <button type="button" className="sm ghost" onClick={() => setEd(null)}>Bekor</button>
                </div>
              </>
            ) : (
              <div className="bt-t">
                <pre>{cur(r)}</pre>
                <div className="ec-b">
                  <button type="button" className="sm ghost" onClick={() => setEd({ k: r.k, v: cur(r) })}>Tahrirlash</button>
                  {r[L]?.cur && <button type="button" className="sm ghost" onClick={() => setDlg({ k: r.k, v: "" })}>Asl holiga qaytarish</button>}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      {dlg && (
        <Confirm title={`Bot matni «${dlg.k}» (${L}) saqlansinmi`} ok="Saqlash" danger={{ t: "Hammaga ketadigan matn", c: "x-yoz" }} params={{}} busy={busy} onOk={save} onCancel={() => setDlg(null)}
          preview={{ before: cur(rows.find((x) => x.k === dlg.k)!), after: dlg.v || `(asl matn)\n${rows.find((x) => x.k === dlg.k)![L]?.def ?? ""}` }} />
      )}
    </>
  );
}
