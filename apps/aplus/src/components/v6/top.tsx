import { Bell, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { setScript } from "@/app/app/profil/actions";

/** Telefon: yuqori panel (v6g) — A'lobek ikonkasi + «Huquq» · lotin/kirill · yordam · bildirishnomalar */
export function MobileTop({ script, framed = false, action = setScript }: { script: "latin" | "cyrillic"; framed?: boolean; action?: (fd: FormData) => Promise<void> }) {
  return (
    <header className="v6-top lg:hidden" style={framed ? { borderTop: "4px solid var(--navy)" } : undefined}>
      <Link href="/app" aria-label="A+ Huquq — bosh sahifa" className="flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hd-ic" src="/brand/v6/icon.svg" alt="" width={34} height={34} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hd-w wm-l" src="/brand/v6/huquq.svg" alt="Huquq" width={89} height={21} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hd-w wm-d" src="/brand/v6/huquq-toq.svg" alt="" aria-hidden width={89} height={21} />
      </Link>
      <span className="sp" />
      <form action={action} data-no-translit className="scr2">
        <button name="script" value="latin" aria-pressed={script !== "cyrillic"}>Lot</button>
        <button name="script" value="cyrillic" aria-pressed={script === "cyrillic"}>Кир</button>
      </form>
      <Link href="/app/yordam" aria-label="Yordam" className="tb"><LifeBuoy strokeWidth={2.2} aria-hidden /></Link>
      <Link href="/app/xabarlar" aria-label="Bildirishnomalar" className="tb"><Bell strokeWidth={2.2} aria-hidden /></Link>
    </header>
  );
}
