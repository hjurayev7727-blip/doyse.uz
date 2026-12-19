// v21 (08.10 poll #18–19, #12): yangi mashq rejimlari — Blits (10 × 30 s), Diagnostika (har mavzudan 2 ta), Aqlli mashq
// (zaif mavzular + quiz xatolari + aralash). Bepul: har rejim kuniga 1 marta, Premium — cheksiz.
// Birinchi marta limitga yetganda — 24 soatlik −20% shaxsiy taklif (of_<pk>, priceFor orqali barcha to'lov usullariga).
// Imtihon variantlari (V1–V10) — center.mjs 'var.start' (imtihon mexanizmi), bepul limiti shu yerdagi freeUse bilan.
import { now, dayTK, rateOk } from './util.mjs';
import { MNOM, isMission } from './game.mjs';
import { rng, shuf, seenOrder, seenAdd } from './gameq.mjs';
import { whoAuth, premiumOf, planOf, offerOf } from './premium.mjs';
import { getQZ, weakTopics, ltBump } from './learn.mjs';
import { topicsOf, addAct } from './engage.mjs';
import { fmtSrc } from './manba.mjs';
import { arenaOfW } from './arena.mjs';
import { ev } from './ph.mjs'; // 14.10: PostHog (serverdan)
// 11.10: bu rejimlar — JH banki; arena talabasi (DHN, …) o'z rejimlarida (dhn.start) — boshqa fan savoli berilmaydi
const notJh = w => {
  const A = arenaOfW(w);
  return A ? { err: 'fan', fan: A.id } : null;
};
import { quizMistakes } from './series.mjs';
import { DQ } from './darslik_data.mjs';
import { MQQ } from './game.mjs'; // 13.10: Rustambayev darsligi banki (docs/QARORLAR-DARSLIK.md)

export const MODES = ['b', 'd', 's', 'v'];
export const DARS_N = 10; // blits, diagnostika, aqlli, variant
export const BLITZ_N = 10,
  BLITZ_SEC = 30,
  SPRINT_N = 60, // 28.11 (egasi 24-poll): «Kazus sprint» — 3 daqiqa, 3 xatoda tugaydi
  SPRINT_SEC = 180,
  DIAG_PER = 2,
  SMART_N = 10,
  LIM_PCT = 20,
  LIM_MS = 24 * 3600e3;
const fuKey = pk => 'fu_' + dayTK() + '_' + pk;

