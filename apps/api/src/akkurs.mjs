// doyse.uz — Ekspert: Akademiya kurslarini sotish (24-poll + 10.11 4-poll). Obuna yo'q; 3 daraja; har kursning 1-moduli va «Kelajak yuristi» bepul.
// To'lov — mavjud qo'lda to'lov oqimi (pay jadvali, admin Telegram'da ✅/❌): id «K…», gr 'ak', pk 'tg:<tg>', days 0, note 'ak:<kod>:<daraja> | …'.
// Payme/Click/Stars ulanmagan (ular method bo'yicha K buyurtmani rad etadi). Optimal/Ekspert imtiyozlari (ustoz tekshiruvi, sessiya) — qo'lda beriladi.
// kv: akp_<tg>_<kod> = { d: daraja, t } — har kurs alohida kalit (bir vaqtdagi ikki tasdiq bir-birini o'chirmasin).
import { who } from './sayt.mjs';
import { planOf, teachersReceipt, paymeSiteOrder, extPrem } from './premium.mjs';
import { rl } from './sayt4.mjs';
import { enqueue } from './outbox.mjs';
import { now, rnd } from './util.mjs';
import { akademiya } from './akademiya.mjs';
import { akWaitList } from './akextra.mjs';
import { isAdminTg } from './auth.mjs';

export const AK_DARAJA = {
  asosiy: { n: 'Asosiy', narx: 149000, t: 'Barcha darslar, testlar va sertifikat' },
  optimal: { n: 'Optimal', narx: 249000, t: 'Asosiy + amaliy topshiriqlarni ustoz tekshiradi' },
  ekspert: { n: 'Ekspert', narx: 449000, t: 'Optimal + ustoz bilan shaxsiy sessiya' },
};
const RANK = ['asosiy', 'optimal', 'ekspert'];
const ID = /^[a-z0-9-]{1,40}$/;
export const FREE_KURS = new Set(['kelajak-yuristi']);
export const akFreeLesson = (kod, v) => FREE_KURS.has(kod) || Number(v?.modul) === 1; // 1-modul bepul — dars obyektidagi modul raqami bo'yicha
const akKey = (tg, kod) => 'akp_' + tg + '_' + kod;
export async function akOwned(S, tg) {
  if (!tg) return {};
  const p = 'akp_' + tg + '_',
    { results } = await S.db
      .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ?')
      .bind(p, p + '￿')
      .all();
  const o = {};
  for (const r of results || []) {
    try {
      o[r.k.slice(p.length)] = JSON.parse(r.v);
    } catch {
      /* buzilgan qator — o'tkaziladi */
    }
  }
  return o;
}
const str = (v, n) =>
  Array.from(String(v ?? ''), c => (c < ' ' ? ' ' : c))
    .join('')
    .trim()
    .slice(0, n);
const NOTE = /^ak:([a-z0-9-]+):(asosiy|optimal|ekspert)(?:\s|$)/;

// 13.11 8-poll: VIP obuna (ust_/vip_, A+ emas) Ekspert kurslarining hamma modulini ochadi; ustoz tekshiruvi/sessiya — alohida daraja bilan
export async function akAccess(S, tg, kod) {
  const own = await S.get(akKey(tg, kod));
  if (own) return own;
  if (isAdminTg(S, tg)) return { d: 'asosiy', admin: 1 }; // P9 (12.12): admin barcha kurslarni ochiq ko'radi
  return (await extPrem(S, tg, true)) ? { d: 'asosiy', vip: 1 } : null;
}

async function kursOf(S, kod) {
  const L = (await S.get('ak_list')) || [];
  return L.find(c => c.kod === kod) || null;
}

