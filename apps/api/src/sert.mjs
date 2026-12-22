// Huquq milliy sertifikati (APL-0010, 24.11.2026): 40 qonun bo'yicha testlar va o'yinlar, hammasi D1 da (migrate_sert.sql).
// Hammaga ochiq: mehmon ham yechadi, natija faqat kirgan foydalanuvchiga saqlanadi.
//   sert.home   — qonunlar ro'yxati, savollar soni, foydalanuvchining eng yaxshi natijasi
//   sert.set    — bitta qonun bo'yicha o'yin to'plami (Doyse o'yin dvigateli formatida: q, p, t, w)
//   sert.test   — test boshlash: mavzu (bitta qonun) yoki rasmiy (32 Y-1 + 3 Y-2 + 10 ochiq, 90 daqiqa); javobsiz qaytadi
//   sert.finish — javoblarni serverda tekshirish; ochiq javob: aniq moslik, bo'lmasa AI (Haiku) baholaydi
//   sert.my     — foydalanuvchining oxirgi urinishlari
// Admin: sert.import (savollar va o'yin ma'lumotlarini qo'shish/yangilash), sert.stat, sert.holat.
import { webWho } from './sayt.mjs';
import { rl, ask } from './sayt4.mjs';
import { addAct } from './engage.mjs';
import { raqamla } from './raqam.mjs';
import { XKS, sertYoz, xkDueIds } from './takror.mjs';
import { ugYo } from './sayt3.mjs';
import { ev } from './ph.mjs';

export const RASMIY = { y1: 32, y2: 3, o: 10, vaqt: 90 * 60, variant: 40 };
// 18.12 (Sultan): imtihon formatida 40 ta qat'iy variant. Har tur bo'yicha bazadagi id lar bitta qat'iy aralash tartibda,
// N-variant shu tartibdan (N-1)*k dan boshlab k tasini oladi — variantlar o'zaro iloji boricha takrorlanmaydi.
// Urinish sert_urinish.qonun = 'v:N' (chempionat qonun = manba kodi, oddiy sinov — NULL).
const seedShuf = (a, seed) => {
  const b = a.slice();
  let x = seed >>> 0 || 1;
  const r = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0), x / 4294967296);
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
export const variantIds = (ids, v, k, seed) => {
  const P = seedShuf([...ids].sort(), seed);
  if (P.length <= k) return P;
  const s = ((v - 1) * k) % P.length;
  return Array.from({ length: k }, (_, i) => P[(s + i) % P.length]);
};
export const MAVZU = { y: 400, o: 100, soniya: 60 }; // 12.12 (Sultan): qonun testida bazadagi hamma savol; har savolga 1 daqiqa
const AI_KUN = 60; // bitta foydalanuvchi (yoki IP) uchun kunlik AI baholash
const TURLAR = ['y1', 'y2', 'o'];
const J = (s, d = null) => {
  try {
    return s == null ? d : JSON.parse(s);
  } catch {
    return d;
  }
};
const shuf = a => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const str = (v, n) =>
  String(v ?? '')
    .trim()
    .slice(0, n);

// 20.12: yakshanba chempionati urinishlari (qonun = 'chempYYYYMMDD'). Savollar hamma uchun bir xil, shuning uchun
// chempionat yopilguncha (close + 2 daqiqa) natijada to'g'ri javoblar, izohlar va qaysi savol to'g'ri/xato ekani berilmaydi —
// erta tugatgan odam javoblarni boshqalarga tarqata olmasin. Ball (togri/jami, tur bo'yicha) darhol ko'rinadi.
export const chempK = q => /^chemp\d{8}$/.test(String(q || ''));
export function chempYop(U, natija, t = Date.now()) {
  if (!chempK(U?.qonun)) return natija;
  const k = String(U.qonun).slice(5),
    close = Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8), 15, 0) + 90 * 60e3; // 20:00 TK = 15:00 UTC, 90 daqiqa
  if (t > close + 2 * 60e3) return natija;
  const { res, ...qolgan } = natija || {};
  return { ...qolgan, yopiq: close + 2 * 60e3 };
}

