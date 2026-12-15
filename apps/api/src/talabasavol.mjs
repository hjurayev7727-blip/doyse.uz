// 16.12: talabalar savol yozadi — ustoz kod/havola beradi, talaba savol yuboradi, ustoz tasdiqlagani to'plamga tushadi.
// kv: tsv_<kod> — taklif {kod, tg, by, nom, ug, yop, t}; tsvl_<tg> — ustozning takliflari; tsq_<kod>_<xesh> — bitta savol
//     {id, tg, by, q, o, c, e, s, st: 'kut'|'ok'|'rad', tush: to'plamga tushgan, t}. Har savol alohida qatorda: 30 talaba birga yuborsa ham yo'qolmaydi.
import { toplamSaqla, toza, yangiId } from './kutubxona.mjs';
import { webWho } from './sayt.mjs';
import { rl } from './sayt4.mjs';
import { cleanName, kvUpdate, now, rnd, sha } from './util.mjs';

const KUNLIK = 10, // bitta talaba bitta taklifga kuniga
  JAMI = 300; // bitta taklifga jami
const kodOl = v =>
  String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
const parse = v => {
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
};
const savollar = async (S, kod) =>
  (
    (
      await S.db
        .prepare('SELECT v FROM kv WHERE k >= ? AND k < ?')
        .bind('tsq_' + kod + '_', 'tsq_' + kod + '_￿')
        .all()
    ).results || []
  )
    .map(r => parse(r.v))
    .filter(Boolean)
    .sort((a, b) => a.t - b.t);
/** Savolni tozalash va tekshirish: 2–4 to'la variant, to'g'ri javob belgilangan. */
export function savolOl(x) {
  const o = (Array.isArray(x?.o) ? x.o : []).slice(0, 4).map(v => toza(v, 160)),
    c = Number(x?.c),
    r = { q: toza(x?.q, 300), o, c, e: toza(x?.e, 400), s: toza(x?.s, 60) };
  const yaroqli =
    r.q.length >= 8 && o.length >= 2 && o.every(Boolean) && new Set(o.map(v => v.toLowerCase())).size === o.length;
  return yaroqli && Number.isInteger(c) && c >= 0 && c < o.length ? r : null;
}
async function ustozniki(S, b) {
  const s = await webWho(S, b);
  if (!s) return { err: 'auth' };
  const T = await S.get('tsv_' + kodOl(b.kod));
  return T && T.tg === s.tg ? { s, T } : { err: 'own' };
}
// Tasdiqlangan, lekin hali to'plamga tushmaganlar. Yangi to'plam 3 ta savoldan boshlanadi (o'yin kamida 3 savol so'raydi)
async function tushir(S, s, T) {
  const L = (await savollar(S, T.kod)).filter(x => x.st === 'ok' && !x.tush);
  if (!L.length) return { ok: 1 };
  if (L.length < 3 && !(await S.get('ug_' + T.ug))) return { ok: 1, qoldi: 3 - L.length };
  const r = await toplamSaqla(S, s, {
    id: T.ug,
    yangi: true,
    title: T.nom,
    items: L.map(({ q, o, c, e, s: m }) => ({ q, o, c, e, s: m })),
  });
  if (r.ok)
    for (const x of L) await kvUpdate(S, 'tsq_' + T.kod + '_' + x.id, null, y => (y ? { ...y, tush: 1 } : undefined));
  return r;
}

