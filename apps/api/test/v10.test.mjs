// DOYSE v10 (1-bosqich) testlari: node test/v10.test.mjs [baseUrl]
// Oldindan: toza D1 (sh test/reset.sh), wrangler dev --local --test-scheduled (8787).
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const BASE = process.argv[2] || 'http://127.0.0.1:8787/api';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q =>
  execSync(`npx wrangler d1 execute doyse --local --command ${JSON.stringify(q)}`, { cwd: ROOT, stdio: 'pipe' });
const sha = s => createHash('sha256').update(s).digest('hex');
const sid = n => ('sid' + n).padEnd(14, 'x');

let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
ok(TOK, 'login', r);
const A = o => api({ tok: TOK, ...o });

// --- 1. guruhlar dinamik ---
r = await api({ a: 'groups' });
ok(r.groups?.join() === '105,104,103', 'standart guruhlar (15.11: MEHMON, fanlar — tizim kodi, ro‘yxatda emas)', r);
r = await A({ a: 'groups.set', list: ['105', '104', '103', '201-A', '<x>'] });
ok(r.ok && r.groups.join() === '105,104,103,201-A', 'groups.set (yaroqsiz nom tashlanadi)', r);
r = await api({ a: 'init' });
ok(r.groups.includes('201-A'), 'init groups', r);
r = await api({ a: 'teams', gr: '201-A' });
ok(r.ok && r.teams.length === 5, 'yangi guruh jamoalari', r);
r = await A({ a: 'cfg' });
ok(r.groups['201-A'], 'cfg yangi guruh');

// --- 2. seminar -> server natijasi ---
const bank = (await A({ a: 'bank.all' })).bank.Q;
const ids = s =>
  Object.keys(bank)
    .filter(k => bank[k].st === 'm01' + s)
    .slice(0, 2);
const stages = { a: ids('a'), b: ids('b') };
r = await A({ a: 'ses.open', gr: '201-A', mid: 'm01', stages });
const ROOM = r.room;
ok(r.ok && ROOM, 'ses.open 201-A', r);
r = await api({ a: 'join', room: ROOM, sid: sid(1), team: 'BAYT', name: 'Каримов Азиз' });
ok(r.ok && r.name === 'Karimov Aziz', 'kirill ism lotinga', r);
r = await api({ a: 'join', room: ROOM, sid: sid(2), team: 'LOGOS', name: 'nazarova  lola' });
ok(r.ok && r.name === 'Nazarova Lola', 'ism bosh harf', r);
r = await api({ a: 'join', room: ROOM, sid: sid(3), team: 'LOGOS', name: "G'aniyev Ulug'bek" });
ok(r.ok && r.name === 'Gʻaniyev Ulugʻbek', 'tutuq belgisi', r);
const answer = async (st, idx, right) => {
  await A({ a: 'ses.push', room: ROOM, ph: 'q', si: st, idx });
  const q = bank[stages[['a', 'b'][st]][idx]];
  const good = q.typ === 'multi' ? q.c.join(',') : q.c,
    bad =
      q.typ === 'num'
        ? '999999'
        : q.typ === 'multi'
          ? '0'
          : (Number(q.c) + 1) % (q.typ === 'err' ? 3 : (q.o || [1, 2]).length);
  for (const [n, rt] of right) await api({ a: 'ans', room: ROOM, sid: sid(n), q: q.id, v: rt ? good : bad });
};
await answer(0, 0, [
  [1, 1],
  [2, 1],
  [3, 0],
]);
await answer(0, 1, [
  [1, 1],
  [2, 0],
]);
r = await A({ a: 'ses.push', room: ROOM, ph: 'se', si: 0, idx: 1, pct: 67, ne: 'm01e2' });
ok(r.ok, 'bosqich yakuni');
await answer(1, 0, [
  [1, 1],
  [2, 1],
  [3, 1],
]);
const VOID = stages.b[0];
r = await A({ a: 'ses.end', room: ROOM, void: [VOID] });
ok(r.ok && r.rec && r.rec.srv === 1 && r.rec.gr === '201-A' && r.rec.nQ === 4, 'ses.end -> server arxivi', r);
const rec = r.rec;
// v15: bosqich natijasini server hisoblaydi: guruh % = to'g'ri ÷ javob (3/5), BAYT 100% ≥ 50% — dalil BAYT ga ochiladi
ok(
  rec.res?.a?.pct === 60 &&
    rec.res.a.ne === 'm01e2' &&
    rec.res.a.t.BAYT.o === 1 &&
    rec.res.a.t.LOGOS.o === 0 &&
    rec.res.a.mvp?.n === 'Karimov Aziz',
  'bosqich natijasi saqlandi',
  rec.res,
);
ok(rec.void[0] === VOID && rec.qs[2].n === 0, 'bekor qilingan savol hisobga olinmaydi', rec.qs);
const kz = rec.studs.find(s => s.n === 'Karimov Aziz'),
  gu = rec.studs.find(s => s.n === 'Gʻaniyev Ulugʻbek');
ok(kz && kz.ok === '11-' + '-' && kz.p > 0, 'talaba qatori (ok satri)', kz);
ok(gu && gu.p === 0 && gu.ok.startsWith('0'), 'xato javob 0 ball', gu);
const bayt = rec.teams.find(t => t.name === 'BAYT'),
  logos = rec.teams.find(t => t.name === 'LOGOS');
