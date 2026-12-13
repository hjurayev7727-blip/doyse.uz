// 12.12 (Sultan): kitob yuklab berilmaydi — saytda o'qiladi yoki sotib olinadi.
// Elektron: sayt to'lovi (Payme; yoqilmagan bo'lsa qo'lda tasdiq) → kv «kb_<id>_<tg>» → o'quvchida to'liq kitob ochiladi.
// Bosma: ism, telefon, manzil, soni → adminlarga Telegram xabari. Narxlar sultonjuraev.uz/kitoblar dagi bilan bir xil.
import { webWho } from './sayt.mjs';
import { planOf, teachersReceipt, paymeSiteOrder, manualText } from './premium.mjs';
import { adminRows } from './auth.mjs';
import { rl } from './sayt4.mjs';
import { enqueue } from './outbox.mjs';
import { now, rnd, str, miniUrl } from './util.mjs';

export const KITOB_NARX = {
  'qonunchilik-1': { nom: 'Qonunchilik to‘plami, 1-qism', pdf: 5000, rangli: 55000, 'oq-qora': 45000 },
  'qonunchilik-2': { nom: 'Qonunchilik to‘plami, 2-qism', pdf: 5000, rangli: 55000, 'oq-qora': 45000 },
  dha: { nom: 'Davlat va huquq asoslari', pdf: 5000, rangli: 35000, 'oq-qora': 25000 },
};
const NOTE = /^kb:(qonunchilik-1|qonunchilik-2|dha)$/;
const kbKey = (id, tg) => 'kb_' + id + '_' + tg;
const so = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘m';
export const kitobOlinganmi = async (S, tg, id) =>
  !!(await S.db?.prepare('SELECT 1 FROM kv WHERE k = ?').bind(kbKey(id, tg)).first());

export const PUBLIC_KITOBSOT = {
  async 'web.kitob.buy'(S, b) {
    const s = await webWho(S, b);
    if (!s?.tg) return { err: 'auth' };
    const id = String(b.id || '');
    if (!Object.hasOwn(KITOB_NARX, id)) return { err: 'k' };
    if (await kitobOlinganmi(S, s.tg, id)) return { err: 'owned' };
    const pay = b.method !== 'manual',
      plan = await planOf(S);
    if (!(await rl(S, 'kbb:' + s.tg, pay ? 6 : 3, 3600))) return { err: 'slow' };
    const pk = 'tg:' + s.tg,
      name = str(s.name, 80) || 'Sayt',
      amount = KITOB_NARX[id].pdf;
    if (pay) {
      const r = await paymeSiteOrder(
        S,
        { id: 'B' + rnd(9), pk, gr: 'kb', name, amount, note: 'kb:' + id },
        '/kitob/' + id + '?paid=',
      );
      if (r.err !== 'method') return r;
      if (!plan.manual_on || !plan.manual) return { err: 'method' };
    } else if (!plan.manual_on || !plan.manual) return { err: 'method' };
    // Payme yoqilmagan: qo'lda to'lov — bitta kitobga bitta kutilayotgan buyurtma
    const pend = await S.db
      .prepare("SELECT id, amount FROM pay WHERE pk = ? AND gr = 'kb' AND status = 'pending' AND note = ?")
      .bind(pk, 'kb:' + id)
      .first();
    if (pend)
      return {
        ok: 1,
        id: pend.id,
        pending: 1,
        dup: 1,
        amount: pend.amount,
        karta: manualText(plan.manual, plan, amount),
      };
    const oid = 'B' + rnd(9);
    await S.db
      .prepare(
        "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, ?, 'kb', ?, 'manual', ?, 0, 'pending', ?, ?)",
      )
      .bind(oid, pk, name, amount, 'kb:' + id, now())
      .run();
    await teachersReceipt(
      S,
      oid,
      { name, gr: 'Kitob' },
      amount + ' · ' + KITOB_NARX[id].nom + ' (elektron)',
      null,
      false,
    );
    return { ok: 1, id: oid, pending: 1, amount, karta: manualText(plan.manual, plan, amount) };
  },
  async 'web.kitob.bosma'(S, b) {
    const s = await webWho(S, b);
    if (!s?.tg) return { err: 'auth' };
    const id = String(b.id || ''),
      tur = String(b.tur || '');
    if (!Object.hasOwn(KITOB_NARX, id) || (tur !== 'rangli' && tur !== 'oq-qora')) return { err: 'args' };
    const ism = str(b.ism, 80).trim(),
      tel = str(b.tel, 30).trim(),
      manzil = str(b.manzil, 200).trim(),
      soni = Math.max(1, Math.min(50, Math.floor(Number(b.soni)) || 1));
    if (!ism || !manzil || !/^[+\d][\d\s()-]{6,}$/.test(tel)) return { err: 'forma' };
    if (!(await rl(S, 'kbo:' + s.tg, 4, 3600))) return { err: 'slow' };
    const jami = KITOB_NARX[id][tur] * soni, // 12.12: yetkazish narx ichida
      oid = 'Q' + rnd(9), // 13.12: 'P' — Ilmiy agent Payme prefiksi edi, bosma buyurtma to'lanmasdi
      d = { id, tur, soni, jami, ism, tel, manzil, tg: s.tg, t: now() };
    await S.set('kbo_' + oid, d);
    // 12.12 (Sultan): bosma ham Payme orqali — bitta oynada manzil, keyin to'lov; buyurtma adminga to'langandan keyin boradi
    const r = await paymeSiteOrder(
      S,
      { id: oid, pk: 'tg:' + s.tg, gr: 'kbb', name: str(s.name, 80) || ism, amount: jami, note: 'kbb:' + id },
      '/kitob/' + id + '?bosma=',
    );
    if (r.url) return { ok: 1, id: oid, jami, url: r.url };
    // Payme o'chiq bo'lsa — buyurtma to'lanmagan holda adminga boradi, telefon orqali kelishiladi
    adminBosma(S, oid, d, false);
    return { ok: 1, id: oid, jami, tolanmagan: 1 };
  },
};

