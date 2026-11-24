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

/**
 * Sikl yoki o'z-o'ziga FK (masalan payments.group_request_id ↔ group_requests.payment_id): import tartibida
 * keyinroq keladigan jadvalga ishora qiluvchi ustunlar INSERT da NULL, keyin 85_fk_fixups.sql da UPDATE bilan tiklanadi.
 */
export function deferredCols(s: RtSchema, order = tableOrderRt(s)): Record<string, string[]> {
  const pos = new Map(order.map((t, i) => [t, i]));
  const out: Record<string, string[]> = {};
  for (const t of order) for (const f of s[t].fk) if (s[f[2]] && pos.get(f[2])! >= pos.get(t)!) (out[t] ??= []).push(...f[1]);
  return out;
}