// v15: 100 ballik shkala — seminar = 5 × bosqichlar o'rtachasi (tezlik bonusi ichida, maks. 100); jamoa = a'zolar o'rtachasi; MVP alohida (studs[].mvp)
ok(
  bayt.auto === kz.p &&
    kz.p > 95 &&
    kz.p <= 100 &&
    kz.mvp === 1 &&
    logos.auto === Math.round(((rec.studs.find(s => s.n === 'Nazarova Lola').p + gu.p) / 2) * 10) / 10,
  "jamoa = a'zolar o'rtachasi",
  rec.teams,
);
r = await A({ a: 'arch.add', rec: { id: ROOM + '_1', gr: '201-A', room: ROOM, ts: 1, studs: [] } });
ok(r.dup === 1, 'eski shtab nusxasi rad etiladi', r);
r = await A({ a: 'ses.end', room: ROOM });
ok(r.ok && r.rec.id === rec.id, 'ses.end qayta — bir xil yozuv', r.rec?.id);
r = await A({ a: 'arch.list' });
ok(r.list.filter(x => x.room === ROOM).length === 1, 'arxivda bitta', r.list.length);

// --- 3. liga: yakunda avtomatik (06.10), qo'lda tuzatish farq bilan yangilanadi, takror qo'shilmaydi ---
r = await A({ a: 'ses.liga', id: rec.id, adj: { BAYT: 0.5 } });
ok(
  r.ok && r.cum.BAYT === Math.round((bayt.auto + 0.5) * 10) / 10 && r.cum.LOGOS === logos.auto && r.hist.length === 1,
  'ses.liga',
  r,
);
r = await A({ a: 'ses.liga', room: ROOM });
ok(r.dup === 1, "ses.liga takror — qo'shilmaydi", r);
r = await A({ a: 'ses.end', room: ROOM });
ok(r.rec.liga && r.rec.adj.BAYT === 0.5, 'qayta yakunlash liga belgisini saqlaydi', r.rec);

// --- 4. davomat tuzatish ---
r = await A({ a: 'arch.att', id: rec.id, att: { 'Nazarova Lola': 0, 'Yoqubov Sardor': 1 } });
ok(r.ok && r.att['Yoqubov Sardor'] === 1, 'arch.att', r);

// --- 5. yopilmay qolgan xona: cron avtomatik yakunlaydi ---
r = await A({ a: 'ses.open', gr: '105', mid: 'm01', stages });
const R2 = r.room;
await api({ a: 'join', room: R2, sid: sid(4), team: 'SIGMA', name: 'Sobirov Jasur' });
{
  await A({ a: 'ses.push', room: R2, ph: 'q', si: 0, idx: 0 });
  const q = bank[stages.a[0]];
  await api({ a: 'ans', room: R2, sid: sid(4), q: q.id, v: q.typ === 'multi' ? q.c.join(',') : q.c });
}
sql(`UPDATE kv SET v = json_set(v, '$.t', 1000) WHERE k = 'rm_${R2}'`);
await fetch(BASE.replace('/api', '/__scheduled') + '?cron=0+*+*+*+*');
await new Promise(z => setTimeout(z, 1500));
r = await A({ a: 'arch.list' });
const auto = r.list.find(x => x.room === R2);
ok(auto && auto.liga === 'auto' && auto.studs[0].p > 0, 'cron: xona yopildi, arxiv + liga (auto)', auto);
r = await A({ a: 'cfg' });
ok(
  !r.groups['105'].live && r.groups['105'].liga.cum.SIGMA > 0,
  "guruhda jonli xona yo'q, liga to'ldi",
  r.groups['105'],
);

// --- 6. xona yozuvi yo'qolgan seminar: log dan tiklash ---
const q0 = bank[stages.a[0]];
sql(
  `INSERT INTO log (ts, kind, room, sid, name, team, q) VALUES (1790000000000, 'join', 'OLD01', '${sid(5)}', 'Rahimova Dilnoza', 'AMID', '')`,
);
sql(
  `INSERT INTO log (ts, kind, room, sid, name, team, q, a, ms, ok) VALUES (1790000005000, 'ans', 'OLD01', '${sid(5)}', 'Rahimova Dilnoza', 'AMID', '${q0.id}', '0', 5000, 1)`,
);
r = await A({ a: 'arch.orphans' });
const orph = r.list?.find(x => x.room === 'OLD01');
ok(orph && orph.mid === 'm01' && orph.n === 1, 'arch.orphans', r);
r = await A({ a: 'arch.rescue', room: 'OLD01' });
ok(r.err === 'gr', 'guruhsiz tiklash rad', r);
r = await A({ a: 'arch.rescue', room: 'OLD01', gr: '103' });
ok(r.ok && r.rec.gr === '103' && r.rec.studs[0].p > 0 && r.rec.d === '2026-09-21', 'arch.rescue', r);
r = await A({ a: 'arch.orphans' });
ok(!r.list.some(x => x.room === 'OLD01'), 'tiklangandan keyin orphan emas');

