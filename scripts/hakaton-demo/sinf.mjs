// LexHackathon lokal demo: namunaviy ustoz (tg 9103) uchun bitta sinf va unga 12 namunaviy talaba. Haqiqiy oqim orqali (kirish → sinf ochish → qo'shilish).
//   node scripts/hakaton-demo/sinf.mjs http://127.0.0.1:9115
const W = process.argv[2] || 'http://127.0.0.1:9115';
const api = async b => (await fetch(W + '/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).json();
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function login(tg, name) {
  const s = await api({ a: 'web.login.start' }); if (!s.code) throw new Error('login.start: ' + JSON.stringify(s));
  await fetch(W + '/api/tg', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'loctest' },
    body: JSON.stringify({ update_id: Date.now(), callback_query: { id: 'q' + tg, from: { id: tg, first_name: name, is_bot: false }, data: 'wl:' + s.code + ':ok', message: { message_id: 1, chat: { id: tg, type: 'private' } } } }) });
  for (let i = 0; i < 20; i++) { const p = await api({ a: 'web.login.poll', code: s.code, k: s.k }); if (p.token) return p.token; await sleep(300); }
  throw new Error('login: ' + tg);
}
const NAMES = ['Saidova Gulnoza', 'Mirzayev Otabek', 'Islomov Shahzod', 'Hamidova Zarina', 'Karimova Dilnoza', 'Toshpulatov Jasur', 'Rahimova Sevara', 'Ergashev Bekzod', 'Qodirova Malika', 'Usmonov Sardor', 'Nazarova Ozoda', 'Yusupov Doston'];
const ut = await login(9103, 'Namuna Ustoz');
console.log('ustoz', await api({ a: 'web.ust.on', token: ut }));
const c = await api({ a: 'web.cls.new', token: ut, nom: 'Jinoyat huquqi · 103-guruh', fan: 'jh', ochiq: 1 });
if (!c.ok) throw new Error('cls.new: ' + JSON.stringify(c));
let n = 0;
for (const [i, name] of NAMES.slice(0, 4).entries())   // 4 ta: web.login.start cheklovi (rl) ketma-ket ko'p kirishni to'xtatadi
  { const j = await api({ a: 'web.cls.join', token: await login(881400100 + i, name), kod: c.cls.kod, name }); if (j.ok) n++; else console.log(name, j); }
console.log('sinf', c.cls.nom, c.cls.kod, 'talaba', n);