export const PUBLIC_AKKURS = {
  async 'web.ak.me'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const plan = await planOf(S),
      pend = await S.db
        .prepare("SELECT note FROM pay WHERE pk = ? AND gr = 'ak' AND status = 'pending'")
        .bind('tg:' + s.tg)
        .all();
    const kurslar = await akOwned(S, s.tg),
      vip = (await extPrem(S, s.tg, true)) || isAdminTg(S, s.tg) ? 1 : 0;
    if (vip)
      for (const c of (await S.get('ak_list')) || [])
        if (c.tayyor && !FREE_KURS.has(c.kod) && !kurslar[c.kod]) kurslar[c.kod] = { d: 'asosiy', vip: 1 };
    return {
      ok: 1,
      kurslar,
      vip,
      me: {
        n: String(s.name || '')
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .join(' ')
          .slice(0, 40),
        id: s.tg,
      },
      daraja: AK_DARAJA,
      manual: plan.manual_on ? plan.manual || '' : '',
      kutish: (pend.results || []).map(r => NOTE.exec(r.note || '')?.[1]).filter(Boolean),
      wl: await akWaitList(S, s.tg),
    };
  },
  async 'web.ak.dars'(S, b) {
    // yopiq dars (yoki dars='' — to'liq kurs: yakuniy test bilan) — faqat sotib olganga, edge keshsiz
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const kod = String(b.kod || ''),
      dars = String(b.dars || '');
    if (!ID.test(kod) || (dars && !ID.test(dars))) return { err: 'id' };
    if (!(await akAccess(S, s.tg, kod))) {
      if (!dars) return { err: 'lock' };
      const v = await akademiya(S, kod, dars, true);
      return v.ok && akFreeLesson(kod, v.dars) ? v : { err: 'lock' };
    }
    return akademiya(S, kod, dars, true);
  },
  async 'web.ak.buy'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const kod = String(b.kod || ''),
      d = String(b.daraja || '');
    if (!ID.test(kod) || !AK_DARAJA[d]) return { err: 'args' };
    const c = await kursOf(S, kod);
    if (!c?.tayyor || FREE_KURS.has(kod)) return { err: 'kurs' };
    const own = await S.get(akKey(s.tg, kod));
    if (own && RANK.indexOf(own.d) >= RANK.indexOf(d)) return { err: 'owned' };
    const pay = b.method === 'payme',
      plan = await planOf(S);
    if (!pay && (!plan.manual_on || !plan.manual)) return { err: 'method' };
    if (!(await rl(S, 'akb:' + s.tg, pay ? 6 : 3, 3600))) return { err: 'slow' };
    const pk = 'tg:' + s.tg;
    if (pay)
      return paymeSiteOrder(
        S,
        {
          id: 'K' + rnd(9),
          pk,
          gr: 'ak',
          name: str(s.name, 80) || 'Sayt',
          amount: AK_DARAJA[d].narx - (own ? AK_DARAJA[own.d].narx : 0),
          note: 'ak:' + kod + ':' + d,
        },
        '/#/akademiya/' + kod + '?paid=',
      ); // 12.11 28-poll: saytda Payme
    // bitta kursga bitta kutilayotgan buyurtma: boshqa daraja so'ralsa — eskisi bekor qilinib, yangisi yoziladi
    const pend = await S.db
      .prepare("SELECT id, note, amount FROM pay WHERE pk = ? AND gr = 'ak' AND status = 'pending' AND note LIKE ?")
      .bind(pk, 'ak:' + kod + ':%')
      .first();
    if (pend && NOTE.exec(pend.note || '')?.[2] === d)
      return { ok: 1, id: pend.id, pending: 1, dup: 1, amount: pend.amount };
    if (pend)
      await S.db
        .prepare(
          "UPDATE pay SET status = 'cancel', note = note || ' | boshqa daraja tanlandi', done = ? WHERE id = ? AND status = 'pending'",
        )
        .bind(now(), pend.id)
        .run();
    const amount = AK_DARAJA[d].narx - (own ? AK_DARAJA[own.d].narx : 0); // yuqori darajaga o'tish — farqi to'lanadi
    const o = {
      id: 'K' + rnd(9),
      name: str(s.name, 80) || 'Sayt',
      note: 'ak:' + kod + ':' + d + (b.note ? ' | ' + str(b.note, 150) : ''),
    };
    await S.db
      .prepare(
        "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, ?, 'ak', ?, 'manual', ?, 0, 'pending', ?, ?)",
      )
      .bind(o.id, pk, o.name, amount, o.note, now())
      .run();
    await teachersReceipt(
      S,
      o.id,
      { name: o.name, gr: 'Akademiya' },
      amount + ' · ' + c.nom + ' (' + AK_DARAJA[d].n + ')',
      null,
      false,
      o.note,
    );
    return { ok: 1, id: o.id, pending: 1, amount };
  },
};

export const isAkOrder = o => o?.gr === 'ak' && NOTE.test(o.note || '');
// orderPaid (premium.mjs) dan, holat «paid» ga o'tishidan OLDIN: avval kurs ochiladi (takror chaqiruvda ham xavfsiz), so'ng buyurtma yopiladi.
export async function akPaid(S, o, ext) {
  const m = NOTE.exec(o.note || ''),
    tg = Number(String(o.pk).replace(/^tg:/, ''));
  if (!m || !tg) throw new Error('ak order: ' + o.id);
  const cur = await S.db.prepare('SELECT status FROM pay WHERE id = ?').bind(o.id).first();
  if (!cur || !['new', 'pending'].includes(cur.status)) return { ...o, status: cur?.status || o.status, dup: 1 };
  const k = akKey(tg, m[1]),
    had = await S.get(k);
  if (!had || RANK.indexOf(m[2]) > RANK.indexOf(had.d)) await S.set(k, { d: m[2], t: now() }); // pastroq daraja tasdig'i yuqorisini tushirmasin
  const r = await S.db
    .prepare(
      "UPDATE pay SET status = 'paid', ext = COALESCE(?, ext), done = ? WHERE id = ? AND status IN ('new', 'pending')",
    )
    .bind(ext || null, now(), o.id)
    .run();
  if (!r.meta?.changes) return { ...o, dup: 1 };
  const c = await kursOf(S, m[1]),
    nom = (c?.nom || m[1]) + ' (' + AK_DARAJA[m[2]].n + ')';
  if (S.env?.OUTBOX)
    enqueue(S, [
      {
        m: 'sendMessage',
        p: {
          chat_id: tg,
          text:
            '✅ Akademiya: «' +
            (c?.nom || m[1]) +
            '» kursi ochildi (' +
            AK_DARAJA[m[2]].n +
            '). doyse.uz/#/kurs/' +
            m[1],
        },
      },
    ]);
  return { ...o, status: 'paid', kurs: nom };
}
// kurs buyurtmasi rad etildi — sayt foydalanuvchisiga Telegram xabari (tgu da yo'q)
export function akRejectNote(S, o) {
  const tg = Number(String(o.pk).replace(/^tg:/, ''));
  if (!tg || !S.env?.OUTBOX) return;
  enqueue(S, [
    {
      m: 'sendMessage',
      p: { chat_id: tg, text: '❌ Akademiya to‘lovi tasdiqlanmadi. Savol bo‘lsa, shu botga yozing.' },
    },
  ]);
}