// --- 7. ismlar: o'xshash, ro'yxat, birlashtirish (PIN saqlanadi) ---
r = await api({
  a: 'prog.save',
  gr: '201-A',
  name: 'Karimov Aziz',
  pin: '1234',
  blob: { xp: 100, prog6: { 'm01.a': { done: 1, stars: 2, xp: 40 } } },
});
ok(r.ok, 'prog.save');
r = await api({
  a: 'prog.save',
  gr: '201-A',
  name: 'Karimov Azis',
  pin: '5555',
  blob: { xp: 30, prog6: { 'm01.a': { done: 1, stars: 3, xp: 20 } } },
});
ok(r.ok, 'prog.save takror ism');
r = await api({ a: 'names.similar', gr: '201-A', name: 'karimova aziz' });
ok(r.ok && r.list.includes('Karimov Aziz'), 'names.similar', r);
r = await api({ a: 'names.similar', gr: '201-A', name: 'Karimov Aziz' });
ok(r.ok && !r.list.includes('Karimov Aziz'), "o'zi chiqmaydi", r);
r = await A({ a: 'stud.list', gr: '201-A' });
const kl = r.list?.find(x => x.canon === 'Karimov Azis');
ok(kl && kl.flags.includes('sim') && kl.prog.xp === 30, 'stud.list belgilar', r.list);
r = await A({ a: 'stud.merge', gr: '201-A', from: 'karimov azis', to: 'Karimov Aziz' });
ok(r.ok && r.prog === 1, 'stud.merge', r);
r = await api({ a: 'prog.load', gr: '201-A', name: 'Karimov Aziz', pin: '1234' });
ok(r.ok && r.blob.xp === 130 && r.blob.prog6['m01.a'].stars === 3, 'birlashgan progress', r);
r = await A({ a: 'stud.merge', gr: '201-A', from: 'Nazarova Lola', to: 'Назарова Лола Шухратовна' });
ok(r.ok && r.to === 'Nazarova Lola Shuxratovna' && r.arch === 1, 'qayta nomlash (arxivda)', r);
r = await A({ a: 'arch.list' });
const rn = r.list.find(x => x.room === ROOM);
ok(
  rn.studs.some(s => s.n === 'Nazarova Lola Shuxratovna') && rn.att['Nazarova Lola Shuxratovna'] === 0,
  "arxivda nom va davomat ko'chdi",
  rn,
);
// faqat progressi bor talabani qayta nomlash: eski PIN ishlashi kerak
await api({ a: 'prog.save', gr: '104', name: 'Olimov Botir', pin: '4321', blob: { xp: 5 } });
r = await A({ a: 'stud.merge', gr: '104', from: 'olimov botir', to: 'Olimov Botirjon' });
ok(r.ok && r.prog === 1, 'rename prog');
r = await api({ a: 'prog.load', gr: '104', name: 'Olimov Botirjon', pin: '9999' });
ok(r.err === 'pin', 'rename: begona PIN rad', r);
r = await api({ a: 'prog.load', gr: '104', name: 'Olimov Botirjon', pin: '4321' });
ok(r.ok && r.blob.xp === 5, 'rename: eski PIN ishlaydi', r);
r = await api({ a: 'prog.load', gr: '104', name: 'Olimov Botirjon', pin: '4321' });
ok(r.ok && r.blob.xp === 5, 'rename: PIN qayta xeshlandi', r);

// --- 8. eski kalit (‘ tutuq, kirill) — PIN bilan yangi kalitga ko'chadi ---
const oldK = 'a:105:to‘xtayev o‘tkir';
sql(
  `INSERT INTO prog (k, ts, json, ph) VALUES ('${oldK}', 1, '{"v":6,"ts":1,"xp":77,"prog6":{},"mist6":{}}', '${sha('pin|' + oldK + '|2468')}')`,
);
r = await api({ a: 'prog.load', gr: '105', name: 'To‘xtayev O‘tkir', pin: '1111' });
ok(r.err === 'pin', 'eski kalit: begona PIN rad', r);
r = await api({ a: 'prog.load', gr: '105', name: "To'xtayev O'tkir", pin: '2468' });
ok(r.ok && r.blob?.xp === 77, "eski kalit: to'g'ri PIN", r);
r = await api({ a: 'prog.load', gr: '105', name: 'Toʻxtayev Oʻtkir', pin: '2468' });
ok(r.ok && r.blob?.xp === 77 && r.legacy === 0, "ko'chirilgan kalit ishlaydi", r);
const cnt = JSON.parse(
  execSync(
    `npx wrangler d1 execute doyse --local --json --command "SELECT COUNT(*) n FROM prog WHERE k LIKE 'a:105:to%'"`,
    { cwd: ROOT, stdio: 'pipe' },
  ).toString(),
)[0].results[0].n;
ok(cnt === 1, "eski kalit o'chirildi", cnt);

