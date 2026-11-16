"use client";
// v3 menyu (Mini App uslubi): shisha panel, rangli ikonlar; telefonda — pastki tab-bar (Bugun, Pul, Odamlar, Kontent, Yana)
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ic } from "./Ic.tsx";

export type NavItem = { href: string; t: string; g: string; n?: React.ReactNode; old?: boolean; ic?: string; c?: "" | "k" | "r" | "w"; pri?: boolean; also?: string[] };

export function Nav({ items, who, dev, sinov }: { items: NavItem[]; who: string; dev: boolean; sinov?: boolean }) {
  const path = usePathname();
  const groups = [...new Set(items.map((x) => x.g))];
  return (
    <aside className="side lg-s">
      <Link href="/" className="brand">DOYSE <i>SHTAB</i>{sinov && <span className="dev">SINOV</span>}</Link>
      <nav className="nav" aria-label="Bo'limlar">
        {groups.map((g) => [
          <b key={g}>{g}</b>,
          ...items.filter((x) => x.g === g).map((x) => (
            <Link key={x.href} href={x.href} className={x.old ? "old" : x.pri ? "pri" : undefined}
              aria-current={(x.href === "/" ? path === "/" : [x.href, ...(x.also ?? [])].some((h) => path === h || path.startsWith(h + "/"))) ? "page" : undefined}>
              {x.ic && <Ic n={x.ic} c={x.c} />}{x.t}{x.n}
            </Link>
          )),
        ])}
      </nav>
      <div className="who">{who}{dev && <> <span className="dev">DEV</span></>}<br />Egasi · faqat siz kirasiz</div>
    </aside>
  );
}
