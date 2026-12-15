// Natija va nazorat (16.12.2026): talaba × savol surati, savollar manbasi (vazifa, varaqa, nazorat) va individual nazorat ishi.
// kv: drm_sur_<kod>_<k>      dars xonasidagi k-o'yin surati { qs, a: { pid: belgilar } } — xona o'chgach ops.mjs o'zi tozalaydi (drm_)
//     ntq_<ustoz>_<run>      o'tkazish savollari (kaliti bilan); run.rows[].a — shu tartibdagi belgilar
//     ntz_<id>               nazorat { id, tg, title, qs, tm (daqiqa, 0 — cheksiz), c, until | kod, les, i }
//     ntk_<kod>_<bosqich>    darsdagi nazorat bosqichi → nazorat id
//     nta_<id>_<kim>         urinish { n, tg, t: savollar tartibi, v: variantlar tartibi, a: { savol: variant }, t0, f, fs, y, ok }
// Belgi: 1 to'g'ri · 0 xato · . javobsiz · - qatnashmagan · ? faqat umumiy son ma'lum (zanjir xonasi)
import { who, oyinGet } from './sayt.mjs';
import { now, rnd, kvUpdate } from './util.mjs';
import { kvRange, parse, taskGroups } from './sayt3.mjs';
import { rl } from './sayt4.mjs';
import { berilgan, right } from './shoh.mjs';

const ABC = 'abcdefghijkmnpqrstuvwxyz23456789',
  toza = v => String(v || '').replace(/[^a-z0-9]/g, ''),
  shuf = L =>
    L.map(x => [crypto.getRandomValues(new Uint32Array(1))[0], x])
      .sort((a, c) => a[0] - c[0])
      .map(x => x[1]);
export const testmi = Q => Array.isArray(Q?.o) && !Q.tur && !Q.w && Number.isInteger(Q.c);
export const togri = Q =>
  String(
    Q.w
      ? [].concat(Q.w).join(' / ')
      : Q.tur === 'sl'
        ? Q.v
        : Q.tur === 'tr'
          ? Q.o.join(' → ')
          : (Q.o?.[Q.c] ?? Q.j ?? ''),
  );

/* ---------- dars o'yinlari surati ---------- */
export function suratYasa(R, P) {
  const I = R.chain || !R.qs ? [] : berilgan(R).filter(i => R.qs[i].tur !== 'so' && R.qs[i].tur !== 'bu');
  const a = {};
  for (const [pid, p] of P) a[pid] = I.map(i => (p.a?.[i] == null ? '.' : right(R.qs[i], p.a[i]) ? '1' : '0')).join('');
  return { qs: I.map(i => R.qs[i]), a };
}
const surKey = (code, k) => 'drm_sur_' + code + '_' + k;
// Keyingi o'yin ochilganda dvigatel javoblarni tozalaydi (reseedPlayers) — shuning uchun tugagan o'yin shu paytgacha saqlanadi
export async function suratOl(S, code, tg) {
  const R = code ? await S.get('lr_' + code) : null;
  if (!R || R.host !== tg || R.chain || R.mode || !R.qs) return;
  const k = (R.otgan || []).length,
    bor = await S.get(surKey(code, k));
  if (bor?.tugadi) return;
  const pre = 'la_' + code + '_',
    P = (await kvRange(S, pre)).map(x => [x.k.slice(pre.length), parse(x.v)]).filter(x => x[1]);
  const hozir = parse((await kvRange(S, 'lr_' + code))[0]?.v); // oraliqda yangi o'yin ochilgan bo'lsa javoblar allaqachon tozalangan
  if (!P.length || (hozir?.otgan || []).length !== k || hozir.qs?.[0]?.q !== R.qs[0]?.q) return;
  await S.set(surKey(code, k), { ...suratYasa(R, P), ...(R.ph === 'end' ? { tugadi: 1 } : {}) });
}
export const suratlar = async (S, code, n) => Promise.all(Array.from({ length: n }, (_, k) => S.get(surKey(code, k))));

