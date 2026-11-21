// v32 (11.10, docs/QARORLAR-v32.md #8–15, docs/API-v32.md): O'yinlar (faqat Premium) va yangilik qoralamalari.
// O'yinlar: birinchi 2 ochiq (☄️ yomgir, 🔗 zanjir), qolganlari «Tez kunda» + sana; har hafta bittadan — egasi panelda ochadi (g31.set).
// Yangiliklar: tizim avtomatik qoralama tayyorlaydi (haftaning g'oliblari, guruh ligasi, yangi o'yin) → admin bir bosishda e'lon qiladi.
import { now, rnd, dayTK, rateOk } from './util.mjs';
import { whoAuth, premiumOf } from './premium.mjs';
import { addAct, topWeek, weekStart, tkHour, tkDow } from './engage.mjs';
import { CARDS } from './quiz_data.mjs';
import { ZANJIR } from './zanjir_data.mjs';
import { ZANJIR_DHN, ZANJIR_DHN_LB } from './zanjir_dhn_data.mjs';
import { arenaOfW } from './arena.mjs';
import { shuf } from './gameq.mjs';
import { GROUPS } from './game.mjs';
import { OYIN } from './oyin_data.mjs'; // 13.10 (QARORLAR-QUIZ-NURPAY 62–65, 109–110): Bo'ron, Juftlash, Tasnif kontenti (quiz/darslik/oyin.mjs)

// Ro'yxat (tartib — ochilish navbati). at — rejalashtirilgan sana (egasi tasdiqlagach ochiladi)
export const G31 = [
  {
    id: 'yomgir',
    n: 'Atamalar yomg‘iri',
    ic: '☄️',
    d: 'Atamalar yog‘adi — ta’rifga mosini yerga tushmasdan bosing',
    c: ['#646057', '#A09B91'],
    st: 'open',
  },
  {
    id: 'zanjir',
    n: 'Malakalash zanjiri',
    ic: '🔗',
    d: 'Jinoyatmi → qaysi bosqich → qaysi modda',
    c: ['#B45309', '#E11D48'],
    st: 'open',
  },
  {
    id: 'boron',
    jh: 1,
    n: 'Bo‘ron',
    ic: '⚡',
    d: 'Tezkor savollar · ketma-ket to‘g‘ri — combo',
    c: ['#F59E0B', '#DC2626'],
    st: 'open',
  },
  {
    id: 'juft',
    jh: 1,
    n: 'Juftlash',
    ic: '🔗',
    d: 'Qoida, atama ↔ ta’rif · 3 juftdan',
    c: ['#8B8579', '#6F6A61'],
    st: 'open',
  },
  { id: 'tasnif', jh: 1, n: 'Tasnif', ic: '🗂', d: 'Vaziyatni toifaga ajrating', c: ['#6B665D', '#3F3C37'], st: 'open' },
  {
    id: 'modda',
    jh: 1,
    n: 'Kunning moddasi',
    ic: '🔤',
    d: 'Kuniga bitta yashirin JK moddasini 6 urinishda toping',
    c: ['#059669', '#0F946A'],
    st: 'soon',
    at: '2026-10-25',
  },
  {
    id: 'seyf',
    jh: 1,
    n: 'Seyf',
    ic: '🔐',
    d: '4 qulf — kodlari javoblardagi modda raqamlari',
    c: ['#43403a', '#181715'],
    st: 'soon',
    at: '2026-11-01',
  },
  {
    id: 'tarkib',
    jh: 1,
    n: 'Tarkibni yig‘',
    ic: '🧩',
    d: 'Jinoyat tarkibining 4 elementini joyiga qo‘ying',
    c: ['#6B665D', '#C026D3'],
    st: 'soon',
    at: '2026-11-08',
  },
  {
    id: 'stol',
    jh: 1,
    n: 'Tergovchi stoli',
    ic: '🗂',
    d: 'Ishlar oqimi: qabul qilish yoki rad etish',
    c: ['#68635A', '#43403A'],
    st: 'soon',
    at: '2026-11-15',
  },
  {
    id: 'etiroz',
    jh: 1,
    n: 'E’tiroz!',
    ic: '✋',
    d: 'Guvoh ko‘rsatmasidagi qarama-qarshilikni moddaga tayanib toping',
    c: ['#BE123C', '#7F1D1D'],
    st: 'soon',
    at: '2026-11-22',
  },
];
const state = async S => (await S.get('g31')) || {};
// 11.10 (fan aralashuvi tuzatildi): har fan o'z kontenti bilan. Zanjir — faqat zanjir banki bor fanlarda; jh:1 o'yinlar — faqat JH
const ZSET = {
  jh: { L: ZANJIR, lb: ['Jinoyat', 'Bosqich', 'Modda'] },
  dhn: {
    L: ZANJIR_DHN,
    lb: ZANJIR_DHN_LB,
    n: 'Tushuncha zanjiri',
    d: 'Holat → tushuncha → tur → qoida (kitob manbasi bilan)',
  },
};
const fanW = w => arenaOfW(w)?.id || 'jh';
async function games(S, fan = 'jh') {
  const o = await state(S),
    Z = ZSET[fan];
  return G31.filter(g => (g.id !== 'zanjir' || Z) && (!g.jh || fan === 'jh'))
    .map(g => ({ ...g, ...(g.id === 'zanjir' && Z.n ? { n: Z.n, d: Z.d } : {}), ...(o[g.id] || {}) }))
    .map(g => ({ id: g.id, n: g.n, ic: g.ic, d: g.d, c: g.c, st: g.st, at: g.st === 'open' ? '' : g.at || '' }));
}