async function adminBosma(S, oid, d, tolandi) {
  if (!S.env?.OUTBOX) return;
  const text =
    (tolandi ? '✅ TO‘LANGAN bosma kitob buyurtmasi #' : '📦 Bosma kitob buyurtmasi (to‘lanmagan) #') +
    oid +
    '\n' +
    KITOB_NARX[d.id].nom +
    ' · ' +
    d.tur +
    ' · ' +
    d.soni +
    ' dona · ' +
    so(d.jami) +
    '\nIsm: ' +
    d.ism +
    '\nTelefon: ' +
    d.tel +
    '\nManzil: ' +
    d.manzil +
    '\nTelegram ID: ' +
    d.tg;
  enqueue(
    S,
    (await adminRows(S)).map(a => ({ m: 'sendMessage', p: { chat_id: a.tg, text } })),
  );
}

export const isKbbOrder = o => o?.gr === 'kbb' && /^kbb:/.test(o.note || '');
// Bosma buyurtma to'landi (orderPaid): buyurtma yopiladi, adminga manzil bilan xabar, o'quvchiga tasdiq.
export async function kbbPaid(S, o, ext) {
  const r = await S.db
    .prepare(
      "UPDATE pay SET status = 'paid', ext = COALESCE(?, ext), done = ? WHERE id = ? AND status IN ('new', 'pending')",
    )
    .bind(ext || null, now(), o.id)
    .run();
  if (!r.meta?.changes) return { ...o, dup: 1 };
  const d = await S.get('kbo_' + o.id);
  if (d) await adminBosma(S, o.id, d, true);
  const tg = Number(String(o.pk).replace(/^tg:/, ''));
  if (tg && S.env?.OUTBOX)
    enqueue(S, [
      {
        m: 'sendMessage',
        p: {
          chat_id: tg,
          text: '✅ Bosma kitob buyurtmasi #' + o.id + ' to‘landi. Kitob ko‘rsatilgan manzilga yuboriladi.',
        },
      },
    ]);
  return { ...o, status: 'paid', kurs: 'Bosma kitob' };
}

export const isKbOrder = o => o?.gr === 'kb' && NOTE.test(o.note || '');
// orderPaid (premium.mjs) dan: avval kitob ochiladi (takror chaqiruvda ham xavfsiz), so'ng buyurtma yopiladi.
export async function kbPaid(S, o, ext) {
  const m = NOTE.exec(o.note || ''),
    tg = Number(String(o.pk).replace(/^tg:/, ''));
  if (!m || !tg) throw new Error('kb order: ' + o.id);
  const cur = await S.db.prepare('SELECT status FROM pay WHERE id = ?').bind(o.id).first();
  if (!cur || !['new', 'pending'].includes(cur.status)) return { ...o, status: cur?.status || o.status, dup: 1 };
  await S.set(kbKey(m[1], tg), { o: o.id, t: now() });
  const r = await S.db
    .prepare(
      "UPDATE pay SET status = 'paid', ext = COALESCE(?, ext), done = ? WHERE id = ? AND status IN ('new', 'pending')",
    )
    .bind(ext || null, now(), o.id)
    .run();
  if (!r.meta?.changes) return { ...o, dup: 1 };
  const nom = KITOB_NARX[m[1]].nom;
  if (S.env?.OUTBOX)
    enqueue(S, [
      {
        m: 'sendMessage',
        p: {
          chat_id: tg,
          text: '✅ «' + nom + '» to‘liq ochildi. Saytda ham o‘qish mumkin: doyse.uz/kitob/' + m[1],
          reply_markup: {
            inline_keyboard: [[{ text: 'Kitobni ochish', web_app: { url: miniUrl(S.env, '/kitob/' + m[1]) } }]],
          }, // 13.12
        },
      },
    ]);
  return { ...o, status: 'paid', kurs: 'Kitob: ' + nom };
}
export function kbRejectNote(S, o) {
  const tg = Number(String(o.pk).replace(/^tg:/, ''));
  if (!tg || !S.env?.OUTBOX) return;
  enqueue(S, [
    { m: 'sendMessage', p: { chat_id: tg, text: '❌ Kitob to‘lovi tasdiqlanmadi. Savol bo‘lsa, shu botga yozing.' } },
  ]);
}
