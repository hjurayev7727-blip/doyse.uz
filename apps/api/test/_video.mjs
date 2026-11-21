// Bosh hero videosi uchun lokal seminar ssenariysi (faqat lokal D1). 1) seminar + 10 talaba → test/_video.json; 2) test/_video.go paydo bo'lgach — savol, javoblar sekin keladi.
//   node test/_video.mjs [api]   (standart: http://127.0.0.1:8867/api)
import fs from 'node:fs';
const API = process.argv[2] || 'http://127.0.0.1:8867/api',
  GO = new URL('./_video.go', import.meta.url);
const api = async o =>
  (await fetch(API, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const L = await api({ a: 'login', pw: 'testparol1' });
if (!L.tok) throw new Error('login: ' + JSON.stringify(L));
const A = o => api({ tok: L.tok, ...o });
const r = await A({ a: 'ses.open', gr: '105', mid: 'm05', drv: 1, plan: [{ k: 'Q', n: 4, ts: ['m05', 'm06'] }] });
if (!r.room) throw new Error('ses.open: ' + JSON.stringify(r));
const NM = [
  'Saidova Gulnoza',
  'Mirzayev Otabek',
  'Islomov Shahzod',
  'Hamidova Zarina',
  'Karimova Dilnoza',
  'Toshpulatov Jasur',
  'Rahimova Sevara',
  'Ergashev Bekzod',
  'Qodirova Malika',
  'Usmonov Sardor',
];
const sid = i => ('vd' + i).padEnd(14, 'x');
for (const [i, n] of NM.entries())
  await api({ a: 'join', room: r.room, sid: sid(i), team: ['BAYT', 'LOGOS', 'SIGMA'][i % 3], name: n });
fs.writeFileSync(new URL('./_video.json', import.meta.url), JSON.stringify({ room: r.room, tok: L.tok }));
console.log('XONA', r.room, '— doskani oching va test/_video.go yarating');
try {
  fs.unlinkSync(GO);
} catch {}
while (!fs.existsSync(GO)) await sleep(300);
for (let q = 0; q < 2; q++) {
  await sleep(1500);
  await A({ a: 'ses.cmd', room: r.room, c: 'next' });
  const P = await A({ a: 'ses.pult', room: r.room });
  const qid = P.oid || P.q?.id,
    c = P.q?.c ?? 0,
    n = P.q?.o?.length || 4;
  for (let i = 0; i < NM.length; i++) {
    await sleep(450 + (i % 3) * 250);
    await api({ a: 'ans', room: r.room, sid: sid(i), q: qid, v: i % 4 === 3 ? (c + 1) % n : c });
  }
  await sleep(1200);
  await A({ a: 'ses.cmd', room: r.room, c: 'reveal' }).catch(() => {});
  await sleep(3500);
}
console.log('VIDEO_TUGADI');
