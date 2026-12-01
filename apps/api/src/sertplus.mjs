// DOY-0041 (egasi 12-poll, 01.12.2026): Milliy sertifikat tayyorlovi — «Kun savoli» (tanga + seriya) va variant xatolari tahlili.
// Savollar A+ jadvallarida (questions/topics/attempts — shu D1): Sertifikat bazasi «hujjat-*» (40 qonun) va «sert-*» (darslar).
//   sert.kun     — bugungi savol (hammaga bir xil) va foydalanuvchi seriyasi
//   sert.kunjav  — javob: kuniga bir marta; to'g'ri — tanga, 7 kunlik seriyada bonus
//   sert.apxato  — yakunlangan A+ urinishining to'g'ri javoblari va izohlari (tugamaganda berilmaydi)
//   sert.giper   — GIPER dasturi kunlik materiali (faqat Premium; R2 «giper/NN.html», scripts/giper-r2.py)
import { webWho } from './sayt.mjs';
import { earnCoins } from './v33.mjs';
import { dayTK } from './util.mjs';
import { ugPremium } from './sayt3.mjs';

const KUN_COIN = 5,
  SERIYA_BONUS = 20;
const J = (s, d = null) => {
  try {
    return s == null ? d : JSON.parse(s);
  } catch {
    return d;
  }
};
const BAZA =
  "FROM questions q JOIN topics t ON t.id = q.topic_id WHERE q.status = 'published' AND q.pool = 'practice' AND q.type = 'single' AND (t.slug LIKE 'hujjat-%' OR t.slug LIKE 'sert-%')";
// kun raqamidan barqaror indeks (hammaga bir xil savol)
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

async function kunSavol(S, day) {
  const n = (await S.db.prepare('SELECT COUNT(*) n ' + BAZA).first())?.n || 0;
  if (!n) return null;
  return S.db
    .prepare(
      'SELECT q.id, q.stem, q.context, q.payload, q.answer, q.explanation, t.title tm ' +
        BAZA +
        ' ORDER BY q.id LIMIT 1 OFFSET ?',
    )
    .bind(hash('kun' + day) % n)
    .first();
}
async function pkOf(S, who) {
  return (
    who?.pk || (who?.tg ? (await S.db.prepare('SELECT pk FROM tg_user WHERE tg = ?').bind(who.tg).first())?.pk : null)
  );
}
const yesterday = day => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
// seriya: bugun yoki kecha javob berilgan bo'lsa davom etadi
export const seriya = (st, day) => (st && (st.d === day || st.d === yesterday(day)) ? st.n : 0);

export const PUBLIC_SERTPLUS = {
  async 'sert.kun'(S, b) {
    const day = dayTK(),
      q = await kunSavol(S, day);
    if (!q) return { err: 'empty' };
    const pk = await pkOf(S, await webWho(S, b)),
      st = pk ? await S.get('skun:' + pk) : null,
      done = st && st.d === day ? st.a : null;
    const P = J(q.payload, {});
    return {
      ok: 1,
      day,
      q: {
        id: q.id,
        stem: q.stem,
        context: q.context,
        options: P.options || [],
        statements: P.statements || null,
        tm: q.tm,
      },
      seriya: seriya(st, day),
      ...(done ? { javob: done, c: J(q.answer, {}).index, iz: q.explanation } : {}),
    };
  },
  async 'sert.kunjav'(S, b) {
    const who = await webWho(S, b),
      pk = await pkOf(S, who);
    if (!pk) return { err: 'auth' };
    const day = dayTK(),
      q = await kunSavol(S, day),
      i = Number(b.i);
    if (!q || Number(b.id) !== q.id) return { err: 'eski' };
    if (!Number.isInteger(i) || i < 0) return { err: 'args' };
    const st = (await S.get('skun:' + pk)) || null;
    if (st && st.d === day) return { err: 'takror' };
    const c = J(q.answer, {}).index,
      ok = i === c,
      n = seriya(st, day) + 1;
    await S.set('skun:' + pk, { d: day, n, a: { i, ok } });
    let coin = 0;
    if (ok) coin += +(await earnCoins(S, pk, KUN_COIN, 'Kun savoli')) || 0;
    if (n % 7 === 0) coin += +(await earnCoins(S, pk, SERIYA_BONUS, 'Kun savoli: 7 kunlik seriya')) || 0;
    return { ok: 1, togri: ok, c, iz: q.explanation, seriya: n, coin };
  },
  async 'sert.apxato'(S, b) {
    const id = String(b.attempt || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return { err: 'args' };
    const at = await S.db.prepare('SELECT question_ids, plan, finished_at FROM attempts WHERE id = ?').bind(id).first();
    if (!at?.finished_at) return { err: 'not_finished' }; // javoblar faqat yakunlangan urinishda
    const plan = J(at.plan, []),
      ids = (plan.length ? plan.map(p => p.q) : J(at.question_ids, [])).map(Number).filter(Boolean).slice(0, 120);
    if (!ids.length) return { ok: 1, list: [] };
    const R = await S.db
      .prepare(
        `SELECT q.id, q.answer, q.explanation, q.source_note, t.slug, t.title FROM questions q LEFT JOIN topics t ON t.id = q.topic_id WHERE q.id IN (${ids.map(() => '?').join(',')})`,
      )
      .bind(...ids)
      .all();
    return { ok: 1, list: (R.results || []).map(r => ({ ...r, answer: J(r.answer, {}) })) };
  },
  async 'sert.giper'(S, b) {
    const n = Number(b.n);
    if (!Number.isInteger(n) || n < 1 || n > 28) return { err: 'args' };
    const who = await webWho(S, b);
    if (!who?.tg) return { err: 'auth' };
    if (!(await ugPremium(S, who.tg))) return { err: 'premium' };
    const o = await S.env.VID?.get('giper/' + String(n).padStart(2, '0') + '.html');
    return o ? { ok: 1, html: await o.text() } : { err: 'none' };
  },
};
