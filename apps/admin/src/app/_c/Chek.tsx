"use client";
// Chek rasmi: bosilganda yuklanadi (Doyse — Telegram fayli, A+ — 10 daqiqalik havola). Ro'yxatda og'ir rasm oldindan olinmaydi.
import { useRef, useState } from "react";
import type { Side } from "@/lib/sections.ts";
import { chekRasm } from "../actions.ts";

export function Chek({ side, id, n, who }: { side: Side; id: string; n: number; who: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const [img, setImg] = useState<{ src?: string; pdf?: boolean; err?: string } | null>(null);
  async function open(k: number) {
    setI(k); setImg(null); ref.current?.showModal(); window.LG?.scan(ref.current!);
    setImg(await chekRasm(side, id, k));
  }
  if (!n) return <span className="chek" title="Chek rasmi yo'q">—</span>;
  return (
    <>
      <button type="button" className="chek" onClick={() => open(0)} aria-label={`${who}: chek rasmini ochish`}>{n > 1 ? `${n} ta` : "chek"}</button>
      <dialog ref={ref} className="dlg lg-s lg-solid" onClick={(e) => e.target === ref.current && ref.current.close()}>
        <h3>Chek · {who}</h3>
        {!img ? <p className="sub">Yuklanmoqda…</p> : img.err ? <p className="err">{img.err}</p>
          : img.pdf ? <p><a href={img.src} target="_blank" rel="noreferrer">PDF chekni ochish</a></p>
          : <img className="chek-big" src={img.src} alt={`${who} cheki`} />}
        <div className="dlg-b">
          {n > 1 && Array.from({ length: n }, (_, k) => <button key={k} type="button" className={k === i ? "p" : ""} onClick={() => open(k)}>{k + 1}</button>)}
          <button type="button" onClick={() => ref.current?.close()}>Yopish</button>
        </div>
      </dialog>
    </>
  );
}
