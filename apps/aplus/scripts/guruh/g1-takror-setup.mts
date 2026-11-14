/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// 1-GROUP qayta o'qish dasturi (16-poll 04.11): 21.11–15.12 avval 5-modul (№36–52, yangi), keyin 1–4-modul takrori
// (kursning OQISH PDF'lari: qonun + darslik betlari), shanba — haftalik test, 16–22.12 har kuni sertifikat sinovi, 23.12 imtihon.
// Plan 1 (faqat 1-GROUP ishlatadi) oxiriga qo'shiladi — group_courses o'zgarmaydi. npx tsx scripts/guruh/g1-takror-setup.mts [--dry]
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const DRY = process.argv.includes("--dry");
const GROUP = 1, CHAT = -1004432841744, PLAN = 1;
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

type Day = { m5?: number[]; src?: string[]; test?: string; docs?: number[] };
// m5 — 5-modul hujjatlari (3-QISM boblari), src — plan 1 dagi asl dars kunlari (OQISH PDF), test — haftalik/sinov sarlavhasi
const CAL: Record<string, Day> = {
  "2026-11-21": { m5: [36] },
  "2026-11-23": { m5: [37, 38] },
  "2026-11-24": { m5: [40, 51] },
  "2026-11-25": { m5: [39, 43] },
  "2026-11-26": { m5: [52, 44] },
  "2026-11-27": { m5: [45, 48] },
  "2026-11-28": { test: "Haftalik test: 5-modul, 1-qism", docs: [36, 37, 38, 40, 51, 39, 43, 52, 44, 45, 48] },
  "2026-11-30": { m5: [46, 42] },
  "2026-12-01": { m5: [47, 49] },
  "2026-12-02": { m5: [50, 41] },
  "2026-12-03": { src: ["2026-09-07", "2026-09-08", "2026-09-09", "2026-09-14"] },
  "2026-12-04": { src: ["2026-09-15", "2026-09-16", "2026-09-21"] },
  "2026-12-05": { test: "Haftalik test: 5-modul, 2-qism + 1-modul", docs: [46, 42, 47, 49, 50, 41, 2, 3, 4, 6, 5, 7, 8, 11] },
  "2026-12-07": { src: ["2026-09-22", "2026-09-23", "2026-09-28", "2026-09-29"] },
  "2026-12-08": { src: ["2026-09-30", "2026-10-05", "2026-10-06", "2026-10-07"] },
  "2026-12-09": { src: ["2026-10-12", "2026-10-13", "2026-10-14"] },
  "2026-12-10": { src: ["2026-10-19", "2026-10-20", "2026-10-21", "2026-10-26"] },
  "2026-12-11": { src: ["2026-10-27", "2026-10-28", "2026-11-02", "2026-11-03"] },
  "2026-12-12": { test: "Haftalik test: 2- va 3-modul", docs: [1, 19, 25, 24, 23, 27, 28, 20, 34, 35, 10, 21, 12, 18, 32, 22, 17, 33, 31, 29] },
  "2026-12-14": { src: ["2026-11-04", "2026-11-09", "2026-11-10", "2026-11-11"] },
  "2026-12-15": { src: ["2026-11-16", "2026-11-17", "2026-11-18"] },
};
const ALL = Array.from({ length: 52 }, (_, i) => i + 1);
["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-21", "2026-12-22"].forEach((d, i) => (CAL[d] = { test: `Sertifikat sinovi ${i + 1} (52 hujjat + 4 darslik)`, docs: ALL }));

const MON = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
const fname = (d: string) => `${d.slice(8, 10)}-${MON[Number(d.slice(5, 7)) - 1]}_OQISH.pdf`;
const { data: docs } = await db.from("documents").select("number, short_title");
const short = new Map((docs ?? []).map((d: any) => [Number(d.number), d.short_title as string]));
const { data: src } = await db.from("course_items").select("day, kind, title, doc_numbers, test_count, written_count").eq("plan_id", PLAN).lte("day", "2026-11-20");
const { data: files } = await db.storage.from("materials").list("", { limit: 1 }); void files;
// MAGIC kun papkalaridagi OQISH fayllari: asl kun nomi bo'yicha
const { data: magicHw } = await db.from("group_homeworks").select("materials").in("group_id", [1, 3]);
const pathOf = new Map<string, string>();
for (const h of magicHw ?? []) for (const m of (h as any).materials ?? []) if (/_OQISH\.pdf$/.test(m.path)) pathOf.set(m.path.split("/").pop(), m.path);

