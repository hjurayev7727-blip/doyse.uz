"use server";
import { redirect } from "next/navigation";

/** Namuna: hech kimga yubormaydi, bazaga yozmaydi — faqat natijani ko'rsatadi */
export async function devDecide(form: FormData) {
  if (process.env.NODE_ENV === "production") return;
  const text = String(form.get("text") ?? "").slice(0, 3500);
  redirect(`/dev/lidlar?id=${Number(form.get("id"))}&do=${form.get("do") === "send" ? "send" : "reject"}&t=${encodeURIComponent(text)}`);
}
