// DOY-0041 (egasi 12-poll, 01.12.2026): Milliy sertifikat tayyorlovi — «Kun savoli» (tanga + seriya) va variant xatolari tahlili.
// Savollar A+ jadvallarida (questions/topics/attempts — shu D1): Sertifikat bazasi «hujjat-*» (40 qonun) va «sert-*» (darslar).
//   sert.kun     — bugungi savol (hammaga bir xil) va foydalanuvchi seriyasi
//   sert.kunjav  — javob: kuniga bir marta; to'g'ri — tanga, 7 kunlik seriyada bonus
//   sert.apxato  — yakunlangan A+ urinishining to'g'ri javoblari va izohlari (tugamaganda berilmaydi)
//   sert.giper   — GIPER dasturi kunlik materiali (faqat Premium; 1-kun bepul namuna; R2 «giper/NN.html», scripts/giper-r2.py)
//   sert.note    — Notes: dars/qonun materiali (Premium yoki guruh a'zosi; har bo'limning 1-materiali bepul; R2 «notes/<mavzu>.html»)
//   sert.chl     — Guruh chellenji: haftada bir xil 30 savol, guruh reytingi, o'tgan hafta g'olibiga coin
//   sert.chljav  — chellenj javoblari (haftada bir marta)
import { webWho } from './sayt.mjs';
import { earnCoins, giveCoins } from './v33.mjs';
import { dayTK, kvUpdate } from './util.mjs';
import { ugYo } from './sayt3.mjs'; // 18.12: sertifikat materiallari — Premium «Sertifikat» yo'nalishi yoki VIP

const KUN_COIN = 5,
  SERIYA_BONUS = 20,
  CHL_N = 30,
  CHL_SOVRIN = 50;
// har bo'limning birinchi materiali bepul namuna (Notes)
export const NAMUNA = ['darslik-8-1-2', 'darslik-9-1', 'darslik-10-1-2', 'darslik-11-1', 'konst'];
const str = v => String(v || 'Talaba').slice(0, 60);
// Variant savollarida topic_id yo'q: zaif mavzu manba yozuvidan aniqlanadi (qonun nomi → hujjat-N, darslik «N-sinf … M-dars» → sert-darslik)
const QONUN_RE = [
  [57, /profilaktika/],
  [53, /davlat xavfsizlik/],
  [51, /sudyalar oliy kengash/],
  [36, /konstitutsiyaviy sud/],
  [43, /ma.muriy sud ishlari/],
  [14, /jinoyat-protsessual/],
  [13, /jinoyat kodeks/],
  [15, /ma.muriy javobgarlik/],
  [16, /mehnat kodeks/],
  [21, /oila kodeks/],
  [25, /saylov kodeks/],
  [10, /fuqarolik kodeks/],
  [11, /fuqaroligi|fuqarolik to|fuqarolik qonuni/],
  [54, /chet[ -]el[ -]fuqaro/],
  [12, /iste.molchi/],
  [18, /mualliflik/],
  [56, /zararli axborot|axborotdan himoya/],
  [2, /bayrog/],
  [3, /gerbi/],
  [4, /madhiya/],
  [6, /siyosiy partiya/],
  [7, /vazirlar mahkamasi/],
  [8, /advokat/],
  [17, /milliy markaz/],
  [19, /normativ-huquqiy/],
  [20, /notariat/],
  [22, /ombudsman|vakili/],
  [23, /prokuratura/],
  [24, /referendum/],
  [27, /sudlar to/],
  [28, /adliya/],
  [29, /xalqaro[ -]shartnoma/],
  [30, /tabiatni/],
  [32, /murojaat/],
  [33, /jamoat birlashma/],
  [35, /mahalliy davlat/],
  [37, /qonunchilik palatasi/],
  [38, /senati/],
  [50, /mudofaa/],
  [55, /bandligi/],
  [1, /konstitutsiya/],
];
export function manbaSlug(s, darslar = []) {
  const t = String(s || '')
    .toLowerCase()
    .replaceAll('-qonuni', ' qonuni')
    .replaceAll('-kodeksi', ' kodeksi');
  const d = t.match(/(8|9|10|11)-sinf[\s\S]{0,60}?[\s,](\d{1,2})(?:[–-](\d{1,2}))?-dars/);
  if (d) {
    const n = Number(d[2]);
    return (
      darslar.find(x => {
        const m = x.match(/^sert-darslik-(\d+)-(\d+)(?:-(\d+))?$/);
        return m && m[1] === d[1] && n >= Number(m[2]) && n <= Number(m[3] || m[2]);
      }) || null
    );
  }
  const q = QONUN_RE.find(([, re]) => re.test(t));
  return q ? `hujjat-${q[0]}` : null;
}
// namuna: kirish bo'limi, ikkinchi bo'lim ham chorakdan oshmasa — u ham; qolgani serverdan chiqmaydi
export function qism(html) {
  const end = from => {
    const k = html.indexOf('</section>', from);
    return k < 0 ? 0 : k + 10;
  };
  const bir = end(0);
  if (!bir) return '';
  const ikki = end(bir);
  const kes = ikki && ikki - html.indexOf('<body>') <= (html.length - html.indexOf('<body>')) / 4 ? ikki : bir;
  return `${html.slice(0, kes)}</body></html>`;
}
const J = (s, d = null) => {
  try {
    return s == null ? d : JSON.parse(s);
  } catch {
    return d;
  }
};
const BAZA =
  "FROM questions q JOIN topics t ON t.id = q.topic_id WHERE q.status = 'published' AND q.pool = 'practice' AND q.type = 'single' AND (t.slug LIKE 'hujjat-%' OR t.slug LIKE 'sert-%')";
