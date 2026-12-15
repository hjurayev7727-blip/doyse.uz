// 16.12 (P7): talaba kazusli savol taklif qiladi — ustoz kod/havola beradi, «Takliflar»da tasdiqlaydi, tuzatadi yoki rad etadi.
// kv: tsv_<kod> — {kod, tg, by, nom, tp: to'plam id, yop, t}; tsvl_<tg> — ustozning kodlari; tsq_<kod>_<xesh> — bitta taklif
//     {id, tg, by, kz: kazus, q, j: javob, s: modda, x: noto'g'ri variantlar, st: 'kut'|'ok'|'rad', coin, t}. Har taklif alohida qatorda:
//     30 talaba birga yuborsa ham yo'qolmaydi. tsqc_<xesh> — shu savol uchun coin berilgan (boshqa kodda ham qayta berilmaydi).
import { SAVOL_MAX, toplamSaqla, toza, tplOl, yangiId } from './kutubxona.mjs';
import { memsOfTg } from './mem.mjs';
import { webWho } from './sayt.mjs';
import { rl } from './sayt4.mjs';
import { cleanName, kvUpdate, now, rnd, sha } from './util.mjs';
import { earnCoins } from './v33.mjs';

export const TAKLIF_COIN = 5; // tasdiqlangan har savol uchun talabaga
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
/** Taklifni tozalash va tekshirish: {v} yoki {err}. x — ustoz qo'shadigan noto'g'ri variantlar: bo'lsa — test, bo'lmasa — og'zaki savol. */
export function taklifOl(b) {
  const v = { kz: toza(b?.kz, 500), q: toza(b?.q, 500), j: toza(b?.j, 500), s: toza(b?.s, 60) };
  v.x = (Array.isArray(b?.x) ? b.x : [])
    .slice(0, 3)
    .map(o => toza(o, 500))
    .filter(Boolean);
  const O = [v.j, ...v.x];
  if (v.kz.length < 10 || v.q.length < 5 || !v.j || new Set(O.map(o => o.toLowerCase())).size < O.length)
    return { err: 'items' };
  const uzun =
    savolMatni(v).length > SAVOL_MAX.q ||
    (v.x.length ? O.some(o => o.length > SAVOL_MAX.o) : v.j.length > SAVOL_MAX.e - 62);
  return uzun ? { err: 'uzun' } : { v };
}
const savolMatni = v => v.kz + ' ' + v.q;
// to'g'ri javob har doim birinchi variant bo'lib qolmasin — o'rni tasodifiy
function tplga(v) {
  const bosh = { q: savolMatni(v), s: v.s, mu: v.by };
  if (!v.x.length) return { ...bosh, tur: 'og', e: v.j };
  const c = Math.floor(Math.random() * (v.x.length + 1));
  return { ...bosh, o: v.x.toSpliced(c, 0, v.j), c };
}
// Talaba coini — mavjud hamyon orqali, bir savolga bir marta. Fan profili yo'q bo'lsa — akkaunt hamyoniga (tg:, apbridge.mjs kabi)
async function coinBer(S, v) {
  let birinchi = false;
  await kvUpdate(S, 'tsqc_' + v.id, 0, y => {
    birinchi = !y;
    return y ? undefined : 1;
  });
  if (!birinchi) return 0;
  const pk = (await memsOfTg(S, v.tg))[0]?.pk || 'tg:' + v.tg;
  await earnCoins(S, pk, TAKLIF_COIN, 'Savol taklifi');
  return TAKLIF_COIN;
}
async function ustozniki(S, b) {
  const s = await webWho(S, b);
  if (!s) return { err: 'auth' };
  const T = await S.get('tsv_' + kodOl(b.kod));
  return T && T.tg === s.tg ? { s, T } : { err: 'own' };
}
export const PUBLIC_TALABASAVOL = {
  async 'web.tsavol.yarat'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const nom = toza(b.nom, 80);
    if (nom.length < 3) return { err: 'title' };
    if (!(await rl(S, 'tsvy:' + s.tg, 20, 86400))) return { err: 'limit' };
    if (b.tp && !(await tplOl(S, s.tg, b.tp))) return { err: 'own' };
    const T = { kod: rnd(6), tg: s.tg, by: s.name, nom, tp: b.tp || yangiId(), yop: 0, t: now() };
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
    return { ok: 1, kod: T.kod, nom: T.nom, yop: T.yop, tp: (await tplOl(S, T.tg, T.tp)) ? T.tp : '', list };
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
    const X = b.ha && b.x ? taklifOl(b.x) : {};
    if (X.err) return X;
    let v = null;
    await kvUpdate(S, k, null, y => {
      v = y?.st === 'kut' ? { ...y, ...X.v, st: b.ha ? 'ok' : 'rad' } : null;
      return v || undefined;
    });
    if (!v) return { err: 'id' };
    if (!b.ha) return { ok: 1 };
    const n = await toplamSaqla(S, r.s, { id: r.T.tp, yangi: true, title: r.T.nom, items: [tplga(v)] });
    if (n.err) {
      await kvUpdate(S, k, null, y => (y ? { ...y, st: 'kut' } : undefined));
      return n;
    }
    const coin = v.tg === r.s.tg ? 0 : await coinBer(S, v); // ustoz o'z savoli uchun coin olmaydi
    if (coin) await kvUpdate(S, k, null, y => (y ? { ...y, coin } : undefined));
    return { ok: 1, tp: n.id };
  },
  // talaba tomoni
  async 'web.tsavol.och'(S, b) {
    const T = await S.get('tsv_' + kodOl(b.kod));
    if (!T) return { err: 'kod' };
    const s = await webWho(S, b),
      men = s
        ? (await savollar(S, T.kod))
            .filter(x => x.tg === s.tg)
            .map(x => ({ q: savolMatni(x), st: x.st, coin: x.coin || 0 }))
        : [];
    return { ok: 1, kod: T.kod, nom: T.nom, by: cleanName(T.by), yop: T.yop, men };
  },
  async 'web.tsavol.yubor'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const T = await S.get('tsv_' + kodOl(b.kod));
    if (!T) return { err: 'kod' };
    if (T.yop) return { err: 'yopiq' };
    const { v, err } = taklifOl({ ...b.x, x: [] });
    if (err) return { err };
    if (!(await rl(S, 'tsq:' + T.kod + ':' + s.tg, KUNLIK, 86400))) return { err: 'limit' };
    const n = await S.db
      .prepare('SELECT COUNT(*) n FROM kv WHERE k >= ? AND k < ?')
      .bind('tsq_' + T.kod + '_', 'tsq_' + T.kod + '_￿')
      .first();
    if ((n?.n || 0) >= JAMI) return { err: 'tola' };
    const id = (await sha(s.tg + '|' + savolMatni(v).toLowerCase())).slice(0, 12);
    let bor = false;
    await kvUpdate(S, 'tsq_' + T.kod + '_' + id, null, y => {
      bor = !!y;
      return y ? undefined : { id, tg: s.tg, by: cleanName(s.name), ...v, st: 'kut', t: now() };
    });
    return bor ? { err: 'bor' } : { ok: 1 };
  },
};