// ☄️ yomg'ir: atamalar yuqoridan tushadi, pastda ta'rif (b) — 4 atama (f), to'g'risini yerga yetmasdan bosish. Chalg'ituvchilar — avval shu mavzudan.
// Kartalar — talaba fanining o'zidan: JH — CARDS (id), arena — A.K (id: idp + 'y.' + indeks, sem33 «Y» bilan bir xil). Ta'rifda atamaning o'zi bo'lsa — olinmaydi
const termOk = (c, max) =>
  !/\?/.test(c.f) && c.f.length <= 45 && c.b.length <= max && !c.b.toLowerCase().includes(c.f.toLowerCase());
const TERMS = { jh: CARDS.filter(c => termOk(c, 220)) };
const termsOf = A =>
  TERMS[A.id] || (TERMS[A.id] = A.K.map((c, i) => ({ ...c, id: A.idp + 'y.' + i })).filter(c => termOk(c, 260)));
export const YOM_N = 40;
export function yomgir(A) {
  const T = A ? termsOf(A) : TERMS.jh;
  return shuf(T)
    .slice(0, YOM_N)
    .map(c => {
      const same = shuf(T.filter(x => x.t === c.t && x.f !== c.f)),
        other = shuf(T.filter(x => x.t !== c.t && x.f !== c.f));
      const o = shuf([
        c.f,
        ...same
          .concat(other)
          .slice(0, 3)
          .map(x => x.f),
      ]);
      return { id: c.id, d: c.b, o, c: o.indexOf(c.f), t: c.t };
    });
}
// 🔗 zanjir: 5 holat, har qadam variantlari aralashtirilgan
function zanjir(Z) {
  return shuf(Z.L)
    .slice(0, 5)
    .map(z => ({
      id: z.id,
      t: z.t,
      steps: z.steps.map(s => {
        const o = shuf([0, 1, 2, 3]);
        return { q: s.q, o: o.map(i => s.o[i]), c: o.indexOf(0), e: s.e, s: s.s };
      }),
    }));
}

