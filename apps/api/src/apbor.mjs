// 14.11 (8-poll): A+ Huquq foydalanuvchisi saytga birinchi kirganda so'roqsiz Abituriyent — A+ dagi ism va obunasi bilan.
// A+ /api/doyse 'exists' profil YARATMAYDI (boshqa amallar yaratadi). kv apx_<tg> = { has, t }: bor — qayta so'ralmaydi, yo'q — kuniga bir marta.
import { fioClean, fioReg } from './fio.mjs';
import { now } from './util.mjs';

export async function aplusAdopt(S, tg) {
  const env = S.env || {};
  if (!(tg > 0) || !env.APLUS_URL || !env.APLUS_SSO_SECRET) return null;
  const c = await S.get('apx_' + tg);
  if (c && (c.has || now() - c.t < 864e5)) return null;
  let j = null;
  try {
    const r = await fetch(env.APLUS_URL.replace(/\/$/, '') + '/api/doyse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-doyse-secret': env.APLUS_SSO_SECRET },
      body: JSON.stringify({ tg, a: 'exists' }),
    });
    j = await r.json();
  } catch {
    return null;
  }
  if (typeof j?.has !== 'boolean') return null; // eski A+ (bu amal yo'q) — hech narsa o'zgarmaydi
  await S.set('apx_' + tg, { has: j.has ? 1 : 0, t: now() });
  if (!j.has) return null;
  const ob = { b: 'abt', otm: '', kurs: 0, m: 'sert', sana: '', t: now() };
  await S.set('ob_' + tg, ob);
  const name = fioClean(j.name);
  if (name) await fioReg(S, tg, name);
  if (j.own_premium === true) await S.set('apr_' + tg, { until: Date.parse(j.premium_until || '') || now() + 864e5 });
  return { ...ob, nw: 1 }; // nw — faqat shu javobda: sayt Abituriyent bo'limini ochadi
}
