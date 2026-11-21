// Yagona ID (hub) unit testi — serversiz: node --test test/people.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { hubResolve, hubSig, hubLater } from '../src/people.mjs';

const env = { HUB_URL: 'https://x.supabase.co', HUB_ANON_KEY: 'anon', HUB_SECRET: 's3cret' };

test('imzo Postgres hmac(sha256) bilan bir xil: hex(HMAC(secret, "tg:ts"))', async () => {
  assert.equal(
    await hubSig('s3cret', 12345, 1700000000),
    createHmac('sha256', 's3cret').update('12345:1700000000').digest('hex'),
  );
});

test("RPC ga to'g'ri so'rov ketadi va javob qaytadi", async () => {
  let seen;
  const f = async (url, o) => {
    seen = { url, o, body: JSON.parse(o.body) };
    return new Response(JSON.stringify({ person_id: 'p1', apps: ['aplus', 'doyse'] }));
  };
  const r = await hubResolve(env, 12345, 'Ali Valiyev', 'src_kanal', f);
  assert.deepEqual(r, { person_id: 'p1', apps: ['aplus', 'doyse'] });
  assert.equal(seen.url, 'https://x.supabase.co/rest/v1/rpc/hub_doyse_resolve');
  assert.equal(seen.o.headers.apikey, 'anon');
  assert.equal(seen.body.p_tg, 12345);
  assert.equal(seen.body.p_source, 'src_kanal');
  assert.equal(seen.body.p_sig, await hubSig('s3cret', 12345, seen.body.p_ts));
});

test("sozlanmagan bo'lsa — so'rov yuborilmaydi", async () => {
  let called = 0;
  assert.equal(
    await hubResolve({}, 1, 'x', '', async () => {
      called++;
    }),
    null,
  );
  assert.equal(
    await hubResolve({ ...env, HUB_SECRET: '' }, 1, 'x', '', async () => {
      called++;
    }),
    null,
  );
  assert.equal(called, 0);
});

test('xato va 500 — null, istisno tashlanmaydi', async () => {
  assert.equal(await hubResolve(env, 1, 'x', '', async () => new Response('no', { status: 500 })), null);
  assert.equal(
    await hubResolve(env, 1, 'x', '', async () => {
      throw new Error('net');
    }),
    null,
  );
});

test('hubLater: localhost (S.dev) da yubormaydi, aks holda S.later ga beradi', () => {
  let n = 0;
  hubLater({ dev: true, env, later: () => n++ }, 1, 'x', '');
  assert.equal(n, 0);
  hubLater(
    {
      dev: false,
      env: {},
      later: p => {
        n++;
        return p;
      },
    },
    1,
    'x',
    '',
  );
  assert.equal(n, 1);
});
