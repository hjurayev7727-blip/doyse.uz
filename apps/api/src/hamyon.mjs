// Bitta hamyon — bitta Telegram akkaunt (12.11, 19-qaror). Sof mantiq, D1 importsiz: node test/hamyon.unit.mjs
// kv: w3t_<tg> — akkaunt hamyoni (w3_ maydonlari + pks{pk:1} — qo'shib bo'lingan fan profillari). Telegramsiz profil — eski w3_<pk>.
// Eski w3_<pk> o'chirilmaydi (iz bo'lib qoladi): profil birinchi kirganda bir marta qo'shiladi, keyin faqat w3t_ ga yoziladi.
import { now } from './util.mjs';

// 28.11 (egasi): coin 28.11 dan — har kun akkaunt bo'yicha ⌊to'g'ri/10⌋, kuniga ≤ 30; oldingi javoblar coin bermaydi.
// Hamyon formulasi: balOf (pastda, EARN); cok — shu qoida bo'yicha son (XP dagi ok emas).
export const COIN_RULE = { from: '2026-11-28', per: 10, day: 30 };
// 29.11 (egasi 12-poll, DOY-0037): bepul coin — mashq (≤ 30) + bonus (≤ day) = kuniga ≤ 100; umrbod topilgani s1 dan oshsa
// har mukofotning yarmi, yana s2 sof coindan keyin choragi. Hamyon: eb — bonusdan topilgani (xom), lb — eski qoidadagi b (topilgan deb
// sanaladi, faqat sekinlashuv uchun), b — topilmagan kirim (xarid, o'tkazma, qaytarish). coin = netOf(cok − o0 + lb + eb) − lb + b − s.
export const EARN = { day: 70, s1: 1000, s2: 1000 };
export const netOf = g =>
  g <= EARN.s1
    ? g
    : EARN.s1 + Math.min(g - EARN.s1, 2 * EARN.s2) / 2 + Math.max(0, g - EARN.s1 - 2 * EARN.s2) / 4;
const grossOf = (w, cok) => cok - (w.o0 || 0) + (w.lb ?? w.b ?? 0) + (w.eb || 0);
export const earnedOf = (w, cok) => Math.max(0, Math.floor(netOf(grossOf(w, cok))));
export const balOf = (w, cok) =>
  Math.max(0, Math.floor(netOf(grossOf(w, cok)) - (w.lb ?? w.b ?? 0) + (w.b || 0) - (w.s || 0)));
const J = p => `COALESCE(json_extract(v, '${p}'), 0)`;
const LB = `COALESCE(json_extract(v, '$.lb'), json_extract(v, '$.b'), 0)`;
// balOf ning SQL i (atomar yechish sharti uchun); cok — bazadan o'qilgan son
export const balSql = cok => {
  const g = `(${Number(cok) || 0} - ${J('$.o0')} + ${LB} + ${J('$.eb')})`,
    { s1, s2 } = EARN;
  return `(MIN(${g}, ${s1}) + MAX(MIN(${g} - ${s1}, ${2 * s2}), 0) / 2.0 + MAX(${g} - ${s1 + 2 * s2}, 0) / 4.0 - ${LB} + ${J('$.b')} - ${J('$.s')})`;
};
// topilmagan kirim (xarid, o'tkazma, qaytarish): lb muzlatiladi — keyin qo'shilgan b topilgan sanalmaydi
export const giveSets = n => [
  ['$.lb', LB],
  ['$.b', `${J('$.b')} + ${Number(n)}`],
];
// topilgan bonus: bugungi qoldiqqa sig'gani eb ga qo'shiladi, ortgani navbatga (q) o'tib keyingi kunlarda beriladi (29.11 egasi);
// gl — shu chaqiruvda berilgani. n = 0 — faqat navbatni bo'shatish. day — dayTK() satri
export const earnSets = (n, day) => {
  const used = `(CASE WHEN json_extract(v, '$.gd') = '${day}' THEN ${J('$.gn')} ELSE 0 END)`,
    want = `(${J('$.q')} + ${Number(n)})`,
    g = `MAX(0, MIN(${want}, ${EARN.day} - ${used}))`;
  return [
    ['$.lb', LB],
    ['$.eb', `${J('$.eb')} + ${g}`],
    ['$.gn', `${used} + ${g}`],
    ['$.gd', `'${day}'`],
    ['$.gl', g],
    ['$.q', `${want} - ${g}`],
  ];
};

