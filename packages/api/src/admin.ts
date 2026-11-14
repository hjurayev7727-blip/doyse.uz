import { z } from "zod";
import { Rol, Tarif, TelegramId } from "./core.ts";

// admin.doyse.uz (apps/admin) ishlatadigan umumiy shakllar. 1-bosqich: faqat o'qish.
// DOYSE tomoni — Worker gateway POST /api/admin/call (apps/api/src/admingw.mjs: adm.overview, adm.users, adm.user);
// A+ tomoni — Supabase (admin_stats() RPC va profiles/subscriptions/payments/group_members jadvallari).

const Num = z.number().int().nonnegative();
const Ts = z.string().nullable(); // ISO sana yoki null

// Qidiruv matni: faqat raqam → Telegram ID, aks holda ism (kamida 2 belgi). "@username" ham ism sifatida.
export const UserQuery = z
  .string()
  .trim()
  .min(2)
  .max(64)
  .transform((s) => (/^\d+$/.test(s) ? ({ tg: Number(s) } as const) : ({ name: s.replace(/^@/, "") } as const)))
  .pipe(z.union([z.object({ tg: TelegramId }), z.object({ name: z.string().min(2) })]));
export type UserQuery = z.infer<typeof UserQuery>;

// ── DOYSE (Worker, D1) ──
export const DoyseOverview = z.looseObject({
  users_total: Num,
  users_new_today: Num,
  premium_active: Num,
  payments_month_uzs: Num,
  payments_month_n: Num,
  groups_active: Num,
});
export type DoyseOverview = z.infer<typeof DoyseOverview>;

export const DoyseUserHit = z.looseObject({ tg: TelegramId, name: z.string(), username: z.string().nullable() });
export type DoyseUserHit = z.infer<typeof DoyseUserHit>;

export const DoyseUserStatus = DoyseUserHit.extend({
  rol: Rol.nullable(),
  tarif: Tarif,
  premium_until: Ts,
  created_at: Ts,
  last_seen: Ts,
  groups: z.array(z.looseObject({ id: z.union([z.number(), z.string()]), name: z.string(), paid_until: Ts })),
  payments: z.array(z.looseObject({ id: z.union([z.number(), z.string()]), amount_uzs: Num, status: z.string(), created_at: Ts })),
});
export type DoyseUserStatus = z.infer<typeof DoyseUserStatus>;

// ── A+ (Supabase) ──
// admin_stats() javobidan admin bosh sahifasi ishlatadigan maydonlar (qolganlari ham keladi — looseObject).
export const AplusStats = z.looseObject({
  users_total: Num,
  new_today: Num,
  premium_active: Num,
  rev_month: z.coerce.number().nonnegative(),
  rev_month_n: Num,
  active_today: Num,
});
export type AplusStats = z.infer<typeof AplusStats>;

export const AplusOverview = AplusStats.extend({ groups_active: Num });
export type AplusOverview = z.infer<typeof AplusOverview>;

export const AplusUserHit = z.looseObject({
  id: z.uuid(),
  tg: TelegramId.nullable(),
  name: z.string(),
  username: z.string().nullable(),
});
export type AplusUserHit = z.infer<typeof AplusUserHit>;

export const AplusUserStatus = AplusUserHit.extend({
  role: z.enum(["student", "teacher", "author", "reviewer", "admin"]),
  blocked: z.boolean(),
  created_at: Ts,
  premium_until: Ts, // faol obuna tugash sanasi; null — Premium yo'q
  groups: z.array(z.looseObject({ id: z.number(), name: z.string(), paid_until: Ts })),
  payments: z.array(z.looseObject({ id: z.string(), amount_uzs: Num, status: z.enum(["pending", "paid", "rejected", "refunded"]), provider: z.string(), created_at: Ts })),
});
export type AplusUserStatus = z.infer<typeof AplusUserStatus>;

// Ikki tomon natijasi: biri ishlamasa ikkinchisi baribir ko'rinadi.
export const Side = <T extends z.ZodType>(data: T) =>
  z.discriminatedUnion("ok", [z.object({ ok: z.literal(true), data }), z.object({ ok: z.literal(false), error: z.string() })]);
export type Side<T> = { ok: true; data: T } | { ok: false; error: string };
