// Ma'lumot qatlami: Doyse — Worker gateway (/api/admin/call), A+ — ichki yo'l (/api/admin/*). Ikkalasi ham admin va Access JWT ni o'zi tekshiradi.
// Faqat o'qish. Javoblar zod bilan tekshiriladi; bir tomon xato bersa — ikkinchisi baribir ko'rinadi.
import {
  AplusOverview, AplusUserHit, AplusUserStatus, DoyseOverview, DoyseUserHit, DoyseUserStatus, type Side, type UserQuery,
} from "@doyse/api";
import { z } from "zod";
import { aplus } from "./aplus.ts";
import { doyse } from "./doyse.ts";
import { requireAdmin } from "./session.ts";

async function side<T>(f: () => Promise<T>): Promise<Side<T>> {
  try {
    return { ok: true, data: await f() };
  } catch (e) {
    console.error("[admin]", e);
    return { ok: false, error: e instanceof Error ? e.message : "xato" };
  }
}

// ── Doyse: gateway (/api/admin/call) ──
async function dy<T extends z.ZodType>(a: string, p: Record<string, unknown>, pick: (r: Record<string, unknown>) => unknown, schema: T): Promise<z.infer<T>> {
  const r = await doyse(a, p);
  if (r.err) throw new Error(`Doyse ${a}: ${r.err}`);
  return schema.parse(pick(r));
}

// ── A+: ichki yo'l (apps/aplus /api/admin/*) ──
async function ap<T extends z.ZodType>(amal: string, p: Record<string, unknown>, pick: (r: Record<string, unknown>) => unknown, schema: T): Promise<z.infer<T>> {
  const r = await aplus(amal, p);
  if (r.err) throw new Error(`A+ ${amal}: ${r.err}`);
  return schema.parse(pick(r));
}

export async function overview() {
  await requireAdmin();
  const [d, a] = await Promise.all([
    side(() => dy("adm.overview", {}, (r) => r, DoyseOverview)),
    side(() => ap("r.overview", {}, (r) => r, AplusOverview)),
  ]);
  return { doyse: d, aplus: a };
}

export async function search(q: UserQuery) {
  await requireAdmin();
  const [d, a] = await Promise.all([
    side(() => dy("adm.users", "tg" in q ? { tg: q.tg } : { q: q.name }, (r) => r.list, z.array(DoyseUserHit))),
    side(() => ap("r.find", "tg" in q ? { tg: q.tg } : { q: q.name }, (r) => r.list, z.array(AplusUserHit))),
  ]);
  return { doyse: d, aplus: a };
}

export async function userByTg(tg: number) {
  await requireAdmin();
  const [d, a] = await Promise.all([
    side(() => dy("adm.user", { tg }, (r) => r.user, DoyseUserStatus.nullable())),
    side(() => ap("r.bytg", { tg }, (r) => r.user, AplusUserStatus.nullable())),
  ]);
  return { doyse: d, aplus: a };
}