// pks — profillar to'plami SQL i (masalan «(SELECT value FROM json_each(?))»), alias — act jadvali nomi
export const cokOf = (pks, a = 'act') =>
  `(SELECT COALESCE(SUM(c), 0) FROM (SELECT MIN(SUM(${a}.ok) / ${COIN_RULE.per}, ${COIN_RULE.day}) c FROM act ${a === 'act' ? '' : a} WHERE ${a}.pk IN ${pks} AND ${a}.day >= '${COIN_RULE.from}' GROUP BY ${a}.day))`;
export const COK_JSON_SQL = cokOf('(SELECT value FROM json_each(?))');

const TG = new WeakMap(); // so'rov ichida pk → tg (har Store uchun alohida)
export async function tgOf(S, pk) {
  if (!TG.has(S)) TG.set(S, new Map());
  const m = TG.get(S);
  const t = /^tg:(\d+)$/.exec(String(pk)); // 26.11: Doyse profilisiz A+ talabasi (apbridge) — hamyon to'g'ridan-to'g'ri akkauntga
  if (t) return Number(t[1]);
  if (!m.has(pk))
    m.set(pk, (await S.db.prepare('SELECT tg FROM mem WHERE pk = ? AND tg IS NOT NULL').bind(pk).first())?.tg ?? null);
  return m.get(pk);
}
export const wkOf = async (S, pk) => {
  const tg = await tgOf(S, pk);
  return tg ? 'w3t_' + tg : 'w3_' + pk;
};
export async function pksOf(S, pk) {
  const tg = await tgOf(S, pk);
  return tg
    ? (await S.db.prepare('SELECT pk FROM mem WHERE tg = ? ORDER BY pk').bind(tg).all()).results.map(r => r.pk)
    : [pk];
}

const SUM = ['b', 'eb', 'q', 's', 'xs', 'fz', 'h5', 'hn'],
  OWN = ['o0', 'lb', 'own', 'pks', 'ts', ...SUM];
// Profil hamyonini (w, shu profilning to'g'ri javoblari ok) akkaunt hamyoniga qo'shadi: profilning coinsi (okAll − o0 + b − s) aynan o'tadi
export function fold(W, w, ok) {
  w = w || { o0: ok }; // hamyonsiz profil: o'tgan javoblari coinga aylanmaydi (eski walletEnsure dagi o0 = okTotal kabi)
  const c = Math.max(0, ok - (w.o0 || 0) + (w.b || 0) + (w.eb || 0) - (w.s || 0)),
    lb = (W.lb ?? W.b ?? 0) + (w.lb ?? w.b ?? 0); // b yig'ilishidan oldin
  for (const f of SUM) W[f] = (W[f] || 0) + (w[f] || 0);
  W.o0 = (W.o0 || 0) + ok - c + (w.b || 0) + (w.eb || 0) - (w.s || 0);
  W.lb = lb;
  W.own = { ...w.own, ...W.own };
  // bir martalik belgilar (m7, ct_…), oxirgi xarid (pt), unvon (rk) — kattasi; taqilgan ramka/mavzu, sertifikat id — birinchisi
  for (const [k, v] of Object.entries(w))
    if (!OWN.includes(k))
      W[k] =
        W[k] === undefined || W[k] === ''
          ? v
          : typeof v === 'number' && typeof W[k] === 'number'
            ? Math.max(W[k], v)
            : W[k];
  return W;
}

