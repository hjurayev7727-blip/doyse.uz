// Ustoz sinflari (14-poll) — lokal Worker ustida: node test/sinf.test.mjs [base=http://localhost:8861/api]
// Sinov sessiyalari lokal D1 da (kv ws_*): admin 9103, ustoz bo'luvchi 9101, talaba 9106.
const BASE = process.argv[2] || 'http://localhost:8861/api';
const T = {
  adm: 'w3d22bp4y6hk8gy6myr5kz26gakmc2q3',
  ust: 'nwzjvyz2zx265regxhdg6bwxbbhz9jee',
  tal: 'cfsnzr7gw7vy3usmn8k4xd9vhmvt2ewj',
};
let pass = 0;
const fails = [];
const ok = (c, m, x) => (c ? pass++ : fails.push(`${m} :: ${JSON.stringify(x).slice(0, 240)}`));
const api = async o =>
  (
    await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'application/json' } })
  ).json();

const adm = (await api({ a: 'web.admtok', token: T.adm })).tok;
ok(adm, 'admin tokeni', adm);
const A = o => api({ tok: adm, ...o });
// toza holat: 9101 ustozligi va sinflari (oldingi yugurishdan)
await A({ a: 'ust.block', tg: 9101, blok: 0 });
let r = await api({ a: 'web.ustoz.holat', token: T.ust });
if (!r.ustoz) {
  if (!r.ariza) {
    r = await api({
      a: 'web.ustoz.ariza',
      token: T.ust,
      name: 'Karimov Aziz',
      tel: '901234567',
      ish: 'TDYU',
      ijt: ['https://t.me/huquq_aziz', 'http://yomon.uz'],
      taklif: 'Reklama',
    });
    ok(r.ok, 'ariza', r);
  }
  r = await A({ a: 'tch.reqs' });
  const q = r.list?.find(x => x.tg === 9101);
  ok(q?.src === 'sayt' && q.ijt.length === 1, 'arizada faqat ruxsat etilgan havola', q);
  r = await A({ a: 'tch.approve', tg: 9101 });
  ok(r.ok, "admin tasdig'i (guruhsiz)", r);
}
r = await api({ a: 'web.ust.me', token: T.ust });
ok(r.ok && r.ust?.holat === 'ok' && r.lim?.cls === 2, 'ust.me', r);
for (const c of r.cls || []) if (c.on) await api({ a: 'web.cls.set', token: T.ust, id: c.id, on: 0 }); // limit testi uchun hammasi yopiladi

r = await api({ a: 'web.cls.new', token: T.ust, nom: 'Jinoyat 1-guruh', fan: 'jh', ochiq: 1 });
ok(r.ok && r.cls.kod.length === 6, 'sinf 1', r);
const c1 = r.cls;
// 4-bosqich: katalog va ustoz sahifasi (kirishsiz)
r = await api({ a: 'web.ust.me', token: T.ust });
const ukod = r.ust?.kod;
ok(ukod?.length === 6 && r.pul && r.vipn?.narx === 49990, 'ust.me: kod, ulush, VIP narxi', r);
r = await api({ a: 'web.ust.set', token: T.ust, ochiq: 1 });
ok(r.ok && r.ust.ochiq === 1, 'sahifa ochiq', r);
r = await api({ a: 'web.ust.list' });
ok(
  r.list?.some(u => u.kod === ukod && u.cls.some(c => c.kod === c1.kod)),
  'katalogda ustoz va ochiq sinf',
  r,
);
r = await api({ a: 'web.ust.page', kod: ukod });
ok(r.ok && r.ism && r.cls.some(c => c.kod === c1.kod), 'ustoz sahifasi', r);
r = await api({ a: 'web.ust.set', token: T.ust, ochiq: 0 });
r = await api({ a: 'web.ust.page', kod: ukod });
ok(r.err === 'kod', "yopiq sahifa ko'rinmaydi", r);
r = await api({ a: 'web.ust.list' });
ok(!r.list?.some(u => u.kod === ukod), "yopiq ustoz katalogda yo'q", r);
await api({ a: 'web.ust.set', token: T.ust, ochiq: 1 });
r = await api({ a: 'web.cls.new', token: T.ust, nom: 'Jinoyat 2-guruh', fan: 'jh' });
ok(r.ok, 'sinf 2', r);
r = await api({ a: 'web.cls.new', token: T.ust, nom: 'Uchinchi', fan: 'jh' });
ok(r.err === 'lim' && r.k === 'cls', 'limit: 2 sinf', r);
r = await api({ a: 'web.cls.new', token: T.ust, nom: 'ab', fan: 'jh' });
ok(r.err === 'nom' || r.err === 'lim', 'qisqa nom', r);
r = await api({ a: 'web.cls.new', token: T.tal, nom: 'Talaba sinfi', fan: 'jh' });
ok(r.err === 'noust', 'talaba sinf ocholmaydi', r);

