// Natija (v6g, dizayn/v6g/08): A'lobek, halqa + ball, mavzular bo'yicha, keyingi qadam; konfetti bir marta (≥ 70%).
import Link from "next/link";
import type { ReactNode } from "react";
import { Alobek } from "@/components/v6/alobek";
import { Count } from "@/components/v6/motion";
import { I, Ill, topicIcon } from "@/components/v6/ui";
import { startPractice, startReview, startSmart } from "../../../actions";

export type NatijaData = {
  firstName: string;
  title: string;
  pct: number;
  correct: number;
  total: number;
  duration: string | null;
  topics: { title: string; ok: number; n: number }[];
  /** «Yana N ta savol» uchun mavzu */
  topicSlug: string | null;
  mode: string;
};

const CONF = ["#FFC94D", "#00EAFC", "#FF5A6A", "#19C37D", "#1F5BFF", "#FFC94D", "#FF8FB1", "#00EAFC", "#19C37D", "#FF5A6A", "#FFC94D", "#1F5BFF"];

export function NatijaView({ d, children }: { d: NatijaData; children?: ReactNode }) {
  const wrong = d.total - d.correct;
  const head = d.pct >= 90 ? "A’lo natija" : d.pct >= 70 ? "Ajoyib natija" : d.pct >= 50 ? "Yomon emas" : "Hechqisi yo‘q";
  return (
    <div className="A sec-tay mx-auto max-w-2xl" data-live>
      {d.pct >= 70 && (
        <div className="confetti" aria-hidden>
          {CONF.map((c, i) => (
            <i key={i} style={{ left: `${6 + i * 8}%`, background: c, ["--d" as string]: `${2.5 + ((i * 7) % 10) / 10}s`, ["--dl" as string]: `${((i * 5) % 13) / 10}s`, ["--x" as string]: `${(i % 2 ? -1 : 1) * (15 + ((i * 11) % 30))}px` }} />
          ))}
        </div>
      )}
      <div className="res-top">
        <Alobek mood={d.pct >= 70 ? "joy" : d.pct >= 50 ? "wink" : "sad"} className="mas" />
        <h1>{head}{d.firstName ? `, ${d.firstName}` : ""}!<small>{d.title}</small></h1>
      </div>
      <div className="score">
        <div className="ring" style={{ ["--p" as string]: d.pct }}><b><Count to={d.pct} /></b></div>
        <div>
          <div className="big"><Count to={d.correct} /><span> / {d.total}</span></div>
          <p>to‘g‘ri javob{d.duration ? ` · ${d.duration}` : ""}</p>
        </div>
      </div>
      {d.topics.length > 0 && (
        <div className="card">
          <h5>Mavzular bo‘yicha<small>{d.total} savol</small></h5>
          <div className="topics">
            {d.topics.map((t) => {
              const p = Math.round((t.ok / Math.max(1, t.n)) * 100);
              return (
                <div key={t.title} className={`tp ${p >= 85 ? "g" : p >= 60 ? "y" : "r"}`}>
                  <Ill id={topicIcon(t.title)} className="ti" /><span>{t.title}</span><b>{t.ok}/{t.n}</b>
                  <div className="bar"><i style={{ width: `${p}%` }} /></div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {wrong > 0 && (
        <div className="card next">
          <span className="nx"><I id="redo" /></span>
          <h5>Keyingi qadam<small>{wrong} ta xato savol Tayyorlovdagi «Xatolar»ga qo‘shildi</small></h5>
        </div>
      )}
      <div className="foot">
        {wrong > 0 ? (
          <form action={startReview}><button className="btn gold">Xatolarni takrorlash <I id="arrow" /></button></form>
        ) : d.topicSlug ? (
          <form action={startPractice}><input type="hidden" name="slug" value={d.topicSlug} /><button className="btn gold">Yana {d.total} ta savol <I id="arrow" /></button></form>
        ) : (
          <form action={startSmart}><button className="btn gold">Aqlli mashq <I id="arrow" /></button></form>
        )}
        {d.mode === "daily" && <p className="text-center text-[13px] font-bold text-mute">Keyingi kunlik test ertaga ochiladi.</p>}
        <Link href="/app" className="btn blue">Bosh sahifaga</Link>
      </div>
      {children}
    </div>
  );
}

/** «6 daq 12 son» */
export function fmtDuration(startIso: string | null, endIso: string | null): string | null {
  if (!startIso || !endIso) return null;
  const s = Math.max(0, Math.round((Date.parse(endIso) - Date.parse(startIso)) / 1000));
  if (!Number.isFinite(s) || s > 6 * 3600) return null;
  return s >= 60 ? `${Math.floor(s / 60)} daq ${s % 60} son` : `${s} son`;
}
