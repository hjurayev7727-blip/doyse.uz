// Import tartibi: FK bo'yicha ota jadval oldin (sikl bo'lsa ham to'xtamaydi — import PRAGMA defer_foreign_keys bilan)
import type { RtSchema } from "../../src/lib/d1/types";

export function tableOrderRt(s: RtSchema): string[] {
  const done: string[] = [];
  const seen = new Set<string>();
  const visit = (n: string, path: Set<string>) => {
    if (seen.has(n) || path.has(n)) return;
    path.add(n);
    for (const f of s[n].fk) if (f[2] !== n && s[f[2]]) visit(f[2], path);
    seen.add(n);
    done.push(n);
  };
  for (const n of Object.keys(s).sort()) visit(n, new Set());
  return done;
}
