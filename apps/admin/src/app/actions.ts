"use server";
// Mijoz komponentlari chaqiradigan server amallari. doyse()/aplus() ichida requireAdmin() va Access JWT uzatiladi.
import { aplus, aplusOff } from "@/lib/aplus.ts";
import { doyse, type J } from "@/lib/doyse.ts";
import { coerceForm } from "@/lib/coerce.ts";
import { amal, type Side } from "@/lib/sections.ts";

type P = Record<string, unknown>;
const msg = (e: unknown) => (e instanceof Error ? e.message : "xato");

export async function runAmal(side: Side, a: string, form: Record<string, string>, j?: J) {
  const x = amal(side, a);
  if (!x) return { err: "unknown" };
  const p = coerceForm(form);
  try {
    if (side === "doyse") return await doyse(a, p, j);
    const r = await aplus(a, p);
    // A+ yozuv amali — umumiy jurnalga (DOYSE gateway: kim, qachon, nima, oldin/keyin). A+ o'zi ham admin_log ga yozadi.
    if (x.w && !aplusOff()) await doyse("adm.jlog", { a, p, ok: r.err ? 0 : 1, err: r.err }, j).catch((e) => console.error("[jurnal]", e));
    return r;
  } catch (e) {
    return { err: msg(e) };
  }
}

// Chek rasmi (o'qish): DOYSE pay.photo — base64; A+ r.receipt — imzolangan havola
export async function chekRasm(side: Side, id: string, i = 0): Promise<{ src?: string; pdf?: boolean; err?: string }> {
  try {
    if (side === "doyse") {
      const r = await doyse("pay.photo", { id, i });
      return r.err ? { err: String(r.err) } : r.img ? { src: String(r.img) } : { err: "Rasm topilmadi" };
    }
    const r = await aplus("r.receipt", { id });
    return r.err ? { err: String(r.err) } : r.url ? { src: String(r.url), pdf: !!r.pdf } : { err: "Rasm topilmadi" };
  } catch (e) {
    return { err: msg(e) };
  }
}

// Tasdiq oynasi uchun: nima o'zgaradi — oldingi qiymat, qabul qiluvchilar soni, matn namunasi
export async function previewAmal(side: Side, a: string, form: Record<string, string>): Promise<J & { warn?: string }> {
  const x = amal(side, a);
  if (!x) return {};
  const p = coerceForm(form);
  const sample = typeof p.text === "string" ? p.text.slice(0, 400) : undefined;
  try {
    if (side === "doyse") {
      if (a === "bc.send" || a === "bc.test") return { n: Number((await doyse("bc.count", { aud: p.aud ?? "all", gr: p.gr })).n) || 0, sample };
      if (a.startsWith("plan.")) return { before: (await doyse("plan.get")).plan, after: p };
      if (a === "sub.grant" && p.pk) return { before: "Profil " + String(p.pk), after: `${p.days} kun ${Number(p.days) < 0 ? "ayiriladi" : "qo'shiladi"}` };
    } else {
      if (Array.isArray(p.ids)) return { n: p.ids.length, sample, after: p };
      if (a === "messageGroup" && p.group) return { n: (((await aplus("r.group", { id: p.group })).members as unknown[]) ?? []).length, sample };
      if (a === "sendBatch" && p.id) {
        const b = ((await aplus("r.broadcasts")).list as Record<string, unknown>[] | undefined)?.find((y) => String(y.id) === String(p.id));
        if (b) return { n: Number(b.target_count ?? b.total ?? NaN) || undefined, sample: String(b.text ?? b.body ?? "").slice(0, 400), before: { holat: b.status }, after: { holat: "yuboriladi" } };
      }
    }
  } catch (e) {
    return { warn: "Oldingi holatni o'qib bo'lmadi: " + msg(e) };
  }
  if (x.x === "xabar") return { warn: "Qabul qiluvchilar soni oldindan hisoblanmaydi — amal o'zi Telegram xabar yuboradi.", sample };
  return { after: p };
}
