// Huquq sertifikati (src/sert.mjs): migratsiya, import tekshiruvi, o'yin to'plami, test boshlash/yakunlash, ochiq javob.
// node --import ./test/_cfstub.mjs test/sert.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { PUBLIC_SAYT3 } from '../src/sayt3.mjs';
import { signInitData } from '../src/tg.mjs';
import { PUBLIC_SERT as P, ADMIN_SERT as A, mos, norm, savolXato } from '../src/sert.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
D.exec(readFileSync(new URL('../migrate_sert.sql', import.meta.url), 'utf8'));
D.exec(readFileSync(new URL('../migrate_sert.sql', import.meta.url), 'utf8')); // ikkinchi marta ham xatosiz
function stmt(q) {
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
      return { results: st.all(...a), meta: {} };
    },
  };
  return o;
}
const db = {
  prepare: stmt,
  batch: async list => {
    const r = [];
    for (const s of list) r.push(await s.run());
    return r;
  },
};
const S = () => new Store(db, { AI_ON: '0' });
let n = 0;
const ok = (c, m) => {
  assert.ok(c, m);
  n++;
};

// 40 qonun, bo'limlar va mavzu kodlari
const Q = D.prepare('SELECT * FROM sert_qonun ORDER BY n').all();
ok(Q.length === 40, '40 qonun');
ok(
  Q.every((q, i) => q.n === i + 1),
  'raqamlar 1..40',
);
ok(
  Q.every(q => q.mavzu.split(',').every(m => /^[1-4]\.[1-6]$/.test(m))),
  'mavzu kodlari',
);

// normallashtirish va aniq moslik
ok(norm(' «Toshkent» shahri. ') === 'toshkent shahri', 'norm');
ok(mos('toshkent', ['Toshkent']), 'katta-kichik harf');
ok(mos('O‘zbek', ["O'zbek"]), 'tutuq belgisi');
ok(mos('7 yil', ['7']), 'son');
ok(!mos('7 yoki 5 yil', ['7']), 'ikki son — aniq emas');
ok(!mos('', ['Senat']), 'bo‘sh');
ok(!mos('Senator', ['Senat']), 'boshqa so‘z');

// import tekshiruvi
const QS = new Set(Q.map(q => q.id));
ok(
  savolXato({ qonun: 'yoq', tur: 'y1', q: 'x'.repeat(20), mavzu: '2.1', o: ['a', 'b'], c: 0 }, QS) === 'qonun',
  'qonun',
);
ok(savolXato({ qonun: 'konst', tur: 'y1', q: 'x'.repeat(20), mavzu: '2.1', o: ['a', 'b'], c: 2 }, QS) === 'c', 'c');
ok(
  savolXato({ qonun: 'konst', tur: 'y1', q: 'x'.repeat(20), mavzu: '2.1', o: ['a', 'A'], c: 0 }, QS) === 'o-takror',
  'takror variant',
);
ok(savolXato({ qonun: 'konst', tur: 'o', q: 'x'.repeat(20), mavzu: '2.1', javob: [] }, QS) === 'javob', 'javob');
ok(savolXato({ qonun: 'konst', tur: 'o', q: 'x'.repeat(20), mavzu: '2.1', javob: ['Senat'] }, QS) === null, 'to‘g‘ri');

const N = JSON.parse(readFileSync(new URL('./sert_namuna.json', import.meta.url), 'utf8'));
const im = await A['sert.import'](S(), { ...N, savollar: [...N.savollar, { qonun: 'yoq', tur: 'y1' }] });
ok(im.savol === N.savollar.length && im.xato.length === 1, 'import: ' + JSON.stringify(im));
ok(im.juft === 4 && im.tasnif === 1 && im.soz === 3, 'o‘yin ma’lumotlari');
const im2 = await A['sert.import'](S(), N); // qayta yuklash — dublikat yo'q
ok(im2.savol === N.savollar.length, 'qayta import');
ok(D.prepare('SELECT COUNT(*) k FROM sert_savol').get().k === N.savollar.length, 'dublikat yo‘q');

// home
const h = await P['sert.home'](S(), {});
ok(h.ok && h.qonunlar.length === 40 && h.kirgan === 0, 'home');
ok(
  h.qonunlar[0].soni.y1 === 8 && h.qonunlar[0].soni.y2 === 1 && h.qonunlar[0].soni.o === 2,
  'soni: ' + JSON.stringify(h.qonunlar[0].soni),
);

