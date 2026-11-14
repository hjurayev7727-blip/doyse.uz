// Forma qiymatlari (hammasi satr) → amal parametrlari
type P = Record<string, unknown>;
const LIST = new Set(["ids", "users"]);   // har qatorda bitta qiymat → massiv (A+ form.getAll)
const TEXT = new Set(["v", "text", "body", "message", "title", "note", "reason", "name", "caption"]);   // matn — o'zgarishsiz (raqam yoki «{» bilan boshlansa ham)

// Forma qiymatlari: raqam → son, { yoki [ → JSON, ro'yxat maydoni → massiv, bo'sh → tashlanadi
export function coerceForm(p: Record<string, string>): P {
  const out: P = {};
  for (const [k, raw] of Object.entries(p)) {
    const v = raw.trim();
    if (!v) continue;
    if (TEXT.has(k)) out[k] = raw;
    else if (LIST.has(k)) out[k] = v.split(/[\s,]+/).filter(Boolean);
    else if (/^-?\d+(\.\d+)?$/.test(v) && v.length < 16) out[k] = Number(v);
    else if (/^[[{]/.test(v)) { try { out[k] = JSON.parse(v); } catch { out[k] = v; } }
    else out[k] = v;
  }
  return out;
}
