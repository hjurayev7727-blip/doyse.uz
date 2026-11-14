// Musobaqada aldashga qarshi: har bir ishtirokchida javob variantlari boshqa tartibda.
// Tartib urinish va savol id'sidan deterministik hisoblanadi — serverda saqlash shart emas,
// javob esa doim ASL indekslarda saqlanadi (baholash va tahlil o'zgarmaydi).
import type { ClientQuestion, Response } from "@/lib/questions";

function seedOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** [0..n) ning deterministik aralashmasi: shown[i] = original[perm[i]] */
export function permutation(seed: string, n: number): number[] {
  let x = seedOf(seed) || 1;
  const rnd = () => {
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const p = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}

const optionsOf = (q: Pick<ClientQuestion, "type" | "payload">) =>
  (q.type === "single" || q.type === "multi") && Array.isArray((q.payload as { options?: unknown }).options)
    ? ((q.payload as { options: string[] }).options)
    : null;

const keyOf = (attemptId: string, questionId: number) => `${attemptId}:${questionId}`;

/** Ko'rsatish uchun: variantlari aralashtirilgan savol */
export function shuffleQuestion<Q extends ClientQuestion>(q: Q, attemptId: string): Q {
  const opts = optionsOf(q);
  if (!opts) return q;
  const p = permutation(keyOf(attemptId, q.id), opts.length);
  return { ...q, payload: { ...q.payload, options: p.map((i) => opts[i]) } };
}

/** Ekrandagi indekslar → asl indekslar (saqlashdan oldin) */
export function toOriginal(response: Response, attemptId: string, questionId: number, n: number): Response {
  const p = permutation(keyOf(attemptId, questionId), n);
  if ("index" in response) return { index: p[response.index] ?? -1 };
  if ("indexes" in response) return { indexes: response.indexes.map((i) => p[i] ?? -1) };
  return response;
}

/** Asl indekslar → ekrandagi indekslar (saqlangan javobni ko'rsatish uchun) */
export function toShown(response: Response, attemptId: string, questionId: number, n: number): Response {
  const p = permutation(keyOf(attemptId, questionId), n);
  if ("index" in response) return { index: p.indexOf(response.index) };
  if ("indexes" in response) return { indexes: response.indexes.map((i) => p.indexOf(i)) };
  return response;
}
