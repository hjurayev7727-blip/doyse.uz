import { Bell, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { setScript } from "@/app/app/profil/actions";
import { DoyseFolder } from "@/components/logo";

/** Telefon: yuqori panel (v6g) — A'lobek ikonkasi + «Huquq» · lotin/kirill · yordam · bildirishnomalar */
export function MobileTop({ script, framed = false, action = setScript, coins }: { script: "latin" | "cyrillic"; framed?: boolean; action?: (fd: FormData) => Promise<void>; coins?: number | null }) {
  return (
    <header className="v6-top lg-s lg:hidden" style={framed ? { borderTop: "4px solid var(--navy)" } : undefined}>
      <Link href="/app" aria-label="Doyse — bosh sahifa" className="flex items-center gap-2">
        <DoyseFolder size={32} />
        <b className="hd-n">Doyse</b>
      </Link>
      <span className="sp" />
      {coins != null && <Link href="/app/dokon" className="v8-coin" aria-label={`${coins} tanga — do‘kon`}>🪙 {coins}</Link>}
      <form action={action} data-no-translit className="scr2">
        <button name="script" value="latin" aria-pressed={script !== "cyrillic"}>Lot</button>
        <button name="script" value="cyrillic" aria-pressed={script === "cyrillic"}>Кир</button>
      </form>
      <Link href="/app/yordam" aria-label="Yordam" className="tb"><LifeBuoy strokeWidth={2.2} aria-hidden /></Link>
      <Link href="/app/xabarlar" aria-label="Bildirishnomalar" className="tb"><Bell strokeWidth={2.2} aria-hidden /></Link>
    </header>
  );
}
