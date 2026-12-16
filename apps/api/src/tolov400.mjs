// doyse.uz/400 (16.12, egasi): «Ta'lim agenti xizmati» — 400 000 so'm, faqat bir kishi to'laydi, ro'yxatdan o'tishsiz.
// Buyurtma bitta va doimiy: bir marta to'langach havola o'zi yopiladi, ikkinchi marta to'lab bo'lmaydi.
import { planOf, paymeOn, payUrls, orderGet } from './premium.mjs';
import { now } from './util.mjs';

const OID = 'TALIM400XZ'; // «A…»/«P…» prefiksi emas — ular boshqa loyihalarga uzatiladi (premium.PAY_TARGETS)
const SUMMA = 400000;
export const XIZMAT = 'Ta’lim agenti xizmati';
const YANGILA = 36e5; // Payme buyurtmani 24 soat qabul qiladi; har ochilishda emas, soatiga bir marta uzaytiriladi

export const isXizmatOrder = o => o?.gr === 'xizmat';

// To'lovchi Payme'da bekor qilsa yoki vaqti o'tsa, buyurtma qayta ochiladi. Egasi yopgani (boshqa izoh) va qaytarilgani ochilmaydi.
async function buyurtma(S) {
  const t = now();
  await S.db
    .prepare(
      "INSERT OR IGNORE INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, 'link:400', 'xizmat', 'doyse.uz/400', 'payme', ?, 0, 'new', NULL, ?)",
    )
    .bind(OID, SUMMA, t)
    .run();
  await S.db
    .prepare(
      "UPDATE pay SET status = 'new', ts = ?1, note = NULL, done = NULL WHERE id = ?2 AND ((status = 'new' AND ts < ?3) OR (status = 'cancel' AND note LIKE 'payme cancel%'))",
    )
    .bind(t, OID, t - YANGILA)
    .run();
  return orderGet(S, OID);
}

export async function xizmatPaid(S, o, ext) {
  const r = await S.db
    .prepare(
      "UPDATE pay SET status = 'paid', ext = COALESCE(?, ext), done = ? WHERE id = ? AND status IN ('new', 'pending')",
    )
    .bind(ext || null, now(), o.id)
    .run();
  return r.meta?.changes ? { ...o, status: 'paid' } : { ...o, dup: 1 };
}

const sahifa = (sarlavha, matn, tugma = '', yangila = false) =>
  new Response(
    `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">${yangila ? '<meta http-equiv="refresh" content="5">' : ''}<title>${sarlavha} — doyse</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f5f7;color:#1d1d1f;font:18px/1.5 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif}
main{box-sizing:border-box;width:min(440px,100% - 32px);padding:40px 28px;background:#fff;border-radius:24px;text-align:center}
h1{margin:0 0 12px;font-size:28px;line-height:1.2}p{margin:0 0 28px}b{white-space:nowrap}
a{display:block;padding:15px;border-radius:14px;background:#1d1d1f;color:#fff;text-decoration:none;font-weight:600}a:focus-visible{outline:3px solid #0071e3;outline-offset:3px}
</style></head><body><main><h1>${sarlavha}</h1><p>${matn}</p>${tugma}</main></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
const NARX = '<b>400 000 so‘m</b>';

// GET /api/pay/400 — to'g'ri Payme'ga; ?paid= — to'lovdan qaytish
export async function tolov400(S, u) {
  const o = await buyurtma(S);
  if (o.status === 'paid')
    return sahifa(
      'To‘lov qabul qilindi',
      `Rahmat! ${XIZMAT} uchun ${NARX} to‘landi. Buyurtma raqami: <b>${o.id}</b>`,
      '<a href="https://t.me/doyse_uz_bot">Biz bilan bog‘lanish</a>',
    );
  const plan = await planOf(S);
  if (o.status !== 'new' || !paymeOn(plan, S.env))
    return sahifa(
      'To‘lov yopilgan',
      'Bu havola orqali to‘lov qabul qilinmaydi.',
      '<a href="https://t.me/doyse_uz_bot">Biz bilan bog‘lanish</a>',
    );
  if (u.searchParams.has('paid'))
    return sahifa(
      'To‘lov tekshirilmoqda',
      `${XIZMAT}, ${NARX}. To‘lagan bo‘lsangiz, sahifa o‘zi yangilanadi.`,
      '<a href="/api/pay/400">Payme orqali to‘lash</a>',
      true,
    );
  return new Response(null, {
    status: 302,
    headers: { Location: payUrls(S.env, o, plan, '/api/pay/400?paid=').payme, 'Cache-Control': 'no-store' },
  });
}
