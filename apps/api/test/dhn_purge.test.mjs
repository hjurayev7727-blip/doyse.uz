// v34: DHN tozalash va e'lon mantig'i — D1 va Telegram o'rniga soxta bog'liqliklar.
import assert from 'node:assert/strict';
import { DHN_CHAT_ID, logDhnMsg, purgeDhn, sendDhn } from '../src/tgmsg.mjs';

function fakeDb() {
  const rows = new Map(); // "chat:mid" -> {chat, mid, ts}
  const db = {
    rows,
    prepare(sql) {
      let args = [];
      const st = {
        bind(...a) {
          args = a;
          return st;
        },
        async run() {
          if (sql.startsWith('INSERT OR IGNORE INTO tg_msg')) {
            const [c, m, t] = args;
            const k = c + ':' + m;
            if (!rows.has(k)) rows.set(k, { chat: c, mid: m, ts: t });
          } else if (sql.startsWith('DELETE FROM tg_msg')) rows.delete(args[0] + ':' + args[1]);
          return {};
        },
        async all() {
          const [chat, cutoff] = args;
          const results = [...rows.values()]
            .filter(r => r.chat === chat && r.ts < cutoff)
            .sort((a, b) => a.mid - b.mid)
            .slice(0, 1000)
            .map(r => ({ mid: r.mid }));
          return { results };
        },
      };
      return st;
    },
  };
  return db;
}

const DAY = 86400,
  NOW = 1_800_000_000;

// 1) boshqa chat yozilmaydi
{
  const db = fakeDb();
  await logDhnMsg(db, -1001111111111, 5, NOW);
  await logDhnMsg(db, DHN_CHAT_ID, 0, NOW);
  assert.equal(db.rows.size, 0, 'faqat DHN, mid>0');
}

// 2) DHN xabarlari yoziladi, dublikat yo'q
{
  const db = fakeDb();
  await logDhnMsg(db, DHN_CHAT_ID, 10, NOW - 2 * DAY);
  await logDhnMsg(db, DHN_CHAT_ID, 10, NOW - 2 * DAY);
  await logDhnMsg(db, DHN_CHAT_ID, 11, NOW);
  assert.equal(db.rows.size, 2);
}

// 3) tozalash: 24 soatdan eski o'chadi, yangisi qoladi, muvaffaqiyatsizlar ham jadvaldan olinadi
{
  const db = fakeDb();
  const deleted = [];
  await logDhnMsg(db, DHN_CHAT_ID, 1, NOW - 2 * DAY); // eski, o'chadi
  await logDhnMsg(db, DHN_CHAT_ID, 2, NOW - 2 * DAY); // eski, Telegram rad etadi
  await logDhnMsg(db, DHN_CHAT_ID, 3, NOW - 3600); // yangi, qoladi
  const tgApi = async (m, p) => {
    deleted.push(p.message_id);
    return p.message_id === 2 ? { ok: false, error_code: 400 } : { ok: true };
  };
  const r = await purgeDhn({ db, now: NOW, tgApi });
  assert.deepEqual(deleted.sort(), [1, 2]);
  assert.equal(r.deleted, 1);
  assert.equal(r.failed, 1);
  assert.deepEqual(
    [...db.rows.values()].map(x => x.mid),
    [3],
  );
}

// 4) e'lon: matn, havola, quiz; xabar ID si saqlanadi
{
  const db = fakeDb();
  const calls = [];
  const tgApi = async (m, p) => {
    calls.push([m, p]);
    return { ok: true, result: { message_id: 77 } };
  };
  const deps = { db, now: NOW, tgApi };
  assert.equal((await sendDhn(deps, { kind: 'text', text: 'Salom' })).ok, true);
  assert.equal((await sendDhn(deps, { kind: 'link', text: 'Test', url: 'https://x.y' })).ok, true);
  assert.equal((await sendDhn(deps, { kind: 'quiz', question: 'Q?', options: ['a', 'b'], correct: 1 })).ok, true);
  assert.equal(calls[0][0], 'sendMessage');
  assert.ok(calls[1][1].text.startsWith('Test\nhttps://x.y\n\n')); // 21.10: oxirida havolalar qatori
  assert.equal(calls[1][1].parse_mode, 'HTML');
  assert.equal((calls[1][1].text.match(/<tg-emoji /g) || []).length, 5);
  assert.equal(calls[2][0], 'sendPoll');
  assert.equal(calls[2][1].type, 'quiz');
  assert.equal(calls[2][1].correct_option_id, 1);
  assert.equal(db.rows.size, 1); // bir xil message_id (77) — bitta qator
}

// 5) noto'g'ri quiz rad etiladi, tgApi chaqirilmaydi
{
  let called = false;
  const r = await sendDhn(
    {
      db: fakeDb(),
      now: NOW,
      tgApi: async () => {
        called = true;
        return { ok: true };
      },
    },
    { kind: 'quiz', question: 'Q', options: ['a'] },
  );
  assert.equal(r.ok, false);
  assert.equal(called, false);
}

console.log('dhn_purge: 5/5 ok');

// 6) bir martalik post: ikkinchi chaqiruvda yuborilmaydi
{
  const { dhnPostOnce } = await import('../src/tgmsg.mjs');
  const kv = new Map();
  let sent = 0;
  const db = {
    prepare(sql) {
      let a = [];
      const st = {
        bind(...x) {
          a = x;
          return st;
        },
        async run() {
          if (sql.startsWith('INSERT INTO kv')) {
            if (kv.has('dhn_post_v34')) return { meta: { changes: 0 } };
            kv.set('dhn_post_v34', a[0]);
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith('UPDATE kv')) kv.set('dhn_post_v34', a[0]);
          return { meta: { changes: 1 } };
        },
      };
      return st;
    },
  };
  const deps = {
    db,
    now: NOW,
    tgApi: async () => {
      sent++;
      return { ok: true, result: { message_id: 9 } };
    },
  };
  await dhnPostOnce(deps);
  await dhnPostOnce(deps);
  assert.equal(sent, 1);
  console.log('dhn_post_once: ok');
}
