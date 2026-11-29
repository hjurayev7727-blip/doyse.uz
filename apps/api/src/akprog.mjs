// doyse.uz — Akademiya: server progressi, yakuniy test, kurs sertifikati, Optimal/Ekspert so'rovlari navbati (12.11, qaror 26).
// Dars testi javoblari o[0] = to'g'ri; mijoz asl variant indeksini yuboradi, ball serverda hisoblanadi.
// kv (har yozuv alohida kalit — bir vaqtdagi ikki saqlash bir-birini o'chirmasin):
//   akg_<tg>_<kod>_<dars>  [ok, n]                       — dars testining eng yaxshi natijasi (dars «o'tilgan»)
//   akf_<tg>_<kod>         {ok, n, pct, ts}              — yakuniy testning eng yaxshi natijasi
//   akcu_<tg>_<kod>        {id, kod, kurs, d, name, pct, ts} — shu kurs sertifikati (bitta kursga bitta, INSERT OR IGNORE)
//   akc_<id>               xuddi shu yozuv + tg           — ochiq tekshiruv (ak.cert, #/sertifikat/<id>)
//   akr_<tg>_<id>          {id, tg, name, kod, kurs, d, tur, matn, ts, st, dt} — ustoz tekshiruvi / shaxsiy sessiya so'rovi
import { who } from './sayt.mjs';
import { FREE_KURS, AK_DARAJA, akAccess } from './akkurs.mjs';
import { akademiya } from './akademiya.mjs';
import { adminRows } from './auth.mjs';
import { enqueue } from './outbox.mjs';
import { now, rnd, rateOk } from './util.mjs';
import { akTopSave } from './akextra.mjs';