export const PUBLIC_G31 = {
  async 'g31.list'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    return { ok: 1, fan: fanW(w), prem: (await premiumOf(S, w.gr, w.pk)).on ? 1 : 0, games: await games(S, fanW(w)) };
  },
  async 'g31.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('g31:' + w.pk, 12)) return { err: 'slow' };
    const fan = fanW(w),
      g = (await games(S, fan)).find(x => x.id === String(b.id || ''));
    if (!g) return { err: 'game' };
    if (g.st !== 'open') return { err: 'soon', at: g.at };
    if (!(await premiumOf(S, w.gr, w.pk)).on) return { err: 'premium' };
    if (g.id === 'yomgir') return { ok: 1, id: g.id, fan, lives: 3, cards: yomgir(arenaOfW(w)) }; // haqiqiy yomg'ir: vaqt chegarasi yo'q — 3 jon tugaguncha yoki kartalar tugaguncha
    if (g.id === 'zanjir') return { ok: 1, id: g.id, fan, lb: ZSET[fan].lb, cases: zanjir(ZSET[fan]) };
    if (['boron', 'juft', 'tasnif'].includes(g.id)) return { ok: 1, id: g.id, fan, ...oyin(g.id, b.ts) };
    return { err: 'game' };
  },
  async 'g31.finish'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const id = String(b.id || '');
    if (!G31.some(g => g.id === id)) return { err: 'game' };
    const n = Math.max(0, Math.min(150, Math.round(Number(b.n) || 0))),
      ok = Math.max(0, Math.min(n, Math.round(Number(b.ok) || 0)));
    if (!rateOk('g31f:' + w.pk, 12)) return { err: 'slow' };
    if (n) await addAct(S, w.pk, n, ok); // haftalik reytingga kiradi
    const k = 'g31b_' + id + '_' + w.pk,
      best = Math.max(ok, Number(await S.get(k, 0)) || 0);
    if (best > (Number(await S.get(k, 0)) || 0)) await S.set(k, best);
    return { ok: 1, xp: ok * 2, best };
  },
};

// 13.10: Bo'ron (3 variant, o[0] to'g'ri → aralashtiriladi), Juftlash (3 juftdan to'plamlar: qoida ↔ tushuncha va atama ↔ ta'rif), Tasnif (bitta to'plam)
function oyin(id, ts) {
  const T = Array.isArray(ts) && ts.filter(t => OYIN[t]).length ? ts.filter(t => OYIN[t]) : Object.keys(OYIN),
    pool = k => T.flatMap(t => (OYIN[t][k] || []).map(x => ({ ...x, t })));
  if (id === 'boron')
    return {
      sec: 8,
      qs: shuf(pool('boron'))
        .slice(0, 15)
        .map(q => {
          const o = shuf([q.o[0], ...shuf(q.o.slice(1)).slice(0, 2)]);
          return { q: q.q, o, c: o.indexOf(q.o[0]), t: q.t };
        }),
    };
  if (id === 'juft') {
    const M = shuf(pool('mos')),
      sets = pool('juft').map(j => ({ t: j.title, p: j.pairs.slice(0, 3) }));
    for (let i = 0; i + 2 < M.length; i += 3)
      sets.push({ t: 'Atama ↔ ta’rif', p: M.slice(i, i + 3).map(x => [x.a, x.b]) });
    return { sets: shuf(sets).slice(0, 5) };
  }
  const s = shuf(pool('tasnif'))[0];
  return s
    ? { set: { title: s.title, cats: s.cats, cards: shuf(s.cards).map(c => ({ t: c.t, c: c.c, e: c.e, s: c.s })) } }
    : { set: null };
}