// --- 9. v15: bir odam = bitta yozuv, kech qo'shilgan, anti-cheat, SOYA, jamoaviy dalillar, sotib olish, 100 ballik shkala ---
{
  const sleep = ms => new Promise(z => setTimeout(z, ms));
  const mcOk = q => q.typ === 'mc' && (q.o || []).length >= 3;
  const mid = 'm03'; // BRIFING (b) — 4 variantli test; BLITS (a) da faqat tf/err
  const st5 = {
    b: Object.keys(bank)
      .filter(k => bank[k].st === mid + 'b' && mcOk(bank[k]))
      .slice(0, 3),
    c: Object.keys(bank)
      .filter(k => bank[k].st === mid + 'c')
      .slice(0, 1),
  };
  r = await A({ a: 'ses.open', gr: '104', mid, stages: st5 });
  const R5 = r.room;
  ok(r.ok, 'v15 ses.open', r);
  const ans5 = (n, id, right) => {
    const q = bank[id];
    return api({ a: 'ans', room: R5, sid: sid(n), q: id, v: right ? q.c : (Number(q.c) + 1) % q.o.length });
  };
  // ikki qurilma, bitta ism — bitta odam; qayta kirishda yangi ism eski ismni almashtiradi
  await api({ a: 'join', room: R5, sid: sid(11), team: 'BAYT', name: 'Aliyev Vali' });
  await api({ a: 'join', room: R5, sid: sid(12), team: 'BAYT', name: 'aliyev vali' });
  await api({ a: 'join', room: R5, sid: sid(13), team: 'LOGOS', name: 'Eski Ismli' });
  r = await api({ a: 'join', room: R5, sid: sid(13), team: 'LOGOS', name: 'Yangi Ismli' });
  ok(r.ok && r.dup && r.name === 'Yangi Ismli', 'qayta kirish — yangi ism', r);
  r = await api({ a: 'st', room: R5 });
  ok(r.n === 2, "qo'shilganlar soni: bir odam bir marta", r.n);
  r = await A({ a: 'ses.data', room: R5 });
  ok(
    r.students.find(x => x.sid === sid(13)).name === 'Yangi Ismli' &&
      r.ren.some(x => x.sid === sid(13) && x.name === 'Yangi Ismli'),
    'log dagi eski ism almashtirildi',
    r,
  );
  // 1-savol; vaqt −20%
  r = await A({ a: 'ses.push', room: R5, ph: 'q', si: 1, idx: 0 });
  ok(
    Math.abs(r.dl - r.sv - (bank[st5.b[0]].sec || 60) * 800 - 6000) < 50,
    'savol vaqti −20% (+6 s ochilish, 1-savol)',
    r,
  );
  r = await api({ a: 'st', room: R5 });
  ok(r.cap?.BAYT === 'Aliyev Vali' && r.cap?.LOGOS === 'Yangi Ismli' && r.ac === 1, 'jamoa sardorlari', r.cap);
  await ans5(11, st5.b[0], 1);
  await ans5(12, st5.b[0], 0); // bir odam: birinchi javob hisoblanadi
  await ans5(13, st5.b[0], 1);
  await api({ a: 'join', room: R5, sid: sid(14), team: 'SIGMA', name: 'Kech Keldi' }); // kech qo'shildi
  // 2-savol: LOGOS 1-marta chiqadi (faqat ogohlantirish), javob to'g'ri hisoblanadi
  await A({ a: 'ses.push', room: R5, ph: 'q', si: 1, idx: 1 });
  r = await api({ a: 'exit', room: R5, sid: sid(13), q: st5.b[1] });
  ok(r.ok && r.n === 1 && !r.zero && !r.lock, 'chiqish 1 — ogohlantirish', r);
  r = await api({ a: 'exit', room: R5, sid: sid(13), q: st5.b[1] });
  ok(r.dup === 1 && r.n === 1, 'takroriy hodisa sanalmaydi', r);
  await ans5(13, st5.b[1], 1);
  await ans5(11, st5.b[1], 1);
  await ans5(14, st5.b[1], 1);
  // SOYA: sardor emas — rad; sardor (ikkinchi qurilmasi) — bitta noto'g'ri variant yashiriladi; ikkinchi marta — rad
  r = await api({ a: 'soya', room: R5, sid: sid(14), q: st5.b[1] });
  ok(r.err === 'cap', 'SOYA: sardor emas', r);
  r = await api({ a: 'soya', room: R5, sid: sid(12), q: st5.b[1] });
  ok(r.ok && r.o !== bank[st5.b[1]].c, "SOYA: noto'g'ri variant yashirildi", r);
  const so = r.o;
  r = await api({ a: 'soya', room: R5, sid: sid(11), q: st5.b[1] });
  ok(r.err === 'used', 'SOYA: bosqichda bir marta', r);
  r = await api({ a: 'st', room: R5 });
  ok(r.hide?.BAYT === so && r.soyaU?.includes('BAYT') && r.ph === 'q', 'st: yashirilgan variant jamoaga', r);
  // 3-savol: LOGOS 2-marta chiqadi — shu savol 0; 3-marta — javob berish yopiladi
  await A({ a: 'ses.push', room: R5, ph: 'q', si: 1, idx: 2 });
  await ans5(13, st5.b[2], 1);
  await sleep(2600);
  r = await api({ a: 'exit', room: R5, sid: sid(13), q: st5.b[2] });
  ok(r.n === 2 && r.zero === 1, 'chiqish 2 — savol 0', r);
  await ans5(11, st5.b[2], 0);
  await ans5(14, st5.b[2], 1);
  r = await api({ a: 'st', room: R5, sid: sid(13) });
  ok(r.ex === 2, 'st: chiqishlar soni', r.ex);
  await sleep(2600);
  r = await api({ a: 'exit', room: R5, sid: sid(13), q: st5.b[2] });
  ok(r.n === 3 && r.lock === 1, 'chiqish 3 — javob berish yopildi', r);
  // bosqich yakuni: har jamoaga o'z % (to'g'ri ÷ javob) va chegara 50%
  r = await A({ a: 'ses.push', room: R5, ph: 'se', si: 1, idx: 2 });
  const ra = r.res;
  ok(
    ra &&
      ra.th === 60 &&
      ra.t.BAYT.p === 67 &&
      ra.t.BAYT.o === 1 &&
      ra.t.LOGOS.p === 67 &&
      ra.t.LOGOS.o === 1 &&
      ra.t.SIGMA.o === 1 &&
      ra.t.QALQON.o === 0 &&
      ra.pct === 75,
    'jamoaviy dalil (chegara 60%)',
    ra,
  );
  ok(ra.mvp && ra.mvp.n === 'Kech Keldi', 'bosqich MVP', ra.mvp);
  const E2 = mid + 'e3';
  r = await A({ a: 'ses.buy', room: R5, team: 'BAYT', from: 'LOGOS' });
  ok(r.err === 'have', 'ochilgan jamoa sotib olmaydi', r);
  r = await A({ a: 'ses.buy', room: R5, team: 'QALQON', from: 'AMID' });
  ok(r.err === 'seller', "sotuvchida dalil yo'q", r);
  r = await A({ a: 'ses.buy', room: R5, team: 'QALQON', from: 'BAYT' });
  ok(r.ok && r.res.t.QALQON.by === 'BAYT' && r.buys.length === 1, 'dalil sotib olindi', r);
  r = await api({ a: 'bank', gr: '104', team: 'AMID' });
  ok(r.ok && !r.ev.some(d => d.id === E2), 'bank: boshqa jamoaga yopiq', r.team);
  r = await A({ a: 'ses.unlock', room: R5, team: 'AMID' });
  ok(r.ok && r.res.t.AMID.f === 1, 'majburan ochish (jamoaga)', r.res);
  r = await api({ a: 'roomev', room: R5, sid: sid(13) });
  ok(r.team === 'LOGOS' && r.ev.some(d => d.id === E2), 'roomev: jamoa dalili', r.team);
  r = await A({ a: 'cfg' });
  ok(
    (r.groups['104'].open || []).every(x => x !== 'ev:' + E2),
    'guruhga umumiy ochilmadi',
    r.groups['104'].open,
  );
  r = await api({ a: 'bank', gr: '104', team: 'QALQON' });
  ok(r.ok && r.ev.some(d => d.id === E2), 'bank: jamoa dalili', r.team);
  r = await api({ a: 'st', room: R5 });
  ok(
    r.ph === 'se' && r.res?.t?.QALQON?.o === 1 && (r.evT?.QALQON || []).includes(E2),
    'st: bosqich natijasi va evT',
    r.res,
  );
  // 3-chiqishdan keyin javob qabul qilinmaydi
  await A({ a: 'ses.push', room: R5, ph: 'q', si: 2, idx: 0 });
  r = await api({ a: 'ans', room: R5, sid: sid(13), q: st5.c[0], v: 0 });
  ok(r.err === 'cheat', '3 marta chiqqan — javob rad', r);
  r = await A({ a: 'ses.end', room: R5 });
  const rc = r.rec;
  const vali = rc.studs.filter(s => s.n === 'Aliyev Vali'),
    yi = rc.studs.find(s => s.n === 'Yangi Ismli'),
    kk = rc.studs.find(s => s.n === 'Kech Keldi');
  ok(
    rc.v === 15 &&
      rc.sc === 100 &&
      rc.studs.length === 3 &&
      vali.length === 1 &&
      !rc.studs.some(s => s.n === 'Eski Ismli'),
    'bir odam — bitta yozuv',
    rc.studs,
  );
  ok(
    vali[0].ok.startsWith('110') && yi.ok.startsWith('110') && yi.ex === 3,
    'birinchi javob; 2-chiqishdagi savol 0; ex',
    [vali[0], yi],
  );
  ok(kk.ok.startsWith('-11') && kk.mvp === 1, "kech qo'shilgan: oldingi savol hisoblanmaydi", kk);
  const tB = rc.teams.find(t => t.name === 'BAYT'),
    tQ = rc.teams.find(t => t.name === 'QALQON');
  ok(tB.adj === 3 && tQ.adj === -5 && tQ.auto === -5, 'SOYA −2, sotib olish −5/+5', rc.teams);
  ok(
    rc.teams.every(t => t.auto <= 113) && rc.qs.filter(q => q.x2).length <= 1,
    '100 ballik shkala, bitta bonus',
    rc.qs,
  );
  r = await A({ a: 'ses.data', room: R5 });
  ok(
    r.exits.length === 3 && r.exits.every(x => x.name === 'Yangi Ismli') && r.room.res.b.t,
    "ses.data: chiqqanlar ro'yxati",
    r.exits,
  );
}

