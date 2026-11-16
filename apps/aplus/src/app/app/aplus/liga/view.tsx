// Haftalik liga (v6g, dizayn/v6g/11): qalqon, darajalar zinasi, ko'tarilish/tushish zonalari, «Siz» qatori.
// Migratsiya 098 bo'lmasa — haftalik reyting (top 10) shu ko'rinishda, zonasiz.
import Link from "next/link";
import { Fragment } from "react";
import { Alobek } from "@/components/v6/alobek";
import { Count } from "@/components/v6/motion";
import { CrownBadge } from "@/components/v7/kristall";
import { I, Shield, TIERS, avatarColor } from "@/components/v6/ui";
import { TIER_KEYS, TIER_NAMES, toPromote, zoneOf, type League } from "@/lib/league";

export function LigaView({ l, reset }: { l: League; reset: string }) {
  const tier = l.kind === "fallback" ? 0 : l.tier;
  const rows = l.kind === "waiting" ? [] : l.rows;
  const zoned = l.kind === "league";
  const need = zoned ? toPromote(rows) : 0;
  const moved = l.kind !== "fallback" && l.last?.moved ? l.last.moved : 0;
  const n = rows.length;
  return (
    <div className="A sec-aplus" data-live>
      <div className="body">
        <div className="lhead">
          <Shield tier={TIER_KEYS[tier]} />
          <h1>{l.kind === "fallback" ? "Haftalik reyting" : ligaName(tier)}<small>Yangilanishgacha {reset}</small></h1>
        </div>
        {l.kind !== "fallback" && (
          <div className="tiers" aria-label="Liga darajalari">
            {TIERS.map((t, i) => (
              <Fragment key={t.key}>
                {i > 0 && <I id="chev" className="sep" />}
                <div className={`tr ${i === tier ? "cur" : ""}`} aria-current={i === tier ? "true" : undefined}><Shield tier={t.key} className="" />{t.name}</div>
              </Fragment>
            ))}
          </div>
        )}
        {moved !== 0 && (
          <p className={`notice ${moved > 0 ? "ok" : "err"}`} role="status">
            O‘tgan hafta: {moved > 0 ? `${ligaName(tier)}ga ko‘tarildingiz!` : `${ligaName(tier)}ga tushdingiz — bu hafta qaytaramiz.`}
          </p>
        )}
        {l.kind === "waiting" ? (
          <div className="empty">
            <div className="say"><b>Liga shu haftada ochiladi</b>Birinchi to‘g‘ri javobdan keyin sizni 10 kishilik guruhga qo‘shaman. Top 3 — keyingi ligaga!</div>
            <Alobek mood="wow" className="mas" />
            <Link href="/app/mashq" className="btn gold">Mashqni boshlash</Link>
          </div>
        ) : (
          <div className="rows">
            {rows.map((r, i) => {
              const z = zoned ? zoneOf(r.rank, n, tier) : "";
              const prevZ = i > 0 && zoned ? zoneOf(rows[i - 1].rank, n, tier) : null;
              return (
                <Fragment key={`${r.rank}-${r.name}`}>
                  {z === "u" && i === 0 && <div className="zone zu"><I id="up" className="" />Ko‘tarilish zonasi</div>}
                  {z === "d" && prevZ !== "d" && <div className="zone zd"><I id="down" className="" />Tushish zonasi</div>}
                  <div className={`row ${r.isMe ? "me" : z}${r.premium ? " prm" : ""}`}>
                    <em>{r.rank}</em>
                    <span className="av" style={r.isMe ? undefined : { background: avatarColor(r.name) }}>{r.name.charAt(0).toUpperCase()}</span>
                    <span>
                      {r.name}{r.premium && <CrownBadge />}
                      {r.isMe && need > 0 && <small>{ligaName(Math.min(3, tier + 1))}ga yana {need} ta javob</small>}
                    </span>
                    <b><Count to={r.score} /></b>
                  </div>
                </Fragment>
              );
            })}
            {!rows.length && <p className="px-1 text-sm font-bold text-mute">Hozircha bu haftada hech kim yo‘q.</p>}
          </div>
        )}
        <p className="mt-4 text-center text-[.75rem] font-bold text-hint">
          {zoned ? "Ball — shu haftadagi to‘g‘ri javoblar. Dushanba 00:00 da guruhlar yangilanadi." : "Liga tez orada ishga tushadi; hozircha haftalik reyting."}{" "}
          <Link href="/app/reyting" className="underline">Umumiy reyting</Link>
        </p>
      </div>
    </div>
  );
}

/** «Oltin liga», «A+ ligasi» — qo‘shimcha bilan ishlatish uchun */
const ligaName = (t: number) => (t >= 3 ? "A+ ligasi" : `${TIER_NAMES[t]} liga`);