/* ---------- savollar manbasi ---------- */
// katalog to'plami yoki foydalanuvchi o'yini → savollar (kaliti bilan)
export async function gidSavol(S, gid, n = 30) {
  const u = gid.startsWith('u-'),
    g = u ? await S.get('ug_' + toza(gid.slice(2))) : oyinGet(gid, n);
  if (!g) return null;
  const qs = (g.items || [])
    .map(x =>
      x.q && x.o
        ? { q: x.q, o: x.o, c: x.c, ...(x.e ? { e: x.e } : {}) }
        : x.t && g.cats
          ? { q: x.t, o: g.cats, c: x.c, ...(x.e ? { e: x.e } : {}) }
          : x.t && g.type === 'tf'
            ? { q: x.t, o: ['To‘g‘ri', 'Noto‘g‘ri'], c: x.c ? 0 : 1, ...(x.e ? { e: x.e } : {}) }
            : null,
    )
    .filter(Boolean);
  for (const p of g.pairs || []) if (Array.isArray(p) && p[1]) qs.push({ q: String(p[0]), j: String(p[1]) });
  return { title: g.title, qs: qs.slice(0, 60) };
}
// bitta savol darsda ikki marta (o'yinda va nazoratda) berilgan bo'lishi mumkin
export const takrorsiz = Q => Q.filter((q, i) => Q.findIndex(x => x.q === q.q) === i);
const ulush = (rows, i) => {
  const B = rows.map(x => x.a?.[i]).filter(v => '10.'.includes(v ?? ' '));
  return B.length ? B.filter(v => v !== '1').length / B.length : rows.some(x => x.a?.[i] === '0') ? 0.01 : 0;
};
/** b: { run, xato } o'tkazish (xato — faqat sinf xatolari, qiyini oldin) · { les } dars · { gid } o'yin. */
export async function savollar(S, tg, b) {
  let les = null;
  if (b.run) {
    const id = toza(b.run),
      run = await S.get('drn_' + tg + '_' + id);
    if (!run) return null;
    const Q = (await S.get('ntq_' + tg + '_' + id)) || [];
    if (b.xato)
      return {
        title: run.nm + ': xatolar ustida',
        qs: takrorsiz(
          Q.map((q, i) => [ulush(run.rows || [], i), q])
            .filter(([x, q]) => x && (q.o || q.w || q.tur))
            .sort((a, c) => c[0] - a[0])
            .map(x => x[1]),
        ).slice(0, 30),
      };
    const T = takrorsiz(Q.filter(q => q.o || q.w || q.tur));
    if (T.length) return { title: run.nm, qs: T };
    les = run.les;
  }
  if (b.les || les) {
    const l = ((await S.get('drs_' + tg)) || []).find(x => x.id === String(b.les || les));
    if (!l) return null;
    if (l.qs?.length) return { title: l.nm, qs: l.qs };
    const g = l.set ? await gidSavol(S, l.set + '-quiz') : null;
    return g && { ...g, title: l.nm };
  }
  return b.gid ? gidSavol(S, String(b.gid)) : null;
}

/* ---------- nazorat ishi ---------- */
export async function nazoratYarat(S, tg, x) {
  const id = rnd(10, ABC);
  await S.set('ntz_' + id, { id, tg, c: now(), ...x });
  return id;
}
const KECHIK = 5e3; // tarmoq kechikishi uchun
export const urinish = (T, n, tg) => ({
  n,
  ...(tg ? { tg } : {}),
  t: shuf(T.qs.map((_, i) => i)),
  v: T.qs.map(q => shuf(q.o.map((_, i) => i))),
  a: {},
  t0: now(),
  f: 0,
  fs: 0,
});
export const bahola = (T, A) => T.qs.filter((q, i) => A.a[i] === q.c).length;
const tugagan = (T, A) => A.y || (T.tm && now() > A.t0 + T.tm * 60e3 + KECHIK) || (T.until && now() > T.until);
const vazifalar = async (S, tg, id) => {
  const V = [];
  for (const gr of await taskGroups(S, tg))
    for (const x of await kvRange(S, 'gt_' + gr + '_')) {
      const t = parse(x.v);
      if (t?.gid === 'n-' + id) V.push(t);
    }
  return V;
};
// darsda — xonadagi o'yinchi (pid), vazifada — shu vazifa berilgan akkaunt
async function kim(S, b, T) {
  if (T.kod) {
    const pid = toza(b.pid),
      p = pid ? await S.get('la_' + T.kod + '_' + pid) : null;
    return p ? { k: 'p' + pid, n: p.n, tg: p.tg || 0 } : null;
  }
  const s = await who(S, b.token);
  if (!s) return null;
  const V = await vazifalar(S, s.tg, T.id);
  return V.length ? { k: String(s.tg), n: s.name, tg: s.tg, V } : null;
}
async function ochiqmi(S, T) {
  if (!T.kod) return now() < T.until;
  const L = await S.get('drsl_' + T.tg);
  return L?.id === T.les && L.i === T.i && (L.codes || []).includes(T.kod);
}
async function yakunla(S, T, K) {
  const A = await kvUpdate(S, 'nta_' + T.id + '_' + K.k, null, x =>
    x && !x.y ? { ...x, y: now(), ok: bahola(T, x) } : undefined,
  );
  for (const t of K.V || []) {
    const k = 'gtr_' + t.id + '_' + K.tg;
    if (A && !(await S.get(k)))
      await S.set(k, {
        name: A.n,
        best: A.ok,
        n: T.qs.length,
        tries: 1,
        wq: T.qs.filter((q, i) => A.a[i] !== q.c).map(q => q.q.slice(0, 160)),
        ts: A.y,
      });
  }
  return A;
}
// to'g'ri javob faqat muddat o'tgach: undan oldin bergan talaba boshqasiga aytib yubormasin
const natijasi = (T, A) => ({
  ok: 1,
  title: T.title,
  tugadi: 1,
  togri: A.ok,
  n: T.qs.length,
  ...(T.until && now() > T.until
    ? {
        tahlil: A.t.map(i => ({
          q: T.qs[i].q,
          siz: T.qs[i].o[A.a[i]] ?? '',
          j: T.qs[i].o[T.qs[i].c],
          e: T.qs[i].e || '',
        })),
      }
    : {}),
});
const ol = async (S, b) => {
  const T = await S.get('ntz_' + toza(b.id));
  if (!T) return { err: 'id' };
  const K = await kim(S, b, T);
  return K ? { T, K } : { err: T.kod ? 'pid' : b.token ? 'id' : 'auth' };
};

