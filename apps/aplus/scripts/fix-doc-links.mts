// Savolning manbasi (source_note, bo'lmasa stem oxiridagi qavs) bo'yicha document_id ni to'g'rilaydi.
import { createClient } from "@supabase/supabase-js";
import { appendFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const dry = process.argv.includes("--dry");
// Aniqdan umumiyga: birinchi mos kelgani olinadi
const RULES: [RegExp, number][] = [
  [/jinoyat-protsessual/i, 14], [/ma.muriy javobgarlik/i, 15], [/ma.muriy sud ishlarini/i, 43], [/ma.muriy tartib-taomil/i, 52],
  [/ma.muriy-hududiy/i, 39], [/sudyalar oliy kengashi/i, 51], [/konstitutsiyaviy sud/i, 36], [/qonunchilik palatasi/i, 37],
  [/senati? to.g.risida|senat to.g.risida/i, 38], [/jinoyat kodeks/i, 13], [/fuqarolik kodeks/i, 10], [/fuqaroligi to.g.risida/i, 11],
  [/mehnat kodeks/i, 16], [/oila kodeks/i, 21], [/saylov kodeks/i, 25], [/soliq kodeks/i, 26], [/bud[jz]et kodeks/i, 9],
  [/davlat gerbi/i, 3], [/davlat bayrog/i, 2], [/davlat madhiya/i, 4], [/vijdon erkinligi/i, 5], [/siyosiy partiya/i, 6],
  [/vazirlar mahkamasi to.g.risida/i, 7], [/advokatura/i, 8], [/iste.molchi/i, 12], [/milliy markaz|PQ-4056/i, 17],
  [/mualliflik huquqi/i, 18], [/normativ-huquqiy hujjatlar to/i, 19], [/notariat/i, 20], [/ombudsman|inson huquqlari bo.yicha vakil/i, 22],
  [/prokuratura to/i, 23], [/referendum/i, 24], [/sudlar to.g.risida/i, 27], [/adliya vazirligi to.g.risida/i, 28],
  [/xalqaro shartnoma/i, 29], [/tabiatni muhofaza/i, 30], [/PF-5618|huquqiy ong/i, 31], [/murojaatlari to/i, 32],
  [/jamoat birlashma/i, 33], [/o.zini o.zi boshqarish/i, 34], [/mahalliy davlat hokimiyati/i, 35], [/prezidenti faoliyatining|asosiy kafolatlari/i, 40],
  [/og.ir yuk/i, 41], [/davlat tili/i, 42], [/axborot olish kafolat/i, 44], [/axborot erkinligi prinsip/i, 45], [/jamoatchilik nazorati/i, 46],
  [/bola huquq/i, 47], [/ommaviy axborot vosita/i, 48], [/davlat mustaqilligi asos/i, 49], [/mudofaa to/i, 50], [/konstitutsiya(?!viy)/i, 1],
];
const pick = (t: string) => RULES.find(([re]) => re.test(t))?.[1] ?? null;
const all: { id: number; stem: string; source_note: string | null; document_id: number | null }[] = [];
for (let i = 0; ; i += 1000) { const { data } = await s.from("questions").select("id, stem, source_note, document_id").range(i, i + 999); all.push(...(data ?? [])); if ((data ?? []).length < 1000) break; }
let n = 0; const moves: Record<string, number> = {};
for (const q of all) {
  const cite = q.stem.match(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/)?.[1] ?? "";
  const doc = (q.source_note && pick(q.source_note)) || (cite && pick(cite)) || null;
  // Hujjatsiz savollar ataylab shunday (domain_of → d5 «nazariya va darsliklar»), ularga hujjat bog'lanmaydi
  if (!doc || !q.document_id || doc === q.document_id) continue;
  n++; const k = `${q.document_id}->${doc}`; moves[k] = (moves[k] ?? 0) + 1;
  if (dry) continue;
  appendFileSync("content/audit/backup.jsonl", JSON.stringify({ at: new Date().toISOString(), reason: "doc-link", before: { id: q.id, document_id: q.document_id } }) + "\n");
  await s.from("questions").update({ document_id: doc }).eq("id", q.id);
}
console.log(`${dry ? "[DRY] " : ""}o'zgardi: ${n}`, Object.entries(moves).sort((a, b) => b[1] - a[1]).slice(0, 15));
