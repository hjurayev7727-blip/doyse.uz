"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export function Nav({ items, who, dev, sinov }: { items: { href: string; t: string; n?: number }[]; who: string; dev: boolean; sinov?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <aside className={open ? "side open" : "side"}>
      <div className="side-h">
        <Link href="/" className="brand">DOYSE<i>shtab</i>{sinov && <span className="dev">SINOV</span>}</Link>
        <button type="button" className="menu" aria-expanded={open} aria-label="Menyu" onClick={() => setOpen(!open)}>☰</button>
      </div>
      <nav onClick={() => setOpen(false)}>
        {items.map((x) => (
          <Link key={x.href} href={x.href} aria-current={(x.href === "/" ? path === "/" : path.startsWith(x.href)) ? "page" : undefined}>
            {x.t}{x.n !== undefined && <small>{x.n}</small>}
          </Link>
        ))}
      </nav>
      <div className="who">{who}{dev && <span className="dev">DEV</span>}</div>
    </aside>
  );
}
