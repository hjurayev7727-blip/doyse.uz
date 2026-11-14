import { headers } from "next/headers";
import { cache } from "react";
import { resolveAdmin, type Admin } from "./auth.ts";

// Har so'rovda bir marta. Har bir ma'lumot o'quvchi funksiya shuni chaqiradi (layout'ga tayanmaymiz).
export const getAdmin = cache(async (): Promise<Admin | null> => resolveAdmin(await headers(), process.env));

export async function requireAdmin(): Promise<Admin> {
  const a = await getAdmin();
  if (!a) throw new Error("ruxsat yo'q");
  return a;
}
