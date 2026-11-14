// Hafta materiallarini Dars tabiga joylash: PDF'lar «materials» bucketiga, har kun group_homeworks qatori (sana, mavzu, kalit raqamlar).
// npx tsx scripts/guruh/dars-setup.mts scripts/guruh/hafta-5.json
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const cfg = JSON.parse(readFileSync(process.argv[2], "utf8"));
for (const d of cfg.days) {
  const materials: { title: string; path: string }[] = [];
  for (const m of d.materials) {
    const path = `${d.day}/${m.file}`;
    const { error } = await db.storage.from("materials").upload(path, readFileSync(cfg.dir + m.file), { contentType: "application/pdf", upsert: true });
    if (error) throw error;
    materials.push({ title: m.title, path });
  }
  const row = { chat_id: cfg.chat_id, group_id: cfg.group_id, day: d.day, topic: d.topic, title: `${d.day} — dars`, body: "", questions: [], due_at: `${d.day}T23:59:00+05:00`, materials, key_numbers: d.key_numbers };
  const { data: old } = await db.from("group_homeworks").select("id").eq("group_id", cfg.group_id).or(`day.eq.${d.day},and(day.is.null,due_at.gte.${d.day}T00:00:00+05:00,due_at.lte.${d.day}T23:59:59+05:00)`).limit(1).maybeSingle();
  const { data, error } = old ? await db.from("group_homeworks").update(row).eq("id", old.id).select("id").single() : await db.from("group_homeworks").insert(row).select("id").single();
  if (error) throw error;
  console.log(d.day, "→", data.id, materials.length, "PDF,", d.key_numbers.length, "kalit raqam");
}