export const AK_PASS = 70; // foiz: shundan yuqori — sertifikat
const ID = /^[a-z0-9-]{1,40}$/;
const RANK = ['asosiy', 'optimal', 'ekspert'];
export const AK_TUR = {
  tekshiruv: { n: 'Ustoz tekshiruvi', d: 'optimal' },
  sessiya: { n: 'Shaxsiy sessiya', d: 'ekspert' },
};
const parse = v => {
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
};
async function scan(S, p) {
  // prefiks bo'yicha kv qatorlari: [[qolgan qism, qiymat]]
  const { results } = await S.db
    .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ?')
    .bind(p, p + '￿')
    .all();
  return (results || []).map(r => [r.k.slice(p.length), parse(r.v)]).filter(x => x[1] != null);
}
const insIgnore = (S, k, v) => S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, JSON.stringify(v));
const lessonIds = c => (c?.modullar || []).flatMap(m => m.darslar || []).map(d => d.id);
const finalQs = t => (Array.isArray(t) ? t : t?.savollar || []);
// ommaga faqat ism va familiya (otasining ismi va boshqa so'zlar ko'rsatilmaydi)
export const pubName = s =>
  String(s || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(' ')
    .slice(0, 60);
// javoblar massivi: har savolga asl variant indeksi; to'g'risi — 0
export function grade(Q, ans) {
  if (!Array.isArray(Q) || !Q.length || !Array.isArray(ans) || ans.length !== Q.length) return null;
  const ok = ans.filter(a => a === 0).length;
  return { ok, n: Q.length, pct: Math.round((ok * 100) / Q.length) };
}
const own = akAccess;
async function progOf(S, tg, kod) {
  const r = await scan(S, 'akg_' + tg + '_' + kod + '_');
  return Object.fromEntries(r);
}
function tgSend(S, chat, text) {
  if (S.env?.OUTBOX && chat)
    enqueue(S, [{ m: 'sendMessage', p: { chat_id: chat, text, disable_web_page_preview: true } }]);
}

// brauzerdagi eski progress (localStorage ak_p: {kod: {dars: {ok, n}}}) — har qurilmadan bir marta; server yozuvini bosib o'tmaydi
async function migrate(S, tg, P) {
  if (!P || typeof P !== 'object') return 0;
  const st = [];
  for (const [kod, L] of Object.entries(P).slice(0, 30)) {
    if (!ID.test(kod) || !L || typeof L !== 'object') continue;
    const ids = new Set(lessonIds(await S.get('ak_c_' + kod)));
    for (const [id, r] of Object.entries(L)) {
      const ok = Number(r?.ok),
        n = Number(r?.n);
      if (ids.has(id) && Number.isInteger(ok) && Number.isInteger(n) && n > 0 && n <= 100 && ok >= 0 && ok <= n)
        st.push(insIgnore(S, 'akg_' + tg + '_' + kod + '_' + id, [ok, n]));
    }
  }
  if (st.length) await S.db.batch(st);
  return st.length;
}

async function issueCert(S, s, kod, c, d, res) {
  const id = rnd(10),
    o = { id, kod, kurs: c.nom || kod, d, name: pubName(s.name) || 'Doyse talabasi', pct: res.pct, ts: now() };
  const r = await insIgnore(S, 'akcu_' + s.tg + '_' + kod, o).run();
  if (!r.meta?.changes) return S.get('akcu_' + s.tg + '_' + kod); // allaqachon berilgan — o'sha sertifikat
  await S.set('akc_' + id, { ...o, tg: s.tg });
  tgSend(
    S,
    s.tg,
    '🎓 Tabriklaymiz! «' +
      o.kurs +
      '» kursi yakuniy testi: ' +
      res.pct +
      '%. Sertifikatingiz: doyse.uz/#/sertifikat/' +
      id,
  );
  return o;
}

export const PUBLIC_AKPROG = {
  // hamma kurslar bo'yicha progress, yakuniy natijalar, sertifikatlar va so'rovlar; mig — shu brauzerdagi eski progress (bir marta)
  async 'web.ak.prog'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const m = b.mig ? await migrate(S, s.tg, b.mig) : 0;
    const [g, f, c, r] = await Promise.all(['akg_', 'akf_', 'akcu_', 'akr_'].map(p => scan(S, p + s.tg + '_')));
    const p = {};
    for (const [k, v] of g) {
      const i = k.indexOf('_'),
        kod = k.slice(0, i);
      p[kod] = p[kod] || {};
      p[kod][k.slice(i + 1)] = v;
    }
    return {
      ok: 1,
      mig: m,
      p,
      f: Object.fromEntries(f),
      c: Object.fromEntries(c),
      r: r
        .map(x => x[1])
        .sort((a, z) => z.ts - a.ts)
        .slice(0, 20),
    };
  },
  async 'web.ak.save'(S, b) {
    // dars testi yakunlandi
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const kod = String(b.kod || ''),
      dars = String(b.dars || '');
    if (!ID.test(kod) || !ID.test(dars)) return { err: 'id' };
    if (!rateOk('aks:' + s.tg, 30)) return { err: 'slow' };
    let v = await akademiya(S, kod, dars); // bepul dars (1-modul, bepul kurs)
    if (v.err === 'lock' && (await own(S, s.tg, kod))) v = await akademiya(S, kod, dars, true);
    if (!v.ok) return { err: v.err };
    const res = grade(v.dars.test, b.ans);
    if (!res) return { err: 'ans' };
    const k = 'akg_' + s.tg + '_' + kod + '_' + dars,
      old = await S.get(k);
    const best = old && old[0] >= res.ok ? old : [res.ok, res.n];
    if (best !== old) await S.set(k, best);
    return { ok: 1, r: best, last: [res.ok, res.n] };
  },
  // yakuniy test: kurs ochiq (sotib olingan yoki bepul) + hamma dars o'tilgan; 70%+ — sertifikat
  async 'web.ak.final'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const kod = String(b.kod || '');
    if (!ID.test(kod)) return { err: 'id' };
    if (!rateOk('akf:' + s.tg, 6)) return { err: 'slow' };
    const o = await own(S, s.tg, kod);
    if (!o && !FREE_KURS.has(kod)) return { err: 'lock' };
    const c = await S.get('ak_c_' + kod),
      Q = finalQs(c?.yakuniy_test);
    if (!Q.length) return { err: 'nf' };
    const ids = lessonIds(c),
      P = await progOf(S, s.tg, kod),
      left = ids.filter(id => !P[id]).length;
    if (left) return { err: 'darslar', left, n: ids.length };
    const res = grade(Q, b.ans);
    if (!res) return { err: 'ans' };
    const fk = 'akf_' + s.tg + '_' + kod,
      old = await S.get(fk);
    if (!old || res.pct > old.pct) await S.set(fk, { ...res, ts: now() });
    await akTopSave(S, s, kod, res.pct);
    const cert =
      res.pct >= AK_PASS
        ? await issueCert(S, s, kod, c, o?.d || 'bepul', res)
        : await S.get('akcu_' + s.tg + '_' + kod);
    return { ok: 1, ...res, pass: AK_PASS, best: Math.max(res.pct, old?.pct || 0), cert: cert || null };
  },
  async 'ak.cert'(S, b) {
    // ochiq: sertifikatni raqami bo'yicha tekshirish
    const id = String(b.id || '')
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 16),
      c = id && (await S.get('akc_' + id));
    if (!c) return { err: 'none' };
    return {
      ok: 1,
      id,
      name: c.name,
      kurs: c.kurs,
      kod: c.kod,
      daraja: AK_DARAJA[c.d]?.n || 'Bepul kurs',
      pct: c.pct,
      ts: c.ts,
    };
  },
  // Optimal — ustoz tekshiruvi, Ekspert — u ham, shaxsiy sessiya ham
  async 'web.ak.req'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const kod = String(b.kod || ''),
      T = AK_TUR[b.tur],
      matn = Array.from(String(b.matn || ''), ch => (ch < ' ' && ch !== '\n' ? ' ' : ch))
        .join('')
        .trim()
        .slice(0, 1500);
    if (!ID.test(kod) || !T) return { err: 'args' };
    if (matn.length < 10) return { err: 'matn' };
    const o = await own(S, s.tg, kod);
    if (!o || RANK.indexOf(o.d) < RANK.indexOf(T.d)) return { err: 'daraja' };
    const mine = (await scan(S, 'akr_' + s.tg + '_')).filter(x => x[1].st === 'new');
    if (mine.length >= 3) return { err: 'navbat' };
    if (!rateOk('akr:' + s.tg, 3)) return { err: 'slow' };
    const c = await S.get('ak_c_' + kod),
      id = rnd(8);
    const r = {
      id,
      tg: s.tg,
      name: pubName(s.name) || 'Talaba',
      kod,
      kurs: c?.nom || kod,
      d: o.d,
      tur: b.tur,
      matn,
      ts: now(),
      st: 'new',
    };
    await S.set('akr_' + s.tg + '_' + id, r);
    const txt =
      '📝 Akademiya so‘rovi — ' +
      T.n +
      '\n' +
      r.name +
      ' · «' +
      r.kurs +
      '» (' +
      AK_DARAJA[o.d].n +
      ')\n\n' +
      matn +
      '\n\nJavob: Telegram ' +
      s.tg +
      ' · doyse.uz/#/admin (Yana → Kurs so‘rovlari)';
    for (const a of await adminRows(S)) tgSend(S, a.tg, txt);
    return { ok: 1, r };
  },
};

export const ADMIN_AKPROG = {
  async 'ak.reqs'(S, b) {
    if (!b._au?.admin) return { err: 'role' };
    const L = (await scan(S, 'akr_')).map(x => x[1]).filter(r => b.all || r.st === 'new');
    return { ok: 1, list: L.sort((a, z) => z.ts - a.ts).slice(0, 200) };
  },
  async 'ak.req.done'(S, b) {
    if (!b._au?.admin) return { err: 'role' };
    const k = 'akr_' + Number(b.tg) + '_' + String(b.id || '').replace(/[^A-Z0-9]/g, ''),
      r = await S.get(k);
    if (!r) return { err: 'none' };
    if (r.st === 'done') return { ok: 1, dup: 1 };
    await S.set(k, { ...r, st: 'done', dt: now() });
    tgSend(S, r.tg, '✅ Akademiya: «' + r.kurs + '» bo‘yicha so‘rovingiz (' + AK_TUR[r.tur]?.n + ') ko‘rib chiqildi.');
    return { ok: 1 };
  },
};
