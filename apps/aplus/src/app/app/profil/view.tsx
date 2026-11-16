// Profil (v6g, dizayn/v6g/14): men — statistika, nishonlar to'plami (Boshdan ko'chdi), sozlamalar ro'yxati.
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { BadgeIcon } from "@/components/icons";
import { I, type IconId } from "@/components/v6/ui";
import { IdCard, StylePicker } from "@/components/v8/client";

export type Badge = { code: string; title: string; description: string; earned: boolean };
export type ProfilData = {
  name: string;
  premium: boolean;
  premiumText: string;
  answered: number;
  accuracy: number | null;
  bestStreak: number;
  grade: string | null;
  gradeNote: string;
  badges: Badge[];
  settings: { href: string; icon: IconId; bg: string; fg: string; label: string; value?: string }[];
  /** v8: so'nggi 84 kun savol soni (eskidan yangiga), liga darajasi (0 Bronza … 3 A+), Profil ID matni */
  heat?: number[];
  tier?: number;
  idText?: string | null;
  /** v8 2-bosqich: DOYSE do'konidan oltin ramka */
  frame?: boolean;
};

const HEX = [["#FFE3E6", "#E5394B"], ["#FF8A3D", "#C2530A"], ["#00D7EA", "#8E887D"], ["#FFF4CC", "#D9921A"], ["#ECEBE9", "#706C62"], ["#DDF7EA", "#0E9460"]];

/** Olti burchakli nishon (v6g «hex»); olinmagani — kulrang qulf */
export function Hex({ code, i, earned, size = 44 }: { code: string; i: number; earned: boolean; size?: number }) {
  const [h1, h2] = earned ? HEX[i % HEX.length] : ["var(--line)", "var(--line-2)"];
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size * 1.07 }}>
      <svg viewBox="0 0 58 62" aria-hidden style={{ "--h1": h1, "--h2": h2, width: "100%", height: "100%", position: "absolute", inset: 0 } as CSSProperties}><use href="#v6-hex" /></svg>
      {earned ? <BadgeIcon code={code} size={Math.round(size * 0.42)} className="relative text-ink" /> : <I id="lock" className="relative" style={{ width: size * 0.4, height: size * 0.4, color: "var(--hint)" }} />}
    </span>
  );
}

/** v8 Profil (16.11 prototip): talaba guvohnomasi, faollik (12 hafta), daraja o'lchagichi, liga zinapoyasi, nishonlar javoni,
 *  do'stlar va tanga do'koni (tez kunda), sozlamalar plitkalari va uslub. hub — Profil ID + «Mening loyihalarim». */
