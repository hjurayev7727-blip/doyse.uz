"use client";
// «Mening loyihalarim» + Profil ID (yagona tizim, 04.11 B varianti; namuna: EKOTIZIM/docs/miniapp-profil-namuna.html)
import { useState } from "react";
import { haptic } from "@/lib/haptic";
import { profileCode, type ProjectRow } from "@/lib/loyihalar";
import { TgLink } from "../aplus/news-client";

const BADGE: Record<ProjectRow["status"], [string, string]> = {
  here: ["Shu ilova", "bg-line/60 text-mute"],
  premium: ["Premium", "bg-amber-soft text-ink"],
  joined: ["Ochish", "bg-navy text-white"],
  open: ["Ochish", "bg-navy text-white"],
};

export function ProfileId({ no }: { no: number }) {
  const [ok, setOk] = useState(false);
  const code = profileCode(no);
  return (
    <button type="button" className="card mt-3 flex w-full items-center justify-between gap-3 py-3! text-left" onClick={() => {
      haptic.tap();
      void navigator.clipboard?.writeText(code).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); }).catch(() => {});
    }}>
      <span className="whitespace-nowrap text-sm text-mute">Profil ID</span>
      <span className="flex items-center gap-2 whitespace-nowrap">
        <code className="rounded-md bg-line/50 px-2 py-0.5 font-bold tracking-wider">{code}</code>
        <small className="text-mute">{ok ? "nusxalandi ✓" : "nusxalash"}</small>
      </span>
    </button>
  );
}

export function Loyihalar({ rows }: { rows: ProjectRow[] }) {
  return (
    <div className="card mt-3">
      <h5>Mening loyihalarim</h5>
      <div className="divide-y divide-line">
        {rows.map((r) => {
          const [label, cls] = BADGE[r.status];
          const body = (
            <>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-navy text-[.8125rem] font-extrabold text-gold">{r.icon}</span>
              <span className="min-w-0 flex-1 text-left"><b className="block text-[.9375rem]">{r.title}</b><small className="text-mute">{r.note}</small></span>
              <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{label}</span>
            </>
          );
          return r.url
            ? <TgLink key={r.app} url={r.url} className="flex w-full items-center gap-3 py-2.5">{body}</TgLink>
            : <div key={r.app} className="flex items-center gap-3 py-2.5">{body}</div>;
        })}
      </div>
    </div>
  );
}