// --- v15: o'yin bosqichlari (reja, TASNIF, JUFTLASH, DUEL) ---
{
  const sig = p => ['a', 'b', 'c', 'd', 'z'].map(s => p[s] || '-').join('');
  const G = '103',
    M = 'm03';
  r = await A({ a: 'ses.open', gr: G, mid: M, stages: {}, plan: 'auto' });
  const P1 = r.plan,
    R6 = r.room;
  const kinds = Object.values(P1 || {}),
    ng = kinds.filter(k => 'TJD'.includes(k)).length,
    ncl = kinds.filter(k => 'abcdz'.includes(k)).length;
  ok(
    r.ok &&
      kinds.length >= 4 &&
      (P1.a === 'Q' ? ng >= 1 && ng <= 2 : ng >= 2 && ng <= 3) &&
      ncl >= 2 &&
      (!P1.z || P1.z === 'z') &&
      kinds.filter(k => k === 'z').length <= 1,
    "reja: 2–3 o'yin + kamida 2 klassik, VERDIKT oxirida",
    P1,
  );
  ok(
    Object.entries(P1).every(
      ([s, k]) =>
        r.stages[s].length &&
        r.stages[s].every(id =>
          k === 'T'
            ? /^g_m03_t/.test(id)
            : k === 'J'
              ? /^g_m03_o?j/.test(id)
              : k === 'D'
                ? /^g_m03_d/.test(id)
                : !id.startsWith('g_'),
        ),
    ),
    'reja: bosqich savollari turiga mos',
    r.stages,
  );
  ok(
    Object.entries(P1).every(([s, k]) => k !== 'T' || r.stages[s].length === 6) &&
      Object.entries(P1).every(([s, k]) => k !== 'J' || r.stages[s].length === 1) &&
      Object.entries(P1).every(([s, k]) => k !== 'D' || r.stages[s].length === 9),
    "tasnif 6 kartochka, juftlash 1 to'plam, duel 9 savol",
    r.stages,
  );
  r = await api({ a: 'st', room: R6 });
  ok(r.plan && sig(r.plan) === sig(P1) && r.kind === P1.a, 'st: reja va bosqich turi', r.kind);
  r = await A({ a: 'ses.plan', room: R6 });
  const P2 = r.plan;
  ok(r.ok && sig(P2) !== sig(P1), '🎲 boshqa reja — joriysidan farqli', [P1, P2]);
  r = await A({ a: 'ses.data', room: R6 });
  ok(sig(r.room.plan) === sig(P2) && r.room.stages, 'ses.plan saqlandi', r.room.plan);
  r = await A({ a: 'ses.open', gr: G, mid: M, stages: {}, plan: 'auto' });
  ok(r.ok && sig(r.plan) !== sig(P2), 'ketma-ket seminar rejasi takrorlanmaydi', [P2, r.plan]);
  const sigs = new Set();
  for (let i = 0; i < 4; i++) {
    const x = await A({ a: 'ses.open', gr: G, mid: M, stages: {}, plan: 'auto' });
    sigs.add(sig(x.plan));
  }
  ok(sigs.size >= 2, 'seminarlar har xil', [...sigs]);

  // aniq reja: TASNIF → JUFTLASH → DUEL → BLITS → VERDIKT
  r = await A({ a: 'ses.open', gr: G, mid: M, stages: {}, plan: ['T', 'J', 'D', 'a', 'z'] });
  const R7 = r.room,
    st7 = r.stages;
  ok(r.ok && sig(r.plan) === 'TJDaz', 'aniq reja', r.plan);
  const TM = ['BAYT', 'LOGOS', 'SIGMA', 'QALQON'],
    who = {},
    nm = {};
  for (let i = 0; i < 8; i++) {
    const x = await api({
      a: 'join',
      room: R7,
      sid: sid(40 + i),
      team: TM[i % 4],
      name: 'Oyin Talaba' + String.fromCharCode(65 + i),
    });
    who[40 + i] = x.team;
    nm[40 + i] = x.name;
  }
  ok(Object.values(who).filter(Boolean).length === 8, "o'yin xonasiga 8 talaba", who);
  r = await A({ a: 'ses.push', room: R7, ph: 'q', si: 0, idx: 0 });
  ok(r.ok, 'push: tasnif kartochkasi');
  const card = bank[st7.a[0]];
  r = await api({ a: 'st', room: R7, sid: sid(40) });
  ok(
    r.q &&
      r.q.g === 'T' &&
      r.q.typ === 'mc' &&
      r.q.o.length >= 3 &&
      r.q.c === undefined &&
      r.kind === 'T' &&
      r.q.left > 19000 &&
      r.q.left <= 21000,
    'st: tasnif kartochkasi (toifalar, 15 s + 6 s ochilish)',
    r.q,
  );
  // SOYA: tasnif — bitta noto'g'ri toifa yashiriladi
  const capB = r.cap?.BAYT,
    capSid = Object.keys(who).find(k => who[k] === 'BAYT' && nm[k] === capB);
  r = await api({ a: 'soya', room: R7, sid: sid(capSid), q: card.id });
  ok(r.ok && r.o !== card.c && r.o >= 0 && r.o < card.o.length, "SOYA: tasnifda bitta noto'g'ri toifa", r);
  for (let i = 0; i < 8; i++)
    await api({ a: 'ans', room: R7, sid: sid(40 + i), q: card.id, v: i < 6 ? card.c : (card.c + 1) % card.o.length });
  r = await A({ a: 'ses.data', room: R7 });
  const ca = r.answers.filter(x => x.q === card.id);
  ok(
    ca.length === 8 && ca.filter(x => x.ok === 1).length === 6,
    'tasnif javoblari tekshirildi',
    ca.map(x => x.ok),
  );
  // JUFTLASH
  await A({ a: 'ses.push', room: R7, ph: 'se', si: 0, idx: 5 });
  await A({ a: 'ses.push', room: R7, ph: 'q', si: 1, idx: 0 });
  const pr = bank[st7.b[0]];
  r = await api({ a: 'st', room: R7, sid: sid(41) });
  const nP = pr.l.length; // 13.10 (QARORLAR-QUIZ-NURPAY 62–65): juftlash 4 yoki 3 juftli (oj*)
  ok(
    r.q &&
      r.q.typ === 'pair' &&
      [3, 4].includes(r.q.l.length) &&
      r.q.l.length === nP &&
      r.q.o.length === nP &&
      r.q.c === undefined &&
      r.q.left > 58000,
    'st: juftlash (3–4 juft, 60 s)',
    r.q,
  );
  const capL = r.cap?.LOGOS,
    capL2 = Object.keys(who).find(k => who[k] === 'LOGOS' && nm[k] === capL);
  r = await api({ a: 'soya', room: R7, sid: sid(capL2), q: pr.id });
  ok(r.err === 'type', "SOYA juftlashda yo'q", r);
  const good = pr.c.join(','),
    half = pr.c.map((x, i) => (i < 2 ? pr.c[1 - i] : x)).join(',');
  r = await api({ a: 'ans', room: R7, sid: sid(40), q: pr.id, v: '0,0,1,2' });
  ok(r.err === 'bad', 'juftlash: takroriy harf rad', r);
  for (let i = 0; i < 8; i++) await api({ a: 'ans', room: R7, sid: sid(40 + i), q: pr.id, v: i % 2 ? half : good });
  r = await A({ a: 'ses.data', room: R7 });
  const pa = r.answers.filter(x => x.q === pr.id);
  ok(
    pa.length === 8 &&
      pa.filter(x => x.ok === 1).length === 4 &&
      pa.filter(x => Math.abs(x.ok - (nP - 2) / nP) < 1e-6).length === 4,
    'juftlash: qisman ball (2 ta almashgan juft)',
    pa.map(x => x.ok),
  );
  r = await A({ a: 'ses.push', room: R7, ph: 'se', si: 1, idx: 0 });
  ok(
    r.res &&
      r.res.k === 'J' &&
      r.res.th === 60 &&
      r.res.t.BAYT.p === 100 &&
      r.res.t.LOGOS.p === Math.round(((nP - 2) / nP) * 100),
    'juftlash bosqich natijasi (jamoa % = juftlar ulushi)',
    r.res,
  );
  // DUEL: 1–2, 3–4, final
  await A({ a: 'ses.push', room: R7, ph: 'q', si: 2, idx: 0 });
  r = await A({ a: 'ses.data', room: R7 });
  const seed = r.room.duel?.seed || [];
  ok(r.room.duel?.s === 'c' && seed.length === 4, 'duel: jamoalar tartibi', r.room.duel);
  const rightTeams = [[seed[0]], [seed[2]], [seed[2]]],
    pairs = [];
  for (let k = 0; k < 3; k++)
    for (let j = 0; j < 3; j++) {
      const idx = 3 * k + j,
        q = bank[st7.c[idx]];
      if (idx) await A({ a: 'ses.push', room: R7, ph: 'q', si: 2, idx });
      if (j === 0) {
        const x = await api({ a: 'st', room: R7, sid: sid(40) });
        pairs.push(x.duel);
      }
      for (let i = 0; i < 8; i++)
        await api({
          a: 'ans',
          room: R7,
          sid: sid(40 + i),
          q: q.id,
          v: rightTeams[k].includes(who[40 + i]) ? q.c : (q.c + 1) % q.o.length,
        });
    }
  ok(
    pairs[0]?.a === seed[0] &&
      pairs[0]?.b === seed[1] &&
      pairs[0].k === 0 &&
      pairs[1]?.a === seed[2] &&
      pairs[1]?.b === seed[3] &&
      pairs[2]?.k === 2 &&
      pairs[2]?.fin === 1 &&
      [pairs[2].a, pairs[2].b].sort().join() === [seed[0], seed[2]].sort().join(),
    'st: duel raund juftliklari (1–2, 3–4, final)',
    pairs,
  );
  r = await A({ a: 'ses.push', room: R7, ph: 'se', si: 2, idx: 8 });
  const dr = r.res?.duel;
  ok(
    r.res?.k === 'D' &&
      dr &&
      dr.r.length === 3 &&
      dr.r[0].w === seed[0] &&
      dr.r[1].w === seed[2] &&
      dr.champ === seed[2],
    'duel natijasi: chempion',
    dr,
  );
  r = await A({ a: 'ses.end', room: R7 });
  const rc7 = r.rec,
    ch = rc7.teams.find(t => t.name === seed[2]);
  ok(
    (ch.adj || 0) === 2 - (seed[2] === 'BAYT' ? 2 : 0) && rc7.plan && rc7.teams.every(t => t.st.every(x => x <= 22)),
    'duel chempioniga +2 (jamoa tuzatmasi), bosqich ≤ 22',
    rc7.teams,
  );
  ok(rc7.qs.length === 6 + 1 + 9 + st7.d.length + st7.z.length, "arxivda o'yin elementlari", rc7.qs.length);
}

