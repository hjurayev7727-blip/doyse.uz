// doyse.uz — «Ustoz bo'lish» arizasi (8-poll, 1–6): ochiq platforma. Blanka saytda, ko'rib chiqish — bot (✅/❌, guruh tanlash) va sayt Admin paneli.
// kv: tq_<tg> = { tg, name, un, groups[], ts, src: 'sayt', tel, ish, ijt: [{t, u}], taklif, prem } — botdagi /start ustoz so'rovi bilan bir xil kalit.
// Premium — darhol ustoz (ust_<tg>, src/sinf.mjs), admin faqat xabar oladi; bepul — admin ✅ dan keyin.
import { who } from './sayt.mjs';
import { getUser, tchNotify, notifyTeachers } from './tg.mjs';
import { ustAdd, ijtClean } from './sinf.mjs';
import { now } from './util.mjs';
import { rl } from './sayt4.mjs';
import { ugPremium } from './sayt3.mjs';

const str = (v, n) =>
  Array.from(String(v ?? ''), c => (c < ' ' ? ' ' : c))
    .join('')
    .trim()
    .slice(0, n);
const telClean = v => {
  const d = String(v ?? '').replace(/\D/g, '');
  return d.length >= 9 && d.length <= 12 ? `+${d.length === 9 ? '998' + d : d}` : '';
};

export const PUBLIC_ARIZA = {
  async 'web.ustoz.ariza'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const u = await getUser(S, s.tg);
    if ((u && (u.r === 't' || u.r === 'w') && u.st === 'ok') || (await S.get('ust_' + s.tg))) return { err: 'have' };
    const name = str(b.name, 60),
      tel = telClean(b.tel),
      ish = str(b.ish, 120),
      taklif = str(b.taklif, 500),
      ijt = ijtClean(b.ijt);
    if (name.split(' ').filter(w => w.length >= 2).length < 2) return { err: 'name' };
    if (!tel) return { err: 'tel' };
    if (ish.length < 3) return { err: 'ish' };
    if (!(await rl(S, 'ua:' + s.tg, 3, 86400))) return { err: 'slow' }; // kuniga 3 ta ariza
    const prem = (await ugPremium(S, s.tg)) ? 1 : 0;
    const r = { tg: s.tg, name, un: '', groups: [], ts: now(), src: 'sayt', tel, ish, ijt, taklif, prem };
    if (prem) {
      await ustAdd(S, s.tg, { ...r, premOnly: 1 });
      await notifyTeachers(S, 'tAlert', {
        w: 'Ustoz',
        m: `⭐ Premium ustoz qo‘shildi: ${name}, ${ish}, ${tel}${ijt.length ? `\n${ijt.join('\n')}` : ''}${taklif ? `\n💬 ${taklif}` : ''}`,
      });
      return { ok: 1, prem, ustoz: 1 };
    }
    await S.set('tq_' + s.tg, r);
    await tchNotify(S, r);
    return { ok: 1, prem };
  },
  async 'web.ustoz.holat'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const u = await getUser(S, s.tg),
      q = await S.get('tq_' + s.tg);
    const ust = await S.get('ust_' + s.tg);
    return {
      ok: 1,
      ustoz: (u && (u.r === 't' || u.r === 'w') && u.st === 'ok') || ust?.holat === 'ok' ? 1 : 0,
      blok: ust?.holat === 'blok' ? 1 : 0,
      ariza: q ? { ts: q.ts } : null,
    };
  },
};
