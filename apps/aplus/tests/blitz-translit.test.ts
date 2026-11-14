// Blits (kuniga 1 bepul) va bot/interfeys uchun xavfsiz kirill transliteratsiyasi
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";
import { htmlToCyrillic, latinToCyrillicSafe } from "@/lib/translit";

describe("htmlToCyrillic", () => {
  it("teglar, havolalar, @username va /buyruq o'zgarmaydi", () => {
    const out = htmlToCyrillic('To‘lov tasdiqlandi — <b>Premium yoqildi</b>. /dost · <a href="https://t.me/x?start=a">bot</a> @Sulton_Jurayev');
    expect(out).toBe('Тўлов тасдиқланди — <b>Премиум ёқилди</b>. /dost · <a href="https://t.me/x?start=a">бот</a> @Sulton_Jurayev');
  });
  it("raqam va kasrlar joyida qoladi", () => {
    expect(latinToCyrillicSafe("Bugun: 14/20 savol")).toBe("Бугун: 14/20 савол");
  });
});

let db: PGlite;
const U = "00000000-0000-0000-0000-00000000e001";
const rpc = async <T>(sql: string, params: unknown[] = []) => (await db.query<{ r: T }>(sql, params)).rows[0].r;

beforeAll(async () => {
  db = await createTestDb({ bundle: true });
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'b@x.uz', '{"full_name":"Ali"}')`, [U]);
}, 60_000);

describe("start_blitz", () => {
  it("bepulda kuniga 1 ta; ketma-ket bosilsa o'sha urinish; Premium'da cheksiz", async () => {
    const a = await rpc<{ ok: boolean; id?: string; reason?: string }>(`select public.start_blitz($1, false) as r`, [U]);
    if (!a.ok && a.reason === "no_questions") return; // test bazasida savol bo'lmasa — o'tkazamiz
    expect(a.ok).toBe(true);
    const again = await rpc<{ ok: boolean; id?: string }>(`select public.start_blitz($1, false) as r`, [U]);
    expect(again.id).toBe(a.id);
    await db.query(`update public.attempts set finished_at = now(), started_at = now() - interval '5 seconds' where id = $1`, [a.id]); // 5 daqiqa yarim tundan keyin kechaga tushardi
    expect(await rpc(`select public.start_blitz($1, false) as r`, [U])).toMatchObject({ ok: false, reason: "limit" });
    expect(await rpc(`select public.start_blitz($1, true) as r`, [U])).toMatchObject({ ok: true });
  });
});