r = await api({ a: 'web.cls.info', kod: c1.kod });
ok(r.ok && r.ustoz && r.n === 0, 'info (kirishsiz)', r);
r = await api({ a: 'web.cls.info', kod: 'zzzzzz' });
ok(r.err === 'kod', "noto'g'ri kod", r);
r = await api({ a: 'web.cls.join', token: T.tal, kod: c1.kod });
ok(r.ok && !r.have, "talaba qo'shildi", r);
r = await api({ a: 'web.cls.join', token: T.tal, kod: c1.kod });
ok(r.ok && r.have, "qayta qo'shilish", r);
r = await api({ a: 'web.cls.join', token: T.ust, kod: c1.kod });
ok(r.err === 'own', "ustoz o'z sinfiga", r);
r = await api({ a: 'web.cls.my', token: T.tal });
ok(
  r.list?.some(x => x.id === c1.id),
  'talaba: Sinflarim',
  r,
);
r = await api({ a: 'web.cls.members', token: T.ust, id: c1.id });
ok(r.list?.length === 1 && r.list[0].tg === 9106, "a'zolar", r);
r = await api({ a: 'web.cls.members', token: T.tal, id: c1.id });
ok(r.err, "begona a'zolarni ko'rmaydi", r);
r = await api({ a: 'web.cls.kick', token: T.ust, id: c1.id, tg: 9106 });
ok(r.ok, 'chiqarish', r);
r = await api({ a: 'web.cls.my', token: T.tal });
ok(!r.list?.some(x => x.id === c1.id), "chiqarilgan talaba ro'yxatda yo'q", r);

// 3-bosqich: vazifa → natija → jurnal → reyting; jonli seminar → jurnal
const G = (await (await fetch(BASE + '?action=oyinlar')).json()).list.find(g => g.type === 'quiz');
await api({ a: 'web.cls.join', token: T.tal, kod: c1.kod });
r = await api({ a: 'web.cls.task.new', token: T.ust, id: c1.id, gid: G.id, until: Date.now() + 864e5 });
ok(r.ok, 'vazifa berildi', r);
const tid = r.id;
r = await api({ a: 'web.cls.task.new', token: T.tal, id: c1.id, gid: G.id, until: Date.now() + 864e5 });
ok(r.err, 'talaba vazifa bera olmaydi', r);
r = await api({ a: 'web.gt.my', token: T.tal });
ok(
  r.list?.some(x => x.id === tid && x.cls === c1.id),
  "talaba vazifani ko'radi",
  r,
);
r = await api({ a: 'web.result', token: T.tal, id: G.id, n: 5, ok: 3 });
ok(r.ok, 'natija yuborildi', r);
r = await api({ a: 'web.cls.journal', token: T.ust, id: c1.id });
const row = r.rows?.find(x => x.tg === 9106);
ok(row?.t?.[0] === 60, 'jurnal: 3/5 = 60', r);
r = await api({ a: 'web.ust.me', token: T.ust });
const st1 = r.cls?.find(x => x.id === c1.id);
ok(st1?.t === 1 && st1?.avg === 60, "sinf kartasi: 1 faol vazifa, o'rtacha 60", st1);
r = await api({ a: 'web.cls.view', token: T.tal, id: c1.id });
ok(r.ok && r.tasks?.[0]?.my === 60 && r.rating?.[0]?.me === 1, 'talaba: vazifa va reyting', r);
r = await api({ a: 'web.cls.journal', token: T.tal, id: c1.id });
ok(r.err, "talaba jurnalni ko'rmaydi", r);
r = await api({ a: 'web.live.new', token: T.ust, gid: G.id, cls: c1.id });
ok(r.ok && r.code, 'sinf seminari ochildi', r);
const code = r.code;
r = await api({ a: 'live.join', code, token: T.tal });
ok(r.ok && r.pid, 'talaba seminarga kirdi', r);
const pid = r.pid;
for (let i = 0; i < 80; i++) {
  const x = await api({ a: 'web.live.next', token: T.ust, code });
  if (x.ph === 'q') await api({ a: 'live.ans', code, pid, j: 0 });
  if (x.ph === 'end' || x.err) break;
}
await new Promise(r => setTimeout(r, 10500)); // seminar sikli IP limitini (60 web.* / 10 s) to'ldiradi — keyingi oyna kutiladi
r = await api({ a: 'web.cls.journal', token: T.ust, id: c1.id });
ok(r.lives?.length >= 1 && r.rows?.find(x => x.tg === 9106)?.l?.at(-1) != null, 'jurnal: seminar qatnashuvi', r);
r = await api({ a: 'web.cls.task.del', token: T.ust, id: c1.id, tid });
ok(r.ok, "vazifa o'chirildi", r);
r = await api({ a: 'web.cls.set', token: T.ust, id: c1.id, on: 0 });
ok(r.ok && !r.cls.on, 'sinf yopildi', r);
r = await api({ a: 'web.cls.info', kod: c1.kod });
ok(r.err === 'kod', 'yopiq sinfga havola ishlamaydi', r);
r = await A({ a: 'ust.vip', tg: 9101, days: 30 });
ok(r.ok && r.vip_until > Date.now(), 'VIP berildi', r);
r = await api({ a: 'web.ust.me', token: T.ust });
ok(r.vip === 1 && r.lim === null, 'VIP — cheksiz', r);
await A({ a: 'ust.vip', tg: 9101, days: 0 });
// 5-bosqich: VIP sotib olish (qo'lda to'lov → admin ✅), ulush balansi va to'lash
const plan0 = (await A({ a: 'plan.get' })).plan;
await A({ a: 'plan.set', plan: { manual: plan0?.manual || '8600 0000 0000 0000 — Sinov', manual_on: 1 } });
r = await api({ a: 'web.vip.buy', token: T.tal });
ok(r.ok && r.id?.startsWith('V'), 'VIP hammaga — talaba ham oladi (12.11 28-poll)', r);
r = await api({ a: 'web.vip.buy', token: T.ust, note: 'sinov' });
ok(r.ok && r.id?.startsWith('V') && r.amount === 49990, 'VIP buyurtma', r);
const vid = r.id;
r = await api({ a: 'web.vip.buy', token: T.ust });
ok(r.dup && r.id === vid, "takror VIP so'rovi — o'sha buyurtma", r);
r = await A({ a: 'pay.approve', id: vid, ok: 1 });
ok(r.ok && r.status === 'paid' && r.vip_until > Date.now() + 29 * 864e5, 'admin ✅ → VIP 30 kun', r);
r = await A({ a: 'pay.approve', id: vid, ok: 1 });
ok(r.err === 'none', "ikkinchi ✅ o'tmaydi", r);
r = await api({ a: 'web.ust.me', token: T.ust });
ok(r.vip === 1, 'sotib olingan VIP faol', r);
// ulush (D1 ustpul): sinf talabasi Premium oladi → ustozga 20%, admin «to'landi» balansni yopadi
await A({ a: 'ust.pul.pay', tg: 9101 }); // oldingi yugurish qoldig'i
const fz = await api({ a: 'web.fans', token: T.tal }),
  su = await api({ a: 'web.use', token: T.tal, fan: fz.my?.[0]?.fan || 'jh' });