// Hamyonni olish (yo'q bo'lsa — yaratish, akkauntning qo'shilmagan profillarini qo'shish). Poyga: yaratish — INSERT OR IGNORE,
// qo'shish — «v o'qilganidek bo'lsa yoz» (UPDATE … AND v = eski); yutqazgan so'rov qaytadan o'qiydi. Profillar va javoblari — bitta SELECT (bir lahza).
export async function walletEnsure(S, pk, okTotal, welcome) {
  const tg = await tgOf(S, pk);
  if (!tg) {
    const k = 'w3_' + pk,
      w = await S.get(k);
    if (w) return w;
    await S.db
      .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
      .bind(k, JSON.stringify({ o0: okTotal, b: welcome, s: 0, xs: 0, fz: 0, h5: 0, hn: 0, own: {}, ts: now() }))
      .run();
    S.cache.delete(k);
    return S.get(k);
  }
  const k = 'w3t_' + tg,
    W0 = await S.get(k);
  if (W0?.pks?.[pk]) return W0;
  for (let i = 0; i < 5; i++) {
    const raw = (await S.db.prepare('SELECT v FROM kv WHERE k = ?').bind(k).first())?.v ?? null,
      W = raw ? JSON.parse(raw) : null;
    const { results: rows } = await S.db
      .prepare(`SELECT m.pk, ${cokOf('(m.pk)', 'a')} ok FROM mem m WHERE m.tg = ?`)
      .bind(tg)
      .all();
    const miss = rows.filter(r => !W?.pks?.[r.pk]);
    S.cache.delete(k);
    if (W && !miss.length) return W;
    const olds = await Promise.all(miss.map(r => S.get('w3_' + r.pk)));
    const N = W || {
      o0: 0,
      b: olds.some(Boolean) ? 0 : welcome,
      s: 0,
      xs: 0,
      fz: 0,
      h5: 0,
      hn: 0,
      own: {},
      pks: {},
      ts: now(),
    };
    miss.forEach((r, j) => {
      fold(N, olds[j], r.ok);
      N.pks[r.pk] = 1;
    });
    const st = W
      ? S.db.prepare('UPDATE kv SET v = ? WHERE k = ? AND v = ?').bind(JSON.stringify(N), k, raw)
      : S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, JSON.stringify(N));
    if ((await st.run()).meta.changes > 0) return N;
  }
  return (await S.get(k)) || { o0: okTotal, b: 0, s: 0, own: {} }; // 5 marta yutqazdi — keyingi so'rov qo'shadi; bu safar faqat ko'rsatish
}
// Admin «akkaunt ko'chirish» (a31 acct.move, mem.tg yangilangandan keyin): eski akkaunt hamyoni yangisiga — profillar (pks) bilan, coinsi aynan
export async function walletMove(S, from, to) {
  const raw = async k => (await S.db.prepare('SELECT v FROM kv WHERE k = ?').bind(k).first())?.v ?? null;
  const rf = await raw('w3t_' + from);
  if (!rf) return;
  const F = JSON.parse(rf),
    okF = (
      await S.db
        .prepare(`SELECT ${COK_JSON_SQL} ok`)
        .bind(JSON.stringify(Object.keys(F.pks || {})))
        .first()
    ).ok;
  for (let i = 0; i < 5; i++) {
    const rt = await raw('w3t_' + to),
      N = rt ? fold(JSON.parse(rt), F, okF) : F;
    if (rt) N.pks = { ...N.pks, ...F.pks };
    const st = rt
      ? S.db.prepare('UPDATE kv SET v = ? WHERE k = ? AND v = ?').bind(JSON.stringify(N), 'w3t_' + to, rt)
      : S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind('w3t_' + to, JSON.stringify(N));
    if ((await st.run()).meta.changes > 0) break;
  }
  await S.db
    .prepare('DELETE FROM kv WHERE k = ? AND v = ?')
    .bind('w3t_' + from, rf)
    .run();
  S.cache.delete('w3t_' + from);
  S.cache.delete('w3t_' + to);
}
