// Talaba «Dosye stoli» (14.11.2026, 24 + 20 + 20-poll): talaba ustozning Dars obyektini o'z tomonidan ko'radi.
// Ustoz darsi (dars.mjs) o'zgarmaydi — bu modul faqat o'qiydi; yozadigani bitta: kazus bosqichidagi ovoz.
// kv (o'qiladi): drj_<talaba tg> qatnashgan o'tkazishlar [id] · drr_<id> o'tkazish egasi (ustoz tg) · drn_<ustoz>_<id> natija
//     lr_<kod> jonli xona (host = ustoz) · la_<kod>_<pid> xonadagi o'yinchi · drsl_<ustoz> doskadagi dars { id, i, code, codes }
// kv (yoziladi): drv_<ustoz>_<dars>_<bosqich> kazus ovozlari <PIN>_<bosqich>_<pid> = 0 | 1 — bir o'yinchi bir marta
import { who } from './sayt.mjs';
import { kvRange, parse } from './sayt3.mjs';
import { rl } from './sayt4.mjs';
import { now } from './util.mjs';
import { ansKey, J_T } from './taqdim.mjs';
import { ANS_T } from './dars.mjs';
import { testmi, takrorsiz, togri } from './nazorat.mjs';

const RUN_RE = /^[a-z0-9]{8}$/,
  digits = c =>
    String(c || '')
      .replace(/\D/g, '')
      .slice(0, 6);

// o'tkazish natijasidan talabaning o'z qatori: ball, o'rin, sinf o'rtachasi; boshqalarning bali — faqat shohsupa (top 3)
export function myRow(run, tg) {
  const rows = Array.isArray(run?.rows) ? run.rows : [],
    i = rows.findIndex(r => r.tg === tg),
    me = i < 0 ? null : rows[i];
  return {
    b: me ? me.b : null,
    place: i < 0 ? null : i + 1,
    n: rows.length,
    acc: run?.acc || 0,
    top: rows.slice(0, 3).map(r => ({ n: String(r.n || '').split(' ')[0], b: r.b })),
  };
}
// doskadagi bosqichning talabaga ko'rinadigan qismi: javob kaliti yo'q, faqat tur, nom, kazus matni va metodika havolasi
export function stageView(les, i) {
  const s = les?.sg?.[i];
  if (!s) return null;
  const o = {
    t: s.t,
    name: s.name,
    n: s.n,
    ...(s.txt ? { txt: s.txt } : {}),
    ...(s.ref ? { ref: s.ref } : {}),
    ...(s.k ? { k: s.k } : {}),
    ...(s.g ? { g: s.g } : {}),
    ...(s.yt ? { yt: s.yt } : {}),
    ...(s.mp4 ? { mp4: s.mp4, ...(s.pos ? { pos: s.pos } : {}) } : {}),
    ...(s.tm ? { tm: s.tm } : {}),
  };
  if (s.nd) o.nd = s.nd.map(y => ({ q: y.q })); // qaror daraxti: telefonga faqat savol (yo'llar doskada)
  // 15.11: javob turlari — savol va variantlar ko'rinadi, kalitlar (c, ok, it[].c) yo'q
  if (s.q != null) o.q = s.q;
  if (s.o) o.o = s.o;
  if (s.cats) o.cats = s.cats;
  if (s.it) o.it = s.it.map(y => y.x);
  if (s.sl) o.sl = s.sl.map(({ c, ...y }) => y);
  return o;
}
// kod → shu kod ochilgan xonaning ustozi va doskadagi dars (kod darsning kodlaridan biri bo'lishi shart)
export async function liveOf(S, code) {
  const R = code ? await S.get('lr_' + code) : null;
  if (!R?.host) return null;
  const L = await S.get('drsl_' + R.host);
  if (!L || (L.code !== code && !(L.codes || []).includes(code))) return null;
  const les = ((await S.get('drs_' + R.host)) || []).find(x => x.id === L.id);
  return les ? { host: R.host, L, les } : null;
}
// 15.12: har ovoz va javob — alohida kalit (30 talaba birga bossa bittasi ham yo'qolmaydi); PIN kalitda — dars qayta o'tilsa eski ovozlar aralashmaydi
export const oqim = L => (L.codes || [])[0] || L.code || '0';
const voteKey = (host, L, i) => 'drv_' + host + '_' + L.id + '_' + oqim(L) + '_' + i + '_';
async function ovozlar(S, host, L, i) {
  const v = [0, 0];
  for (const x of await kvRange(S, voteKey(host, L, i))) v[Number(x.v)]++;
  return v;
}

// bitta o'tkazish talaba stolida: dars bosqichlari (javobsiz), vazifalar va o'z natijasi
// drr_ — v208 dan; undan oldingi o'tkazishlar uchun bir martalik qidiruv (kalit oxiri bo'yicha), topilsa indeks yoziladi
async function hostOf(S, id) {
  const h = await S.get('drr_' + id);
  if (h) return h;
  const x = (await kvRange(S, 'drn_')).find(r => r.k.endsWith('_' + id));
  if (!x) return null;
  const tg = Number(x.k.slice(4, -id.length - 1)) || null;
  if (tg) await S.set('drr_' + id, tg);
  return tg;
}
async function runCard(S, id, tg) {
  const host = await hostOf(S, id),
    run = host ? await S.get('drn_' + host + '_' + id) : null;
  if (!run) return null;
  const u = await S.get('ust_' + host),
    les = ((await S.get('drs_' + host)) || []).find(x => x.id === run.les),
    tasks = [];
  for (const x of await kvRange(S, 'gt_r' + id + '_')) {
    const t = parse(x.v);
    if (!t) continue;
    const p = await S.get('gtr_' + t.id + '_' + tg);
    tasks.push({
      id: t.id,
      gid: t.gid,
      title: t.title,
      until: t.until,
      open: t.until > now() ? 1 : 0,
      best: p ? p.best : null,
      n: p?.n || 0,
    });
  }
  return {
    id,
    nm: run.nm,
    set: run.set || '',
    fanN: run.fanN || '',
    tags: run.tags || [],
    ts: run.ts,
    ust: u?.ism || '',
    sgL: (les?.sg || []).map(g => ({ t: g.t, name: g.name })),
    ...myRow(run, tg),
    tasks,
  };
}

