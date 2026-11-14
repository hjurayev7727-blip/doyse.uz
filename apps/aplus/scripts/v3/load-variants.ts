// v3 sinov variantlarini bazaga yuklaydi:  npx tsx scripts/v3/load-variants.ts [--dry]
// content/v3/<d1..d5>/vNN.json → questions (pool = 'variant') + mock_variants (1-variant bepul).
// Qayta ishga tushirish xavfsiz: savollar legacy_key bo'yicha yangilanadi, variant rejasi qayta yoziladi.
import { existsSync, readFileSync } from "node:fs";
import postgres from "postgres";
import { answerSpread, DOMAINS, validateDomainFile, variantOrder, type ClosedItem, type Domain, type DomainFile, type WrittenPart } from "../../src/lib/variants";

try {
  process.loadEnvFile(".env.local");
} catch {
  // muhitdan
}
const dry = process.argv.includes("--dry");
const CLOSED_POINTS: Record<number, number> = { 1: 1.3, 2: 2.2, 3: 3.2 };

type Loaded = { n: number; files: Record<Domain, DomainFile> };

function readVariant(n: number): { loaded?: Loaded; issues: string[]; missing: Domain[] } {
  const missing: Domain[] = [];
  const issues: string[] = [];
  const files = {} as Record<Domain, DomainFile>;
  for (const d of DOMAINS) {
    const p = `content/v3/${d}/v${String(n).padStart(2, "0")}.json`;
    if (!existsSync(p)) {
      missing.push(d);
      continue;
    }
    try {
      files[d] = JSON.parse(readFileSync(p, "utf8")) as DomainFile;
      issues.push(...validateDomainFile(files[d], d, n));
    } catch (e) {
      issues.push(`${p}: JSON xato — ${(e as Error).message}`);
    }
  }
  return missing.length || issues.length ? { issues, missing } : { loaded: { n, files }, issues, missing };
}

async function main() {
  const ready: Loaded[] = [];
  for (let n = 1; n <= 10; n++) {
    const r = readVariant(n);
    if (r.loaded) {
      const spread = answerSpread(DOMAINS.map((d) => r.loaded!.files[d]));
      console.log(`✓ ${n}-variant: to'g'ri; A–D taqsimoti ${spread.join("/")}`);
      ready.push(r.loaded);
    } else {
      console.log(`✗ ${n}-variant: ${r.missing.length ? `yo'q: ${r.missing.join(", ")}` : ""}`);
      for (const i of r.issues) console.log(`   · ${i}`);
    }
  }
  if (dry || !ready.length) return;

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL yo'q (.env.local)");
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  try {
    const docs = await sql<{ id: number; number: number; topic_id: number | null }[]>`
      select d.id, d.number, (select t.id from public.topics t where t.document_id = d.id order by t.parent_id nulls first, t.id limit 1) as topic_id
      from public.documents d`;
    const byNumber = new Map(docs.map((d) => [d.number, d]));
    const [tpl] = await sql<{ blueprint: { written_points: number[][] } }[]>`
      select blueprint from public.exam_templates where slug = 'milliy-sertifikat-standart'`;
    const wp = tpl.blueprint.written_points;

    for (const v of ready) {
      await sql.begin(async (tx) => {
        const upsert = async (key: string, q: { type: string; stem: string; payload: unknown; answer: unknown; explanation: string; source: string; difficulty: number; doc: number | null }) => {
          const doc = q.doc != null ? byNumber.get(q.doc) : undefined;
          const [row] = await tx<{ id: number }[]>`
            insert into public.questions (type, stem, payload, answer, explanation, source_note, document_id, topic_id, difficulty, status, source, pool, legacy_key)
            values (${q.type}::public.question_type, ${q.stem}, ${tx.json(q.payload as never)}, ${tx.json(q.answer as never)}, ${q.explanation}, ${q.source},
                    ${doc?.id ?? null}, ${doc?.topic_id ?? null}, ${q.difficulty}, 'published', 'author', 'variant', ${key})
            on conflict (legacy_key) do update set type = excluded.type, stem = excluded.stem, payload = excluded.payload, answer = excluded.answer,
              explanation = excluded.explanation, source_note = excluded.source_note, document_id = excluded.document_id, topic_id = excluded.topic_id,
              difficulty = excluded.difficulty, status = 'published', pool = 'variant', updated_at = now()
            returning id`;
          return Number(row.id);
        };

        const order = variantOrder(v.files);
        const plan: { n: number; part: "a" | "b" | null; q: number; points: number; kind: "closed" | "written" }[] = [];
        for (const [i, ref] of order.closed.entries()) {
          const item = v.files[ref.domain].closed[ref.index] as ClosedItem;
          const id = await upsert(`v3:v${v.n}:${ref.domain}:c${ref.index + 1}`, {
            type: item.type,
            stem: item.stem.trim(),
            payload: item.statements?.length ? { options: item.options, statements: item.statements } : { options: item.options },
            answer: item.answer,
            explanation: item.explanation.trim(),
            source: item.source.trim(),
            difficulty: item.difficulty,
            doc: item.document_number,
          });
          plan.push({ n: i + 1, part: null, q: id, points: CLOSED_POINTS[item.difficulty], kind: "closed" });
        }
        for (const [w, ref] of order.written.entries()) {
          const item = v.files[ref.domain].written[ref.index];
          for (const [pi, part] of (["a", "b"] as const).entries()) {
            const x = item[part] as WrittenPart;
            const id = await upsert(`v3:v${v.n}:${ref.domain}:w${ref.index + 1}${part}`, {
              type: "open",
              stem: x.stem.trim(),
              payload: { kind: x.kind },
              answer: { accepted: x.accepted.map((a) => a.trim()).filter(Boolean), show: x.show.trim() },
              explanation: x.explanation.trim(),
              source: x.source.trim(),
              difficulty: 2,
              doc: item.document_number,
            });
            plan.push({ n: 36 + w, part, q: id, points: wp[w][pi], kind: "written" });
          }
        }
        await tx`
          insert into public.mock_variants (number, title, plan, is_free)
          values (${v.n}, ${`${v.n}-variant`}, ${tx.json(plan as never)}, ${v.n === 1})
          on conflict (number) do update set plan = excluded.plan, title = excluded.title, is_free = excluded.is_free, is_active = true`;
        const max = Math.round(plan.reduce((s, p) => s + p.points, 0) * 100) / 100;
        console.log(`→ ${v.n}-variant yuklandi: ${plan.length} qism, maksimal ${max} ball`);
      });
    }
  } finally {
    await sql.end();
  }
}

main().catch((e: Error) => {
  console.error("✗", e.message);
  process.exitCode = 1;
});