export function ProfilView({ d, hub, social, children }: { d: ProfilData; hub?: ReactNode; social?: ReactNode; children?: ReactNode }) {
  const earned = d.badges.filter((b) => b.earned).length;
  const tier = d.tier ?? 0;
  const heat = d.heat ?? [];
  const lvl = (q: number) => (q <= 0 ? "" : q < 10 ? "h1" : q < 20 ? "h2" : q < 40 ? "h3" : "h4");
  return (
    <div className="mx-auto max-w-lg">
      <div className="P" data-lg="off" data-live>
        <IdCard premium={d.premium}
          front={<>
            <span className="k">DOYSE · A+ talaba guvohnomasi</span>
            <span className="row">
              <span className={`av${d.premium || d.frame ? " gf" : ""}`}>{(d.name || "?").trim().charAt(0).toUpperCase()}</span>
              <span className="tx"><b style={{ fontFamily: "var(--p-fd)", fontSize: 20 }}>{d.name || "Profil"}</b>
                <span className="sm" style={{ color: "#5A4A20" }}>{LIGA[tier]?.[0]} {LIGA[tier]?.[1]} liga · {d.premium ? `⭐ Premium · ${d.premiumText}` : "Bepul tarif"}</span>
                {d.idText && <span className="sm" style={{ color: "#1B1A17", fontFamily: "ui-monospace,Menlo,monospace" }}>ID: {d.idText}</span>}</span>
            </span>
            <span className="sm" style={{ color: "#5A4A20", marginTop: "auto" }}>↻ bosing — orqasi</span>
          </>}
          back={<>
            <span className="k" style={{ color: "var(--p-gold2)" }}>Ma’lumotlar</span>
            <dl>
              <dt>Jami javob</dt><dd>{d.answered}</dd>
              <dt>Aniqlik</dt><dd>{d.accuracy == null ? "—" : `${d.accuracy}%`}</dd>
              <dt>Eng uzun seriya</dt><dd>{d.bestStreak} kun</dd>
              <dt>Nishonlar</dt><dd>{earned} / {d.badges.length}</dd>
              <dt>Daraja</dt><dd>{d.grade ?? "—"}</dd>
            </dl>
            <span style={{ opacity: 0.6 }}>↻ old tomoni</span>
          </>} />
        {!d.premium && <Link className="pbtn yl" href="/app/premium">👑 Premium — DOYSE obunasi</Link>}
        <div className="cd">
          <div className="row" style={{ justifyContent: "space-between" }}><b style={{ fontFamily: "var(--p-fd)", fontSize: 16 }}>Faollik</b><span className="sm">so‘nggi 12 hafta</span></div>
          <div className="heat" style={{ marginTop: 8 }} aria-label="So‘nggi 12 haftadagi faollik">{Array.from({ length: 84 }, (_, i) => <i key={i} className={lvl(heat[i] ?? 0)} />)}</div>
          <div className="st4" style={{ marginTop: 10 }}>
            <div><b>{d.answered}</b><span>javob</span></div>
            <div><b>{d.accuracy == null ? "—" : `${d.accuracy}%`}</b><span>aniqlik</span></div>
            <div><b>{d.bestStreak}🔥</b><span>seriya</span></div>
            <div><b>{earned}</b><span>nishon</span></div>
          </div>
        </div>
        <div className="h2">Sertifikat darajasi <small>taxminiy</small></div>
        <div className="cd gauge"><Gauge g={d.grade} /><span className="sm">{d.gradeNote}</span></div>
        <div className="h2">Liga zinapoyasi</div>
        <Link className="cd ladder" href="/app/aplus/liga">
          {LIGA.map(([e, l], i) => <div key={l} className={i === tier ? "me" : ""}><i style={{ height: 34 + i * 14 }}>{e}</i>{i === tier ? `Siz · ${l}` : l}</div>)}
        </Link>
        {hub && <div className="A">{hub}</div>}
        <div className="h2" id="nishonlar">Nishonlar <small>{earned} / {d.badges.length}</small></div>
        {!d.badges.length ? <div className="cd sm">Nishonlar hali yuklanmadi — sahifani birozdan keyin yangilang.</div> : <div className="cd shelf">
          {d.badges.map((b, i) => (
            <div key={b.code} className={b.earned ? "" : "off"} title={b.description}>
              <Hex code={b.code} i={i} earned={b.earned} />
              {b.title}
              <span className="sr-only">{b.earned ? "olingan" : "hali olinmagan"}: {b.description}</span>
            </div>
          ))}
        </div>}
        {social ?? (
          <div className="two">
            <div className="cd mini is-soon"><span className="ic n" aria-hidden>🤝</span><b>Do‘stlar va Duel</b><span className="soon">tez kunda</span></div>
            <div className="cd mini is-soon"><span className="ic y" aria-hidden>🪙</span><b>Tanga do‘koni</b><span className="soon">tez kunda</span></div>
          </div>
        )}
        <div className="h2">Sozlamalar</div>
        <div className="tiles">
          {d.settings.map((s) => (
            <Link key={s.href + s.label} href={s.href} style={{ background: s.bg }}><span aria-hidden>{TILE_EMOJI[s.icon] ?? "⚙️"}</span>{s.label}{s.value ? `: ${s.value}` : ""}</Link>
          ))}
          <Link href="/app/natijalar/haftalik" style={{ background: "#DCEEFD" }}><span aria-hidden>📊</span>Haftalik tahlil</Link>
        </div>
        <details className="cd v8-uslub">
          <summary className="row"><span className="ic y" aria-hidden>🎨</span><span className="tx"><b>Uslub</b><span className="sm">o‘yinsimon · sokin premium · avvalgiga yaqin</span></span><span aria-hidden>›</span></summary>
          <div className="v8-uslub-in"><StylePicker /></div>
        </details>
      </div>
      <div className="A sec-prof"><div className="body">{children}</div></div>
    </div>
  );
}

const LIGA: [string, string][] = [["🥉", "Bronza"], ["🥈", "Kumush"], ["🥇", "Oltin"], ["💎", "A+"]];
const TILE_EMOJI: Partial<Record<IconId, string>> = { redo: "🗂", trophy: "🏆", star: "⭐", send: "✈️", help: "🛟" };
const GR = ["C", "C+", "B", "B+", "A", "A+"];
const GCOL = ["#F0483C", "#FF8A1F", "#F5B400", "#9BCB2B", "#2FB866", "#B9770E"];

/** Daraja o'lchagichi (C … A+) */
export function Gauge({ g }: { g: string | null }) {
  const k = g ? GR.indexOf(g) : -1;
  const ang = k >= 0 ? -90 + (k + 0.5) * 30 : -90;
  const p = (a: number, r = 88) => `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
  return (
    <>
      <svg viewBox="0 0 200 112" role="img" aria-label={`Taxminiy daraja: ${g ?? "yo‘q"}`} style={{ color: "var(--p-mute)" }}>
        {GR.map((x, i) => {
          const a0 = ((-180 + i * 30) * Math.PI) / 180, a1 = ((-180 + (i + 1) * 30 - 2) * Math.PI) / 180, am = ((-180 + i * 30 + 14) * Math.PI) / 180;
          return (
            <g key={x}>
              <path d={`M${p(a0)} A88 88 0 0 1 ${p(a1)}`} stroke={GCOL[i]} strokeWidth="16" fill="none" opacity={k >= 0 && i > k ? 0.35 : 1} />
              <text x={(100 + 64 * Math.cos(am)).toFixed(1)} y={(100 + 64 * Math.sin(am) + 4).toFixed(1)} textAnchor="middle" fontSize="12" fontWeight="800" fill="currentColor">{x}</text>
            </g>
          );
        })}
        <g style={{ transform: `rotate(${ang}deg)`, transformOrigin: "100px 100px" }}><path d="M97 100 100 28 103 100z" fill="var(--p-ink)" /></g>
        <circle cx="100" cy="100" r="8" fill="var(--p-ink)" />
      </svg>
      <b>{g ?? "—"}</b>
    </>
  );
}
