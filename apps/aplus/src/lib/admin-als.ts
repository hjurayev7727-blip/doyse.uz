import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";

// admin.doyse.uz ichki route'i (src/app/api/admin) mavjud admin amallarini egasi nomidan chaqiradi:
// shu kontekst ichida requireUser() cookie sessiyasi o'rniga shu qiymatni qaytaradi. Kontekstdan tashqarida — hech narsa o'zgarmaydi.
export type AdminCtx = { supabase: unknown; userId: string; email: string | null; profile: unknown };
export const adminAls = new AsyncLocalStorage<AdminCtx>();
