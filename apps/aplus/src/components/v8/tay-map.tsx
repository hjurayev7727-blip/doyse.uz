"use client";
// Tayyorlov (v8): progress halqasi, «Bugun shu 3 mavzuni takrorlang», modullar bo'yicha xarita-yo'l. Tugun/karta → TopicSheet.
import { useState } from "react";
import { Alobek } from "@/components/v6/alobek";
import { TopicSheet, type SheetTopic } from "./topic-sheet";
import { Ico } from "@/components/ico";

export type MapTopic = { slug: string; title: string; total: number; answered: number; correct: number };
export type MapModule = { title: string; color: string; emoji: string; topics: MapTopic[] };

const pctOf = (t: MapTopic) => (t.total ? Math.min(100, Math.round((t.answered / t.total) * 100)) : 0);
const stars = (p: number) => (p >= 90 ? 3 : p >= 60 ? 2 : p > 0 ? 1 : 0);
const X = [0, 52, 104, 52];

export function TayMap({ modules, weak, limit, planText, today, target }: {
  modules: MapModule[]; weak: { slug: string | null; title: string; pct: number }[]; limit: number; planText: string; today: number; target: string;
}) {
  const [open, setOpen] = useState<SheetTopic | null>(null);
  const flat = modules.flatMap((m, mi) => m.topics.map((t) => ({ t, m, mi })));
  const num = (i: number) => String(i + 1).padStart(2, "0");
  const started = flat.filter((x) => x.t.answered > 0).length;
  const starSum = flat.reduce((a, x) => a + stars(pctOf(x.t)), 0);
  const curIdx = Math.max(0, flat.findIndex((x) => pctOf(x.t) < 60));
  const ring = flat.length ? started / flat.length : 0;
  const sheetOf = (i: number): SheetTopic => {
    const { t, m, mi } = flat[i];
    return { slug: t.slug, title: t.title, num: num(i), mod: `${mi + 1}-modul · ${m.title}`, total: t.total, pct: pctOf(t) || null };
  };
  let i = -1;
  return (
    <>
      <div className="cd ring">
        <svg viewBox="0 0 84 84" aria-hidden>
          <circle cx="42" cy="42" r="34" fill="none" stroke="var(--p-chip)" strokeWidth="10" />
          <circle cx="42" cy="42" r="34" fill="none" stroke="var(--p-brand)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(ring * 213.6).toFixed(1)} 214`} transform="rotate(-90 42 42)" />
          <text x="42" y="40" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--p-ink)">{started}/{flat.length}</text>
          <text x="42" y="55" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--p-mute)">hujjat</text>
        </svg>
        <div className="tx" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <b className="fd" style={{ fontSize: 19 }}>Tayyorlov</b>
          <span className="sm"><Ico e="⭐" /> {starSum} / {flat.length * 3} yulduz · bugun {today}/{target} savol</span>
          {flat[curIdx] && <button type="button" className="pbtn yl sm2" onClick={() => setOpen(sheetOf(curIdx))}><Ico e="▶" /> Keyingi: {num(curIdx)} {flat[curIdx].t.title}</button>}
        </div>
      </div>
      {weak.length > 0 && (
        <div className="cd">
          <b className="fd" style={{ fontSize: 16 }}>Bugun shu {weak.length} mavzuni takrorlang</b>
          <div className="weak" style={{ marginTop: 8 }}>
            {weak.map((w) => {
              const k = flat.findIndex((x) => x.t.title === w.title || x.t.slug === w.slug);
              return (
                <button key={w.title} type="button" onClick={() => k >= 0 && setOpen(sheetOf(k))} disabled={k < 0}>
                  <u>{w.pct}%</u><b>{w.title}</b>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="h2" id="mavzular">Mavzular <small>{flat.length} ta hujjat · yo‘l bo‘ylab</small></div>
      {!modules.length && <div className="cd sm">Mavzular hali yuklanmadi — sahifani birozdan keyin yangilang.</div>}
      {modules.map((m, mi) => (
        <div key={m.title}>
          <div className="mod" style={{ background: m.color }}><span aria-hidden><Ico e={m.emoji} /></span>{mi + 1}-modul · {m.title}</div>
          <div className="map">
            {m.topics.map((t) => {
              i += 1;
              const k = i, p = pctOf(t), s = stars(p), x = X[k % 4];
              return (
                <div key={t.slug}>
                  <div className="lnk" style={{ marginLeft: x + 27 }} />
                  <button type="button" className="node" style={{ paddingLeft: x }} onClick={() => setOpen(sheetOf(k))} aria-label={`${t.title} — ${p ? p + "%" : "boshlanmagan"}`}>
                    <span className={`ci${p ? "" : " zero"}`} style={{ background: m.color }}>{num(k)}</span>
                    {k === curIdx && <span className="here" style={{ left: x + 40 }}>hozir</span>}
                    <span className="lb"><b>{t.title}</b><span className="stars"><em>{"★".repeat(s)}</em>{"★".repeat(3 - s)}</span> <span className="sm">{p ? `${p}%` : "boshlanmagan"}</span></span>
                    {k === curIdx && <Alobek mood="wow" noBreathe className="mini-d" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {open && <TopicSheet t={open} limit={limit} planText={planText} onClose={() => setOpen(null)} />}
    </>
  );
}
