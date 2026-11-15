// v3 «Odamlar» bo'limi tablari (Mini App'dagi kabi): Talabalar / Ustozlar / Guruhlar — /odam va /guruhlar sahifalarida bir xil
import Link from "next/link";

const T: [string, string, string][] = [["talabalar", "Talabalar", "/odam"], ["ustozlar", "Ustozlar", "/guruhlar?t=ustozlar"], ["guruhlar", "Guruhlar", "/guruhlar"]];
export const OdamTabs = ({ cur }: { cur: string }) => (
  <nav className="seg" aria-label="Odamlar bo'limi">{T.map(([k, t, h]) => <Link key={k} href={h} aria-current={k === cur ? "page" : undefined}>{t}</Link>)}</nav>
);