// --- 05.10: «ustoz tasdig'i» — ro'yxatli guruhga ro'yxatda yo'q talaba QR orqali kirsa ---
{
  r = await A({
    a: 'roster.set',
    gr: '201-A',
    text: 'BAYT: Ro‘yxatli Birinchi, Royxatli Ikkinchi;\nLOGOS: Logosli Talaba',
  });
  ok(r.ok && r.n === 3, "tasdiq: ro'yxat", r);
  r = await A({ a: 'ses.open', gr: '201-A', mid: 'm01', stages });
  const RQ = r.room;
  ok(r.ok && RQ, 'tasdiq: xona', r);
  r = await api({ a: 'join', room: RQ, sid: sid(70), team: 'SIGMA', name: "Birinchi Ro'yxatli" });
  ok(
    r.ok && r.team === 'BAYT',
    "ro'yxatdagi talaba to'g'ridan-to'g'ri kiradi (jamoa ro'yxatdan, ism tartibi/tutuq farqi)",
    r,
  );
  r = await api({ a: 'join', room: RQ, sid: sid(71), team: 'SIGMA', name: 'Yangi Mehmon' });
  ok(r.err === 'pend', "ro'yxatda yo'q → pend", r);
  r = await api({ a: 'join', room: RQ, sid: sid(71), team: 'SIGMA', name: 'Yangi Mehmon' });
  ok(r.err === 'pend', "qayta so'rov → hali pend", r);
  r = await api({ a: 'join', room: RQ, sid: sid(72), name: 'Rad Etiluvchi' });
  ok(r.err === 'pend', 'jamoasiz ham pend (team xatosi emas)', r);
  r = await A({ a: 'ses.data', room: RQ });
  ok(
    r.pend?.length === 2 &&
      r.pend[0].name === 'Yangi Mehmon' &&
      r.pend[0].team === 'SIGMA' &&
      r.pend[1].team === '' &&
      r.students.length === 1,
    "ses.data: kirish so'rovlari",
    r.pend,
  );
  r = await api({ a: 'ses.approve', room: RQ, sid: sid(71), team: 'LOGOS' });
  ok(r.err && !r.ok, "ses.approve — faqat o'qituvchi", r);
  r = await A({ a: 'ses.approve', room: RQ, sid: sid(71), team: 'LOGOS', add: 1 });
  ok(r.ok && r.team === 'LOGOS' && r.name === 'Yangi Mehmon' && r.n === 4, 'ses.approve', r);
  r = await api({ a: 'join', room: RQ, sid: sid(71), team: 'SIGMA', name: 'Yangi Mehmon' });
  ok(r.ok && r.team === 'LOGOS', "tasdiqlangan talaba kiradi — jamoa o'qituvchi tanlagani", r);
  r = await A({ a: 'roster.get', gr: '201-A' });
  ok(
    r.list.some(x => x.name === 'Yangi Mehmon' && x.team === 'LOGOS') && /LOGOS: Yangi Mehmon\s*$/.test(r.text),
    "tasdiqlangan talaba guruh ro'yxatida (matn ham)",
    r,
  );
  r = await A({ a: 'ses.reject', room: RQ, sid: sid(72) });
  ok(r.ok, 'ses.reject', r);
  r = await api({ a: 'join', room: RQ, sid: sid(72), name: 'Rad Etiluvchi' });
  ok(r.err === 'rej', 'rad etilgan → rej', r);
  r = await A({ a: 'ses.data', room: RQ });
  ok(r.pend.length === 0 && r.students.length === 2, "so'rovlar ro'yxati bo'shadi", r.pend);
  r = await api({ a: 'join', room: RQ, sid: sid(72), name: 'Rad Etiluvchi', re: 1 });
  ok(r.err === 'pend', "rad etilgandan keyin qayta so'rash", r);
  r = await A({ a: 'ses.data', room: RQ });
  ok(r.pend.length === 1 && r.pend[0].name === 'Rad Etiluvchi', "yangi so'rov ko'rinadi", r.pend);
  r = await A({ a: 'ses.end', room: RQ });
  ok(r.ok, 'tasdiq: yakun');
  // keyingi seminar: tasdiqlangan talaba (boshqa qurilmadan ham) — avtomatik; ro'yxat bo'yicha boshqarish
  r = await A({ a: 'ses.open', gr: '201-A', mid: 'm01', stages });
  const RQ2 = r.room;
  r = await api({ a: 'join', room: RQ2, sid: sid(73), team: 'BAYT', name: 'Mehmon Yangi' });
  ok(r.ok && r.team === 'LOGOS', 'keyingi seminarda tasdiqsiz kiradi', r);
  r = await A({ a: 'roster.addOne', gr: '201-A', name: 'Qoʻshimcha Talaba', team: 'sigma' });
  ok(r.ok && r.team === 'SIGMA' && r.n === 5, 'roster.addOne', r);
  r = await api({ a: 'roster.addOne', gr: '201-A', name: 'Begona Odam', team: 'BAYT' });
  ok(r.err && !r.ok, 'roster.addOne — faqat admin', r);
  r = await A({ a: 'roster.addOne', gr: '201-A', name: 'Logosli Talaba', team: 'AMID' });
  ok(r.ok && r.upd === 1 && r.n === 5, 'roster.addOne: mavjud talaba jamoasi almashadi', r);
  r = await A({ a: 'roster.del', gr: '201-A', name: 'Ro‘yxatli Birinchi' });
  ok(r.ok && r.n === 4 && !/Birinchi/.test(r.text) && /Royxatli Ikkinchi/.test(r.text), 'roster.del', r);
  r = await A({ a: 'roster.get', gr: '201-A' });
  const txt = r.text;
  ok(
    r.list.length === 4 &&
      r.list.find(x => x.name === 'Logosli Talaba')?.team === 'AMID' &&
      txt.split('Logosli Talaba').length === 2 &&
      /AMID: Logosli Talaba/.test(txt),
    "ro'yxat holati",
    r,
  );
  r = await A({ a: 'roster.set', gr: '201-A', text: txt });
  ok(r.ok && r.n === 4 && !r.bad.length, "ro'yxat matni parseRoster bilan mos", r);
  r = await api({ a: 'join', room: RQ2, sid: sid(74), team: 'BAYT', name: 'Ro‘yxatli Birinchi' });
  ok(r.err === 'pend', "ro'yxatdan chiqarilgan → tasdiq so'raladi", r);
  r = await api({ a: 'join', room: RQ2, sid: sid(75), team: 'BAYT', name: 'Logosli Talaba' });
  ok(r.ok && r.team === 'AMID', 'yangilangan jamoa', r);
  r = await A({ a: 'ses.approve', room: RQ2, sid: sid(74), team: 'QALQON', add: 0 });
  ok(r.ok && r.team === 'QALQON' && !r.added, 'ses.approve add:0 — faqat shu seminar', r);
  r = await api({ a: 'join', room: RQ2, sid: sid(74), team: 'BAYT', name: 'Ro‘yxatli Birinchi' });
  ok(r.ok && r.team === 'QALQON', 'add:0 — kiradi', r);
  r = await A({ a: 'roster.get', gr: '201-A' });
  ok(r.list.length === 4, "add:0 — ro'yxatga yozilmadi", r.list);
  await A({ a: 'ses.end', room: RQ2 });
  // ro'yxatsiz guruh — avvalgidek
  r = await A({ a: 'roster.set', gr: '201-A', text: '' });
  ok(r.ok, "ro'yxat tozalandi", r);
  r = await A({ a: 'ses.open', gr: '201-A', mid: 'm01', stages });
  const RQ3 = r.room;
  r = await api({ a: 'join', room: RQ3, sid: sid(76), team: 'SIGMA', name: 'Erkin Talaba' });
  ok(r.ok && r.team === 'SIGMA', "ro'yxatsiz guruh — tasdiqsiz", r);
  await A({ a: 'ses.end', room: RQ3 });
}

console.log(pass + " o'tdi, " + fails.length + ' xato');
fails.forEach(f => {
  console.log(' ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
