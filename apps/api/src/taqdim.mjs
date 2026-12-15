// 15.11.2026 (12-poll): interaktiv taqdimot va yangi javob turlari — talaba telefonidan javob, ustoz doskasida yig'ma (sud zali).
// Bosqichlar dars.mjs da (ANS_T, cleanAnsSg); talaba efirga jonli xona kodi orqali ulanadi (dosye.mjs liveOf — o'sha kod va o'yinchi pid).
// kv: dra_<ustoz>_<dars>_<PIN>_<bosqich>_<slayd>_<pid> javob { v, n: ism }   drm_<ustoz>_<dars>_<PIN>_<bosqich> muhr bosilgan pid'lar
//     tqf_<ustoz> yuklangan fayllar [kalit] (FILE_MAX tagacha; eskisi R2 dan o'chiriladi)
// R2 (binding VID, «pdf/» prefiks): PDF (20 MB gacha) va slayd rasmi (3 MB gacha). Ko'rsatish — brauzerning o'z PDF ko'rsatkichi (iframe):
// CSP script-src 'self' — tashqi pdf.js yo'q; o'zimiz host qilsak ~1 MB qo'shiladi, doska kompyuterda bo'lgani uchun shart emas.
import { who } from './sayt.mjs';
import { rl } from './sayt4.mjs';
import { rnd } from './util.mjs';
import { ugTeacher, ustOpen, kvRange, parse } from './sayt3.mjs';
import { ANS_T, FILE_RE, sents } from './dars.mjs';
import { liveOf, oqim } from './dosye.mjs';

const RUN_RE = /^[a-z0-9]{8}$/,
  PID_RE = /^[a-z0-9]{1,24}$/,
  FILE_MAX = 40;
const str = (v, n) =>
  Array.from(String(v ?? ''), c => (c < ' ' ? ' ' : c))
    .join('')
    .trim()
    .slice(0, n);
export const ansKey = (host, L, i, j) => 'dra_' + host + '_' + L.id + '_' + oqim(L) + '_' + i + '_' + j + '_';
const stampKey = (host, L, i) => 'drm_' + host + '_' + L.id + '_' + oqim(L) + '_' + i;
// 15.12: har javob alohida kalitda { v, n } — birga yuborilganda yo'qolmaydi; yig'ma shu yerda tuziladi
async function javoblar(S, host, L, i, j) {
  const A = { a: {}, n: {} },
    pre = ansKey(host, L, i, j);
  for (const x of await kvRange(S, pre)) {
    const y = parse(x.v),
      p = x.k.slice(pre.length);
    if (y) (A.a[p] = y.v), (A.n[p] = y.n);
  }
  return A;
}