// v30 (10.10, audit poll): bepul Blits — kuniga 1 ta UMUMIY (bitta Telegram akkaunti, barcha fanlar: JH 'b' va arena 'hb')
const BLITZ = new Set(['b', 'hb']);
const fubKey = tg => 'fub_' + dayTK() + '_' + tg;
async function tgOfPk(S, pk) {
  return Number(await S.get('pkt_' + pk)) || 0;
}
export async function usedToday(S, pk, tg) {
  const u = (await S.get(fuKey(pk))) || {};
  const t = tg || (await tgOfPk(S, pk));
  if (t && (await S.get(fubKey(t)))) {
    u.b = 1;
    u.hb = 1;
  }
  return u;
}
// Bepul foydalanish: ruxsat bo'lsa — belgilaydi; bo'lmasa {err:'limit', offer?}
export async function freeUse(S, w, m, n) {
  const p = await premiumOf(S, w.gr, w.pk);
  if (p.on) return { ok: 1, prem: 1 };
  if (KVOTA_REJIM.has(m)) return kvotaOl(S, w, m, n || DARS_N);
  const k = fuKey(w.pk),
    u = (await S.get(k)) || {};
  if (u[m]) {
    ev(S, w, 'limit.reached', { limit_type: m, limit: 1 });
    return { err: 'limit', offer: await limitOffer(S, w.pk) };
  } // m — rejim kaliti (b/d/s/m/t, DHN: h…)
  if (BLITZ.has(m)) {
    const t = w.tg || (await tgOfPk(S, w.pk));
    if (t) {
      if (await S.get(fubKey(t))) {
        ev(S, w, 'limit.reached', { limit_type: m, limit: 1 });
        return { err: 'limit', offer: await limitOffer(S, w.pk), all: 1 };
      }
      await S.set(fubKey(t), m);
    }
  }
  u[m] = 1;
  await S.set(k, u);
  return { ok: 1 };
}
// 19.12 (Sultan, karta «Kuniga 20 savol + kunlik test»): bepul tarifda mashq rejimlari (blits, diagnostika, aqlli,
// mavzu, qonun…) uchun BITTA umumiy kunlik kvota — 20 savol. Har rejim kuniga 1 marta qoidasi o'rniga.
// Kunlik test (dt.get) kvotaga kirmaydi. Hisob: kv fq_<kun>_<pk> = ishlatilgan savollar soni.
export const BEPUL_SAVOL = 20;
const KVOTA_REJIM = new Set(['b', 'd', 's', 'm', 't', 'q']);
const fqKey = pk => 'fq_' + dayTK() + '_' + pk;
export async function kvotaQoldi(S, pk) {
  return Math.max(0, BEPUL_SAVOL - (Number(await S.get(fqKey(pk))) || 0));
}
export async function kvotaOl(S, w, m, n) {
  const p = await premiumOf(S, w.gr, w.pk);
  if (p.on) return { ok: 1, prem: 1 };
  const k = fqKey(w.pk),
    used = Number(await S.get(k)) || 0;
  if (used >= BEPUL_SAVOL) {
    ev(S, w, 'limit.reached', { limit_type: 'savol', mode: m, limit: BEPUL_SAVOL });
    return { err: 'limit', max: BEPUL_SAVOL, offer: await limitOffer(S, w.pk) };
  }
  const ol = Math.min(Math.max(1, Number(n) || DARS_N), BEPUL_SAVOL - used);
  await S.set(k, used + ol);
  return { ok: 1, n: ol, qoldi: BEPUL_SAVOL - used - ol };
}
// Birinchi marta limitga yetganda — bir martalik 24 soat −20% (avvalgi arzonroq taklif bo'lsa — tegilmaydi)
export async function limitOffer(S, pk) {
  if (await S.get('lo_' + pk)) {
    const o = await offerOf(S, pk);
    return o && o.k === 'lim' ? o : null;
  }
  await S.set('lo_' + pk, now());
  const plan = await planOf(S),
    price = Math.round((plan.price * (100 - LIM_PCT)) / 10000) * 100,
    cur = await offerOf(S, pk);
  if (cur && cur.price <= price) return null;
  const o = { price, until: now() + LIM_MS, k: 'lim' };
  await S.set('of_' + pk, o);
  return o;
}
// 16.11 (egasi): Blits vaqti savollar hajmiga qarab — 25 / 30 / 45 s. Hajm: 10 savolning matni + variantlari (belgi).
// Chegaralar JH banki (340 savol) tasodifiy 10 talik to'plamlari taqsimotidan: ≤ 2000 (~30-persentil) → 25, ≤ 2200 (~73-p.) → 30, ko'prog'i → 45
export const blitzSec = qs => {
  const n = qs.reduce(
    (a, q) => a + String(q.q || '').length + (q.o || []).reduce((s, o) => s + String(o).length, 0),
    0,
  );
  return n <= 2000 ? 25 : n <= 2200 ? 30 : 45;
};
const BZ_TTL = 15 * 60e3,
  BZ_MIN_MS = 1200; // blits sessiyasi muddati; bitta to'g'ri javobga eng kam vaqt
async function bzSave(S, pk, qs) {
  const id = Math.random().toString(36).slice(2, 10);
  await S.set('bzs_' + pk, { id, cs: qs.map(q => q.c), ts: now() });
  return id;
}
const pub = (q, r) => {
  const p = shuf([0, 1, 2, 3], r);
  return {
    id: q.id,
    t: q.t,
    q: q.q,
    o: p.map(i => q.o[i]),
    c: p.indexOf(0),
    e: q.e,
    ...(q.s ? { s: fmtSrc(q.s, 'uz') } : {}),
  };
};

export const INLINE_SRC = /\s*\([A-Za-zʼ‘’]{1,8},?\s*\d+[^()]{0,12}-m\.\)/g;
export const sertSrc = (nom, modda) => {
  const m = String(modda);
  return [nom, /^\d+[¹²³]?$/.test(m) ? m + '-modda' : m].filter(Boolean).join(', ');
};

