// doyse.uz — onboarding (28-poll, 24-savol): bosqich → OTM va kurs → maqsad va imtihon sanasi. Profilga (Telegram akkaunt) saqlanadi.
// kv: ob_<tg> = { b: 'abt'|'tal'|'ust'|'eks', otm, kurs: 0–4 (faqat talaba), m — maqsad, sana: 'YYYY-MM-DD'|'', t }
import { who } from './sayt.mjs';
import { now } from './util.mjs';
import { rl } from './sayt4.mjs';

const str = (v, n) =>
  Array.from(String(v ?? ''), c => (c < ' ' ? ' ' : c))
    .join('')
    .trim()
    .slice(0, n);
const B = ['abt', 'tal', 'ust', 'eks'],
  M = ['sert', 'otm', 'imt', 'bilim', 'dars', 'soha', 'ish']; // 24-poll: 4 rol
export const obGet = (S, tg) => S.get('ob_' + tg);

function obClean(o) {
  const b = B.includes(o?.b) ? o.b : null;
  if (!b) return null;
  const kurs = Math.max(0, Math.min(4, Number(o.kurs) | 0)),
    m = M.includes(o.m) ? o.m : 'bilim';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(o.sana || '')) ? new Date(o.sana + 'T00:00:00Z').getTime() : 0;
  const sana = d && d > now() - 864e5 && d < now() + 2 * 365 * 864e5 ? String(o.sana) : ''; // o'tmish va 2 yildan uzoq sana qabul qilinmaydi
  return { b, otm: str(o.otm, 80), kurs: b === 'tal' ? kurs : 0, m, sana, t: now() };
}

export const PUBLIC_ONBOARD = {
  async 'web.ob.set'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const ob = obClean(b.ob);
    if (!ob) return { err: 'b' };
    if (!(await rl(S, 'ob:' + s.tg, 10, 3600))) return { err: 'slow' };
    await S.set('ob_' + s.tg, ob);
    return { ok: 1, ob };
  },
};