// talaba javobini bosqich turiga qarab tekshiradi; yaroqsiz — null
const int = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : null);
const ANS = {
  taqdim: (g, j, x) => {
    const s = g.sl?.[j];
    return s?.k === 'q' ? int(x, s.o.length) : null;
  },
  ochiq: (g, j, x) => {
    const v = str(x, 300);
    return v.length >= 2 ? v : null;
  },
  ovoz: (g, j, x) => int(x, g.o.length),
  bulut: (g, j, x) => {
    const w = (Array.isArray(x) ? x : [x])
      .map(v =>
        str(v, 30)
          .toLowerCase()
          .replace(/[^\p{L}\p{N}ʻʼ'‘’ -]/gu, '')
          .trim(),
      )
      .filter(Boolean);
    return w.length ? [...new Set(w)].slice(0, 3) : null;
  },
  belgi: (g, j, x) => {
    const n = sents(g.txt).length;
    if (!Array.isArray(x)) return null;
    const v = [...new Set(x.filter(k => int(k, n) !== null))].slice(0, n);
    return v.length ? v : null;
  },
  jadval: (g, j, x) => {
    if (!Array.isArray(x) || x.length !== g.it.length) return null;
    const v = x.map(k => int(k, g.cats.length));
    return v.includes(null) ? null : v;
  },
};
export const cleanAns = (g, j, x) => ANS[g?.t]?.(g, j, x) ?? null;
// doska uchun yig'ma: N — javob berganlar; turga qarab sanoq. ochiq — kartochkalar (st — muhr), bulut — so'zlar chastotasi
const cnt = n => Array(n).fill(0);
const AGG = {
  pick: (o, L) => {
    const c = cnt(o.length);
    for (const [, v] of L) if (v < c.length) c[v]++;
    return { c };
  },
  taqdim: (g, j, L) => AGG.pick(g.sl?.[j]?.o || [], L),
  ovoz: (g, j, L) => AGG.pick(g.o, L),
  ochiq: (g, j, L, A, st) => ({
    L: L.map(([p, v]) => ({ p, n: A.n?.[p] || 'Talaba', t: v, st: st.includes(p) ? 1 : 0 })).slice(-60),
  }),
  bulut: (g, j, L) => {
    const M = new Map();
    for (const [, v] of L) for (const w of v) M.set(w, (M.get(w) || 0) + 1);
    return { w: [...M].sort((a, b) => b[1] - a[1]).slice(0, 40) };
  },
  belgi: (g, j, L) => {
    const c = cnt(sents(g.txt).length);
    for (const [, v] of L) for (const k of v) if (k < c.length) c[k]++;
    return { c };
  },
  jadval: (g, j, L) => {
    const c = g.it.map(() => cnt(g.cats.length));
    for (const [, v] of L)
      v.forEach((k, i) => {
        if (c[i]) c[i][k]++;
      });
    return { c };
  },
};
export function agg(g, j, A, st = []) {
  const L = Object.entries(A?.a || {});
  return { N: L.length, ...AGG[g.t]?.(g, j, L, A, st) };
}

async function teacher(S, b) {
  const s = await who(S, b.token);
  if (!s) return { err: 'auth' };
  if ((await ugTeacher(S, s.tg)) || (await ustOpen(S, s.tg))) return { s };
  // 11.12: dars konstruktori hammaga ochiq (dars.mjs me() bilan bir qoida) — faqat bloklangan ustoz yopiq
  return (await S.get('ust_' + s.tg))?.holat === 'blok' ? { err: 'noust' } : { s };
}
const lesOf = async (S, tg, id) => ((await S.get('drs_' + tg)) || []).find(x => x.id === id);

export const PUBLIC_TAQDIM = {
  // talaba: joriy bosqichga javob (xonaga kirgan o'yinchi pid, bir bosqich/slaydda bir marta; ochiq javob va so'z buluti — qayta yozsa almashtiriladi)
  async 'web.dosye.ans'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      pid = String(b.pid || '');
    if (!code || !PID_RE.test(pid)) return { err: 'arg' };
    if (!(await rl(S, 'da:' + code + ':' + pid, 20, 600))) return { err: 'slow' };
    const x = await liveOf(S, code),
      g = x?.les.sg[x.L.i];
    if (!g || !ANS_T.includes(g.t)) return { err: 'stage' };
    const p = await S.get('la_' + code + '_' + pid);
    if (!p) return { err: 'pid' };
    const j = g.t === 'taqdim' ? x.L.j || 0 : 0,
      v = cleanAns(g, j, b.x);
    if (v === null) return { err: 'arg' };
    const k = ansKey(x.host, x.L, x.L.i, j) + pid;
    if (!['ochiq', 'bulut'].includes(g.t) && (await S.get(k))) return { ok: 1, dup: 1 };
    await S.set(k, { v, n: str(p.n, 40) || 'Talaba' });
    return { ok: 1 };
  },
  // ustoz doskasi: bosqich (va slayd) yig'masi; faqat o'z darsi
  async 'web.dars.ans'(S, b) {
    const r = await teacher(S, b);
    if (r.err) return r;
    const id = String(b.id || ''),
      i = Number(b.i),
      j = Number(b.j) || 0;
    if (!RUN_RE.test(id) || !Number.isInteger(i) || i < 0 || i > 40 || !Number.isInteger(j) || j < 0 || j > 40)
      return { err: 'arg' };
    const les = await lesOf(S, r.s.tg, id),
      g = les?.sg[i];
    if (!g || !ANS_T.includes(g.t)) return { err: 'id' };
    const L = await S.get('drsl_' + r.s.tg);
    if (L?.id !== id) return { ok: 1, ...agg(g, j, null) };
    return { ok: 1, ...agg(g, j, await javoblar(S, r.s.tg, L, i, j), (await S.get(stampKey(r.s.tg, L, i))) || []) };
  },
  // ochiq javobga muhr (eng yaxshi dalil): qayta bosilsa olib tashlanadi
  async 'web.dars.muhr'(S, b) {
    const r = await teacher(S, b);
    if (r.err) return r;
    const id = String(b.id || ''),
      i = Number(b.i),
      pid = String(b.pid || '');
    if (!RUN_RE.test(id) || !Number.isInteger(i) || i < 0 || i > 40 || !PID_RE.test(pid)) return { err: 'arg' };
    const D = await S.get('drsl_' + r.s.tg);
    if (D?.id !== id) return { err: 'id' };
    const k = stampKey(r.s.tg, D, i),
      L = (await S.get(k)) || [];
    await S.set(k, L.includes(pid) ? L.filter(x => x !== pid) : [...L, pid].slice(-20));
    return { ok: 1 };
  },
};

// fayl turi — ichidagi imzo bo'yicha (Content-Type ga ishonilmaydi)
export function fileKind(u8) {
  const h = (n, a) => a.every((v, i) => u8[n + i] === v);
  if (h(0, [0x25, 0x50, 0x44, 0x46, 0x2d])) return 'pdf';
  if (h(0, [0x89, 0x50, 0x4e, 0x47])) return 'png';
  if (h(0, [0xff, 0xd8, 0xff])) return 'jpg';
  if (h(0, [0x52, 0x49, 0x46, 0x46]) && h(8, [0x57, 0x45, 0x42, 0x50])) return 'webp';
  return '';
}
const LIM = { pdf: 20 << 20, png: 3 << 20, jpg: 3 << 20, webp: 3 << 20 },
  CT = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
const json = (o, st = 200) =>
  new Response(JSON.stringify(o), {
    status: st,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  });

// POST /api/tq/up — xom tana (PDF yoki rasm), sessiya X-Token sarlavhasida (URL da emas — loglarga tushmasin)
export async function tqUp(req, env, S) {
  if (!env.VID) return json({ err: 'off' });
  const r = await teacher(S, { token: req.headers.get('x-token') || '' });
  if (r.err) return json(r);
  const size = Number(req.headers.get('content-length')) || 0;
  if (!size || size > LIM.pdf) return json({ err: 'size' });
  if (!(await rl(S, 'tqu:' + r.s.tg, 20, 3600))) return json({ err: 'slow' });
  const u8 = new Uint8Array(await req.arrayBuffer()),
    ext = fileKind(u8);
  if (!ext) return json({ err: 'type' });
  if (u8.length > LIM[ext]) return json({ err: 'size' });
  const key = r.s.tg + '/' + rnd(12, 'abcdefghijkmnpqrstuvwxyz23456789') + '.' + ext;
  await env.VID.put('pdf/' + key, u8, { httpMetadata: { contentType: CT[ext] } });
  const L = [...((await S.get('tqf_' + r.s.tg)) || []), key];
  for (const old of L.splice(0, Math.max(0, L.length - FILE_MAX))) await env.VID.delete('pdf/' + old); // eng eskisi o'chadi — ombor cheksiz o'smasin
  await S.set('tqf_' + r.s.tg, L);
  return json({ ok: 1, f: key });
}
// GET /api/tq/<ustoz>/<nom>.<tur> — tasodifiy 12 belgili nom (taxmin qilib bo'lmaydi); PDF brauzer ichida ochiladi
export async function tqGet(req, env, path) {
  if (!env.VID || !FILE_RE.test(path)) return new Response('nf', { status: 404 });
  const o = await env.VID.get('pdf/' + path);
  if (!o) return new Response('nf', { status: 404 });
  return new Response(o.body, {
    headers: {
      'Content-Type': CT[path.split('.').pop()],
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      etag: o.httpEtag,
    },
  });
}
