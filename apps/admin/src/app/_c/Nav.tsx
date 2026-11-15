"use client";
// v2 chap menyu: to'q fon, «Har kuni» / «Boshqaruv» guruhlari; telefonda — tepada gorizontal lenta
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; t: string; g: string; n?: React.ReactNode; old?: boolean };

export function Nav({ items, who, dev, sinov }: { items: NavItem[]; who: string; dev: boolean; sinov?: boolean }) {
  const path = usePathname();
  const groups = [...new Set(items.map((x) => x.g))];
  return (
    <aside className="side">
      <Link href="/" className="brand">DOYSE <i>SHTAB</i>{sinov && <span className="dev">SINOV</span>}</Link>
      <nav className="nav" aria-label="Bo'limlar">
        {groups.map((g) => [
          <b key={g}>{g}</b>,
          ...items.filter((x) => x.g === g).map((x) => (
            <Link key={x.href} href={x.href} className={x.old ? "old" : undefined}
              aria-current={(x.href === "/" ? path === "/" : path === x.href || path.startsWith(x.href + "/")) ? "page" : undefined}>
              {x.t}{x.n}
            </Link>
          )),
        ])}
      </nav>
      <div className="who">{who}{dev && <> <span className="dev">DEV</span></>}<br />Egasi · faqat siz kirasiz</div>
    </aside>
  );
}
