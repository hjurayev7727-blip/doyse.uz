// Kechikkan bosish himoyasi (at) — od xonasida: javob ochilgach o'yin o'zi o'tadi; eski «at» bilan «Keyingi» rad etilishi kerak
const BASE = process.argv[2] || 'http://127.0.0.1:8787/api';
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });
const o = await A({ a: 'ses.open', gr: '103', mid: 'm08', drv: 1, od: 1, quiet: 1, plan: [{ k: 'Q', n: 10 }] }),
  R = o.room;
await api({ a: 'join', room: R, sid: 'stalex0000001', team: 'BAYT', name: 'Ali Valiyev' });
let r = await A({ a: 'ses.cmd', room: R, c: 'play', v: 0 });
console.log('play', r.st?.at);
r = await A({ a: 'ses.cmd', room: R, c: 'reveal', at: r.st.at });
console.log('reveal', r.err || r.st.at);
const at0 = r.st.at;
await new Promise(z => setTimeout(z, 8000));
const p = await A({ a: 'ses.pult', room: R });
console.log('8 s keyin', p.st.at, 'drv', p.st.drv, 'aa', p.st.aa);
r = await A({ a: 'ses.cmd', room: R, c: 'next', at: at0 });
console.log('eski at bilan next →', r.err || 'QABUL QILINDI', r.st?.at);
await A({ a: 'ses.cmd', room: R, c: 'end' });
