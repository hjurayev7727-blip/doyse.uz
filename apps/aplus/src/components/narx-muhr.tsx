// «Sud muhri va hujjat» narx kartalari (NARX-SPEC 5–7): bir xil tuzilishdagi hujjat varaqlari, chizilgan odatiy narx, «BUGUNGI NARX» muhri.
// Narxlar Doyse dan (cached.ts doyseNarx); sotib olish Doyse to'lov oqimida (DoyseOlish).
import { chegirma, som, type DoyseNarx } from "@/lib/bugungi-narx";
import Link from "next/link";
import { DoyseOlish, NarxTaymer } from "./narx-taymer";

type Karta = { k: string; nom: string; narx: number; odatiy: number; davr: string; kim: string; tavsiya?: boolean };

function Muhr({ id }: { id: string }) {
  return (
    <svg className="nm-muhr" aria-hidden viewBox="0 0 120 120">
      <defs><path id={id} d="M60 60m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0" /></defs>
      <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="2" />
      <text fontSize="12.5" fontWeight="800" letterSpacing="2.2" fill="currentColor"><textPath href={`#${id}`}>BUGUNGI NARX · BUGUNGI NARX ·</textPath></text>
      <path d="M44 61l11 10 21-23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function NarxMuhr({ narx, bepul }: { narx: DoyseNarx; bepul?: { kim: string; href: string } | null }) {
  const kartalar: Karta[] = [
    ...(bepul ? [{ k: "free", nom: "Bepul", narx: 0, odatiy: 0, davr: "doimiy", kim: bepul.kim }] : []),
    { k: "m", nom: "Premium", narx: narx.m, odatiy: narx.mw, davr: "oyiga", kim: "Bir oy sinab ko‘rish yoki bitta sessiyaga tayyorlanish uchun" },
    { k: "vip", nom: "VIP", narx: narx.v, odatiy: narx.vw, davr: "30 kun", kim: "Eng ko‘p mashq qiluvchilar uchun — mavzudagi hamma savol bir urinishda", tavsiya: true },
  ];
  return (
    <div className="nm">
      <NarxTaymer />
      <div className={`nm-grid${bepul ? " uch" : ""}`}>
        {kartalar.map((c) => {
          const off = chegirma(c.narx, c.odatiy);
          return (
            <article key={c.k} className={`nm-varaq${c.tavsiya ? " tavsiya" : ""}`} aria-label={`${c.nom} tarifi`}>
              {c.tavsiya && <span className="nm-lenta2">Tavsiya etamiz</span>}
              <h3>{c.nom}</h3>
              <p className="nm-eski">
                {off ? <><s>{som(c.odatiy)} so‘m</s><small>odatiy narx</small></> : <span aria-hidden>&nbsp;</span>}
              </p>
              <p className="nm-narx"><b>{c.narx ? som(c.narx) : "0"}</b> so‘m<small> · {c.davr}</small></p>
              <p className="nm-foiz">{off ? <span>−{off}%</span> : <span aria-hidden>&nbsp;</span>}</p>
              <p className="nm-kim">{c.kim}</p>
              {c.narx > 0 ? (
                <DoyseOlish className={`nm-btn${c.tavsiya ? " yl" : ""}`}>{c.nom} olish</DoyseOlish>
              ) : (
                <Link href={bepul?.href ?? "/kirish"} className="nm-btn">Bepul boshlash</Link>
              )}
              {off > 0 && <Muhr id={`nm-a-${c.k}`} />}
            </article>
          );
        })}
      </div>
      <p className="nm-izoh">Odatiy narx — kurs va material qiymati asosida belgilangan. Bugungi narx Toshkent vaqti bilan 23:59 gacha amal qiladi.</p>
    </div>
  );
}