// 26.11 (egasi 4-poll): sertifikat banki (sert_savol, bir javobli) → Blits/Diagnostika/Duel/Aqlli mashq savollari.
// Variantlar aralashtiriladi; c — to'g'ri javob indeksi (fanlardagi Blits/Duel kabi mijoz tekshiradi). id — 's' + sert_savol.id.
// per — har qonundan nechta (diagnostika), ids — aniq savollar (aqlli mashq).
export async function sertQs(S, r, { n = BLITZ_N, per = 0, ids = null } = {}) {
  const col = 'id, qonun, q, o, c, e, modda',
    base = "FROM sert_savol WHERE tur = 'y1' AND holat = 'ok'";
  const R = ids
    ? await S.db
        .prepare(`SELECT ${col} ${base} AND id IN (${ids.map(() => '?').join(',')})`)
        .bind(...ids)
        .all()
    : per
      ? await S.db
          .prepare(
            `SELECT ${col} FROM (SELECT ${col}, ROW_NUMBER() OVER (PARTITION BY qonun ORDER BY random()) rn ${base}) WHERE rn <= ? LIMIT ?`,
          )
          .bind(per, n)
          .all()
      : await S.db.prepare(`SELECT ${col} ${base} ORDER BY random() LIMIT ?`).bind(n).all();
  // 29.11 (egasi poll): ekranda qonun to‘liq nomi; savol ichidagi «(OK, 29-m.)» yashiriladi, baza o‘zgarmaydi
  const L = await S.db.prepare('SELECT id, nom FROM sert_qonun').all();
  const nom = new Map((L.results || []).map(x => [x.id, x.nom]));
  return (R.results || [])
    .map(x => {
      let o;
      try {
        o = JSON.parse(x.o || '[]');
      } catch {
        return null;
      }
      if (!Array.isArray(o) || o.length < 2 || !o[x.c]) return null;
      const p = shuf(
        o.map((_, i) => i),
        r,
      );
      return {
        id: 's' + x.id,
        t: x.qonun,
        q: String(x.q).replace(INLINE_SRC, ''),
        o: p.map(i => o[i]),
        c: p.indexOf(x.c),
        e: x.e,
        ...(x.modda ? { s: 'Manba: ' + sertSrc(nom.get(x.qonun), x.modda) } : {}),
      };
    })
    .filter(Boolean);
}
const sertId = x => (/^s\d+$/.test(String(x || '')) ? Number(String(x).slice(1)) : 0);

// sertifikat diagnostikasi natijasi: qonunlar bo'yicha; faollik va coin — fanlardagi kabi addAct (mijoz act.add chaqirmaydi)
async function sertDiag(S, w, b) {
  const set = await S.get('dgsq_' + w.pk),
    took =
      set &&
      (
        await S.db
          .prepare('DELETE FROM kv WHERE k = ?')
          .bind('dgsq_' + w.pk)
          .run()
      ).meta.changes > 0;
  S.cache.delete('dgsq_' + w.pk);
  if (!took) return { err: 'nosess' };
  const L = (Array.isArray(b.res) ? b.res : []).filter(x => set.includes(String(x.id))).slice(0, 60);
  if (!L.length) return { err: 'bad' };
  const ids = L.map(x => sertId(x.id)),
    R = await S.db
      .prepare(
        `SELECT s.id, s.qonun, q.nom FROM sert_savol s JOIN sert_qonun q ON q.id = s.qonun WHERE s.id IN (${ids.map(() => '?').join(',')})`,
      )
      .bind(...ids)
      .all(),
    by = new Map((R.results || []).map(r => [r.id, r])),
    per = {};
  for (const x of L) {
    const q = by.get(sertId(x.id));
    if (!q) continue;
    const p = (per[q.qonun] ||= [0, 0, q.nom]);
    p[0]++;
    if (x.ok) p[1]++;
  }
  const n = Object.values(per).reduce((a, x) => a + x[0], 0),
    ok = Object.values(per).reduce((a, x) => a + x[1], 0),
    pct = n ? Math.round((ok * 100) / n) : 0,
    level = pct >= 85 ? 'A+' : pct >= 70 ? 'A' : pct >= 55 ? 'B' : pct >= 40 ? 'C' : 'D',
    weak = Object.entries(per)
      .filter(([, x]) => x[1] < x[0])
      .slice(0, 5)
      .map(([t, x]) => ({ t, name: x[2] }));
  await addAct(S, w.pk, n, ok);
  const res = { ts: now(), n, ok, pct, level, weak };
  await S.set('dgs_' + w.pk, res);
  ev(S, w, 'practice.completed', { mode: 'd', subject: 'sert', total: n, correct_count: ok, score_pct: pct });
  return { ok: 1, ...res };
}

