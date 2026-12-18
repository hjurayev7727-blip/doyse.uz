// doyse.uz — ochiq platforma, 5-bosqich (14-poll 8, 10–12): VIP sotuvi va ustoz ulushi.
// VIP — narxi ulush.mjs VIP.narx (16.11: 49 990 so'm/oy), mavjud qo'lda to'lov oqimi (pay: id «V…», gr 'vip', pk 'tg:<tg>', days 0, note 'vip:30'); admin ✅ → vipPaid → ust_<tg>.vip_until.
// Ulush — Premium to'lovi tasdiqlanganda talabani birinchi olib kelgan ustozga (ref_<tg>) 20%: D1 ustpul (har buyurtma — bitta qator); oyiga bir marta admin «to'landi» qiladi.
import { who } from './sayt.mjs';
import { rl } from './sayt4.mjs';
import { enqueue } from './outbox.mjs';
import { now, rnd } from './util.mjs';
import { VIP, vipOch } from './ulush.mjs';
export { VIP, ulush, pulOf, pulList, pulPay } from './ulush.mjs';
const tgOfPk = pk => Number(String(pk || '').replace(/^tg:/, '')) || 0;

export const PUBLIC_USTPUL = {
  async 'web.vip.buy'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const u = await S.get('ust_' + s.tg);
    if (u?.holat === 'blok') return { err: 'noust' }; // 12.11 28-poll: VIP hammaga (talaba ham) — Premiumni o'z ichiga oladi
    const { planOf, teachersReceipt, paymeSiteOrder, vipNarx } = await import('./premium.mjs'); // premium ↔ ustpul halqasi: unit test (test/ustpul.unit.mjs) oddiy node da yuradi
    if (b.method === 'payme') {
      if (!(await rl(S, 'vb:' + s.tg, 5, 3600))) return { err: 'slow' };
      // 18.12: VIP muddati — b.plan 'm' | 'q' | 'y' (standart oylik)
      const vn = vipNarx(await planOf(S), ['q', 'y'].includes(b.plan) ? b.plan : 'm');
      return paymeSiteOrder(
        S,
        {
          id: 'V' + rnd(9),
          pk: 'tg:' + s.tg,
          gr: 'vip',
          name: String(u?.ism || s.name || 'Foydalanuvchi').slice(0, 80),
          amount: vn.amount,
          note: 'vip:' + vn.days,
        },
        '/kabinet/tolovlar?paid=', // 18.12: yangi sayt (eski /#/profil o'qilmaydi)
      );
    }
    const plan = await planOf(S);
    if (!plan.manual_on || !plan.manual) return { err: 'method' };
    if (!(await rl(S, 'vp:' + s.tg, 30, 60))) return { err: 'slow' }; // kutilayotgan buyurtma tekshiruvi ham D1 o'qishi
    const pk = 'tg:' + s.tg;
    const pend = await S.db
      .prepare("SELECT id, amount FROM pay WHERE pk = ? AND gr = 'vip' AND status = 'pending'")
      .bind(pk)
      .first();
    if (pend) return { ok: 1, id: pend.id, pending: 1, dup: 1, amount: pend.amount }; // takror bosish limitni yemaydi
    if (!(await rl(S, 'vb:' + s.tg, 3, 3600))) return { err: 'slow' };
    const o = {
      id: 'V' + rnd(9),
      name: String(u?.ism || s.name || 'Foydalanuvchi').slice(0, 80),
      note: 'vip:' + VIP.kun + (b.note ? ' | ' + String(b.note).slice(0, 150) : ''),
    };
    await S.db
      .prepare(
        "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, ?, 'vip', ?, 'manual', ?, 0, 'pending', ?, ?)",
      )
      .bind(o.id, pk, o.name, VIP.narx, o.note, now())
      .run();
    await teachersReceipt(
      S,
      o.id,
      { name: o.name, gr: u ? 'VIP ustoz' : 'VIP' },
      VIP.narx + ' · VIP 30 kun',
      null,
      false,
      o.note,
    );
    return { ok: 1, id: o.id, pending: 1, amount: VIP.narx };
  },
};

export const isVipOrder = o => o?.gr === 'vip' && /^vip:\d+/.test(o.note || '');
// orderPaid dan: avval VIP ochiladi (takror chaqiruvda xavfsiz), keyin buyurtma yopiladi — akPaid bilan bir xil tartib
export async function vipPaid(S, o, ext) {
  const tg = tgOfPk(o.pk),
    kun = Number(/^vip:(\d+)/.exec(o.note)?.[1]) || VIP.kun;
  const cur = await S.db.prepare('SELECT status FROM pay WHERE id = ?').bind(o.id).first();
  if (!tg || !cur || !['new', 'pending'].includes(cur.status)) return { ...o, status: cur?.status || o.status, dup: 1 };
  const u = await vipOch(S, tg, o.id, kun);
  const r = await S.db
    .prepare(
      "UPDATE pay SET status = 'paid', ext = COALESCE(?, ext), done = ? WHERE id = ? AND status IN ('new', 'pending')",
    )
    .bind(ext || null, now(), o.id)
    .run();
  if (!r.meta?.changes) return { ...o, dup: 1 };
  if (S.env?.OUTBOX)
    enqueue(S, [
      {
        m: 'sendMessage',
        p: {
          chat_id: tg,
          text:
            '✅ VIP faollashdi (' +
            kun +
            ' kun): Premiumdagi hamma imkoniyat ochiq' +
            (u?.tg ? '; ustozga sinf, talaba va AI cheksiz. doyse.uz/#/ustoz' : '. doyse.uz'),
        },
      },
    ]);
  return { ...o, status: 'paid', vip_until: u?.vip_until };
}
export function vipRejectNote(S, o) {
  const tg = tgOfPk(o.pk);
  if (!tg || !S.env?.OUTBOX) return;
  enqueue(S, [
    { m: 'sendMessage', p: { chat_id: tg, text: '❌ VIP to‘lovi tasdiqlanmadi. Savol bo‘lsa, shu botga yozing.' } },
  ]);
}