export const PUBLIC_DOSYE = {
  // stol: talaba qatnashgan ustoz darslari (yangi birinchi) + har biriga vazifalar va o'z natijasi
  async 'web.dosye.my'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const out = [];
    for (const id of ((await S.get('drj_' + s.tg)) || []).slice(0, 30)) {
      const x = await runCard(S, id, s.tg);
      if (x) out.push(x);
    }
    return { ok: 1, runs: out.sort((a, c) => c.ts - a.ts) };
  },
  // efirdagi talaba telefoni: joriy bosqich (2 s da bir so'raladi); o'yin bosqichida — xona kodi, telefon o'yin pleyeriga o'tadi
  async 'web.dosye.live'(S, b) {
    const code = digits(b.code),
      x = await liveOf(S, code);
    if (!x) return { ok: 1, off: 1 };
    const { host, L, les } = x,
      pid = String(b.pid || '').replace(/[^a-z0-9]/g, ''),
      t = les.sg[L.i]?.t,
      j = L.j || 0;
    const voted = pid && t === 'kazus' && (await S.get(voteKey(host, L, L.i) + pid)) != null;
    const A = pid && ANS_T.includes(t) && (await S.get(ansKey(host, L, L.i, J_T.includes(t) ? j : 0) + pid)); // 15.11: javob berganmi
    return {
      ok: 1,
      nm: les.nm,
      i: L.i,
      j,
      n: les.sg.length,
      sg: stageView(les, L.i),
      code: L.code || '',
      ...(t === 'nazorat' && (await S.get('ntk_' + code + '_' + L.i))
        ? { naz: await S.get('ntk_' + code + '_' + L.i) }
        : {}), // 16.12: har telefonga o'z tartibidagi nazorat
      voted: !!voted,
      ans: A ? 1 : 0,
    };
  },
  // kazus bosqichida ovoz: faqat xonaga kirgan o'yinchi (pid), bir bosqichda bir marta
  async 'web.dosye.vote'(S, b) {
    const code = digits(b.code),
      pid = String(b.pid || '').replace(/[^a-z0-9]/g, ''),
      v = Number(b.v);
    if (!pid || (v !== 0 && v !== 1)) return { err: 'arg' };
    if (!(await rl(S, 'dv:' + code + ':' + pid, 10, 600))) return { err: 'slow' };
    const x = await liveOf(S, code);
    if (x?.les.sg[x.L.i]?.t !== 'kazus') return { err: 'stage' };
    if (!(await S.get('la_' + code + '_' + pid))) return { err: 'pid' };
    const k = voteKey(x.host, x.L, x.L.i) + pid;
    if ((await S.get(k)) != null) return { ok: 1, dup: 1 };
    await S.set(k, v);
    return { ok: 1 };
  },
  // ustoz doskasi: kazus bosqichida talabalar telefondan bergan ovozlar (doskadagi qo'lda +/− ga qo'shiladi)
  async 'web.dars.votes'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const id = String(b.id || ''),
      i = Number(b.i);
    if (!RUN_RE.test(id) || !Number.isInteger(i) || i < 0 || i > 40) return { err: 'arg' };
    const L = await S.get('drsl_' + s.tg);
    return { ok: 1, v: L?.id === id ? await ovozlar(S, s.tg, L, i) : [0, 0] };
  },
  // dars xulosasi: talabaning o'z o'rni va shohsupa (faqat o'zi qatnashgan o'tkazish)
  async 'web.dosye.run'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const id = String(b.id || '');
    if (!RUN_RE.test(id) || !((await S.get('drj_' + s.tg)) || []).includes(id)) return { err: 'id' };
    const host = await hostOf(S, id),
      run = host ? await S.get('drn_' + host + '_' + id) : null;
    if (!run) return { err: 'id' };
    // 16.12: o'z xatolari — to'liq savol va javobi bilan (dars tugagan, kalit ochiq)
    const A = run.rows?.find(x => x.tg === s.tg)?.a || '',
      Q = A && b.xato ? (await S.get('ntq_' + host + '_' + id)) || [] : [];
    const xato = takrorsiz(Q.filter((_, i) => A[i] === '0' || A[i] === '.')).map(q =>
      testmi(q) ? { q: q.q, o: q.o, c: q.c, e: q.e || '' } : { q: q.q, j: togri(q) },
    );
    return {
      ok: 1,
      run: {
        id,
        nm: run.nm,
        ts: run.ts,
        hard: run.hard || [],
        ...myRow(run, s.tg),
        xn: [...A].filter(v => v === '0' || v === '.').length,
      },
      xato,
    };
  },
};