const items: any[] = [], homeworks: any[] = [];
const merge = (day: string, kind: string, title: string, nums: number[], tc: number, wc: number, sday: string | null) => {
  const ex = items.find((r) => r.day === day && r.kind === kind);
  if (!ex) return items.push({ plan_id: PLAN, day, kind, title, doc_numbers: nums, test_count: tc, written_count: wc, source_day: sday });
  ex.title = `${ex.title} · ${title.replace(/^(Kunlik test|Uy vazifasi)\s*:\s*/, "")}`;
  ex.doc_numbers = [...new Set([...ex.doc_numbers, ...nums])];
};
for (const [day, c] of Object.entries(CAL).sort()) {
  const topics: string[] = [], materials: any[] = [];
  if (c.test) {
    items.push({ plan_id: PLAN, day, kind: "haftalik", title: `${c.test} (sertifikat formati)`, doc_numbers: c.docs, test_count: 35, written_count: 10, source_day: null });
    homeworks.push({ day, topic: `★ ${c.test}`, materials: [] });
    continue;
  }
  for (const n of c.m5 ?? []) {
    const name = `№${n} ${short.get(n)}`;
    merge(day, "quiz", `Kunlik test: ${name}`, [n], 35, 0, null);
    merge(day, "vazifa", `Uy vazifasi: ${name}`, [n], 50, 20, null);
    topics.push(name);
    materials.push({ path: `modul5/${n}.pdf`, title: `${name} — 3-qism kitobi bobi` });
  }
  for (const sday of c.src ?? []) {
    const q = (src ?? []).find((r: any) => r.day === sday && r.kind === "quiz");
    if (!q) throw new Error(`asl quiz yo'q: ${sday}`);
    const name = q.title.replace(/^Kunlik test\s*:\s*/, "");
    merge(day, "quiz", q.title, q.doc_numbers, 35, 0, c.src![0]);
    merge(day, "vazifa", `Uy vazifasi: ${name}`, q.doc_numbers, 50, 20, c.src![0]);
    topics.push(name);
    const p = pathOf.get(fname(sday));
    if (!p) throw new Error(`PDF yo'q: ${fname(sday)}`);
    materials.push({ path: p, title: `${name} — takrorlash` });
  }
  homeworks.push({ day, topic: `${c.m5 ? "Yangi mavzu" : "Takrorlash"}: ${topics.join(" + ")}`, materials });
}

const { data: exist } = await db.from("course_items").select("day").eq("plan_id", PLAN).gte("day", "2026-11-21");
console.log(`kunlar ${homeworks.length}, topshiriqlar ${items.length}, plan 1 da 21.11+ allaqachon: ${exist?.length ?? 0}`);
for (const h of homeworks) console.log(" ", h.day, "·", h.topic.slice(0, 110), "·", h.materials.length, "PDF");
const covered = new Set(items.filter((r) => r.kind === "quiz").flatMap((r) => r.doc_numbers));
console.log("dars kunlarida qamrab olingan hujjatlar:", covered.size, "/ 52; yo'q:", ALL.filter((n) => !covered.has(n)).join(", ") || "—");
if (DRY) process.exit(0);
if (exist?.length) throw new Error("plan 1 da 21.11 dan keyingi qatorlar bor — to'xtadim");
await db.from("course_items").insert(items).throwOnError();
for (const h of homeworks)
  await db.from("group_homeworks").insert({ chat_id: CHAT, group_id: GROUP, day: h.day, topic: h.topic, title: `${h.day} — dars`, body: "", questions: [], due_at: `${h.day}T23:59:00+05:00`, materials: h.materials, key_numbers: [] }).throwOnError();
console.log("tayyor");