// kun raqamidan barqaror indeks (hammaga bir xil savol)
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

async function kunSavol(S, day) {
  const n = (await S.db.prepare('SELECT COUNT(*) n ' + BAZA).first())?.n || 0;
  if (!n) return null;
  return S.db
    .prepare(
      'SELECT q.id, q.stem, q.context, q.payload, q.answer, q.explanation, t.title tm ' +
        BAZA +
        ' ORDER BY q.id LIMIT 1 OFFSET ?',
    )
    .bind(hash('kun' + day) % n)
    .first();
}
async function pkOf(S, who) {
  return (
    who?.pk || (who?.tg ? (await S.db.prepare('SELECT pk FROM tg_user WHERE tg = ?').bind(who.tg).first())?.pk : null)
  );
}
// haftaning dushanbasi (Toshkent kuni asosida)
export const dushanba = day => {
  const d = new Date(day + 'T00:00:00Z');
  return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
};
async function myGroup(S, tg) {
  return S.db
    .prepare(
      'SELECT g.id, g.name, p.full_name fn FROM group_members m JOIN groups g ON g.id = m.group_id JOIN profiles p ON p.id = m.user_id WHERE p.telegram_id = ? LIMIT 1',
    )
    .bind(Number(tg))
    .first();
}
async function chlSavollar(S, key) {
  const ids = ((await S.db.prepare('SELECT q.id ' + BAZA).all()).results || []).map(r => r.id);
  const pick = ids
    .map(id => [hash(key + ':' + id), id])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .slice(0, CHL_N)
    .map(x => x[1]);
  if (!pick.length) return [];
  const R = await S.db
    .prepare(
      `SELECT id, stem, context, payload, answer, explanation FROM questions WHERE id IN (${pick.map(() => '?').join(',')})`,
    )
    .bind(...pick)
    .all();
  const by = new Map((R.results || []).map(r => [r.id, r]));
  return pick.map(id => by.get(id)).filter(Boolean);
}
const reyting = (board, pk) =>
  Object.entries(board || {})
    .filter(([k]) => k !== '_paid')
    .map(([k, v]) => ({ name: v.name, ok: v.ok, t: v.t, me: k === pk, pk: k }))
    .sort((a, b) => b.ok - a.ok || a.t - b.t);
