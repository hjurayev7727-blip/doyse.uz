// doyse.uz — Akademiya katalogi «jonli» (13.11 12-poll, Ustoz.ai uslubi): kutish ro'yxati, baho va sharh, kurs TOP 10.
// kv (har yozuv alohida kalit):
//   akwk_<kod>_<tg>   ts                      — «Ochilganda xabar ber» (kurs bo'yicha sanash uchun)
//   akwu_<tg>_<kod>   ts                      — xuddi shu, foydalanuvchi bo'yicha (saytda «Kutyapsiz»)
//   akws_<kod>        {n, ts}                 — kurs ochilgani haqida xabar yuborildi (bir marta)
//   akrv_<kod>_<tg>   {b, t, name, ts}        — baho 1–5 va izoh (faqat yakuniy testni topshirgan)
//   akt_<kod>_<tg>    {pct, ts, name}         — yakuniy testning eng yaxshi natijasi (TOP 10)
import { who } from './sayt.mjs';
import { pubName } from './akprog.mjs';
import { enqueue } from './outbox.mjs';
import { now, rateOk } from './util.mjs';

const ID = /^[a-z0-9-]{1,40}$/;
export const AK_RV_MIN = 3; // bundan kam baho bo'lsa — yashirin
const parse = v => {
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
};
async function scan(S, p) {
  const { results } = await S.db
    .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ?')
    .bind(p, p + '￿')
    .all();
  return (results || []).map(r => [r.k.slice(p.length), parse(r.v)]).filter(x => x[1] != null);
}
const del = (S, k) => S.db.prepare('DELETE FROM kv WHERE k = ?').bind(k);
const put = (S, k, v) => S.db.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').bind(k, JSON.stringify(v));
const kodOf = (k, i = 0) => k.split('_')[i]; // akwk_/akrv_/akt_ qoldig'i: «<kod>_<tg>»
const clean = (v, n) =>
  Array.from(String(v ?? ''), ch => (ch < ' ' && ch !== '\n' ? ' ' : ch))
    .join('')
    .trim()
    .slice(0, n);

export async function akWaitList(S, tg) {
  return (await scan(S, 'akwu_' + tg + '_')).map(x => x[0]);
}

// yakuniy test natijasi (akprog web.ak.final dan): faqat eng yaxshisi saqlanadi
export async function akTopSave(S, s, kod, pct) {
  const k = 'akt_' + kod + '_' + s.tg,
    old = await S.get(k);
  if (!old || pct > old.pct) await S.set(k, { pct, ts: now(), name: pubName(s.name) || 'DOYSE talabasi' });
}

// ochiq katalog statistikasi (GET action=akst, edge keshi 5 daqiqa): kutayotganlar, baho, sharhlar, TOP 10
export async function akStats(S) {
  const [w, rv, t] = await Promise.all(['akwk_', 'akrv_', 'akt_'].map(p => scan(S, p)));
  const W = {},
    R = {},
    T = {};
  for (const [k] of w) {
    const kod = kodOf(k);
    W[kod] = (W[kod] || 0) + 1;
  }
  for (const [k, v] of rv) {
    const kod = kodOf(k);
    R[kod] = R[kod] || [];
    R[kod].push(v);
  }
  for (const [k, v] of t) {
    const kod = kodOf(k);
    T[kod] = T[kod] || [];
    T[kod].push(v);
  }
  const r = {};
  for (const [kod, L] of Object.entries(R)) {
    if (L.length < AK_RV_MIN) continue;
    const avg = Math.round((L.reduce((a, x) => a + x.b, 0) / L.length) * 10) / 10;
    r[kod] = {
      avg,
      n: L.length,
      last: L.filter(x => x.t)
        .sort((a, z) => z.ts - a.ts)
        .slice(0, 5)
        .map(x => ({ b: x.b, t: x.t, name: x.name, ts: x.ts })),
    };
  }
  const top = Object.fromEntries(
    Object.entries(T).map(([kod, L]) => [kod, L.sort((a, z) => z.pct - a.pct || a.ts - z.ts).slice(0, 10)]),
  );
  return { ok: 1, w: W, r, top };
}

export const PUBLIC_AKEXTRA = {
  // «Ochilganda xabar ber» — yoqish/o'chirish; javobda foydalanuvchining ro'yxati
  async 'web.ak.wait'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    if (!rateOk('akw:' + s.tg, 20)) return { err: 'slow' };
    const L = (await S.get('ak_list')) || [];
    if (b.all) {
      // 20.11: hamma «tayyorlanmoqda» kurslarga bitta tugma bilan (egasi polli)
      const ops = L.filter(x => !x.tayyor && ID.test(String(x.kod))).flatMap(x => {
        const ku = 'akwu_' + s.tg + '_' + x.kod,
          kk = 'akwk_' + x.kod + '_' + s.tg;
        return b.on ? [put(S, ku, now()), put(S, kk, now())] : [del(S, ku), del(S, kk)];
      });
      if (ops.length) await S.db.batch(ops);
      return { ok: 1, wl: await akWaitList(S, s.tg) };
    }
    const kod = String(b.kod || '');
    if (!ID.test(kod)) return { err: 'id' };
    const c = L.find(x => x.kod === kod);
    if (!c) return { err: 'nf' };
    if (c.tayyor) return { err: 'ochiq' };
    const ku = 'akwu_' + s.tg + '_' + kod,
      kk = 'akwk_' + kod + '_' + s.tg;
    if (b.on) await S.db.batch([put(S, ku, now()), put(S, kk, now())]);
    else await S.db.batch([del(S, ku), del(S, kk)]);
    return { ok: 1, wl: await akWaitList(S, s.tg) };
  },
  // baho: faqat yakuniy testni topshirgan (akf_ yozuvi bor); qayta yuborilsa — yangilanadi
  async 'web.ak.rate'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const kod = String(b.kod || ''),
      ball = Number(b.b);
    if (!ID.test(kod) || !Number.isInteger(ball) || ball < 1 || ball > 5) return { err: 'args' };
    if (!(await S.get('akf_' + s.tg + '_' + kod))) return { err: 'final' };
    if (!rateOk('akrv:' + s.tg, 5)) return { err: 'slow' };
    const o = { b: ball, t: clean(b.t, 500), name: pubName(s.name) || 'DOYSE talabasi', ts: now() };
    await S.set('akrv_' + kod + '_' + s.tg, o);
    return { ok: 1, r: o };
  },
};

// soatlik cron: tayyor bo'lgan kursni kutganlarga bot xabari (kursga bir marta); yuborilgach ro'yxat tozalanadi
export async function akWaitJob(S) {
  const L = ((await S.get('ak_list')) || []).filter(c => c.tayyor);
  for (const c of L) {
    if (await S.get('akws_' + c.kod)) continue;
    const W = await scan(S, 'akwk_' + c.kod + '_');
    if (!W.length) continue;
    const url = (S.env?.APP_URL || 'https://doyse.uz') + '/#/akademiya/' + c.kod;
    if (S.env?.OUTBOX)
      enqueue(
        S,
        W.map(([tg]) => ({
          m: 'sendMessage',
          p: {
            chat_id: Number(tg),
            text: '🎓 Siz kutgan kurs ochildi: «' + c.nom + '».\n1-modul bepul — hoziroq boshlang: ' + url,
            disable_web_page_preview: true,
          },
        })),
      );
    await S.set('akws_' + c.kod, { n: W.length, ts: now() });
    await S.db.batch(W.flatMap(([tg]) => [del(S, 'akwk_' + c.kod + '_' + tg), del(S, 'akwu_' + tg + '_' + c.kod)]));
  }
}
