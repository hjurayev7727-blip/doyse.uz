// v11: shtab «Lidlar» — botdagi barcha foydalanuvchilar (ro'yxat bosqichi, telefon, guruh, faollik, obuna, to'lov urinishlari)
// va cron qismlarini qo'lda ishga tushirish (test/tekshiruv).
import { now, dayTK } from './util.mjs';
import { engageHourly } from './engage.mjs';
import { contestHourly, contestFinish, contestId } from './center.mjs';
import { seriesTick } from './series.mjs';

export const ADMIN_LEADS = {
  // v14: sahifalab (off; 1000 tadan) — ro'yxat va Excel eksport 3000 bilan kesilmaydi
  async 'leads.list'(S, b) {
    const off = Math.max(0, Number(b?.off) || 0),
      LIM = 1000;
    const { results } = await S.db
      .prepare(`SELECT u.tg, u.r, u.st, u.lang, u.phone, u.gr, u.name, u.pk, u.ts, u.seen, u.blocked,
        s.until, s.src, s.trial,
        (SELECT MAX(day) FROM act WHERE pk = u.pk) last, (SELECT COALESCE(SUM(n),0) FROM act WHERE pk = u.pk) n,
        (SELECT GROUP_CONCAT(method || ':' || status, ',') FROM pay WHERE pk = u.pk) pays,
        (SELECT by_tg FROM ref WHERE pk = u.pk) ref
      FROM tg_user u LEFT JOIN sub s ON s.pk = u.pk WHERE u.r = 's' ORDER BY u.ts DESC, u.tg LIMIT ? OFFSET ?`)
      .bind(LIM, off)
      .all();
    const t = now();
    return {
      ok: 1,
      now: t,
      next: results.length === LIM ? off + LIM : null,
      list: results.map(x => ({
        tg: x.tg,
        name: x.name || '',
        phone: x.phone || '',
        gr: x.gr || '',
        lang: x.lang,
        reg: x.st === 'ok' ? 1 : 0,
        step: x.st || '',
        ts: x.ts,
        seen: x.seen,
        blocked: x.blocked,
        last: x.last || '',
        n: x.n,
        prem:
          x.until > t
            ? x.src === 'trial'
              ? 'sinov'
              : 'premium'
            : x.until
              ? x.trial
                ? 'sinov tugagan'
                : 'tugagan'
              : '',
        until: x.until || 0,
        pays: x.pays || '',
        ref: x.ref || '',
      })),
    };
  },
  // Qo'lda ishga tushirish: part = engage | contest | finish; h/dow — soat va hafta kunini «soxtalash» (faqat test)
  async 'engage.run'(S, b) {
    const f = { h: Number(b.h), dow: Number(b.dow ?? new Date(now() + 5 * 3600e3).getUTCDay()) };
    if (b.part === 'contest') return { ok: 1, ...(await contestHourly(S, f)) };
    if (b.part === 'tick') {
      // test: taymer signalini darhol yuborish
      const r = await S.db
        .prepare('SELECT v FROM kv WHERE k = ?')
        .bind('sr_' + Number(b.chat))
        .first();
      if (!r) return { err: 'none' };
      const st = JSON.parse(r.v);
      await seriesTick(S, { chat: st.chat, sid: st.id, i: st.i });
      return { ok: 1, i: st.i };
    }
    if (b.part === 'finish') {
      const cid = String(b.cid || contestId());
      return { ok: 1, ...(await contestFinish(S, cid, true, !cid.includes('_'))) };
    } // arena fani (c…_dhn) — guruh chatlariga e'lonsiz
    return { ok: 1, ...(await engageHourly(S, f)) };
  },
};
