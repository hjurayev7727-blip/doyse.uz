// S53 (13.12.2026): vazifa muddatidan oldin bot eslatmasi — 1 kun va 2 soat qolganda, tunda jim (Toshkent 22:00–08:00).
// Soatlik cron (:00). Vazifalar: gt_<kalit>_<id> (sayt3 web.gt.new, sinf web.cls.task.new, dars web.dars.hw).
// Kalit: 'c' + sinf id → clsm_ a'zolari; 'r' + o'tkazish id → shu darsda qatnashganlar (drr_ → drn_); boshqasi — universitet guruhi (tgu.gr).
// Bajargan (gtr_<vazifa>_<tg> bor) talabaga yuborilmaydi. Har bosqich har talabaga bir marta: kv gte_<vazifa>_<bosqich>.
import { kvRange, parse } from './sayt3.mjs';
import { enqueue } from './outbox.mjs';

const H = 3600e3;
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
export const tunmi = (t = Date.now()) => {
  const soat = new Date(t + 5 * H).getUTCHours();
  return soat >= 22 || soat < 8;
};
// qaysi eslatma vaqti: 'd1' — 24 soatdan kam qoldi (2 soatdan ko'p), 'h2' — 2 soatdan kam
export const bosqich = (until, t = Date.now()) => {
  const q = until - t;
  if (q <= 0) return null;
  if (q <= 2 * H) return 'h2';
  if (q <= 24 * H) return 'd1';
  return null;
};
export const matn = (v, b) =>
  [
    b === 'h2' ? '⏰ <b>Vazifa muddati 2 soatdan kam qoldi</b>' : '🔔 <b>Ertaga vazifa muddati tugaydi</b>',
    '',
    '📚 ' + esc(v.title),
    v.by ? '👤 ' + esc(v.by) : '',
    v.nq ? '❓ ' + v.nq + ' ta savol' : '',
  ]
    .filter(Boolean)
    .join('\n');

async function azolar(S, gr) {
  if (gr.startsWith('c')) return ((await S.get('clsm_' + gr.slice(1))) || []).map(m => m.tg);
  if (gr.startsWith('r')) {
    const id = gr.slice(1),
      ust = await S.get('drr_' + id),
      run = ust ? await S.get('drn_' + ust + '_' + id) : null;
    return (run?.rows || []).map(x => x.tg).filter(Boolean);
  }
  const { results } = await S.db
    .prepare("SELECT tg FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND gr = ?")
    .bind(gr)
    .all()
    .catch(() => ({ results: [] }));
  return results.map(x => x.tg);
}

export async function vazifaEslatma(S, t = Date.now()) {
  if (!S.env?.BOT_TOKEN || !S.env?.OUTBOX || tunmi(t)) return 0;
  const site = S.env?.APP_URL || 'https://doyse.uz';
  let n = 0;
  for (const x of await kvRange(S, 'gt_')) {
    const v = parse(x.v);
    if (!v?.until || !v.id) continue;
    const b = bosqich(v.until, t);
    if (!b || (await S.get('gte_' + v.id + '_' + b))) continue;
    await S.set('gte_' + v.id + '_' + b, { t });
    if (b === 'h2') await S.set('gte_' + v.id + '_d1', { t }); // 2 soatlik yuborilgach kunlik endi kerak emas
    const gr = x.k.slice(3, x.k.lastIndexOf('_'));
    const T = [...new Set(await azolar(S, gr))].slice(0, 500);
    const M = [];
    for (const tg of T) if (!(await S.get('gtr_' + v.id + '_' + tg))) M.push(tg);
    if (!M.length) continue;
    enqueue(
      S,
      M.map(tg => ({
        m: 'sendMessage',
        p: {
          chat_id: tg,
          text: matn(v, b),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
          reply_markup: { inline_keyboard: [[{ text: '▶️ Vazifani bajarish', url: site + '/dars' }]] },
        },
      })),
    );
    n += M.length;
  }
  return n;
}
