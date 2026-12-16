// doyse.uz/400 (16.12, egasi): «Ta'lim agenti xizmati» — 400 000 so'm, ro'yxatdan o'tishsiz, ko'p martalik.
// Har ochilishda yangi buyurtma: bir necha kishi bir vaqtda to'lay oladi, har biri o'z rahmat sahifasini ko'radi.
// Yopish: INSERT INTO kv (k, v) VALUES ('tolov400_yopiq', '1'); ochish — shu qatorni o'chirish.
import { planOf, paymeOn, payUrls, orderGet } from './premium.mjs';
import { now, rateOk, rnd } from './util.mjs';

const SUMMA = 400000;
export const XIZMAT = 'Ta’lim agenti xizmati';

export const isXizmatOrder = o => o?.gr === 'xizmat';

async function yangiBuyurtma(S) {
  const o = { id: 'T' + rnd(9), amount: SUMMA }; // «A»/«P» emas — ular boshqa loyihalarga uzatiladi (premium.PAY_TARGETS)
  await S.db
    .prepare(
      "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, 'link:400', 'xizmat', 'doyse.uz/400', 'payme', ?, 0, 'new', NULL, ?)",
    )
    .bind(o.id, o.amount, now())
    .run();
  return o;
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

const BOT = '<a href="https://t.me/doyse_uz_bot">Biz bilan bog‘lanish</a>';

// To'lovdan qaytgan odamga — faqat o'z buyurtmasining holati
function holat(o) {
  if (o.status === 'paid')
    return sahifa(
      'To‘lov qabul qilindi',
      `Rahmat! ${XIZMAT} uchun ${NARX} to‘landi. Buyurtma raqami: <b>${o.id}</b>`,
      BOT,
    );
  if (o.status === 'new')
    return sahifa(
      'To‘lov tekshirilmoqda',
      `${XIZMAT}, ${NARX}. To‘lagan bo‘lsangiz, sahifa o‘zi yangilanadi.`,
      '<a href="/api/pay/400">Payme orqali to‘lash</a>',
      true,
    );
  return sahifa(
    'To‘lov bekor qilingan',
    `${XIZMAT}, ${NARX}. Buyurtma raqami: <b>${o.id}</b>`,
    '<a href="/api/pay/400">Qayta to‘lash</a>',
  );
}

// GET /api/pay/400 — yangi buyurtma va to'g'ri Payme'ga; ?paid=<id> — to'lovdan qaytish
export async function tolov400(S, u, ip = '') {
  const id = u.searchParams.get('paid');
  const o = id ? await orderGet(S, id) : null;
  if (isXizmatOrder(o)) return holat(o);
  const plan = await planOf(S);
  const yopiq = await S.db.prepare("SELECT 1 FROM kv WHERE k = 'tolov400_yopiq'").first();
  if (yopiq || !paymeOn(plan, S.env))
    return sahifa('To‘lov yopilgan', 'Bu havola orqali to‘lov qabul qilinmaydi.', BOT);
  if (!rateOk('t400:' + ip))
    return sahifa(
      'Biroz kuting',
      'So‘rovlar juda ko‘p. Birozdan keyin qayta urinib ko‘ring.',
      '<a href="/api/pay/400">Qayta urinish</a>',
    );
  const yangi = await yangiBuyurtma(S);
  return new Response(null, {
    status: 302,
    headers: { Location: payUrls(S.env, yangi, plan, '/api/pay/400?paid=').payme, 'Cache-Control': 'no-store' },
  });
}
