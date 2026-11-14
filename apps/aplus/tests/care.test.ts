// SUPER guruh (personal_care): matn funksiyalari va migratsiya (care_reviews takrorlanmasligi, RLS)
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { eveningCareLine, weakFrom, weeklyDraft, writtenDraft } from "@/lib/care-text";
import { createTestDb } from "./helpers/db";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

describe("weakFrom", () => {
  it("zaif mavzular eng yomonidan, raqamli/§ sarlavhalar va 1 ta savolli mavzular tashlanadi; kuchlisi — hammasi to'g'ri, ≥3", () => {
    const rows = [
      ...Array(4).fill({ topic: "Davlat gerbi", ok: false }),
      { topic: "Davlat gerbi", ok: true },
      { topic: "Bayroq", ok: false }, { topic: "Bayroq", ok: true },
      { topic: "Madhiya", ok: true }, { topic: "Madhiya", ok: true }, { topic: "Madhiya", ok: true },
      { topic: "§12 modda", ok: false }, { topic: "§12 modda", ok: false },
      { topic: "Yolg'iz", ok: false },
    ];
    expect(weakFrom(rows)).toEqual({ weak: ["Davlat gerbi", "Bayroq"], strong: "Madhiya" });
    expect(weakFrom([])).toEqual({ weak: [], strong: null });
  });
});

describe("writtenDraft", () => {
  it("har javob belgisi, javob va izoh; xulosa va imzo", () => {
    const t = writtenDraft([
      { n: 1, stem: "Gerb qaysi qonun bilan tasdiqlangan?", answer: "616-XII", auto: true, comment: "To‘g‘ri." },
      { n: 2, stem: "Bayroq ranglari?", answer: "", auto: false },
    ], "Yaxshi boshlang‘ich.");
    expect(t).toContain("✓ 1. Gerb qaysi qonun");
    expect(t).toContain("Izoh: To‘g‘ri.");
    expect(t).toContain("✕ 2. Bayroq ranglari?\nJavobingiz: —");
    expect(t.endsWith("Yaxshi boshlang‘ich.")).toBe(true);
    expect(t).not.toContain("Ustozingiz");
  });
});

describe("weeklyDraft", () => {
  const base = { name: "Aziza", range: "5-oktabr – 11-oktabr", strong: null, weak: [] as string[], quizDays: 0, quizPlanned: 0 };
  it("hammasi bajarilgan — maqtov, 3 maqsad", () => {
    const t = weeklyDraft({ ...base, done: 4, total: 4, missed: [], weak: ["Gerb"], quizDays: 2, quizPlanned: 4 });
    expect(t).toContain("4 ta topshiriqning hammasi bajarildi");
    expect(t).toContain("Jonli quiz: 4 kundan 2 kunida");
    expect(t).toMatch(/1\. Har topshiriqni[\s\S]*2\. «Gerb»[\s\S]*3\. 21:00/);
    expect(t).not.toMatch(/\n4\. /);
  });
  it("qarzlar va topshiriqsiz hafta", () => {
    const t = weeklyDraft({ ...base, done: 1, total: 3, missed: ["A", "B"] });
    expect(t).toContain("3 ta topshiriqdan 1 tasi bajarildi. Bajarilmagan: A; B.");
    expect(t).toContain("1. Qarzdagi 2 ta topshiriqni hafta boshida birinchi navbatda yopish.");
    expect(weeklyDraft({ ...base, done: 0, total: 0, missed: [] })).toContain("Bu hafta topshiriq bo‘lmadi.");
  });
});

describe("eveningCareLine", () => {
  it("to'rt holat, mavzu nomi ekranlanadi", () => {
    expect(eveningCareLine("A", { done: 2, total: 2, answered: 10, wrongTopic: "<b>Gerb</b>" }, esc)).toBe("• A: «&lt;b&gt;Gerb&lt;/b&gt;»da adashdingiz, izohlarini qayta o‘qib chiqing.");
    expect(eveningCareLine("A", { done: 2, total: 2, answered: 10, wrongTopic: null }, esc)).toContain("xatosiz");
    expect(eveningCareLine("A", { done: 0, total: 2, answered: 3, wrongTopic: null }, esc)).toContain("boshlagansiz");
    expect(eveningCareLine("A", { done: 0, total: 2, answered: 0, wrongTopic: null }, esc)).toContain("hali boshlamadingiz");
  });
});

describe("migratsiya 101", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  it("groups.personal_care default false; care_reviews bir urinishga bitta; anon o'qiy olmaydi", async () => {
    const uid = "00000000-0000-0000-0000-000000010101";
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'c@x.uz', '{}')`, [uid]);
    const { rows: [g] } = await db.query<{ id: number; personal_care: boolean }>(`insert into public.groups (teacher_id, name) values ($1, 'SUPER') returning id, personal_care`, [uid]);
    expect(g.personal_care).toBe(false);
    const ins = `insert into public.care_reviews (group_id, user_id, kind, ref, title, draft) values ($1, $2, 'yozma', 'att-1', 'T', 'D')`;
    await db.query(ins, [g.id, uid]);
    await expect(db.query(ins, [g.id, uid])).rejects.toThrow();
    await expect(db.query(`insert into public.care_reviews (group_id, user_id, kind, ref, title, draft) values ($1, $2, 'boshqa', 'x', 'T', 'D')`, [g.id, uid])).rejects.toThrow();
    await db.query(`insert into public.care_questions (group_id, tg_user_id, name, body) values ($1, 1, 'Ali', 'savol')`, [g.id]);
    await db.exec("set role anon");
    // Supabase'da anon'ga jadval huquqi bor bo'lsa ham RLS (siyosatsiz) bo'sh qaytaradi; bu yerda huquqning o'zi yo'q
    for (const t of ["care_reviews", "care_questions"]) {
      const rows = await db.query(`select * from public.${t}`).then((r) => r.rows, () => []);
      expect(rows).toHaveLength(0);
    }
    await db.exec("reset role");
  });
});
