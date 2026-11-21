// Akademiya progressi, yakuniy test, sertifikat, so'rovlar (src/akprog.mjs) — node:sqlite bilan haqiqiy SQL:
// node --import ./test/_cfstub.mjs test/akprog.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { Store } from '../src/store.mjs';
import { PUBLIC_AKPROG as P, ADMIN_AKPROG as A, grade, pubName } from '../src/akprog.mjs';
import { badgeSync } from '../src/engage.mjs';
const D = new DatabaseSync(':memory:');
D.exec(
  'CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT); CREATE TABLE badge (pk TEXT, b TEXT, ts INT, PRIMARY KEY (pk, b))',
);
function prepare(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    async run() {
      return { meta: { changes: Number(st.run(...a).changes) } };
    },
    async first() {
      return st.get(...a) ?? null;
    },
    async all() {
      return { results: st.all(...a) };
    },
  };
  return o;
}
const db = {
  prepare,
  async batch(L) {
    const r = [];
    for (const s of L) r.push(await s.run());
    return r;
  },
};
const mk = () => new Store(db, { SAYT_ADMINS: '' });
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
let pass = 0;
const bad = [];
const ok = (c, m, x) => (c ? pass++ : bad.push(m + (x === undefined ? '' : ' ' + JSON.stringify(x))));

const tok = 'a'.repeat(32),
  tok2 = 'b'.repeat(32),
  exp = Date.now() + 1e7;
put('ws_' + tok, { tg: 9150, name: 'Aliyev Vali Karimovich', exp });
put('ws_' + tok2, { tg: 9151, name: 'Toshmatov Eshmat', exp });
const q = n => Array.from({ length: n }, (_, i) => ({ q: 'S' + i, o: ['to‘g‘ri', 'x', 'y'], e: '' }));
put('ak_c_k1', {
  kod: 'k1',
  nom: 'Kurs 1',
  modullar: [
    { tartib: 1, darslar: [{ id: 'd1' }] },
    { tartib: 2, darslar: [{ id: 'd2' }] },
  ],
  yakuniy_test: q(10),
});
put('ak_l_k1_d1', { id: 'd1', modul: 1, test: q(4) });
put('ak_l_k1_d2', { id: 'd2', modul: 2, test: q(4) });

ok(grade(q(4), [0, 0, 1, 0]).pct === 75 && grade(q(4), [0]) === null, 'grade');
ok(pubName('Aliyev Vali Karimovich') === 'Aliyev Vali', 'faqat ism-familiya');

// bepul dars (1-modul) — sotib olmasdan saqlanadi; yopiq dars — yo'q
let r = await P['web.ak.save'](mk(), { token: tok, kod: 'k1', dars: 'd1', ans: [0, 0, 0, 1] });
ok(r.ok && r.r[0] === 3, '1-modul darsi saqlandi', r);
r = await P['web.ak.save'](mk(), { token: tok, kod: 'k1', dars: 'd1', ans: [1, 1, 1, 1] });
ok(r.ok && r.r[0] === 3, 'eng yaxshi natija qoladi', r);
ok(
  (await P['web.ak.save'](mk(), { token: tok, kod: 'k1', dars: 'd2', ans: [0, 0, 0, 0] })).err === 'lock',
  'yopiq dars sotib olinmagan — lock',
);
ok(
  (await P['web.ak.save'](mk(), { token: tok, kod: 'k1', dars: 'd1', ans: [0] })).err === 'ans',
  'javoblar soni noto‘g‘ri',
);

// yakuniy: sotib olinmagan — lock; sotib olingan, darslar tugamagan — darslar
ok(
  (await P['web.ak.final'](mk(), { token: tok, kod: 'k1', ans: Array(10).fill(0) })).err === 'lock',
  'yakuniy — sotib olinmagan',
);
put('akp_9150_k1', { d: 'optimal', t: 1 });
r = await P['web.ak.final'](mk(), { token: tok, kod: 'k1', ans: Array(10).fill(0) });
ok(r.err === 'darslar' && r.left === 1, 'yakuniy — hamma dars o‘tilmagan', r);