// Ochiq javobni solishtirish uchun: kichik harf, tutuq belgisi bir xil, tinish belgilarsiz, bitta bo'shliq
export const norm = s =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[ʻʼ’‘`´']/g, "'")
    .replace(/[«»"“”„.,;:!?()[\]{}\-–—/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
// Aniq moslik: normallashtirilgan matn teng; javob faqat son bo'lsa — foydalanuvchi matnidagi yagona son shu bo'lsa ham to'g'ri
export function mos(user, accepted) {
  const u = norm(user);
  if (!u) return false;
  for (const a of accepted || []) {
    const n = norm(a);
    if (n && u === n) return true;
    if (/^\d+$/.test(n)) {
      const nums = u.match(/\d+/g) || [];
      if (nums.length === 1 && nums[0] === n) return true;
    }
  }
  return false;
}

async function aiMos(S, b, who, q, accepted, user) {
  const env = S.env || {};
  if (env.AI_ON !== '1' || !(env.ANTHROPIC_API_KEY || env.AI_MOCK === '1')) return false;
  if (!(await rl(S, 'sertai:' + (who?.tg || b._ip || 'x'), AI_KUN, 86400))) return false;
  try {
    const r = await ask(
      env,
      'Siz huquq bo‘yicha test tekshiruvchisiz. Talaba javobi to‘g‘ri javob bilan mazmunan bir xilmi — shuni aniqlang. Imlo xatosi, kirill/lotin farqi, so‘z tartibi va qo‘shimcha izoh muhim emas; mazmun boshqacha, noaniq yoki qisman bo‘lsa — noto‘g‘ri.',
      `Savol: ${q}\nTo‘g‘ri javob(lar): ${accepted.join(' | ')}\nTalaba javobi: ${str(user, 300)}`,
      { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'], additionalProperties: false },
      { model: 'claude-haiku-5-5', max: 100 },
    );
    return r?.data?.ok === true;
  } catch {
    return false;
  }
}

// variantlarni aralashtirish: p — yangi tartib (p[i] = asl indeks), to'g'ri javob indeksi qayta hisoblanadi
const mix = o => shuf(o.map((_, i) => i));
// 15.12: bazadagi savollar (D1) ham ekranda raqam bilan — bazaning o'zi o'zgarmaydi
const raqamO = o => (o ? o.map(raqamla) : o);
const qOut = r => ({ q: raqamla(r.q), o: raqamO(J(r.o, [])), c: r.c, e: r.e || '', s: r.modda || '' });

async function qonunOf(S, id) {
  return S.db.prepare('SELECT id, nom, bolim, mavzu FROM sert_qonun WHERE id = ?').bind(str(id, 40)).first();
}

// 29.11.2026 (egasi, DOY-0038): sertifikat chempionati — 45 talik rasmiy format, 21:00–22:30 (Toshkent), har kishiga bitta urinish.
// Savollar sert_savol da manba='chemp2911', holat='yashirin' (oddiy testlarga tushmaydi); urinish sert_urinish.qonun='chemp2911'.
export const CHS = {
  k: 'chemp2911',
  open: Date.parse('2026-11-29T16:00:00Z'),
  close: Date.parse('2026-11-29T18:00:00Z'), // 23:00 — havola 21:20 gacha ishlamagani uchun uzaytirildi
};
async function chempStart(S, b) {
  const who = await webWho(S, b),
    t = Date.now();
  if (!who?.tg) return { err: 'auth' };
  if (t < CHS.open) return { err: 'soon', open: CHS.open };
  if (t > CHS.close) return { err: 'closed' };
  const U = await S.db.prepare('SELECT * FROM sert_urinish WHERE qonun = ? AND tg = ?').bind(CHS.k, who.tg).first();
  if (U?.tugadi) return { err: 'done' };
  let L;
  if (U) L = J(U.savollar, []);
  else {
    const R = await S.db.prepare('SELECT id, o FROM sert_savol WHERE manba = ? ORDER BY id').bind(CHS.k).all();
    L = (R.results || []).map(r => {
      const o = J(r.o, null);
      return [r.id, o ? mix(o) : null];
    });
    if (!L.length) return { err: 'kam', bor: 0 };
  }
  const ids = L.map(x => x[0]),
    R = await S.db
      .prepare(`SELECT id, tur, q, o FROM sert_savol WHERE id IN (${ids.map(() => '?').join(',')})`)
      .bind(...ids)
      .all(),
    by = new Map((R.results || []).map(r => [r.id, r]));
  const id = U?.id || crypto.randomUUID(),
    ts = U?.ts || t,
    vaqt = Math.max(60, Math.floor((Math.min(CHS.close, ts + RASMIY.vaqt * 1000) - t) / 1000));
  if (!U)
    await S.db
      .prepare(
        'INSERT INTO sert_urinish (id, tg, tur, qonun, savollar, jami, vaqt, ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(id, who.tg, 'rasmiy', CHS.k, JSON.stringify(L), L.length, vaqt, t)
      .run();
  return {
    ok: 1,
    id,
    vaqt,
    title: 'Sertifikat chempionati',
    savollar: L.map(([sid, ix], i) => {
      const r = by.get(sid) || {},
        o = J(r.o, null);
      return { i, tur: r.tur, q: raqamla(r.q), o: o && ix ? raqamO(ix.map(k => o[k])) : null };
    }),
  };
}

// 22.12 (Sultan: «Kuniga 1 ta emas, o'zi bitta ishlasin bepulda»): bepul tarifda JAMI 1 ta sertifikat testi, kunlik yangilanmaydi.
// Premium (Sertifikat yo'nalishi) va VIP — cheklovsiz. Kirgan foydalanuvchi: sert_urinish dagi avvalgi to'liq testlari sanaladi
// (vaqt > 0 — mashq emas; chempionat hisobga kirmaydi). Kirmagan: kv st1_ip<ip>. Limitda { err: 'limit', max: 1 }.
export const BEPUL_TEST = 1;
export async function sertBepul(S, b, who) {
  if (who?.tg && (await ugYo(S, who.tg, 's'))) return null;
  let n;
  if (who?.tg)
    n =
      (
        await S.db
          .prepare(
            "SELECT COUNT(*) n FROM sert_urinish WHERE tg = ? AND vaqt > 0 AND (qonun IS NULL OR qonun NOT LIKE 'chemp%')",
          )
          .bind(who.tg)
          .first()
      )?.n || 0;
  else if (b._ip) n = Number(await S.get('st1_ip' + b._ip)) || 0;
  else return null;
  if (n >= BEPUL_TEST) {
    ev(S, who || {}, 'limit.reached', { limit_type: 'sert_test', limit: BEPUL_TEST });
    return { err: 'limit', max: BEPUL_TEST };
  }
  if (!who?.tg) await S.set('st1_ip' + b._ip, n + 1);
  return null;
}

export const PUBLIC_SERT = {
  // chempionat reytingi: to'g'ri javoblar, keyin sarflangan vaqt; yopilgandan keyin yuborilganlar sanalmaydi
  async 'sert.top'(S) {
    const { results } = await S.db
      .prepare(
        'SELECT g.name, u.togri, u.jami, u.tugadi - u.ts AS ms FROM sert_urinish u LEFT JOIN tg_user g ON g.tg = u.tg WHERE u.qonun = ? AND u.tugadi IS NOT NULL AND u.tugadi <= ? ORDER BY u.togri DESC, ms ASC LIMIT 10',
      )
      .bind(CHS.k, CHS.close + 120e3)
      .all();
    return {
      ok: 1,
      open: CHS.open,
      close: CHS.close,
      top: (results || []).map(r => ({ name: r.name || 'Talaba', s: r.togri, n: r.jami, ms: r.ms })),
    };
  },
  async 'sert.home'(S, b) {
    const [L, C] = await Promise.all([
      S.db.prepare('SELECT id, n, nom, bolim, mavzu, hajm, lex FROM sert_qonun ORDER BY n').all(),
      S.db.prepare("SELECT qonun, tur, COUNT(*) k FROM sert_savol WHERE holat = 'ok' GROUP BY qonun, tur").all(),
    ]);
    const cnt = {};
    for (const r of C.results || []) (cnt[r.qonun] ||= { y1: 0, y2: 0, o: 0 })[r.tur] = r.k;
    const who = await webWho(S, b);
    const best = {};
    let hafta = null;
    if (who?.tg) {
      const R = await S.db
        .prepare(
          'SELECT qonun, tur, MAX(togri * 100 / jami) p FROM sert_urinish WHERE tg = ? AND tugadi IS NOT NULL GROUP BY qonun, tur',
        )
        .bind(who.tg)
        .all();
      for (const r of R.results || []) {
        if (r.tur !== 'rasmiy') best[r.qonun] = r.p;
        else if (r.qonun && !String(r.qonun).startsWith('v:'))
          continue; // chempionat
        else {
          if (r.qonun) best[r.qonun] = r.p; // 'v:N' — variant natijasi
          best._rasmiy = Math.max(best._rasmiy ?? -1, r.p);
        }
      }
      // P62 (12.12): haftalik o'sish — oxirgi 7 kun (Toshkent vaqti), har kun: ishlangan savol va o'rtacha %
      const kun = 86400000,
        tz = 5 * 3600000;
      const bugun = Math.floor((Date.now() + tz) / kun);
      const W = await S.db
        .prepare('SELECT togri, jami, tugadi FROM sert_urinish WHERE tg = ? AND tugadi >= ?')
        .bind(who.tg, (bugun - 6) * kun - tz)
        .all();
      hafta = Array.from({ length: 7 }, (_, i) => ({ k: bugun - 6 + i, s: 0, t: 0 }));
      for (const r of W.results || []) {
        const d = hafta[Math.floor((r.tugadi + tz) / kun) - (bugun - 6)];
        if (d) (d.s += r.jami || 0), (d.t += r.togri || 0);
      }
      hafta = hafta.map(d => ({ s: d.s, p: d.s ? Math.round((d.t * 100) / d.s) : null }));
    }
    return {
      ok: 1,
      kirgan: who?.tg ? 1 : 0,
      rasmiy: RASMIY,
      qonunlar: (L.results || []).map(q => ({
        ...q,
        soni: cnt[q.id] || { y1: 0, y2: 0, o: 0 },
        best: best[q.id] ?? null,
      })),
      bestRasmiy: best._rasmiy ?? null,
      variantlar: Object.fromEntries(
        Object.entries(best)
          .filter(([k]) => k.startsWith('v:'))
          .map(([k, v]) => [k.slice(2), v]),
      ),
      hafta,
    };
  },

  // o'yin to'plami: javoblari bilan (o'yin brauzerda o'tadi) — shuning uchun IP bo'yicha cheklov
  async 'sert.set'(S, b) {
    if (b._ip && !(await rl(S, 'sertset:' + b._ip, 120, 3600))) return { err: 'slow' };
    const Q = await qonunOf(S, b.qonun);
    if (!Q) return { err: 'qonun' };
    const n = Math.min(40, Math.max(5, Number(b.n) || 30));
    const [q, p, t, w] = await Promise.all([
      S.db
        .prepare(
          "SELECT q, o, c, e, modda FROM sert_savol WHERE qonun = ? AND holat = 'ok' AND tur IN ('y1','y2') ORDER BY RANDOM() LIMIT ?",
        )
        .bind(Q.id, n)
        .all(),
      S.db.prepare('SELECT a, b FROM sert_juft WHERE qonun = ? ORDER BY RANDOM() LIMIT 12').bind(Q.id).all(),
      S.db
        .prepare('SELECT title, cats, items FROM sert_tasnif WHERE qonun = ? ORDER BY RANDOM() LIMIT 2')
        .bind(Q.id)
        .all(),
      S.db.prepare('SELECT w, h FROM sert_soz WHERE qonun = ? ORDER BY RANDOM() LIMIT 10').bind(Q.id).all(),
    ]);
    return {
      ok: 1,
      qonun: Q.id,
      title: Q.nom,
      q: (q.results || []).map(r => {
        const x = qOut(r),
          ix = mix(x.o);
        return { ...x, o: ix.map(i => x.o[i]), c: ix.indexOf(x.c) };
      }),
      p: (p.results || []).map(r => [r.a, r.b]),
      t: (t.results || []).map(r => ({ title: r.title, cats: J(r.cats, []), items: J(r.items, []) })),
      w: (w.results || []).map(r => ({ w: r.w, h: r.h })),
    };
  },

  async 'sert.test'(S, b) {
    if (b._ip && !(await rl(S, 'serttest:' + b._ip, 30, 3600))) return { err: 'slow' };
    if (b.tur === 'chemp') return (await import('./chemp-hafta.mjs')).chempBoshla(S, b); // 18.12: har yakshanba 20:00, 90 daqiqa
    const rasmiy = b.tur === 'rasmiy';
    // 21.12 (Sultan, karta «Kuniga 1 ta bepul test»): to'liq sertifikat testi bepul tarifda kuniga 1 marta.
    // Mashq (b.mashq) — umumiy 20 savol kvotasida (kvota.ol), chempionat — yuqorida, cheklovsiz.
    if (!b.mashq) {
      const l = await sertBepul(S, b, await webWho(S, b));
      if (l) return l;
    }
    const pick = (tur, k, qonun) =>
      S.db
        .prepare(
          `SELECT id, tur, q, o FROM sert_savol WHERE holat = 'ok' AND ${tur === 'y' ? "tur IN ('y1','y2')" : 'tur = ?'}${qonun ? ' AND qonun = ?' : ''} ORDER BY RANDOM() LIMIT ?`,
        )
        .bind(...(tur === 'y' ? [] : [tur]), ...(qonun ? [qonun] : []), k)
        .all()
        .then(r => r.results || []);
    let Q = null,
      parts;
    const vn = Math.floor(Number(b.variant));
    const variant = rasmiy && vn >= 1 && vn <= RASMIY.variant ? vn : 0;
    if (variant) {
      const ids = await S.db
        .prepare("SELECT id, tur FROM sert_savol WHERE holat = 'ok' AND tur IN ('y1','y2','o')")
        .all();
      const by = { y1: [], y2: [], o: [] };
      for (const r of ids.results || []) by[r.tur]?.push(r.id);
      const tanla = await Promise.all(
        ['y1', 'y2', 'o'].map(async (t, k) => {
          const L = variantIds(by[t], variant, RASMIY[t], 4049 + k * 101);
          if (!L.length) return [];
          const R = await S.db
            .prepare(`SELECT id, tur, q, o FROM sert_savol WHERE id IN (${L.map(() => '?').join(',')})`)
            .bind(...L)
            .all();
          const m = new Map((R.results || []).map(r => [r.id, r]));
          return L.map(i => m.get(i)).filter(Boolean);
        }),
      );
      parts = tanla;
    } else if (rasmiy) parts = await Promise.all([pick('y1', RASMIY.y1), pick('y2', RASMIY.y2), pick('o', RASMIY.o)]);
    else {
      Q = await qonunOf(S, b.qonun);
      if (!Q) return { err: 'qonun' };
      // P49/P50 (12.12): mashq rejimi — faqat variantli savollar, taymersiz, javob darhol (sert.check)
      parts = b.mashq
        ? [await pick('y', MAVZU.y, Q.id)]
        : await Promise.all([pick('y', MAVZU.y, Q.id), pick('o', MAVZU.o, Q.id)]);
    }
    const L = parts.flat();
    if (rasmiy ? parts.some((p, i) => p.length < [RASMIY.y1, RASMIY.y2, RASMIY.o][i]) : L.length < 5)
      return { err: 'kam', bor: L.length };
    const items = L.map(r => {
      const o = J(r.o, null);
      return { r, ix: o ? mix(o) : null, o };
    });
    const id = crypto.randomUUID(),
      who = await webWho(S, b),
      vaqt = rasmiy ? RASMIY.vaqt : b.mashq ? 0 : L.length * MAVZU.soniya;
    await S.db
      .prepare(
        'INSERT INTO sert_urinish (id, tg, tur, qonun, savollar, jami, vaqt, ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(
        id,
        who?.tg || null,
        rasmiy ? 'rasmiy' : 'mavzu',
        variant ? 'v:' + variant : Q?.id || null,
        JSON.stringify(items.map(x => [x.r.id, x.ix])),
        L.length,
        vaqt,
        Date.now(),
      )
      .run();
    return {
      ok: 1,
      id,
      vaqt,
      title: variant ? variant + '-variant' : rasmiy ? 'Rasmiy formatdagi sinov' : Q.nom,
      variant: variant || undefined,
      savollar: items.map((x, i) => ({
        i,
        tur: x.r.tur,
        q: raqamla(x.r.q),
        o: x.ix ? raqamO(x.ix.map(k => x.o[k])) : null,
      })),
    };
  },

  // P50/P51 (12.12): mashqda bitta savolni darhol tekshirish; javob urinishga yoziladi (chiqib ketsa ham saqlanadi)
  async 'sert.check'(S, b) {
    const U = await S.db.prepare('SELECT * FROM sert_urinish WHERE id = ?').bind(str(b.id, 40)).first();
    if (!U) return { err: 'id' };
    if (U.tugadi) return { err: 'done' };
    // 20.12: chempionatda (hamma uchun bir xil savollar) bittalab tekshirish yo'q — aks holda javoblar test paytida ochilib qoladi
    if (chempK(U.qonun)) return { err: 'chemp' };
    const who = await webWho(S, b);
    if (U.tg && U.tg !== who?.tg) return { err: 'auth' };
    const L = J(U.savollar, []),
      i = Number(b.i);
    if (!Number.isInteger(i) || i < 0 || i >= L.length) return { err: 'i' };
    const [sid, ix] = L[i];
    const r = await S.db.prepare('SELECT id, tur, o, c, e, modda FROM sert_savol WHERE id = ?').bind(sid).first();
    if (!r || r.tur === 'o') return { err: 'i' };
    const o = J(r.o, []),
      j = Number.isInteger(b.j) ? b.j : -1, // 16.12: javob «j» da («a» — amal nomi)
      c = ix ? ix.indexOf(r.c) : r.c;
    const A = J(U.javoblar, []) || [];
    A[i] = j;
    await S.db
      .prepare('UPDATE sert_urinish SET javoblar = ? WHERE id = ? AND tugadi IS NULL')
      .bind(JSON.stringify(A), U.id)
      .run();
    return { ok: j === c ? 1 : 0, c, javob: o[r.c] || '', e: r.e || '', s: r.modda || '' };
  },

  // 20.12: chempionatda javoblar har belgilashda serverga saqlanadi (tekshirmasdan) — chiqib ketsa, shu javoblar bilan yakunlanadi
  async 'sert.saqla'(S, b) {
    const U = await S.db
      .prepare('SELECT id, tg, qonun, tugadi, jami FROM sert_urinish WHERE id = ?')
      .bind(str(b.id, 40))
      .first();
    if (!U || !chempK(U.qonun)) return { err: 'id' };
    if (U.tugadi) return { err: 'done' };
    const who = await webWho(S, b);
    if (U.tg && U.tg !== who?.tg) return { err: 'auth' };
    const A = (Array.isArray(b.javoblar) ? b.javoblar : [])
      .slice(0, U.jami || 45)
      .map(a => (Number.isInteger(a) ? a : a == null ? null : str(a, 300)));
    await S.db
      .prepare('UPDATE sert_urinish SET javoblar = ? WHERE id = ? AND tugadi IS NULL')
      .bind(JSON.stringify(A), U.id)
      .run();
    return { ok: 1 };
  },

  // P51: tugallanmagan mashqni davom ettirish — savollar (o'sha tartibda) va berilgan javoblar
  async 'sert.resume'(S, b) {
    const U = await S.db.prepare('SELECT * FROM sert_urinish WHERE id = ?').bind(str(b.id, 40)).first();
    if (!U || U.tugadi) return { err: 'id' };
    if (chempK(U.qonun)) return { err: 'id' }; // 20.12: chempionatga qayta kirish yo'q
    const who = await webWho(S, b);
    if (U.tg && U.tg !== who?.tg) return { err: 'auth' };
    const L = J(U.savollar, []);
    const ids = L.map(x => x[0]);
    if (!ids.length) return { err: 'id' };
    const R = await S.db
      .prepare(`SELECT id, tur, q, o, c FROM sert_savol WHERE id IN (${ids.map(() => '?').join(',')})`)
      .bind(...ids)
      .all();
    const by = new Map((R.results || []).map(r => [r.id, r]));
    const Q = U.qonun ? await qonunOf(S, U.qonun) : null;
    const A0 = J(U.javoblar, []) || [];
    // javob berilganlar uchun faqat to'g'ri/xato belgisi (javob berilmaganlarning to'g'ri javobi oshkor qilinmaydi)
    const oklar = L.map(([sid, ix], i) => {
      const r = by.get(sid);
      return A0[i] == null || !r ? null : (ix ? ix.indexOf(r.c) : r.c) === A0[i] ? 1 : 0;
    });
    return {
      ok: 1,
      id: U.id,
      vaqt: U.vaqt,
      title: Q?.nom || 'Test',
      javoblar: A0,
      oklar,
      savollar: L.map(([sid, ix], i) => {
        const r = by.get(sid) || { tur: 'y1', q: '', o: null },
          o = J(r.o, null);
        return { i, tur: r.tur, q: raqamla(r.q), o: raqamO(o && ix ? ix.map(k => o[k]) : o) };
      }),
    };
  },

  async 'sert.finish'(S, b) {
    const U = await S.db.prepare('SELECT * FROM sert_urinish WHERE id = ?').bind(str(b.id, 40)).first();
    if (!U) return { err: 'id' };
    if (U.tugadi) return { ok: 1, ...chempYop(U, J(U.natija, {})), takror: 1 };
    const who = await webWho(S, b);
    if (U.tg && U.tg !== who?.tg) return { err: 'auth' };
    let L = J(U.savollar, []),
      A = Array.isArray(b.javoblar) ? b.javoblar.slice(0, L.length) : [];
    // P49 (12.12): mashq bloklari — faqat javob berilgan savollar hisoblanadi (serverda saqlangan javoblar ham olinadi)
    if (b.qism) {
      const saqlangan = J(U.javoblar, []) || [];
      const M = L.map((x, i) => [x, A[i] ?? saqlangan[i]]).filter(([, a]) => a != null && a !== -2);
      L = M.map(x => x[0]);
      A = M.map(x => x[1]);
      if (!L.length) return { err: 'bosh' };
    }
    const ids = L.map(x => x[0]);
    const R = await S.db
      .prepare(
        `SELECT id, qonun, tur, q, o, c, javob, e, modda FROM sert_savol WHERE id IN (${ids.map(() => '?').join(',')})`,
      )
      .bind(...ids)
      .all();
    const by = new Map((R.results || []).map(r => [r.id, r]));
    const res = [];
    for (let i = 0; i < L.length; i++) {
      const [sid, ix] = L[i],
        r = by.get(sid);
      if (!r) {
        res.push({ i, ok: 0, yoq: 1 });
        continue;
      }
      const a = A[i];
      if (r.tur === 'o') {
        const acc = J(r.javob, []),
          ochiq = String(a ?? '').trim(),
          // 20.12: chempionatda AI faqat qisqa javobga (son/so'z/modda) — uzun matn bilan AI'ni «aldash» yo'li yopiq
          aiMumkin = !chempK(U.qonun) || (ochiq.length <= 60 && !/\n/.test(ochiq)),
          ok = ochiq !== '' && (mos(a, acc) || (aiMumkin && (await aiMos(S, b, who, r.q, acc, a))));
        res.push({
          i,
          qo: r.qonun,
          tur: r.tur,
          ok: ok ? 1 : 0,
          javob: acc[0] || '',
          sizniki: str(a, 300),
          e: r.e,
          s: r.modda,
        });
      } else {
        const o = J(r.o, []),
          j = Number.isInteger(a) ? a : -1,
          ok = j >= 0 && ix?.[j] === r.c;
        res.push({
          i,
          qo: r.qonun, // zaif mavzular grafigi uchun
          tur: r.tur,
          ok: ok ? 1 : 0,
          c: ix ? ix.indexOf(r.c) : r.c,
          javob: raqamla(o[r.c]) || '',
          e: r.e,
          s: r.modda,
        });
      }
    }
    const togri = res.filter(x => x.ok).length,
      tur = {};
    for (const x of res) {
      const t = (tur[x.tur || 'y1'] ||= { togri: 0, jami: 0 });
      t.jami++;
      if (x.ok) t.togri++;
    }
    const natija = {
      togri,
      jami: L.length,
      tur,
      res,
      kech: U.vaqt && Date.now() - U.ts > (U.vaqt + 60) * 1000 ? 1 : 0,
    };
    const up = await S.db
      .prepare(
        'UPDATE sert_urinish SET javoblar = ?, natija = ?, togri = ?, tugadi = ? WHERE id = ? AND tugadi IS NULL',
      )
      .bind(JSON.stringify(A), JSON.stringify(natija), togri, Date.now(), U.id)
      .run();
    if (!up.meta?.changes) {
      const again = await S.db.prepare('SELECT natija FROM sert_urinish WHERE id = ?').bind(U.id).first();
      return { ok: 1, ...chempYop(U, J(again?.natija, natija)), takror: 1 }; // parallel ikkinchi yuborish — birinchi natija qoladi
    }
    // 26.11 (egasi 4-poll): sertifikat testi fanlar bilan bitta tizimda — faollik, seriya, XP (2×), tanga (to'g'ri javob),
    // haftalik reyting, OTM ligasi, mavsum poygasi va vazifalar addAct orqali (mini6 m6.tq.done bilan bir xil qoida)
    const pk =
      who?.pk ||
      (who?.tg ? (await S.db.prepare('SELECT pk FROM tg_user WHERE tg = ?').bind(who.tg).first())?.pk : null);
    if (pk) await addAct(S, pk, L.length, togri);
    // P5 (16.12): javob berilgan bir javobli savollar — takrorlash navbatiga (butun test bitta yozuv). Javobsiz qolgani xato deb yozilmaydi
    if (who?.tg && !String(pk || '').startsWith('ko_'))
      await sertYoz(
        S,
        who.tg,
        res
          .filter(x => x.tur === 'y1' && Number.isInteger(A[x.i]) && A[x.i] >= 0)
          .map(x => ({ id: L[x.i][0], ok: x.ok })),
      );
    return { ok: 1, ...chempYop(U, natija), ...(pk ? { xp: 2 * togri, coin: togri } : {}) };
  },

  // 26.11 (egasi 4-poll): «Aqlli mashq» sertifikat rejimida — oxirgi 30 ta testdagi xato bir javobli savollar (10 tagacha)
  // shortcut: faqat sert testlari xatolari; Blits/Duel/Diagnostika xatolari ham kerak bo'lsa — alohida xato daftari jadvali
  async 'sert.xk'(S, b) {
    const who = await webWho(S, b);
    if (!who?.tg) return { err: 'auth' };
    const { sertQs } = await import('./modes.mjs');
    const { rng } = await import('./gameq.mjs');
    // P5 (16.12): avval muddati kelgan savollar (1-3-7-14); bazadan olib tashlangan savol navbatda turib qolmasin
    const book = (await S.get(XKS(who.tg))) || {},
      nv = xkDueIds(book, Date.now(), 10);
    if (nv.length) {
      const Q = new Map((await sertQs(S, rng('sxk' + who.tg + Date.now()), { ids: nv })).map(q => [q.id.slice(1), q]));
      if (Q.size < nv.length)
        await S.set(
          XKS(who.tg),
          Object.fromEntries(Object.entries(book).filter(([id]) => !nv.includes(id) || Q.has(id))),
        );
      if (Q.size) return { ok: 1, qs: nv.map(id => Q.get(id)).filter(Boolean) };
    }
    // navbat hali kelmagan — eski tartib: oxirgi testlardagi xatolar
    const R = await S.db
      .prepare(
        'SELECT savollar, natija FROM sert_urinish WHERE tg = ? AND tugadi IS NOT NULL ORDER BY ts DESC LIMIT 30',
      )
      .bind(who.tg)
      .all();
    const ids = new Set();
    for (const u of R.results || []) {
      const L = J(u.savollar, []),
        N = J(u.natija, {});
      for (const x of N.res || []) if (!x.ok && x.tur !== 'o' && L[x.i]) ids.add(L[x.i][0]);
    }
    if (!ids.size) return { ok: 1, qs: [] };
    return {
      ok: 1,
      qs: (await sertQs(S, rng('sxk' + who.tg + Date.now()), { ids: [...ids].slice(0, 40) })).slice(0, 10),
    };
  },
  async 'sert.my'(S, b) {
    const who = await webWho(S, b);
    if (!who?.tg) return { err: 'auth' };
    const R = await S.db
      .prepare(
        'SELECT u.id, u.tur, u.qonun, q.nom, u.togri, u.jami, u.ts FROM sert_urinish u LEFT JOIN sert_qonun q ON q.id = u.qonun WHERE u.tg = ? AND u.tugadi IS NOT NULL ORDER BY u.ts DESC LIMIT 20',
      )
      .bind(who.tg)
      .all();
    return { ok: 1, list: R.results || [] };
  },
};

// ---------- admin: bazani to'ldirish ----------
// Har yozuv tekshiriladi; noto'g'risi o'tkazib yuboriladi va sababi qaytadi. Bir chaqiruvda 500 tagacha.
export function savolXato(x, qonunlar) {
  if (!qonunlar.has(x.qonun)) return 'qonun';
  if (!TURLAR.includes(x.tur)) return 'tur';
  if (typeof x.q !== 'string' || x.q.trim().length < 10 || x.q.length > 3000) return 'q';
  if (typeof x.mavzu !== 'string' || !/^\d\.\d$/.test(x.mavzu)) return 'mavzu';
  if (x.tur === 'o') {
    if (!Array.isArray(x.javob) || !x.javob.length || x.javob.some(a => typeof a !== 'string' || !a.trim()))
      return 'javob';
  } else {
    if (!Array.isArray(x.o) || x.o.length < 2 || x.o.length > 6 || x.o.some(a => typeof a !== 'string' || !a.trim()))
      return 'o';
    if (!Number.isInteger(x.c) || x.c < 0 || x.c >= x.o.length) return 'c';
    if (new Set(x.o.map(norm)).size !== x.o.length) return 'o-takror';
  }
  if (x.qiyin != null && ![1, 2, 3].includes(x.qiyin)) return 'qiyin';
  return null;
}

export const ADMIN_SERT = {
  async 'sert.import'(S, b) {
    const Q = new Set(((await S.db.prepare('SELECT id FROM sert_qonun').all()).results || []).map(r => r.id));
    const out = { ok: 1, savol: 0, juft: 0, tasnif: 0, soz: 0, xato: [] };
    const stm = [];
    const take = (k, n = 500) => (Array.isArray(b[k]) ? b[k].slice(0, n) : []);
    take('savollar').forEach((x, i) => {
      const e = savolXato(x, Q);
      if (e) {
        out.xato.push({ k: 'savollar', i, e });
        return;
      }
      stm.push(
        S.db
          .prepare(
            `INSERT INTO sert_savol (qonun, mavzu, tur, q, o, c, javob, e, modda, qiyin, manba, ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(qonun, q) DO UPDATE SET mavzu = excluded.mavzu, tur = excluded.tur, o = excluded.o, c = excluded.c, javob = excluded.javob,
             e = excluded.e, modda = excluded.modda, qiyin = excluded.qiyin, manba = excluded.manba, holat = 'ok', ts = excluded.ts`,
          )
          .bind(
            x.qonun,
            x.mavzu,
            x.tur,
            x.q.trim(),
            x.tur === 'o' ? null : JSON.stringify(x.o),
            x.tur === 'o' ? null : x.c,
            x.tur === 'o' ? JSON.stringify(x.javob) : null,
            str(x.e, 2000),
            str(x.modda, 200),
            x.qiyin || 2,
            str(x.manba, 300),
            Date.now(),
          ),
      );
      out.savol++;
    });
    take('juft').forEach((x, i) => {
      if (!Q.has(x.qonun) || !str(x.a, 200) || !str(x.b, 400)) {
        out.xato.push({ k: 'juft', i, e: 'juft' });
        return;
      }
      stm.push(
        S.db
          .prepare(
            'INSERT INTO sert_juft (qonun, a, b) VALUES (?, ?, ?) ON CONFLICT(qonun, a) DO UPDATE SET b = excluded.b',
          )
          .bind(x.qonun, str(x.a, 200), str(x.b, 400)),
      );
      out.juft++;
    });
    take('tasnif').forEach((x, i) => {
      const okT =
        Q.has(x.qonun) &&
        str(x.title, 200) &&
        Array.isArray(x.cats) &&
        x.cats.length >= 2 &&
        x.cats.length <= 4 &&
        Array.isArray(x.items) &&
        x.items.length >= 4 &&
        x.items.every(it => str(it?.t, 300) && Number.isInteger(it.c) && it.c >= 0 && it.c < x.cats.length);
      if (!okT) {
        out.xato.push({ k: 'tasnif', i, e: 'tasnif' });
        return;
      }
      stm.push(
        S.db
          .prepare(
            'INSERT INTO sert_tasnif (qonun, title, cats, items) VALUES (?, ?, ?, ?) ON CONFLICT(qonun, title) DO UPDATE SET cats = excluded.cats, items = excluded.items',
          )
          .bind(
            x.qonun,
            str(x.title, 200),
            JSON.stringify(x.cats.map(c => str(c, 80))),
            JSON.stringify(x.items.map(it => ({ t: str(it.t, 300), c: it.c, e: str(it.e, 500) }))),
          ),
      );
      out.tasnif++;
    });
    take('soz').forEach((x, i) => {
      const w = str(x.w, 10).toLowerCase();
      if (!Q.has(x.qonun) || !/^[a-zʻ‘’']{3,10}$/.test(w) || !str(x.h, 300)) {
        out.xato.push({ k: 'soz', i, e: 'soz' });
        return;
      }
      stm.push(
        S.db
          .prepare(
            'INSERT INTO sert_soz (qonun, w, h) VALUES (?, ?, ?) ON CONFLICT(qonun, w) DO UPDATE SET h = excluded.h',
          )
          .bind(x.qonun, w, str(x.h, 300)),
      );
      out.soz++;
    });
    for (let i = 0; i < stm.length; i += 50) await S.db.batch(stm.slice(i, i + 50));
    return out;
  },
  async 'sert.stat'(S) {
    const R = await S.db
      .prepare(
        'SELECT q.id, q.nom, q.hajm, s.tur, s.holat, COUNT(s.id) k FROM sert_qonun q LEFT JOIN sert_savol s ON s.qonun = q.id GROUP BY q.id, s.tur, s.holat ORDER BY q.n',
      )
      .all();
    const u = await S.db
      .prepare(
        'SELECT tur, COUNT(*) k, AVG(togri * 100.0 / jami) p FROM sert_urinish WHERE tugadi IS NOT NULL GROUP BY tur',
      )
      .all();
    return { ok: 1, savollar: R.results || [], urinish: u.results || [] };
  },
  async 'sert.holat'(S, b) {
    const h = b.holat === 'yashirin' ? 'yashirin' : 'ok';
    const r = await S.db
      .prepare('UPDATE sert_savol SET holat = ? WHERE id = ?')
      .bind(h, Number(b.id) || 0)
      .run();
    return r.meta?.changes ? { ok: 1 } : { err: 'id' };
  },
};
