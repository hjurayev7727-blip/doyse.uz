// DB=d1|supabase bayrog'i. Standart — supabase: bayroq qo'yilmasa jonli A+ xatti-harakati o'zgarmaydi.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createD1Client } from "./client";
import { RPCS } from "./rpc";
import { d1Sql, type D1Like } from "./sql";

export const dbMode = (): "d1" | "supabase" => (process.env.DB === "d1" ? "d1" : "supabase");

/** Worker ichida D1 binding (wrangler.jsonc → d1_databases, binding "APLUS_DB") */
export function d1Client() {
  const db = (getCloudflareContext().env as unknown as { APLUS_DB?: D1Like }).APLUS_DB;
  if (!db) throw new Error("DB=d1, lekin APLUS_DB binding yo'q (wrangler.jsonc)");
  return createD1Client(d1Sql(db), RPCS);
}