export const PUBLIC_MODES = {
  // 19.12: brauzerda yuklanadigan mashqlar (mavzu, qonun) uchun bepul kvota — boshlashdan oldin
  async 'kvota.ol'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('kv:' + w.pk, 30)) return { err: 'slow' };
    return kvotaOl(S, w, 'q', b.n);
  },
  async 'kvota.holat'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if ((await premiumOf(S, w.gr, w.pk)).on) return { ok: 1, prem: 1 };
    return { ok: 1, qoldi: await kvotaQoldi(S, w.pk), max: BEPUL_SAVOL };
  },
  async 'mode.home'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const p = await premiumOf(S, w.gr, w.pk),
      u = await usedToday(S, w.pk, w.tg),
      dg = await S.get('dg_' + w.pk),
      vb = (await S.get('vb_' + w.pk)) || {};
    return {
      ok: 1,
      prem: p.on ? 1 : 0,
      used: u,
      n: MODES.filter(m => u[m]).length,
      total: MODES.length,
      diag: dg || null,
      vars: vb,
      offer: await (async () => {
        const o = await offerOf(S, w.pk);
        return o ? { ...o, full: (await planOf(S)).price } : null;
      })(),
    }; // v30: full — Boshdagi sanoq kartasi uchun
  },
  // 28.11 (egasi: hammasi serverda baholansin): Blits natijasi — server saqlagan to'g'ri javoblar bilan solishtiriladi (blitz.done)
  async 'blitz.done'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const k = 'bzs_' + w.pk,
      s = await S.get(k);
    if (!s || s.id !== String(b.sid || '')) return { err: 'nosess' };
    await S.db.prepare('DELETE FROM kv WHERE k = ?').bind(k).run();
    S.cache.delete(k);
    const el = now() - s.ts;
    if (el > BZ_TTL) return { err: 'old' };
    const A = Array.isArray(b.ans) ? b.ans : [],
      N = A.filter(a => Number.isInteger(a) && a >= 0).length,
      ok = Math.min(s.cs.filter((c, i) => A[i] === c).length, Math.floor(el / BZ_MIN_MS)); // inson tezligidan tez javob — hisobga olinmaydi
    if (N) await addAct(S, w.pk, N, ok);
    return { ok: 1, n: N, right: ok, cs: s.cs };
  },
  async 'blitz.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (b.bank === 'sert') {
      // 26.11 (egasi 4-poll): «Milliy sertifikat» rejimida Blits — sertifikat banki (sert_savol, bir javobli), qoidasi fanlardagi bilan bir xil
      if (!rateOk('bz:' + w.pk, 6)) return { err: 'slow' };
      const f = await freeUse(S, w, 'b', b.sprint ? SPRINT_N : BLITZ_N); // 19.12: sprint ham haqiqiy savol soni bilan
      if (f.err) return f;
      const qs = (await sertQs(S, rng('bzs' + w.pk + now()), b.sprint ? { n: SPRINT_N } : {})).slice(
        0,
        f.n || SPRINT_N,
      );
      if (qs.length < 5) return { err: 'kam' };
      ev(S, w, 'practice.started', { mode: 'blits', subject: 'sert' });
      return { ok: 1, sec: b.sprint ? SPRINT_SEC : blitzSec(qs), qs, sid: await bzSave(S, w.pk, qs) };
    }
    const nj = notJh(w);
    if (nj) return nj;
    if (!rateOk('bz:' + w.pk, 6)) return { err: 'slow' };
    const f = await freeUse(S, w, 'b', b.sprint ? SPRINT_N : BLITZ_N); // 19.12: sprint ham haqiqiy savol soni bilan
    if (f.err) return f;
    const ts = await topicsOf(S, w.gr),
      pool = (await getQZ(S)).filter(q => !ts.length || ts.includes(q.t)),
      r = rng('bz' + w.pk + now());
    const qs = (await seenOrder(S, w.pk, pool, r)).slice(0, Math.min(b.sprint ? SPRINT_N : BLITZ_N, f.n || SPRINT_N));
    await seenAdd(
      S,
      w.pk,
      qs.map(q => q.id),
    ); // v32: ko'rilmaganlar avval
    ev(S, w, 'practice.started', { mode: 'blits', subject: 'jh' });
    const pq = qs.map(q => pub(q, r));
    return { ok: 1, sec: b.sprint ? SPRINT_SEC : blitzSec(qs), qs: pq, sid: await bzSave(S, w.pk, pq) };
  },
  async 'diag.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (b.bank === 'sert') {
      // sertifikat diagnostikasi: har qonundan bittadan (40 tagacha) — qaysi qonunlar zaif
      if (!rateOk('dg:' + w.pk, 6)) return { err: 'slow' };
      if (await S.get('dgs_' + w.pk)) {
        const f = await freeUse(S, w, 'd');
        if (f.err) return f;
      }
      const qs = await sertQs(S, rng('dgs' + w.pk + now()), { per: 1, n: 40 });
      if (qs.length < 5) return { err: 'kam' };
      if (!String(w.pk).startsWith('ko_'))
        await S.set(
          'dgsq_' + w.pk,
          qs.map(q => q.id),
        ); // yakun shu to'plam bilan bir marta
      ev(S, w, 'practice.started', { mode: 'd', subject: 'sert' });
      return { ok: 1, qs };
    }
    const nj = notJh(w);
    if (nj) return nj;
    if (!rateOk('dg:' + w.pk, 6)) return { err: 'slow' };
    if (await S.get('dg_' + w.pk)) {
      const f = await freeUse(S, w, 'd');
      if (f.err) return f;
    } // birinchi diagnostika — har doim bepul
    const pool = await getQZ(S),
      r = rng('dg' + w.pk + now()),
      by = {};
    for (const q of pool) if (isMission(q.t)) (by[q.t] = by[q.t] || []).push(q);
    const qs = Object.keys(by)
      .sort()
      .flatMap(t => shuf(by[t], r).slice(0, DIAG_PER));
    ev(S, w, 'practice.started', { mode: 'd', subject: 'jh' });
    return { ok: 1, qs: qs.map(q => pub(q, r)) };
  },
  async 'diag.finish'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (b.bank === 'sert') return sertDiag(S, w, b);
    const nj = notJh(w);
    if (nj) return nj;
    const by = new Map((await getQZ(S)).map(q => [q.id, q])),
      per = {};
    for (const x of (Array.isArray(b.res) ? b.res : []).slice(0, 80)) {
      const q = by.get(String(x.id || ''));
      if (!q || !isMission(q.t)) continue;
      const p = per[q.t] || (per[q.t] = [0, 0]);
      p[0]++;
      if (x.ok) p[1]++;
    }
    for (const [t, [n, ok]] of Object.entries(per)) await ltBump(S, w.pk, t, n, ok);
    const n = Object.values(per).reduce((s, x) => s + x[0], 0),
      ok = Object.values(per).reduce((s, x) => s + x[1], 0),
      pct = n ? Math.round((ok * 100) / n) : 0;
    const level = pct >= 85 ? 'A+' : pct >= 70 ? 'A' : pct >= 55 ? 'B' : pct >= 40 ? 'C' : 'D';
    const weak = Object.entries(per)
      .filter(([, x]) => x[1] < x[0])
      .sort((a, c) => a[1][1] / a[1][0] - c[1][1] / c[1][0])
      .slice(0, 3)
      .map(([t]) => ({ t, name: MNOM[t] || t }));
    const res = { ts: now(), n, ok, pct, level, weak };
    await S.set('dg_' + w.pk, res);
    ev(S, w, 'practice.completed', { mode: 'd', subject: 'jh', total: n, correct_count: ok, score_pct: pct });
    return { ok: 1, ...res, per };
  },
  async 'smart.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('sm:' + w.pk, 6)) return { err: 'slow' };
    // P5 (16.12): avval takrorlash navbati (1-3-7-14) — har fanda va kunlik bepul urinishni sarflamaydi; navbat bo'sh bo'lsa — zaif mavzular
    const nv = await (await import('./v33.mjs')).xkNavbat(S, w); // statik import aylanma
    if (nv.qs.length) return { ok: 1, qs: nv.qs.map(q => ({ ...q, why: 'x' })), weak: [], navbat: nv.due };
    const nj = notJh(w);
    if (nj) return nj;
    const f = await freeUse(S, w, 's');
    if (f.err) return f;
    const pool = await getQZ(S),
      by = new Map(pool.map(q => [q.id, q])),
      r = rng('sm' + w.pk + now()),
      wk = await weakTopics(S, w.pk, w.gr),
      ts = wk.weak.map(x => x.t);
    const u = await S.db.prepare('SELECT tg FROM tgu WHERE pk = ?').bind(w.pk).first();
    const mis = u?.tg
      ? shuf((await quizMistakes(S, u.tg, 30)).map(id => by.get(id)).filter(Boolean), r).slice(0, 3)
      : [];
    const ids = new Set(mis.map(q => q.id)),
      weak = (
        await seenOrder(
          S,
          w.pk,
          pool.filter(q => ts.includes(q.t) && !ids.has(q.id)),
          r,
        )
      ).slice(0, 5);
    weak.forEach(q => {
      ids.add(q.id);
    });
    const open = await topicsOf(S, w.gr),
      rest = (
        await seenOrder(
          S,
          w.pk,
          pool.filter(q => !ids.has(q.id) && (!open.length || open.includes(q.t))),
          r,
        )
      ).slice(0, SMART_N - mis.length - weak.length);
    await seenAdd(
      S,
      w.pk,
      weak.concat(rest).map(q => q.id),
    ); // v32: xatolar (mis) ataylab takrorlanadi
    const qs = shuf(
      mis
        .map(q => ({ ...pub(q, r), why: 'x' }))
        .concat(
          weak.map(q => ({ ...pub(q, r), why: 'w' })),
          rest.map(q => pub(q, r)),
        ),
      r,
    );
    ev(S, w, 'practice.started', { mode: 's', subject: 'jh' });
    return { ok: 1, qs, weak: wk.weak.map(x => ({ t: x.t, name: x.name, acc: x.acc })) };
  },
  // 13.10 (QARORLAR-QUIZ-NURPAY 22): «🧩 Moslashtirish» — atama ↔ ta'rif, mavzuning barcha to'plamlari (har biri 4 juft)
  async 'mos.get'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const nj = notJh(w);
    if (nj) return nj;
    const t = String(b.mid || ''),
      sets = Object.values(MQQ).filter(q => q.m === t);
    if (!sets.length) return { err: 'topic' };
    const f = await freeUse(S, w, 'm');
    if (f.err) return f;
    return { ok: 1, sets: sets.map(q => ({ id: q.id, l: q.l, o: q.o, c: q.c, iz: q.iz })) };
  },
  // 13.10 (QARORLAR-DARSLIK 22): mavzu ichida «Darslik testi» — DQ dan 10 ta, manba darslik bob/§/bet bilan (fmtSrc emas)
  async 'dars.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const nj = notJh(w);
    if (nj) return nj;
    const t = String(b.mid || ''),
      pool = DQ.filter(q => q.t === t);
    if (!pool.length) return { err: 'topic' };
    if (!rateOk('dt:' + w.pk, 6)) return { err: 'slow' };
    const f = await freeUse(S, w, 't');
    if (f.err) return f;
    const r = rng('dt' + w.pk + now()),
      qs = (await seenOrder(S, w.pk, pool, r)).slice(0, DARS_N);
    await seenAdd(
      S,
      w.pk,
      qs.map(q => q.id),
    );
    ev(S, w, 'practice.started', { mode: 'darslik', subject: 'jh' });
    return {
      ok: 1,
      n: pool.length,
      qs: qs.map(q => {
        const p = shuf([0, 1, 2, 3], r);
        return { id: q.id, t: q.t, q: q.q, o: p.map(i => q.o[i]), c: p.indexOf(0), e: q.e, s: '(Manba: ' + q.s + ')' };
      }),
    };
  },
};
