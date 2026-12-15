// P5 (16.12): haftalik guruh ligasi — Dars guruhi (sinf.mjs sinfi yoki seminar guruhi), bo'lmasa do'stlar. Yangi hisob emas:
// XP o'sha `act` jadvalidan, hafta — umumiy reyting bilan bitta (engage.weekStart: dushanba 00:00, Toshkent), xp = 2 × to'g'ri javob.
// Ro'yxatni faqat a'zo ko'radi: guruh mijoz yuborgan id dan emas, serverdagi a'zolikdan topiladi. tg va pk mijozga chiqmaydi.
import { weekStart } from './engage.mjs';
import { friendMap, shortName } from './mini6.mjs';
import { who } from './sayt.mjs';
import { stokGet } from './stok.mjs';

const TOP = 10;
const json = L => JSON.stringify(L);

// Foydalanuvchi a'zo bo'lgan guruhlar: [{id, nom, tgs}] — 2 kishidan kam bo'lsa liga yo'q
async function guruhlar(S, w) {
  const out = [];
  if (w.tg) {
    const ids = (await S.get('clsj_' + w.tg)) || [];
    await S.load(ids.flatMap(id => ['cls_' + id, 'clsm_' + id]));
    for (const id of ids) {
      const c = await S.get('cls_' + id),
        M = ((await S.get('clsm_' + id)) || []).map(m => m.tg);
      if (c?.on && M.includes(w.tg)) out.push({ id, nom: c.nom, tgs: M }); // clsj_ ga ishonilmaydi: a'zolik ro'yxati — clsm_
    }
  }
  if (w.sgr) {
    const { results } = await S.db
      .prepare(
        "SELECT m.tg FROM mem m LEFT JOIN tg_user u ON u.tg = m.tg WHERE m.gr = ? AND m.tg IS NOT NULL AND COALESCE(u.r, 's') NOT IN ('t', 'w')",
      )
      .bind(w.sgr)
      .all();
    out.push({ id: 'g' + w.sgr, nom: w.sgr + '-guruh', tgs: results.map(r => r.tg) });
  }
  const L = out.filter(g => g.tgs.length > 1);
  if (L.length || !w.pk) return L;
  // Do'stlar — faqat guruhsizga (duel jadvalini o'qiydi, shuning uchun bekorga chaqirilmaydi)
  const pks = [...(await friendMap(S, w)).keys()];
  if (!pks.length || !w.tg) return [];
  const { results } = await S.db
    .prepare('SELECT DISTINCT tg FROM mem WHERE tg IS NOT NULL AND pk IN (SELECT value FROM json_each(?))')
    .bind(json(pks))
    .all();
  const tgs = [...new Set([w.tg, ...results.map(r => r.tg)])];
  return tgs.length > 1 ? [{ id: 'dost', nom: 'Do‘stlar', tgs }] : [];
}

export const PUBLIC_GLIGA = {
  async 'liga.hafta'(S, b) {
    const w = b.stok ? await stokGet(S, b.stok) : await who(S, b.token);
    if (!w) return { err: 'auth' };
    if (w.ko) return { ok: 1, guruhlar: [] };
    const G = await guruhlar(S, w);
    if (!G.length) return { ok: 1, guruhlar: [] };
    const g = b.id == null ? G[0] : G.find(x => x.id === String(b.id));
    if (!g) return { err: 'azo' };
    const { results } = await S.db
      .prepare(
        `WITH p AS (SELECT tg, pk FROM mem WHERE tg IN (SELECT value FROM json_each(?1))
           UNION SELECT tg, pk FROM tg_user WHERE pk IS NOT NULL AND tg IN (SELECT value FROM json_each(?1)))
         SELECT p.tg, COALESCE((SELECT MAX(name) FROM mem WHERE tg = p.tg), (SELECT name FROM tg_user WHERE tg = p.tg)) name, SUM(a.ok) ok
         FROM p LEFT JOIN act a ON a.pk = p.pk AND a.day >= ?2 GROUP BY p.tg`,
      )
      .bind(json(g.tgs), weekStart())
      .all();
    const L = results
      .map(r => ({ nom: shortName(r.name).name, xp: 2 * (r.ok || 0), men: r.tg === w.tg ? 1 : 0 }))
      .filter(x => x.xp || x.men)
      .sort((a, c) => c.xp - a.xp || c.men - a.men || a.nom.localeCompare(c.nom))
      .map((x, i) => ({ orin: i + 1, ...x }));
    return {
      ok: 1,
      guruhlar: G.map(x => ({ id: x.id, nom: x.nom })),
      id: g.id,
      list: L.filter(x => x.orin <= TOP || x.men),
    };
  },
};
