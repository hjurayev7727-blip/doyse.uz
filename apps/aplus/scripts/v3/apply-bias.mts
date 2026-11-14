// Qayta ishlangan variantlarni (content/bias/out_N.json) bazaga qo'llaydi: npx tsx scripts/v3/apply-bias.mts [--dry]
// fixCorrect: true — to'g'ri javob matni qo'lda tuzatilgan (eskirgan fakt), izoh ham yangilanadi.
// Faqat to'g'ri javob matni bazadagi bilan AYNAN bir xil bo'lgan va endi "keskin uzun" bo'lmagan savollar yangilanadi.
import { existsSync, readFileSync } from "node:fs";
import postgres from "postgres";
import { longestOptionBias } from "../../src/lib/bias";

process.loadEnvFile(".env.local");
const dry = process.argv.includes("--dry");
const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });

type Out = { id: number; correct: number; options: string[]; fixCorrect?: boolean; explanation?: string };
let ok = 0;
const skipped: string[] = [];
try {
  for (let b = 1; b <= 5; b++) {
    const p = `content/bias/out_${b}.json`;
    if (!existsSync(p)) {
      console.log(`… ${p} hali yo'q`);
      continue;
    }
    const items = JSON.parse(readFileSync(p, "utf8")) as Out[];
    const rows = await sql<{ id: number; payload: { options: string[]; statements?: string[] }; answer: { index: number } }[]>`
      select id, payload, answer from public.questions where id in ${sql(items.map((i) => i.id))}`;
    const byId = new Map(rows.map((r) => [Number(r.id), r]));
    const updates: { id: number; payload: unknown; explanation?: string }[] = [];
    for (const it of items) {
      const cur = byId.get(Number(it.id));
      const why =
        !cur ? "bazada yo'q"
        : it.options?.length !== 4 ? "4 ta variant emas"
        : cur.answer.index !== it.correct ? "javob indeksi o'zgargan"
        : !it.fixCorrect && it.options[it.correct].trim() !== cur.payload.options[cur.answer.index].trim() ? "to'g'ri javob matni o'zgargan"
        : longestOptionBias(it.options, it.correct).biased ? "hali ham keskin uzun"
        : new Set(it.options.map((o) => o.trim().toLowerCase())).size !== 4 ? "takroriy variant"
        : null;
      if (why) skipped.push(`${it.id}: ${why}`);
      else updates.push({ id: Number(it.id), payload: { ...cur!.payload, options: it.options.map((o) => o.trim()) }, explanation: it.fixCorrect ? it.explanation : undefined });
    }
    if (!dry) {
      await sql.begin(async (tx) => {
        for (const u of updates) {
          await tx`update public.questions set payload = ${tx.json(u.payload as never)}, version = version + 1, updated_at = now(),
            explanation = coalesce(${u.explanation ?? null}, explanation) where id = ${u.id}`;
        }
      });
    }
    ok += updates.length;
    console.log(`${dry ? "(dry) " : ""}${p}: ${updates.length} ta yangilandi, ${items.length - updates.length} ta o'tkazib yuborildi`);
  }
  if (skipped.length) console.log("O'tkazib yuborilganlar:\n  " + skipped.join("\n  "));
  console.log(`Jami: ${ok}`);
} finally {
  await sql.end();
}
