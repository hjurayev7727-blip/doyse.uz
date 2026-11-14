// Bot tuzatishlari: chegirma muddati, tashlab ketilgan sinovlar, namuna savol, bot_enabled tiklash.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb } from "./helpers/db";

let db: PGlite;
let uid: string;

beforeAll(async () => {
  db = await createTestDb();
  uid = "00000000-0000-0000-0000-000000003301";
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'f@x.uz', '{}')`, [uid]);
});

describe("chegirma muddati", () => {
  it("muddati o'tgan chegirma asosiy narxga qaytadi, davom etayotgani tegilmaydi", async () => {
    await db.exec(`
      insert into public.plans (code, title, months, price_uzs, sort, list_price_uzs, sale_until) values
        ('t_old', 'Eski', 1, 29000, 9, 49000, now() - interval '1 minute'),
        ('t_now', 'Hozir', 3, 59000, 9, 129000, now() + interval '3 days'),
        ('t_plain', 'Oddiy', 1, 49000, 9, null, now() - interval '1 day');
    `);
    expect((await db.query<{ n: number }>(`select public.end_expired_sales() n`)).rows[0].n).toBe(1);
    const { rows } = await db.query<{ code: string; price_uzs: number; sale_until: Date | null }>(
      `select code, price_uzs, sale_until from public.plans where code like 't_%' order by code`,
    );
    expect(rows.map((r) => [r.code, r.price_uzs, r.sale_until === null])).toEqual([
      ["t_now", 59000, false], ["t_old", 49000, true], ["t_plain", 49000, false],
    ]);
    expect((await db.query<{ n: number }>(`select public.end_expired_sales() n`)).rows[0].n).toBe(0); // qayta chaqirish xavfsiz
  });
});

describe("tashlab ketilgan sinovlar", () => {
  it("faqat vaqti tugagan va yakunlanmagan sinovlar (14 kun ichida), javoblar soni bilan", async () => {
    const { rows: q } = await db.query<{ id: number }>(
      `insert into public.questions (type, stem, answer, status) values ('single', 'Q', '{"index":0}', 'published') returning id`,
    );
    const ins = async (deadline: string, finished = false) =>
      (await db.query<{ id: string }>(
        `insert into public.attempts (user_id, mode, question_ids, deadline_at, finished_at) values ($1, 'mock', '{}', now() + $2::interval, $3) returning id`,
        [uid, deadline, finished ? new Date() : null],
      )).rows[0].id;
    const expired = await ins("-1 hour");
    await db.query(`insert into public.attempt_answers (attempt_id, question_id, response) values ($1, $2, '{}')`, [expired, q[0].id]);
    await ins("+1 hour"); // hali davom etmoqda
    await ins("-2 hours", true); // yakunlangan
    await ins("-20 days"); // juda eski
    const { rows } = await db.query<{ attempt_id: string; answers: number }>(`select attempt_id, answers from public.expired_mocks(100)`);
    expect(rows).toEqual([{ attempt_id: expired, answers: 1 }]);
  });
});

describe("namuna savol", () => {
  it("faqat quiz'ga sig'adigan, qayta yozilgan, fikrlarsiz A–D savol; manba savol oxirida", async () => {
    await db.exec(`update public.questions set status = 'draft'`);
    const opts = `'{"options":["1992-yil","1995-yil","1991-yil","1993-yil"]}'`;
    await db.exec(`
      insert into public.questions (type, stem, payload, answer, explanation, status, version, difficulty) values
        ('single', 'Uzun variantli (Konstitutsiyaning 1-moddasi)', jsonb_build_object('options', jsonb_build_array(repeat('a', 101), 'b', 'c', 'd')), '{"index":1}', 'x', 'published', 2, 1),
        ('single', 'Fikrli savol qaysilari to‘g‘ri? (Konstitutsiyaning 2-moddasi)', '{"options":["1, 2","1, 3","2, 3","3, 4"],"statements":["1) a","2) b","3) c","4) d"]}', '{"index":0}', 'x', 'published', 2, 1),
        ('single', 'Eski savol (Konstitutsiyaning 3-moddasi)', ${opts}, '{"index":0}', 'x', 'published', 1, 1),
        ('single', 'Qiyin savol qachon qabul qilingan? (Konstitutsiyaning 4-moddasi)', ${opts}, '{"index":0}', 'x', 'published', 2, 3),
        ('single', 'Manbasiz savol qachon qabul qilingan?', ${opts}, '{"index":0}', 'x', 'published', 2, 1),
        ('single', 'Konstitutsiya qachon qabul qilingan? (O‘zbekiston Respublikasi Konstitutsiyasining 155-moddasi)', ${opts}, '{"index":0}', '1992-yil 8-dekabr', 'published', 2, 1);
    `);
    for (let i = 0; i < 5; i++) {
      const r = (await db.query<{ q: { stem: string; options: string[]; correct: number; explanation: string } }>(`select public.bot_sample_question() q`)).rows[0].q;
      expect(r).toEqual({
        stem: "Konstitutsiya qachon qabul qilingan? (O‘zbekiston Respublikasi Konstitutsiyasining 155-moddasi)",
        options: ["1992-yil", "1995-yil", "1991-yil", "1993-yil"], correct: 0, explanation: "1992-yil 8-dekabr",
      });
    }
  });
});

describe("ruxsatlar", () => {
  it("mijoz yangi funksiyalarni chaqira olmaydi", async () => {
    await asUser(db, uid, async () => {
      await expect(db.query(`select public.end_expired_sales()`)).rejects.toThrow();
      await expect(db.query(`select * from public.expired_mocks(1)`)).rejects.toThrow();
      await expect(db.query(`select public.bot_sample_question()`)).rejects.toThrow();
    });
  });
});

describe("kanal quiz postlari", () => {
  it("poll tekshiruvi: to'g'ri javob indeksi va savol uzunligi", async () => {
    const ins = (text: string, poll: unknown) =>
      db.query(`insert into public.channel_posts (chat, send_at, text, poll) values ('@k', now(), $1, $2)`, [text, JSON.stringify(poll)]);
    await expect(ins("Savol?", { options: ["a", "b"], correct: 1, explanation: "x" })).resolves.toBeTruthy();
    await expect(ins("Savol?", { options: ["a", "b"], correct: 2 })).rejects.toThrow();
    await expect(ins("Savol?", { options: ["a"], correct: 0 })).rejects.toThrow();
    await expect(ins("S".repeat(301), { options: ["a", "b"], correct: 0 })).rejects.toThrow();
  });
});
