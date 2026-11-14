// Quiz bankini prodga deploysiz chiqaradi: src/data/quiz-bank.json → Storage materials/quiz/bank.json (guruh.ts quizBank shu yerdan o'qiydi, 5 daqiqa kesh).
// NODE_USE_ENV_PROXY=1 node scripts/guruh/quiz-bank-upload.mjs
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const bank = JSON.parse(fs.readFileSync("src/data/quiz-bank.json", "utf8"));
if (!Array.isArray(bank) || !bank.length || !bank.every((q) => typeof q.question === "string" && Array.isArray(q.docs) && q.options?.length === 4)) throw new Error("bank buzuq");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { error } = await db.storage.from("materials").upload("quiz/bank.json", JSON.stringify(bank), { upsert: true, contentType: "application/json" });
if (error) throw error;
const { data } = await db.storage.from("materials").download("quiz/bank.json");
console.log(`yuklandi: ${bank.length} savol; Storage'da ${JSON.parse(await data.text()).length}`);
