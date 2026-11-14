// Formadagi qiymatlar: massiv — bir nechta qiymat (getAll), qolgani — satr
export function toForm(p: Record<string, unknown>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(p)) for (const x of Array.isArray(v) ? v : [v]) if (x !== undefined && x !== null) fd.append(k, typeof x === "object" ? JSON.stringify(x) : String(x));
  return fd;
}

// Server-action'lar tugagach redirect() chaqiradi — bu xato emas, natija
export const isRedirect = (e: unknown) => typeof (e as { digest?: unknown })?.digest === "string" && (e as { digest: string }).digest.startsWith("NEXT_REDIRECT");