// o'tgan hafta g'olibiga bir marta coin (kim birinchi ochsa, shu paytda beriladi)
async function sovrin(S, gid, week) {
  const key = `chl:${week}:${gid}`;
  const old = await S.get(key);
  if (!old || old._paid) return;
  let win = null;
  await kvUpdate(S, key, {}, v => {
    if (v._paid) return undefined;
    win = reyting(v)[0] || null;
    return { ...v, _paid: 1 };
  });
  if (win?.ok) await giveCoins(S, win.pk, CHL_SOVRIN, 'Guruh chellenji g‘olibi');
}
async function chlCtx(S, b) {
  const who = await webWho(S, b);
  if (!who?.tg) return { err: 'auth' };
  const pk = await pkOf(S, who),
    g = pk ? await myGroup(S, who.tg) : null;
  if (!g) return { err: 'no_group' };
  const week = dushanba(dayTK());
  return { pk, g, week, key: `chl:${week}:${g.id}` };
}
const yesterday = day => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
// seriya: bugun yoki kecha javob berilgan bo'lsa davom etadi
export const seriya = (st, day) => (st && (st.d === day || st.d === yesterday(day)) ? st.n : 0);

export const PUBLIC_SERTPLUS = {
  async 'sert.kun'(S, b) {
    const day = dayTK(),
      q = await kunSavol(S, day);
    if (!q) return { err: 'empty' };
    const pk = await pkOf(S, await webWho(S, b)),
      st = pk ? await S.get('skun:' + pk) : null,
      done = st && st.d === day ? st.a : null;
    const P = J(q.payload, {});
    return {
      ok: 1,
      day,
      q: {
        id: q.id,
        stem: q.stem,
        context: q.context,
        options: P.options || [],
        statements: P.statements || null,
        tm: q.tm,
      },
      seriya: seriya(st, day),
      ...(done ? { javob: done, c: J(q.answer, {}).index, iz: q.explanation } : {}),
    };
  },
  async 'sert.kunjav'(S, b) {
    const who = await webWho(S, b),
      pk = await pkOf(S, who);
    if (!pk) return { err: 'auth' };
    const day = dayTK(),
      q = await kunSavol(S, day),
      i = Number(b.i);
    if (!q || Number(b.id) !== q.id) return { err: 'eski' };
    if (!Number.isInteger(i) || i < 0) return { err: 'args' };
    const st = (await S.get('skun:' + pk)) || null;
    if (st && st.d === day) return { err: 'takror' };
    const c = J(q.answer, {}).index,
      ok = i === c,
      n = seriya(st, day) + 1;
    await S.set('skun:' + pk, { d: day, n, a: { i, ok } });
    let coin = 0;
    if (ok) coin += +(await earnCoins(S, pk, KUN_COIN, 'Kun savoli')) || 0;
    if (n % 7 === 0) coin += +(await earnCoins(S, pk, SERIYA_BONUS, 'Kun savoli: 7 kunlik seriya')) || 0;
    return { ok: 1, togri: ok, c, iz: q.explanation, seriya: n, coin };
  },
  async 'sert.apxato'(S, b) {
    const id = String(b.attempt || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return { err: 'args' };
    const at = await S.db.prepare('SELECT question_ids, plan, finished_at FROM attempts WHERE id = ?').bind(id).first();
    if (!at?.finished_at) return { err: 'not_finished' }; // javoblar faqat yakunlangan urinishda
    const plan = J(at.plan, []),
      ids = (plan.length ? plan.map(p => p.q) : J(at.question_ids, [])).map(Number).filter(Boolean).slice(0, 120);
    if (!ids.length) return { ok: 1, list: [] };
    const R = await S.db
      .prepare(
        `SELECT q.id, q.answer, q.explanation, q.source_note, t.slug, t.title FROM questions q LEFT JOIN topics t ON t.id = q.topic_id WHERE q.id IN (${ids.map(() => '?').join(',')})`,
      )
      .bind(...ids)
      .all();
    const T =
      (await S.db.prepare("SELECT slug, title FROM topics WHERE slug LIKE 'hujjat-%' OR slug LIKE 'sert-%'").all())
        .results || [];
    const title = new Map(T.map(x => [x.slug, x.title])),
      darslar = T.map(x => x.slug).filter(x => x.startsWith('sert-'));
    return {
      ok: 1,
      list: (R.results || []).map(r => {
        const slug = r.slug || manbaSlug(r.source_note, darslar);
        return { ...r, slug, title: r.title || title.get(slug) || null, answer: J(r.answer, {}) };
      }),
    };
  },
  async 'sert.giper'(S, b) {
    const n = Number(b.n);
    if (!Number.isInteger(n) || n < 1 || n > 28) return { err: 'args' };
    const who = await webWho(S, b);
    if (!who?.tg) return { err: 'auth' };
    if (n !== 1 && !(await ugYo(S, who.tg, 's'))) return { err: 'premium' };
    const o = await S.env.VID?.get('giper/' + String(n).padStart(2, '0') + '.html');
    return o ? { ok: 1, html: await o.text() } : { err: 'none' };
  },
  // egasi 01.12: yopiq materialda boshidan bir qism ko'rinadi (konversiya), qolgani Premium
  async 'sert.note'(S, b) {
    const m = String(b.m || '');
    if (!/^[a-z0-9-]{2,40}$/.test(m)) return { err: 'args' };
    let full = NAMUNA.includes(m);
    if (!full) {
      const who = await webWho(S, b);
      full = !!(who?.tg && (await ugYo(S, who.tg, 's')));
    }
    const o = await S.env.VID?.get(`notes/${m}.html`);
    if (!o) return { err: 'none' };
    const html = await o.text();
    return full ? { ok: 1, html } : { ok: 1, locked: 1, html: qism(html) };
  },
  async 'sert.chl'(S, b) {
    const c = await chlCtx(S, b);
    if (c.err) return { err: c.err };
    await sovrin(S, c.g.id, new Date(Date.parse(c.week) - 7 * 864e5).toISOString().slice(0, 10));
    const board = (await S.get(c.key)) || {},
      mine = board[c.pk] || null;
    const qs = await chlSavollar(S, c.key);
    return {
      ok: 1,
      week: c.week,
      group: c.g.name,
      sovrin: CHL_SOVRIN,
      top: reyting(board, c.pk)
        .slice(0, 15)
        .map(({ pk, ...x }) => x),
      mine: mine ? { ok: mine.ok, n: qs.length } : null,
      qs: qs.map(q => {
        const P = J(q.payload, {});
        return {
          id: q.id,
          stem: q.stem,
          context: q.context,
          options: P.options || [],
          statements: P.statements || null,
          ...(mine ? { c: J(q.answer, {}).index, my: mine.a?.[q.id] ?? null, iz: q.explanation } : {}),
        };
      }),
    };
  },
  async 'sert.chljav'(S, b) {
    const c = await chlCtx(S, b);
    if (c.err) return { err: c.err };
    const A = b.a && typeof b.a === 'object' ? b.a : {};
    const qs = await chlSavollar(S, c.key);
    let ok = 0;
    const a = {};
    for (const q of qs) {
      const i = Number.isInteger(A[q.id]) ? A[q.id] : null;
      a[q.id] = i;
      if (i !== null && i === J(q.answer, {}).index) ok++;
    }
    let takror = false;
    await kvUpdate(S, c.key, {}, v => {
      if (v[c.pk]) {
        takror = true;
        return undefined;
      }
      return { ...v, [c.pk]: { name: str(c.g.fn), ok, t: Date.now(), a } };
    });
    return takror ? { err: 'takror' } : { ok: 1, togri: ok, n: qs.length };
  },
};
