// v35: ism tekshiruvi, e'lon matni va 12:00 kick mantig'i — soxta Telegram/D1
import assert from 'node:assert/strict';
import { isFullName, warnTexts, kickJob } from '../src/tgmsg.mjs';
import { KICK, WARN } from '../src/dhn_names_data.mjs';

assert.equal(isFullName('Aliyev Jasur'), true);
assert.equal(isFullName('Азизбек Уктамов'), true);
assert.equal(isFullName('𝒔𝒆𝒗𝒂𝒓𝒂 𝒔𝒂𝒃𝒊𝒓𝒐𝒗𝒂'), true);
assert.equal(isFullName('Maъруфовa M.'), false);
assert.equal(isFullName('Farrux🇺🇿 '), false);
assert.equal(isFullName('А. И.'), false);
assert.equal(isFullName(' '), false);

const t = warnTexts();
assert.ok(
  t.every(x => x.length <= 4096),
  'Telegram limiti',
);
const ids = t.join('\n').match(/tg:\/\/user\?id=\d+/g);
assert.equal(ids.length, KICK.length + WARN.length, 'hamma mention qilingan');

function kv() {
  const m = new Map();
  return {
    prepare(sql) {
      let a = [];
      const st = {
        bind(...x) {
          a = x;
          return st;
        },
        async run() {
          if (sql.startsWith('INSERT INTO kv')) {
            const k = sql.match(/'(dhn_\w+)'/)[1];
            if (m.has(k)) return { meta: { changes: 0 } };
            m.set(k, a[0]);
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 1 } };
        },
      };
      return st;
    },
  };
}

const [k1, k2, k3] = KICK,
  [w1, w2] = WARN;
const users = {
  [k1[0]]: { status: 'member', user: { first_name: 'Ali', last_name: 'Valiyev' } }, // to'g'irlagan — qoladi
  [k2[0]]: { status: 'member', user: { first_name: k2[1] } }, // o'zgarmagan — chiqadi
  [k3[0]]: { status: 'left', user: {} }, // allaqachon chiqqan
  [w1[0]]: { status: 'member', user: { first_name: w1[1] } }, // shubhali, o'zgarmagan — chiqadi
  [w2[0]]: { status: 'member', user: { first_name: 'Yangi', last_name: 'Ism' } }, // shubhali, o'zgartirgan — qoladi
};
const calls = [];
const tgApi = async (m, p) => {
  calls.push([m, p.user_id]);
  if (m === 'getChatMember')
    return users[p.user_id]
      ? { ok: true, result: users[p.user_id] }
      : { ok: true, result: { status: 'member', user: { first_name: 'Ali', last_name: 'Valiyev' } } };
  return { ok: true };
};
assert.equal(await kickJob({ db: kv(), tgApi, now: 1, day: '2026-10-13' }), null, 'boshqa kunda ishlamaydi');
const db = kv();
const rep = await kickJob({ db, tgApi, now: 1, day: '2026-10-12' });
assert.deepEqual(rep.list.map(x => x[0]).sort(), [k2[0], w1[0]].sort());
assert.equal(calls.filter(c => c[0] === 'unbanChatMember').length, 2, 'kick = ban + unban');
assert.equal(await kickJob({ db, tgApi, now: 2, day: '2026-10-12' }), null, 'ikkinchi marta ishlamaydi');
console.log('dhn_kick: ok', { kick: KICK.length, warn: WARN.length, msgs: t.length });
