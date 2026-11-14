// Profil (v6g, dizayn/v6g/14): men — statistika, nishonlar to'plami (Boshdan ko'chdi), sozlamalar ro'yxati.
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { BadgeIcon } from "@/components/icons";
import { Count } from "@/components/v6/motion";
import { I, type IconId } from "@/components/v6/ui";
import { CrownBadge } from "@/components/v7/kristall";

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
};

const HEX = [["#FFE3E6", "#E5394B"], ["#FF8A3D", "#C2530A"], ["#00D7EA", "#0097A8"], ["#FFF4CC", "#D9921A"], ["#E3EBFF", "#1F5BFF"], ["#DDF7EA", "#0E9460"]];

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

/** hub — yagona tizim: Profil ID + «Mening loyihalarim» (statistikadan keyin) */
export function ProfilView({ d, hub, children }: { d: ProfilData; hub?: ReactNode; children?: ReactNode }) {
  const earned = d.badges.filter((b) => b.earned).length;
  return (
    <div className="A sec-prof" data-live>
      <div className="body enter">
        <div className="pf">
          <span className={`ava${d.premium ? " gold-ring" : ""}`}>{(d.name || "?").trim().charAt(0).toUpperCase()}</span>
          <h1>{d.name || "Profil"}{d.premium && <CrownBadge />}<small>{d.premium ? <><b>Premium a’zo</b> · {d.premiumText}</> : d.premiumText}</small></h1>
          <a href="#tahrir" className="edit" aria-label="Ma'lumotlarni tahrirlash"><I id="pen" style={{ width: 20, height: 20 }} /></a>
        </div>
        <div className="stats">
          <div className="st"><b><Count to={d.answered} /></b><span>jami javob</span></div>
          <div className="st"><b>{d.accuracy == null ? "—" : <><Count to={d.accuracy} />%</>}</b><span>aniqlik</span></div>
          <div className="st"><b style={{ color: "var(--fire)" }}><Count to={d.bestStreak} /> kun</b><span><I id="flame" className="" />eng uzun seriya</span></div>
          <div className="st gr"><b>{d.grade ?? "—"}</b><span>{d.gradeNote}</span></div>
        </div>
        {hub}
        <div className="pfl">
          <Link href="/app/natijalar/haftalik" className="pfl-i"><span>📊</span><b>Haftalik tahlil<small>Zaif mavzular va 7 kunlik reja</small></b><I id="chev" className="" /></Link>
          <Link href={d.premium ? "/app/premium/klub" : "/app/premium"} className="pfl-i gold"><span>👑</span><b>Premium klub<small>{d.premium ? "Ustoz maslahati va yopiq musobaqa" : "Faqat Premium a’zolar uchun"}</small></b><I id={d.premium ? "chev" : "lock"} className="" /></Link>
        </div>
        <div className="card" id="nishonlar">
          <h5>Nishonlar<small>{earned} / {d.badges.length}</small></h5>
          <div className="bgrid">
            {d.badges.map((b, i) => (
              <div key={b.code} className={b.earned ? "" : "lk"} title={b.description}>
                <Hex code={b.code} i={i} earned={b.earned} />
                {b.title}
                <span className="sr-only">{b.earned ? "olingan" : "hali olinmagan"}: {b.description}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card sets">
          {d.settings.map((s) => (
            <Link key={s.href + s.label} className="set" href={s.href}>
              <span className="si" style={{ background: s.bg, color: s.fg }}><I id={s.icon} className="" /></span>
              {s.label}
              <em>{s.value}<I id="chev" className="" /></em>
            </Link>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}
