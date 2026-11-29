// v2 yagona odam kartasi: Doyse (adm.user) + A+ (r.bytg → r.user) + umumiy jurnaldagi shu odamga oid yozuvlar + amallar uchun guruh ro'yxatlari
import { aplus } from "./aplus.ts";
import { doyse } from "./doyse.ts";
import { safe } from "./home.ts";

type R = Record<string, unknown>;
export type DUser = { tg: number; name: string; rol: string | null; tarif: string; premium_until: string | null; created_at: string | null; last_seen: string | null; blocked?: boolean;
  groups: { id: string; name: string; pk?: string }[]; pks?: string[]; act14?: { d: string; n: number }[];
  payments: { id: string; amount_uzs: number; status: string; created_at: string | null; method?: string; days?: number; gr?: string }[] };
export type AUser = { id: string; tg: number | null; name: string; username: string | null; role: string; blocked: boolean; created_at: string | null; premium_until: string | null;
  groups: { id: number; name: string; paid_until: string | null }[] };
export type AProfile = { phone?: string | null; last_active_on?: string | null; blocked_reason?: string | null; region?: string | null };
export type APayment = { id: number | string; provider: string; amount_uzs: number; status: string; plan_code?: string | null; created_at: string; paid_at?: string | null };
export type JRow = { k: string; t: number; side: string; a: string; p?: unknown; j?: { before?: unknown; after?: unknown }; ok?: number; who?: { email?: string } };

export async function personData(tg: number) {
  const [d, b, dg, ag, jr] = await Promise.all([
    safe(() => doyse("adm.user", { tg })), safe(() => aplus("r.bytg", { tg })),
    safe(() => doyse("adm.groups")), safe(() => aplus("r.groups")), safe(() => doyse("adm.journal")),
  ]);
  const du = (d.user as DUser | null | undefined) ?? null, au = (b.user as AUser | null | undefined) ?? null;
  const ar = au ? await safe(() => aplus("r.user", { id: au.id })) : {};
  const keys = [String(tg), ...(du?.pks ?? []), ...(au ? [au.id] : [])];
  const journal = ((jr.list as JRow[] | undefined) ?? []).filter((x) => { const s = JSON.stringify(x.p ?? ""); return keys.some((k) => s.includes(k)); }).slice(0, 20);
  return {
    doyse: du, aplus: au, err: { doyse: d.err, aplus: b.err },
    profile: ((ar as R).profile as AProfile | undefined) ?? null, apay: (((ar as R).payments as APayment[] | undefined) ?? []),
    dGroups: ((dg.list as string[] | undefined) ?? []), aGroups: (((ag.list as { id: number; name: string }[] | undefined) ?? []).map((g) => ({ id: g.id, name: g.name }))),
    journal,
  };
}

// telefon — oxirgi 2 raqam (karta ekranda ochiq turadi; to'liq raqam eksport orqali, tasdiq va jurnal bilan)
export const maskPhone = (s?: string | null) => (s ? s.replace(/\d(?=\d{2})/g, "·") : null);
