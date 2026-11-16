import Link from "next/link";

/** DOYSE belgisi — sariq papka (apps/web/site/favicon.svg dagi shakl, fonsiz). 15.11 (egasi): A+ yagona DOYSE brendi ostida. */
export function DoyseFolder({ size = 30, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="6 8 52 48" aria-hidden className={className}>
      <path d="M9 21a5 5 0 0 1 5-5h11l5 5h20a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z" fill="#F5B400" />
      <path d="M9 29h46" stroke="#D99A00" strokeWidth="3" />
    </svg>
  );
}

/** Eski nom saqlangan (chaqiruvchilar o'zgarmasin): endi DOYSE papkasi. */
export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return <DoyseFolder size={size} className={className} />;
}

/** Logotip: papka + «Doyse». `tone` — qaysi fonda turishi: light = to'q fon (oq yozuv), dark = oq fon (qora yozuv). */
export function Logo({ href = "/", tone = "light" }: { href?: string; tone?: "light" | "dark" }) {
  return (
    <Link href={href} className={`flex items-center gap-2 ${tone === "light" ? "text-white" : "text-ink"}`} aria-label="DOYSE — bosh sahifa">
      <DoyseFolder size={36} />
      <b className="text-[1.5625rem] leading-none font-extrabold tracking-tight">Doyse</b>
    </Link>
  );
}
