// Manba qavsini savol boshidan oxiriga ko'chirish: "(…-moddasi) Savol?" → "Savol? (…-moddasi)"
export function moveCitation(stem: string): string {
  const s = stem.trimStart();
  if (!s.startsWith("(")) return stem;
  let depth = 0, end = -1;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")") { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) return stem;
  const cite = s.slice(0, end + 1);
  if (!/modda|band|qaror|nizom|farmon|darslik|darslig|konvensiya|ustav|kodeks|qonun|deklaratsiya|pakt|ilova/i.test(cite)) return stem;
  const rest = s.slice(end + 1).trim();
  if (!rest) return stem;
  return `${rest} ${cite}`;
}