// migratsiya: brauzer progressi; noma'lum dars va yakuniy («final») kiritilmaydi; server yozuvi bosilmaydi
r = await P['web.ak.prog'](mk(), {
  token: tok,
  mig: { k1: { d1: { ok: 0, n: 4 }, d2: { ok: 2, n: 4 }, final: { ok: 10, n: 10 }, yoq: { ok: 1, n: 1 } }, 'X!': {} },
});
ok(r.ok && r.mig === 2 && r.p.k1.d2[0] === 2 && r.p.k1.d1[0] === 3 && !r.p.k1.final, 'migratsiya', r);

r = await P['web.ak.final'](mk(), { token: tok, kod: 'k1', ans: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1] });
ok(r.ok && r.pct === 60 && !r.cert, '60% — sertifikat yo‘q', r);
r = await P['web.ak.final'](mk(), { token: tok, kod: 'k1', ans: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1] });
ok(r.ok && r.pct === 70 && r.cert?.id && r.cert.name === 'Aliyev Vali', '70% — sertifikat', r);
const id = r.cert.id;
r = await P['web.ak.final'](mk(), { token: tok, kod: 'k1', ans: Array(10).fill(0) });
ok(r.cert.id === id && r.best === 100, 'qayta topshirish — o‘sha sertifikat', r);
r = await P['ak.cert'](mk(), { id });
ok(
  r.ok &&
    r.name === 'Aliyev Vali' &&
    r.daraja === 'Optimal' &&
    r.pct === 70 &&
    r.kurs === 'Kurs 1' &&
    r.tg === undefined,
  'ochiq tekshiruv',
  r,
);
ok((await P['ak.cert'](mk(), { id: 'NOPE' })).err === 'none', 'noma’lum raqam');
r = await P['web.ak.prog'](mk(), { token: tok });
ok(r.f.k1.pct === 100 && r.c.k1.id === id, 'prog: yakuniy va sertifikat', r);

// so'rovlar: Optimal — tekshiruv bor, sessiya yo'q; Asosiy — yo'q
ok(
  (await P['web.ak.req'](mk(), { token: tok, kod: 'k1', tur: 'sessiya', matn: 'Sessiya kerak, iltimos' })).err ===
    'daraja',
  'optimal — sessiya yo‘q',
);
ok(
  (await P['web.ak.req'](mk(), { token: tok, kod: 'k1', tur: 'tekshiruv', matn: 'qisqa' })).err === 'matn',
  'matn juda qisqa',
);
r = await P['web.ak.req'](mk(), {
  token: tok,
  kod: 'k1',
  tur: 'tekshiruv',
  matn: 'Topshiriqni tekshiring:\nhttps://x',
});
ok(r.ok && r.r.st === 'new' && r.r.matn.includes('\n'), 'tekshiruv so‘rovi', r);
ok(
  (await P['web.ak.req'](mk(), { token: tok2, kod: 'k1', tur: 'tekshiruv', matn: 'Topshiriqni tekshiring' })).err ===
    'daraja',
  'sotib olmagan — yo‘q',
);
ok((await A['ak.reqs'](mk(), { _au: { t: 1 } })).err === 'role', 'ustoz — admin emas');
r = await A['ak.reqs'](mk(), { _au: { admin: 1 } });
ok(r.list.length === 1 && r.list[0].tg === 9150, 'admin ro‘yxati', r);
ok((await A['ak.req.done'](mk(), { _au: { admin: 1 }, tg: 9150, id: r.list[0].id })).ok, 'bajarildi');
ok((await A['ak.reqs'](mk(), { _au: { admin: 1 } })).list.length === 0, 'navbat bo‘sh');

// qaror 27: hisobdan kelib chiqadigan nishonlar yetishmasa beriladi, borlari qayta yozilmaydi
let m = await badgeSync(mk(), 'pkX', new Set(['first']), { n: 120 }, { best: 8 });
ok(m.join() === 'q100,day10,streak7', 'badgeSync: yetishmaganlar', m);
m = await badgeSync(mk(), 'pkX', new Set(['first', 'q100', 'day10', 'streak7']), { n: 120 }, { best: 8 });
ok(m.length === 0 && D.prepare('SELECT COUNT(*) n FROM badge').get().n === 3, 'badgeSync: takror yo‘q', m);

console.log(pass + ' ok, ' + bad.length + ' xato');
for (const m of bad) console.log('✗ ' + m);
process.exit(bad.length ? 1 : 0);