r = await api({ a: 'pay.new', stok: su.stok, method: 'manual' });
ok(r.ok && r.pending, 'talaba Premium buyurtmasi', { r, fz, su });
const poid = r.id,
  ul = Math.round((r.amount || 0) * 0.2);
r = await A({ a: 'pay.approve', id: poid, ok: 1 });
ok(r.ok && r.status === 'paid', 'Premium ✅', r);
r = await api({ a: 'web.ust.me', token: T.ust });
ok(ul > 0 && r.pul?.bal === ul && r.pul.n === 1, 'ustozga 20% yozildi', r.pul);
r = await A({ a: 'ust.pul' });
ok(r.list?.find(x => x.tg === 9101)?.bal === ul, "admin ro'yxatida ulush", r);
r = await A({ a: 'ust.pul.pay', tg: 9101 });
ok(r.ok && r.sum === ul, "ulush to'landi", r);
r = await api({ a: 'web.ust.me', token: T.ust });
ok(r.pul?.bal === 0, 'balans yopildi', r.pul);
await A({ a: 'ust.vip', tg: 9101, days: 0 });
if (!plan0?.manual) await A({ a: 'plan.set', plan: { manual: '' } });
r = await A({ a: 'ust.pul' });
ok(r.ok && Array.isArray(r.list), "admin: ulushlar ro'yxati", r);
r = await A({ a: 'ust.pul.pay', tg: 9101 });
ok(r.err === 'none', "balanssiz to'lash rad", r);
r = await A({ a: 'ust.block', tg: 9101, blok: 1 });
ok(r.holat === 'blok', 'bloklash', r);
r = await api({ a: 'web.cls.new', token: T.ust, nom: 'Bloklangan', fan: 'jh' });
ok(r.err === 'blok', 'bloklangan ustoz sinf ocholmaydi', r);
r = await A({ a: 'ust.list' });
ok(
  r.list?.some(u => u.tg === 9101 && u.holat === 'blok'),
  "admin: ustozlar ro'yxati",
  r,
);
await A({ a: 'ust.block', tg: 9101, blok: 0 });
r = await api({ a: 'ust.list' });
ok(r.err, 'tokensiz admin amali rad etiladi', r);
r = await api({ a: 'web.ust.on', token: T.tal });
ok(r.err === 'noust', 'talaba ochiq sinflarni yoqa olmaydi', r);

console.log(`sinf: ${pass} o'tdi, ${fails.length} yiqildi`);
for (const f of fails) console.log('  ✗', f);
process.exit(fails.length ? 1 : 0);
