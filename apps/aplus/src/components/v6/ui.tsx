// v6g kichik qismlar: sprite ikonkalari, bo'lim illyustratsiyasi, liga qalqoni, mavzu ikonkasi.
import type { CSSProperties } from "react";

export type IconId =
  | "flame" | "flame-off" | "home" | "book" | "class" | "user" | "arrow" | "chev" | "check" | "close" | "x3" | "up" | "down" | "dots"
  | "lock" | "redo" | "spark" | "cal" | "star" | "trophy" | "pen" | "bell" | "gift" | "help" | "send" | "shieldok" | "pdf" | "tgp";
export type IllId = "il-bosh" | "il-tay" | "il-aplus" | "il-dars" | "il-prof" | "il-mega" | "il-flame";
export type TopicIcon = "ti-jin" | "ti-fuq" | "ti-meh" | "ti-kon" | "ti-mam";

export const I = ({ id, className = "ic", style }: { id: IconId; className?: string; style?: CSSProperties }) => (
  <svg className={className} style={style} aria-hidden><use href={`#v6-${id}`} /></svg>
);
export const Ill = ({ id, className = "ill" }: { id: IllId | TopicIcon; className?: string }) => (
  <svg className={className} viewBox={id.startsWith("ti-") ? "0 0 40 40" : id === "il-flame" ? "0 0 46 52" : "0 0 42 42"} aria-hidden><use href={`#v6-${id}`} /></svg>
);

/** Mavzu nomidan ikonka (TOKENS.md: Jinoyat, Fuqarolik, Mehnat, Konstitutsiyaviy, Ma'muriy) */
export function topicIcon(title: string): TopicIcon {
  const t = title.toLowerCase();
  if (/jinoyat|jazo|sud/.test(t)) return "ti-jin";
  if (/mehnat|ish /.test(t)) return "ti-meh";
  if (/konstitu|davlat|prezident|parlament|hokimiyat|saylov/.test(t)) return "ti-kon";
  if (/ma.muriy|ma’muriy|soliq|bojxona/.test(t)) return "ti-mam";
  return "ti-fuq";
}

// Liga darajalari (TOKENS.md): --s1 asos, --s2 hoshiya, --s3 ichki
export const TIERS = [
  { key: "bronza", name: "Bronza", s: ["#E3A06A", "#9C5A26", "#F4CDA9"] },
  { key: "kumush", name: "Kumush", s: ["#D4D2CE", "#9E998F", "#EEEEEC"] },
  { key: "oltin", name: "Oltin", s: ["#F5B400", "#D9921A", "#FFE7A3"] },
  { key: "aplus", name: "A+ ligasi", s: ["#706C62", "#373530", "#F5B400"] },
] as const;
export type TierKey = (typeof TIERS)[number]["key"];

export function Shield({ tier, className = "shield" }: { tier: TierKey; className?: string }) {
  const t = TIERS.find((x) => x.key === tier) ?? TIERS[0];
  return (
    <svg className={className} viewBox="0 0 46 52" aria-hidden style={{ "--s1": t.s[0], "--s2": t.s[1], "--s3": t.s[2] } as CSSProperties}>
      <use href="#v6-shield" />
    </svg>
  );
}

const AV = ["#E5394B", "#0E9460", "#E8590C", "#6D685E", "#6C675E", "#6F6A61", "#C2255C", "#605B53", "#8F3B0A", "#2B8A3E"];
export const avatarColor = (s: string) => AV[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % AV.length];