export const PUBLIC_NAZORAT = {
  // talaba: savollar o'z tartibida, kalitsiz; qayta kirilsa shu urinish davom etadi
  async 'web.nazorat.och'(S, b) {
    const { T, K, err } = await ol(S, b);
    if (err) return { err };
    const k = 'nta_' + T.id + '_' + K.k;
    let A = await S.get(k);
    if (!(await ochiqmi(S, T)) && !A) return { err: 'yopiq' };
    if (!A) A = await kvUpdate(S, k, null, x => x || urinish(T, K.n, K.tg));
    if (tugagan(T, A) || !(await ochiqmi(S, T))) return natijasi(T, await yakunla(S, T, K));
    return {
      ok: 1,
      title: T.title,
      qs: A.t.map(i => ({ q: T.qs[i].q, o: A.v[i].map(j => T.qs[i].o[j]) })),
      a: A.t.map(i => (A.a[i] == null ? null : A.v[i].indexOf(A.a[i]))),
      ...(T.tm ? { qoldi: Math.max(0, A.t0 + T.tm * 60e3 - now()) } : {}),
    };
  },
  // har javob darhol saqlanadi: i, j — talaba ko'rgan tartib
  async 'web.nazorat.javob'(S, b) {
    const { T, K, err } = await ol(S, b);
    if (err) return { err };
    const i = Number(b.i),
      j = Number(b.j);
    if (!(await ochiqmi(S, T))) return { err: 'yopiq' };
    let e = '';
    await kvUpdate(S, 'nta_' + T.id + '_' + K.k, null, A => {
      e = !A || tugagan(T, A) ? 'yopiq' : '';
      const q = A?.t[i];
      if (!e && (q == null || A.v[q][j] == null)) e = 'arg';
      return e ? undefined : { ...A, a: { ...A.a, [q]: A.v[q][j] } };
    });
    return e ? { err: e } : { ok: 1 };
  },
  // boshqa oynaga o'tish: s yo'q — chiqdi, s — qaytdi (necha soniya)
  async 'web.nazorat.chiq'(S, b) {
    const { T, K, err } = await ol(S, b);
    if (err) return { err };
    if (!(await rl(S, 'nch:' + T.id + K.k, 60, 600))) return { ok: 1 };
    const s = Math.max(0, Math.min(3600, Math.round(Number(b.s)) || 0));
    await kvUpdate(S, 'nta_' + T.id + '_' + K.k, null, A =>
      !A || tugagan(T, A) ? undefined : s ? { ...A, fs: A.fs + s } : { ...A, f: A.f + 1 },
    );
    return { ok: 1 };
  },
  async 'web.nazorat.yakun'(S, b) {
    const { T, K, err } = await ol(S, b);
    if (err) return { err };
    const A = await yakunla(S, T, K);
    return A ? natijasi(T, A) : { err: 'yopiq' };
  },
  // dars bosqichi «nazorat»: telefonlar o'sha PIN bilan kirgan (kod), har biriga o'z tartibi
  async 'web.nazorat.dars'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const kod = String(b.kod || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      L = await S.get('drsl_' + s.tg),
      les = ((await S.get('drs_' + s.tg)) || []).find(x => x.id === L?.id);
    if (!les || les.sg[L.i]?.t !== 'nazorat' || !(L.codes || []).includes(kod)) return { err: 'stage' };
    const k = 'ntk_' + kod + '_' + L.i,
      bor = await S.get(k);
    if (bor) return { ok: 1, id: bor };
    const M = await savollar(S, s.tg, { les: les.id }),
      qs = shuf((M?.qs || []).filter(testmi)).slice(0, les.sg[L.i].n || 10);
    if (!qs.length) return { err: 'savol' };
    const id = await nazoratYarat(S, s.tg, { title: les.sg[L.i].name, qs, tm: 0, kod, les: les.id, i: L.i });
    await S.set(k, id);
    return { ok: 1, id };
  },
  // ustoz: kim nechta javob berdi, necha marta boshqa oynaga o'tdi, qaysi savol qiyin
  async 'web.nazorat.holat'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const T = await S.get('ntz_' + toza(b.id));
    if (!T || T.tg !== s.tg) return { err: 'id' };
    const P = [];
    for (const x of await kvRange(S, 'nta_' + T.id + '_')) {
      let A = parse(x.v);
      if (!A) continue;
      // vaqti tugab, sahifani yopib ketgan talaba: natijasi shu yerda jurnalga tushadi
      if (!A.y && tugagan(T, A)) {
        const K = { k: x.k.slice(('nta_' + T.id + '_').length), tg: A.tg };
        A = await yakunla(S, T, { ...K, V: T.kod || !A.tg ? [] : await vazifalar(S, A.tg, T.id) });
      }
      P.push(A);
    }
    const Y = P.filter(A => A.y);
    return {
      ok: 1,
      title: T.title,
      n: T.qs.length,
      until: T.until || 0,
      dars: T.kod ? 1 : 0,
      rows: P.map(A => ({
        n: A.n,
        jav: Object.keys(A.a).length,
        y: A.y ? 1 : 0,
        ...(A.y ? { ok: A.ok } : {}),
        f: A.f,
        fs: A.fs,
      })).sort((a, c) => (c.ok ?? -1) - (a.ok ?? -1) || c.jav - a.jav),
      savol: T.qs.map((q, i) => ({
        q: q.q,
        x: Y.length ? Math.round((100 * Y.filter(A => A.a[i] !== q.c).length) / Y.length) : 0,
      })),
    };
  },
  // chop etiladigan varaqa: savollar va kalit (ustozning o'z darsi, o'tkazishi yoki o'yin to'plami)
  async 'web.varaq'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const M = await savollar(S, s.tg, b);
    if (!M) return { err: 'id' };
    return {
      ok: 1,
      title: M.title,
      qs: M.qs
        .filter(q => q.tur !== 'so' && q.tur !== 'bu' && q.tur !== 'og')
        .map(q => ({
          q: q.q,
          ...(q.tur === 'tr' ? { o: q.sh ? q.sh.map(i => q.o[i]) : shuf(q.o), tr: 1 } : q.o ? { o: q.o, c: q.c } : {}),
          j: togri(q),
          ...(q.e ? { e: q.e } : {}),
        })),
    };
  },
};

// dars yakuni: shu koddagi nazorat urinishlari — natija qatorlari va savollar
export async function darsNazorati(S, code) {
  const out = [];
  for (const x of await kvRange(S, 'ntk_' + code + '_')) {
    const T = await S.get('ntz_' + parse(x.v));
    if (!T) continue;
    const P = (await kvRange(S, 'nta_' + T.id + '_')).map(y => parse(y.v)).filter(Boolean);
    if (P.length)
      out.push({
        title: T.title,
        qs: T.qs,
        rows: P.map(A => ({
          n: A.n,
          tg: A.tg || 0,
          ok: bahola(T, A),
          f: A.f,
          a: T.qs.map((q, i) => (A.a[i] == null ? '.' : A.a[i] === q.c ? '1' : '0')).join(''),
        })),
      });
  }
  return out;
}