// ---------- yangilik qoralamalari ----------
const DRAFT = 'news_draft';
async function draftAdd(S, d) {
  const L = (await S.get(DRAFT)) || [];
  if (L.some(x => x.key === d.key)) return 0;
  L.unshift({ id: 'd' + rnd(8), ts: now(), ...d });
  await S.set(DRAFT, L.slice(0, 30));
  return 1;
}
// Har dushanba 10:00 (soatlik cron): o'tgan haftaning g'oliblari (JH va DHN alohida) va guruh ligasi yetakchisi
export async function newsHourly(S, t = now()) {
  if (tkDow(t) !== 1 || tkHour(t) !== 10) return { skip: 1 };
  const wk = weekStart(t - 7 * 864e5);
  let n = 0;
  for (const [fan, nm] of [
    ['jh', 'Jinoyat huquqi'],
    ['dhn', 'DHN'],
  ]) {
    const top = (await topWeek(S, null, 3, true, fan)).filter(x => x.p > 0);
    if (!top.length) continue;
    n += await draftAdd(S, {
      key: 'win_' + fan + '_' + wk,
      kind: 'win',
      tag: '🏆 Yutuqlar',
      ic: '🏆',
      t: 'Haftaning eng faollari · ' + nm,
      d: top
        .map(
          (x, i) =>
            i +
            1 +
            '. ' +
            x.name
              .split(' ')
              .slice(0, 2)
              .map((s, j) => (j ? s[0] + '.' : s))
              .join(' ') +
            ' — ' +
            x.p,
        )
        .join(' · '),
      c: ['#F5B83D', '#C98300'],
      fan,
    });
  }
  let best = null;
  for (const g of GROUPS) {
    const L = await S.get('lg_' + g);
    for (const [tm, v] of Object.entries(L?.cum || {})) if (!best || v > best.v) best = { g, tm, v };
  }
  if (best && best.v > 0)
    n += await draftAdd(S, {
      key: 'grp_' + wk,
      kind: 'group',
      tag: '👥 Guruhlar',
      ic: '👥',
      t: best.g + '-guruh ligada yetakchi',
      d: best.tm + ' jamoasi — ' + best.v + ' ball',
      c: ['#12A27A', '#68635A'],
      fan: 'jh',
    });
  return { drafts: n };
}

export const ADMIN_G31 = {
  async 'g31.adm'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const L = await games(S),
      since = dayTK(now() - 7 * 864e5),
      out = [];
    for (const g of L) out.push({ ...g, plays7: 0 }); // shortcut: o'yinlar bo'yicha alohida hisob yo'q (act da umumiy) — kerak bo'lsa g31p_<kun> qo'shiladi
    return { ok: 1, games: out, since };
  },
  async 'g31.set'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const g = G31.find(x => x.id === String(b.id || ''));
    if (!g) return { err: 'game' };
    if (b.st === 'open' && !['yomgir', 'zanjir'].includes(g.id)) return { err: 'notready' }; // o'yin dvigateli hali yozilmagan — ochib bo'lmaydi
    const o = await state(S),
      st = b.st === 'open' ? 'open' : 'soon';
    o[g.id] = { ...(o[g.id] || {}), st, ...(b.at ? { at: String(b.at).slice(0, 10) } : {}) };
    await S.set('g31', o);
    if (st === 'open')
      await draftAdd(S, {
        key: 'game_' + g.id,
        kind: 'game',
        tag: '🎮 Yangi o‘yin',
        ic: g.ic,
        t: g.ic + ' ' + g.n + ' ochildi',
        d: g.d + ' · ⭐ Premium',
        c: g.c,
        fan: g.jh || g.id === 'zanjir' ? 'jh' : '',
      }); // JH matnli o'yin e'loni — faqat JH talabalariga
    return { ok: 1, st };
  },
  async 'news.drafts'(S) {
    return { ok: 1, list: (await S.get(DRAFT)) || [] };
  },
  async 'news.pub'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const L = (await S.get(DRAFT)) || [],
      d = L.find(x => x.id === String(b.id || ''));
    if (!d) return { err: 'none' };
    const N = (await S.get('news')) || [];
    N.unshift({
      id: 'n' + rnd(8),
      tag: d.tag,
      t: d.t,
      d: d.d,
      ic: d.ic,
      c: d.c,
      b: '',
      go: d.kind === 'game' ? 'tab:mashq' : '',
      fan: d.fan || '',
      free: 0,
      car: 0,
      until: now() + 14 * 864e5,
      ts: now(),
    });
    await S.set('news', N.slice(0, 40));
    await S.set(
      DRAFT,
      L.filter(x => x.id !== d.id),
    );
    return { ok: 1 };
  },
  async 'news.drop'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const L = (await S.get(DRAFT)) || [];
    await S.set(
      DRAFT,
      L.filter(x => x.id !== String(b.id || '')),
    );
    return { ok: 1 };
  },
};