// o'yin to'plami: to'g'ri javob aralashtirilgan tartibda ham to'g'ri ko'rsatilgan
const st = await P['sert.set'](S(), { qonun: 'konst', _ip: '1.1.1.1' });
ok(st.ok && st.q.length === 9 && st.p.length === 4 && st.t.length === 1 && st.w.length === 3, 'set');
const asl = Object.fromEntries(N.savollar.filter(x => x.o).map(x => [x.q, x.o[x.c]]));
ok(
  st.q.every(x => x.o[x.c] === asl[x.q]),
  'set: to‘g‘ri javob indeksi',
);
ok((await P['sert.set'](S(), { qonun: 'yoq' })).err === 'qonun', 'set: noma’lum qonun');

// mavzu testi: javobsiz qaytadi, serverda tekshiriladi
const t = await P['sert.test'](S(), { qonun: 'konst', _ip: '1.1.1.2' });
ok(t.ok && t.savollar.length === 11 && t.vaqt === 11 * 60, 'test: ' + JSON.stringify(t).slice(0, 200));
ok(
  t.savollar.every(x => !('c' in x) && !('javob' in x)),
  'javoblar yuborilmaydi',
);
const javoblar = t.savollar.map(x => {
  if (x.tur === 'o') return /poytaxti/.test(x.q) ? 'toshkent' : 'Senat';
  return x.o.indexOf(asl[x.q]);
});
const f = await P['sert.finish'](S(), { id: t.id, javoblar });
ok(f.ok && f.togri === 11 && f.jami === 11, 'hammasi to‘g‘ri: ' + JSON.stringify(f).slice(0, 300));
ok(f.tur.o.togri === 2, 'ochiq javoblar');
const f2 = await P['sert.finish'](S(), { id: t.id, javoblar: [] });
ok(f2.takror && f2.togri === 11, 'ikkinchi yuborish natijani o‘zgartirmaydi');

const t2 = await P['sert.test'](S(), { qonun: 'konst' });
const f3 = await P['sert.finish'](S(), {
  id: t2.id,
  javoblar: t2.savollar.map(x => (x.tur === 'o' ? 'bilmayman' : 99)),
});
ok(f3.togri === 0 && f3.res.every(r => r.javob), 'xato javoblar va to‘g‘ri javob ko‘rsatiladi');

