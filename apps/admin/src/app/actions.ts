"use server";
// Mijoz komponentlari chaqiradigan server amallari. Har biri requireAdmin() ni doyse() ichida o'tadi.
import { doyse, type J } from "@/lib/doyse.ts";
import { amal } from "@/lib/sections.ts";

type P = Record<string, unknown>;

// Forma qiymatlari: raqam → son, { yoki [ bilan boshlansa → JSON, bo'sh → tashlanadi
export async function coerce(p: Record<string, string>): Promise<P> {
  const out: P = {};
  for (const [k, raw] of Object.entries(p)) {
    const v = raw.trim();
    if (!v) continue;
    if (/^-?\d+(\.\d+)?$/.test(v) && v.length < 16) out[k] = Number(v);
    else if (/^[[{]/.test(v)) { try { out[k] = JSON.parse(v); } catch { out[k] = v; } }
    else out[k] = v;
  }
  return out;
}

export async function runDoyse(a: string, form: Record<string, string>, j?: J) {
  const x = amal(a);
  if (!x) return { err: "unknown" };
  try {
    return await doyse(a, await coerce(form), j);
  } catch (e) {
    return { err: e instanceof Error ? e.message : "xato" };
  }
}

// Tasdiq oynasi uchun: nima o'zgaradi — oldingi qiymat, qabul qiluvchilar soni, matn namunasi
export async function previewDoyse(a: string, form: Record<string, string>): Promise<J & { warn?: string }> {
  const x = amal(a);
  if (!x) return {};
  const p = await coerce(form);
  try {
    if (a === "bc.send" || a === "bc.test") {
      const r = await doyse("bc.count", { aud: p.aud ?? "all", gr: p.gr });
      return { n: Number(r.n) || 0, sample: String(p.text ?? "").slice(0, 400) };
    }
    if (a.startsWith("plan.")) return { before: (await doyse("plan.get")).plan, after: p };
    if (a === "sub.grant" && p.pk) return { before: "Profil " + String(p.pk), after: `${p.days} kun ${Number(p.days) < 0 ? "ayiriladi" : "qo'shiladi"}` };
  } catch (e) {
    return { warn: "Oldingi holatni o'qib bo'lmadi: " + (e instanceof Error ? e.message : "") };
  }
  if (x.x === "xabar") return { warn: "Qabul qiluvchilar soni oldindan hisoblanmaydi — amal o'zi Telegram xabar yuboradi.", sample: typeof p.text === "string" ? p.text.slice(0, 400) : undefined };
  return { after: p };
}
