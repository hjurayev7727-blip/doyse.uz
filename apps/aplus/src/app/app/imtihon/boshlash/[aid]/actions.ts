"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { startCourseMock } from "@/lib/mock-server";

/** Tasdiqdan keyin: kurs testini boshlash (taymer shu lahzadan) */
export async function confirmStart(form: FormData): Promise<void> {
  const { userId } = await requireUser();
  const id = z.coerce.number().int().positive().safeParse(form.get("id"));
  if (!id.success) redirect("/app/dars");
  const m = await startCourseMock(userId, id.data);
  redirect(m.ok ? (m.finished ? `/app/imtihon/${m.id}/natija` : `/app/imtihon/${m.id}`) : "/app/dars?xato=test");
}
