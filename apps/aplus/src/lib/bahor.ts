import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * 20.12 (Sultan, «FAQAT A+ BAHOR 2027» voronkasi, 2-bosqich): haftalik avto-oqim.
 * Guruh darajaga emas, QO'SHILGAN HAFTAGA qarab: ochiq oqim 7 kun yoki 15 kishi bo'lganda yopiladi va yangisi ochiladi.
 * 3 kishidan kam oqim (lekin bo'sh emas) oldingi oqimga qo'shiladi — «1 kishi bo'lsa ham davom etadi».
 * Sozlama: app_settings 'bahor' = { on, teacher_id, plan_id?, start?: 'YYYY-MM-DD' (yo'q bo'lsa reja kalendar bo'yicha — shift 0; 20.12 Sultan: hammasi 13.03.2027 imtihongacha), seats?: 15, days?: 7, min?: 3, options? }.
 * Yo'q yoki on=false bo'lsa — hech narsa qilinmaydi.
 */
export type BahorCfg = { on?: boolean; teacher_id?: string; plan_id?: number | null; start?: string | null; seats?: number; days?: number; min?: number; options?: unknown };
export type Oqim = { id: number; name: string; created_at: string; accepts_requests: boolean | number; members: number };
export type Reja = { close?: number; merge?: { from: number; to: number }; create: boolean };

const DAY_MS = 86400_000;
export const OQIM_PREFIX = "A+ BAHOR";

/** Sof qaror: hozirgi oqimlar ro'yxatidan nima qilish kerakligi (test uchun alohida) */
export function bahorReja(oqimlar: Oqim[], now: Date, cfg: BahorCfg): Reja {
  const seats = cfg.seats ?? 15, days = cfg.days ?? 7, min = cfg.min ?? 3;
  const sorted = [...oqimlar].sort((a, b) => a.id - b.id);
  const ochiq = sorted.filter((g) => Number(g.accepts_requests) === 1);
  const cur = ochiq.at(-1);
  if (!cur) return { create: true };
  const age = (now.getTime() - Date.parse(cur.created_at)) / DAY_MS;
  const toldi = cur.members >= seats;
  if (!toldi && age < days) return { create: false };
  if (cur.members === 0) return { create: false }; // bo'sh oqim ochiq turadi — birinchi kelgan uni boshlaydi
  const prev = sorted.filter((g) => g.id < cur.id).at(-1);
  if (!toldi && cur.members < min && prev) return { merge: { from: cur.id, to: prev.id }, create: true };
  return { close: cur.id, create: true };
}

const parse = (v: unknown): BahorCfg | null => {
  try { return (typeof v === "string" ? JSON.parse(v) : v) as BahorCfg | null; } catch { return null; }
};
const uzDay = (d: Date) => new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 10);

/** Soatlik chaqiriladi (cron tick, :13). Takroriy chaqiruv xavfsiz: qaror har safar holatdan hisoblanadi. */
export async function bahorTick(now = new Date()) {
  const db = createSupabaseAdmin();
  const { data: s } = await db.from("app_settings").select("value").eq("key", "bahor").maybeSingle<{ value: unknown }>();
  const cfg = parse(s?.value);
  if (!cfg?.on || !cfg.teacher_id) return null;

  const { data: gs } = await db.from("groups").select("id, name, created_at, accepts_requests, archived_at")
    .like("name", `${OQIM_PREFIX}%`).order("id").returns<{ id: number; name: string; created_at: string; accepts_requests: boolean | number; archived_at: string | null }[]>();
  const all = gs ?? [];
  const live = all.filter((g) => !g.archived_at);
  const ids = live.map((g) => g.id);
  const { data: ms } = ids.length ? await db.from("group_members").select("group_id, user_id").in("group_id", ids).returns<{ group_id: number; user_id: string }[]>() : { data: [] };
  const count = (id: number) => (ms ?? []).filter((m) => m.group_id === id).length;
  const oqimlar: Oqim[] = live.map((g) => ({ ...g, members: count(g.id) }));

  const reja = bahorReja(oqimlar, now, cfg);
  if (reja.merge) {
    const { from, to } = reja.merge;
    const prevUsers = new Set((ms ?? []).filter((m) => m.group_id === to).map((m) => m.user_id));
    for (const m of (ms ?? []).filter((x) => x.group_id === from)) {
      if (prevUsers.has(m.user_id)) await db.from("group_members").delete().eq("group_id", from).eq("user_id", m.user_id);
      else await db.from("group_members").update({ group_id: to }).eq("group_id", from).eq("user_id", m.user_id);
    }
    await db.from("groups").update({ accepts_requests: false, archived_at: now.toISOString() }).eq("id", from);
  }
  if (reja.close) await db.from("groups").update({ accepts_requests: false }).eq("id", reja.close);
  let created: number | null = null;
  if (reja.create) {
    const n = all.length + 1;
    const ins = await db.from("groups").insert({
      name: `${OQIM_PREFIX} · ${n}-oqim`, teacher_id: cfg.teacher_id, seats: cfg.seats ?? 15, options: cfg.options ?? null,
      grants_premium: false, accepts_requests: true, quiz_days: [],
    }).select("id").single<{ id: number }>();
    created = ins.data?.id ?? null;
    if (created && cfg.plan_id) {
      // oqim rejaning 1-kunidan boshlaydi: reja kuni = bugun − shift
      const shift = cfg.start ? Math.round((Date.parse(`${uzDay(now)}T00:00:00Z`) - Date.parse(`${cfg.start}T00:00:00Z`)) / DAY_MS) : 0;
      await db.from("group_courses").insert({ group_id: created, plan_id: cfg.plan_id, shift_days: shift });
    }
  }
  return { ...reja, created };
}