// P49–P51 (12.12): mashq rejimi — taymersiz, faqat variantli savollar, darhol tekshirish, davom ettirish, qisman yakun
{
  const m = await P['sert.test'](S(), { qonun: 'konst', mashq: 1 });
  ok(m.ok && m.vaqt === 0 && m.savollar.every(x => x.o), 'mashq: taymersiz, ochiq savolsiz');
  const c0 = await P['sert.check'](S(), {
    id: m.id,
    i: 0,
    a: 'sert.check',
    j: m.savollar[0].o.indexOf(asl[m.savollar[0].q]),
  });
  ok(
    c0.ok === 1 && c0.c === m.savollar[0].o.indexOf(asl[m.savollar[0].q]),
    'check: to‘g‘ri javob darhol ' + JSON.stringify(c0),
  );
  const c1 = await P['sert.check'](S(), { id: m.id, i: 1, a: 'sert.check', j: 99 });
  ok(c1.ok === 0 && Number.isInteger(c1.c), 'check: xato javob va to‘g‘risi');
  // 16.12 regressiya: sayt api() tanani {a: amal, ...body} qilib yuboradi — tanadagi «a» amal nomini ustidan yozadi.
  // Javob «j» da kelishi shart; mashq.js dagi chaqiruvda «a:» bo'lmasin (aks holda server «unknown» → «Nimadir xato ketdi»)
  {
    const src = readFileSync(new URL('../../sayt/src/pages/mashq.js', import.meta.url), 'utf8');
    const chaq = src.match(/api\('sert\.check', \{[^}]*\}/)?.[0] || '';
    ok(chaq && !/[{,\s]a:/.test(chaq) && /\bj\b/.test(chaq), 'mijoz: sert.check javobi «j» da ' + chaq);
  }
  const rs = await P['sert.resume'](S(), { id: m.id });
  ok(
    rs.ok && rs.savollar.length === m.savollar.length && rs.javoblar[1] === 99 && rs.savollar[0].q === m.savollar[0].q,
    'resume: savollar va javoblar saqlangan',
  );
  const fq = await P['sert.finish'](S(), { id: m.id, qism: 1, javoblar: [] });
  ok(
    fq.ok && fq.jami === 2 && fq.togri === 1 && !fq.kech,
    'qism: faqat javob berilganlar ' + JSON.stringify([fq.jami, fq.togri, fq.kech]),
  );
  ok(
    (await P['sert.check'](S(), { id: m.id, i: 2, a: 'sert.check', j: 0 })).err === 'done',
    'check: yakunlangandan keyin yo‘q',
  );
}

// 26.11 (4-poll): kirgan foydalanuvchining sertifikat testi umumiy tizimga yoziladi — faollik (act), XP, tanga
{
  const { sha } = await import('../src/util.mjs');
  const tok = 'sertsinov'.padEnd(40, 'x');
  D.prepare('INSERT INTO kv (k, v) VALUES (?, ?)').run(
    'sk_' + (await sha(tok)),
    JSON.stringify({ tg: 7001, pk: 'u:7001:jh', gr: 'MEHMON', name: 'Sinov', exp: Date.now() + 864e5 }),
  );
  const t4 = await P['sert.test'](S(), { qonun: 'konst', stok: tok });
  const f4 = await P['sert.finish'](S(), {
    id: t4.id,
    stok: tok,
    javoblar: t4.savollar.map(x => (x.tur === 'o' ? 'bilmayman' : x.o.indexOf(asl[x.q]))),
  });
  const a4 = D.prepare('SELECT n, ok FROM act WHERE pk = ?').get('u:7001:jh');
  ok(
    f4.coin === f4.togri && f4.xp === 2 * f4.togri && a4?.n === f4.jami && a4?.ok === f4.togri,
    'sert: faollik/tanga umumiy tizimga ' + JSON.stringify([f4.togri, a4]),
  );
  await P['sert.finish'](S(), { id: t4.id, stok: tok, javoblar: [] });
  ok(
    D.prepare('SELECT n FROM act WHERE pk = ?').get('u:7001:jh').n === f4.jami,
    'sert: qayta yuborish ikki marta sanamaydi',
  );
  // 22.12 (Sultan): bepul tarifda jami 1 ta sertifikat testi (kunlik yangilanmaydi); mashq rejimi (20 savol kvotasi) bunga kirmaydi
  const t5 = await P['sert.test'](S(), { tur: 'rasmiy', stok: tok });
  ok(t5.err === 'limit' && t5.max === 1, 'sert: bepul — jami 1 test, 2-si limit ' + JSON.stringify(t5.err));
  const t6 = await P['sert.test'](S(), { qonun: 'konst', mashq: 1, stok: tok });
  ok(t6.ok && t6.savollar?.length, 'sert: mashq rejimi kunlik test limitiga kirmaydi');
  const g1 = await P['sert.test'](S(), { qonun: 'konst', _ip: '9.9.9.9' });
  const g2 = await P['sert.test'](S(), { qonun: 'konst', _ip: '9.9.9.9' });
  ok(g1.ok && g2.err === 'limit', 'sert: kirmagan — IP bo‘yicha jami 1 test');
  const { PUBLIC_MODES } = await import('../src/modes.mjs');
  const bz = await PUBLIC_MODES['blitz.start'](S(), { stok: tok, bank: 'sert' });
  ok(
    (bz.ok && bz.qs.length >= 5 && bz.qs.every(q => q.id[0] === 's' && q.o[q.c])) || bz.err === 'kam',
    'sert blits: sertifikat bankidan ' + JSON.stringify(bz).slice(0, 160),
  );
  // sprint — alohida foydalanuvchi: bepul kunlik blits limiti yuqorida ishlatilgan
  const tok2 = tok + 's';
  D.prepare('INSERT INTO kv (k, v) VALUES (?, ?)').run(
    'sk_' + (await sha(tok2)),
    JSON.stringify({ tg: 7002, pk: 'u:7002:jh', gr: 'MEHMON', name: 'Sprint', exp: Date.now() + 864e5 }),
  );
  const sp = await PUBLIC_MODES['blitz.start'](S(), { stok: tok2, bank: 'sert', sprint: 1 });
  ok((sp.ok && sp.sec === 180 && sp.qs.length <= 60) || sp.err === 'kam', 'sert sprint: 3 daqiqa ' + sp.sec);
  // diagnostika: har qonundan bittadan, yakun bir marta sanaladi
  for (const { id } of D.prepare("SELECT id FROM sert_qonun WHERE id != 'konst' LIMIT 6").all())
    D.prepare(
      'INSERT INTO sert_savol (qonun, mavzu, tur, q, o, c, ts) VALUES (?, \'x\', \'y1\', ?, \'["A","B","C","D"]\', 1, 1)',
    ).run(id, 'Diag savoli ' + id);
  const dg = await PUBLIC_MODES['diag.start'](S(), { stok: tok, bank: 'sert' });
  if (dg.ok) {
    const n0 = D.prepare('SELECT n FROM act WHERE pk = ?').get('u:7001:jh').n;
    const res = dg.qs.map((q, i) => ({ id: q.id, ok: i % 2 ? 1 : 0 }));
    const df = await PUBLIC_MODES['diag.finish'](S(), { stok: tok, bank: 'sert', res });
    ok(
      df.ok && df.n === dg.qs.length && df.level && Array.isArray(df.weak),
      'sert diag: natija ' + JSON.stringify(df).slice(0, 160),
    );
    ok(
      (await PUBLIC_MODES['diag.finish'](S(), { stok: tok, bank: 'sert', res })).err === 'nosess',
      'sert diag: ikki marta yakunlanmaydi',
    );
    ok(D.prepare('SELECT n FROM act WHERE pk = ?').get('u:7001:jh').n === n0 + df.n, 'sert diag: faollik bir marta');
  } else ok(dg.err === 'kam', 'sert diag: ' + JSON.stringify(dg));
  // aqlli mashq: sertifikat testidagi xatolar
  const xk = await P['sert.xk'](S(), { stok: tok });
  ok(
    xk.ok && Array.isArray(xk.qs) && xk.qs.every(q => q.id[0] === 's' && q.o[q.c]),
    'sert xk: ' + JSON.stringify(xk).slice(0, 160),
  );
  // duel: sertifikat banki, alohida havza
  const { PUBLIC_M6 } = await import('../src/mini6.mjs');
  const du = await PUBLIC_M6['m6.duel.rand'](S(), { stok: tok, bank: 'sert' });
  ok(
    (du.ok && du.fan === 'sert' && du.qs.every(q => q.id[0] === 's')) || du.err === 'kam',
    'sert duel: ' + JSON.stringify(du).slice(0, 160),
  );
}

// rasmiy sinov: savol yetmasa — aniq xabar
const r = await P['sert.test'](S(), { tur: 'rasmiy' });
ok(r.err === 'kam', 'rasmiy: savol kam');
// 18.12: 40 ta qat'iy variant — bir xil variant har doim bir xil savollar, qo'shni variantlar kesishmaydi
{
  const { variantIds } = await import('../src/sert.mjs');
  const ids = Array.from({ length: 2000 }, (_, i) => 's' + i);
  const v1 = variantIds(ids, 1, 32, 7),
    v1b = variantIds(ids, 1, 32, 7),
    v2 = variantIds(ids, 2, 32, 7);
  ok(v1.length === 32 && v1.join() === v1b.join(), 'variant: qat’iy tartib');
  ok(!v1.some(x => v2.includes(x)), 'variant: 1 va 2 kesishmaydi');
  ok(variantIds(['a', 'b'], 5, 32, 7).length === 2, 'variant: baza kam bo‘lsa borini');
  const rv = await P['sert.test'](S(), { tur: 'rasmiy', variant: 3 });
  ok(rv.err === 'kam', 'variant: savol kam — aniq xabar');
}

// admin: holat va statistika
const sid = D.prepare("SELECT id FROM sert_savol WHERE tur = 'y2'").get().id;
ok((await A['sert.holat'](S(), { id: sid, holat: 'yashirin' })).ok, 'yashirish');
ok((await P['sert.home'](S(), {})).qonunlar[0].soni.y2 === 0, 'yashirin savol ko‘rinmaydi');
const ss = await A['sert.stat'](S(), {});
ok(ss.ok && ss.urinish.find(u => u.tur === 'mavzu').k === 4, 'stat');

// yagona platforma (24.11): @aplushuquq_bot Mini App imzosi bilan saytga kirish — APLUS_BOT_TOKEN bo'lsa qabul qilinadi
const U = { id: 777001, first_name: 'Sinov' };
const SA = env => new Store(db, env);
const apInit = await signInitData('111:aplus-bot', U);
ok(
  (await PUBLIC_SAYT3['web.login.init'](SA({ BOT_TOKEN: '222:doyse-bot' }), { init: apInit })).err === 'init',
  'A+ imzosi kalitsiz — rad',
);
const li = await PUBLIC_SAYT3['web.login.init'](SA({ BOT_TOKEN: '222:doyse-bot', APLUS_BOT_TOKEN: '111:aplus-bot' }), {
  init: apInit,
});
ok(li.token, 'A+ imzosi bilan kirish: ' + JSON.stringify(li).slice(0, 120));
const dyInit = await signInitData('222:doyse-bot', U);
ok(
  (
    await PUBLIC_SAYT3['web.login.init'](SA({ BOT_TOKEN: '222:doyse-bot', APLUS_BOT_TOKEN: '111:aplus-bot' }), {
      init: dyInit,
    })
  ).token,
  'Doyse imzosi ham ishlaydi',
);
ok(
  (
    await PUBLIC_SAYT3['web.login.init'](SA({ BOT_TOKEN: '222:doyse-bot', APLUS_BOT_TOKEN: '111:aplus-bot' }), {
      init: apInit.replace('Sinov', 'Soxta'),
    })
  ).err === 'init',
  'soxta imzo — rad',
);
const hm = await P['sert.home'](SA({}), { token: li.token });
ok(hm.kirgan === 1, 'A+ orqali kirgan foydalanuvchi sert.home da tanildi');

console.log(`sert: ${n} ta tekshiruv o‘tdi`);