export const PUBLIC_TALABASAVOL = {
  async 'web.tsavol.yarat'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const nom = toza(b.nom, 80);
    if (nom.length < 3) return { err: 'title' };
    if (!(await rl(S, 'tsvy:' + s.tg, 20, 86400))) return { err: 'limit' };
    const ug = String(b.ug || '');
    if (ug) {
      const g = /^[a-z0-9]{6,12}$/.test(ug) && (await S.get('ug_' + ug));
      if (!g || g.tg !== s.tg || g.type !== 'quiz') return { err: 'own' };
    }
    const T = { kod: rnd(6), tg: s.tg, by: s.name, nom, ug: ug || yangiId(), yop: 0, t: now() };
    if (await S.get('tsv_' + T.kod)) return { err: 'limit' }; // 31^6 dan bir xil kod — deyarli bo'lmaydi, qayta bosiladi
    await S.set('tsv_' + T.kod, T);
    await kvUpdate(S, 'tsvl_' + s.tg, [], L => [T.kod, ...L].slice(0, 50));
    return { ok: 1, kod: T.kod };
  },
  async 'web.tsavol.royxat'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const L = ((await S.get('tsvl_' + s.tg)) || []).slice(0, 50),
      list = [];
    if (!L.length) return { ok: 1, list };
    await S.load(L.map(k => 'tsv_' + k));
    const r = await S.db
      .prepare(
        `SELECT substr(k, 5, 6) kod, COUNT(*) n, SUM(json_extract(v, '$.st') = 'kut') kut FROM kv
         WHERE k >= 'tsq_' AND k < 'tsq_\uffff' AND substr(k, 5, 6) IN (${L.map(() => '?').join(',')}) GROUP BY 1`,
      )
      .bind(...L)
      .all();
    const soni = new Map((r.results || []).map(x => [x.kod, x]));
    for (const kod of L) {
      const T = await S.get('tsv_' + kod);
      if (T) list.push({ kod, nom: T.nom, yop: T.yop, n: soni.get(kod)?.n || 0, kut: soni.get(kod)?.kut || 0 });
    }
    return { ok: 1, list };
  },
  async 'web.tsavol.bir'(S, b) {
    const r = await ustozniki(S, b);
    if (r.err) return r;
    const { T } = r,
      list = (await savollar(S, T.kod)).map(({ tg, ...x }) => x);
    return { ok: 1, kod: T.kod, nom: T.nom, yop: T.yop, ug: (await S.get('ug_' + T.ug)) ? T.ug : '', list };
  },
  async 'web.tsavol.yop'(S, b) {
    const r = await ustozniki(S, b);
    if (r.err) return r;
    await kvUpdate(S, 'tsv_' + r.T.kod, null, T => (T ? { ...T, yop: b.yop ? 1 : 0 } : undefined));
    return { ok: 1 };
  },
  // ha: 1 — tasdiq (x — ustoz tuzatgan varianti), 0 — rad. Tasdiq to'plamga saqlanmasa, savol yana navbatda qoladi
  async 'web.tsavol.hal'(S, b) {
    const r = await ustozniki(S, b);
    if (r.err) return r;
    const id = String(b.id || ''),
      k = 'tsq_' + r.T.kod + '_' + id;
    if (!/^[0-9a-f]{12}$/.test(id)) return { err: 'id' };
    const x = b.ha && b.x ? savolOl(b.x) : null;
    if (b.ha && b.x && !x) return { err: 'items' };
    let oldin = null;
    await kvUpdate(S, k, null, y => {
      oldin = y?.st === 'kut' ? y : null;
      return oldin ? { ...y, ...x, st: b.ha ? 'ok' : 'rad' } : undefined;
    });
    if (!oldin) return { err: 'id' };
    if (!b.ha) return { ok: 1 };
    const n = await tushir(S, r.s, r.T);
    if (n.err) await kvUpdate(S, k, null, y => (y?.st === 'ok' && !y.tush ? { ...y, st: 'kut' } : undefined));
    return n.err ? n : { ok: 1, ug: n.id || '', qoldi: n.qoldi || 0 };
  },
  // talaba tomoni
  async 'web.tsavol.och'(S, b) {
    const T = await S.get('tsv_' + kodOl(b.kod));
    if (!T) return { err: 'kod' };
    const s = await webWho(S, b),
      men = s ? (await savollar(S, T.kod)).filter(x => x.tg === s.tg).map(x => ({ q: x.q, st: x.st })) : [];
    return { ok: 1, kod: T.kod, nom: T.nom, by: cleanName(T.by), yop: T.yop, men };
  },
  async 'web.tsavol.yubor'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const T = await S.get('tsv_' + kodOl(b.kod));
    if (!T) return { err: 'kod' };
    if (T.yop) return { err: 'yopiq' };
    const x = savolOl(b.x);
    if (!x) return { err: 'items' };
    if (!(await rl(S, 'tsq:' + T.kod + ':' + s.tg, KUNLIK, 86400))) return { err: 'limit' };
    const n = await S.db
      .prepare('SELECT COUNT(*) n FROM kv WHERE k >= ? AND k < ?')
      .bind('tsq_' + T.kod + '_', 'tsq_' + T.kod + '_￿')
      .first();
    if ((n?.n || 0) >= JAMI) return { err: 'tola' };
    const id = (await sha(s.tg + '|' + x.q.toLowerCase())).slice(0, 12);
    let bor = false;
    await kvUpdate(S, 'tsq_' + T.kod + '_' + id, null, y => {
      bor = !!y;
      return y ? undefined : { id, tg: s.tg, by: cleanName(s.name), ...x, st: 'kut', t: now() };
    });
    return bor ? { err: 'bor' } : { ok: 1 };
  },
};
