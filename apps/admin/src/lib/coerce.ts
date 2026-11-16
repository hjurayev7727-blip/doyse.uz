// Forma qiymatlari (hammasi satr) → amal parametrlari
type P = Record<string, unknown>;
const LIST = new Set(["ids", "users"]);   // har qatorda bitta qiymat → massiv (A+ form.getAll)
const COMMA = new Set(["teams", "groups"]);   // vergul bilan → massiv (nomda bo'sh joy bo'lishi mumkin)
const TEXT = new Set(["v", "text", "body", "message", "title", "note", "reason", "name", "caption", "sabab"]);   // matn — o'zgarishsiz (raqam yoki «{» bilan boshlansa ham)

// Forma qiymatlari: raqam → son, { yoki [ → JSON, ro'yxat maydoni → massiv, bo'sh → tashlanadi
export function coerceForm(p: Record<string, string>): P {
  const out: P = {};
  for (const [k, raw] of Object.entries(p)) {
    const v = raw.trim();
    if (!v) continue;
    if (TEXT.has(k)) out[k] = raw;
    else if (COMMA.has(k)) out[k] = v.split(",").map((x) => x.trim()).filter(Boolean);
    else if (LIST.has(k)) out[k] = v.split(/[\s,]+/).filter(Boolean);
    else if (/^-?\d+(\.\d+)?$/.test(v) && v.length < 16) out[k] = Number(v);
    else if (/^[[{]/.test(v)) { try { out[k] = JSON.parse(v); } catch { out[k] = v; } }
    else out[k] = v;
  }
  return nest(out);
}

// «o.0», «item.t» → { o: [..], item: { t } } (savol variantlari, yangilik obyekti); raqamli kalit — massiv
function nest(p: P): P {
  const out: P = {};
  for (const [k, v] of Object.entries(p)) {
    const m = /^(\w+)\.(\w+)$/.exec(k);
    if (!m) { out[k] = v; continue; }
    const [, a, b] = m as unknown as [string, string, string], idx = /^\d+$/.test(b);
    const box = (out[a] ??= idx ? [] : {}) as Record<string, unknown>;
    box[idx ? Number(b) : b] = typeof v === "number" && idx ? String(v) : v;   // variant matni — satr bo'lib qoladi
  }
  return out;
}
