// 06.10: yangi qo'shilgan guruh (masalan 101/102) — jonli seminar WebSocket (RoomHub DO) orqali ishlashi.
// Xato: DO izolyatida GROUPS standart (103–105) bo'lib qolardi — yangi guruh xonasiga talaba qo'shila olmasdi. sh test/reset.sh dan keyin.
const API = 'http://127.0.0.1:8787/api',
  WS = 'ws://127.0.0.1:8787/api/ws';
const api = async o =>
  (
    await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://doyse.uz' },
      body: JSON.stringify(o),
    })
  ).json();
let pass = 0;
const fails = [];
const ok = (c, m, x) => (c ? pass++ : fails.push(m + ' :: ' + JSON.stringify(x).slice(0, 300)));
function sock(q) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(WS + '?' + new URLSearchParams(q)),
      wait = new Map();
    let n = 0;
    ws.onmessage = e => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (m.id != null && wait.has(m.id)) {
        wait.get(m.id)(m.r);
        wait.delete(m.id);
      }
    };
    ws.onerror = rej;
    ws.onopen = () =>
      res({
        call: o =>
          new Promise(r => {
            const id = ++n;
            wait.set(id, r);
            ws.send(JSON.stringify({ id, ...o }));
            setTimeout(() => wait.has(id) && (wait.delete(id), r({ err: 'timeout' })), 8000);
          }),
        close: () => ws.close(),
      });
  });
}
const { tok } = await api({ a: 'login', pw: 'testparol1' });
const A = o => api({ tok, ...o });
const g0 = (await api({ a: 'groups' })).groups;
let r = await A({ a: 'groups.set', list: [...g0, '106'] });
ok(r.ok && r.groups.includes('106'), 'guruh 106 qo‘shildi', r);
r = await A({ a: 'ses.open', gr: '106', mid: 'm01', stages: {}, plan: 'auto' });
ok(r.ok && r.room, '106 seminar ochildi', r);
const R = r.room;
const s = await sock({ room: R, role: 's', sid: 'sidNG000000001' });
r = await s.call({ a: 'join', name: 'Yangi Guruhli', team: 'BAYT' });
ok(r && r.ok, 'WS: 106 ga qo‘shilish', r);
r = await s.call({ a: 'st' });
ok(r && r.ok && r.gr === '106', 'WS: holat (106)', r);
const t = await sock({ room: R, role: 't' });
r = await t.call({ a: 'auth', tok });
ok(r && r.ok, 'WS: o‘qituvchi auth', r);
r = await t.call({ a: 'ses.push', ph: 'q', si: 0, idx: 0 });
ok(r && r.ok, 'WS: ses.push (106)', r);
s.close();
t.close();
await A({ a: 'ses.end', room: R });
await A({ a: 'groups.set', list: g0 });
console.log(pass + ' o‘tdi, ' + fails.length + ' xato');
fails.forEach(f => console.log(' ✗ ' + f));
process.exit(0);
