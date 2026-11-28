// 28.11: chat ovozi (imzo, Range) va duel reytingi
import assert from 'node:assert/strict';

await import('../src/index.mjs'); // modullar tartibi: aylanma import ishchi kirish nuqtasidan yuklanadi
const { voiceGet } = await import('../src/avatar.mjs'),
  { elo } = await import('../src/center.mjs'),
  { audioKind } = await import('../src/y9.mjs');

assert.equal(audioKind(Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3])), 'webm');
assert.equal(audioKind(Uint8Array.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70])), 'mp4');
assert.equal(audioKind(Uint8Array.from([0xff, 0xd8, 0xff])), '');
const env = { VID: { get: async () => ({ body: Uint8Array.from([1, 2, 3, 4, 5]) }) } },
  p = 'a'.repeat(20) + '.mp4';
const part = await voiceGet(env, p, 'bytes=1-2');
assert.equal(part.status, 206);
assert.equal(part.headers.get('Content-Range'), 'bytes 1-2/5');
assert.deepEqual([...new Uint8Array(await part.arrayBuffer())], [2, 3]);
assert.equal((await voiceGet(env, p)).status, 200);
assert.equal((await voiceGet(env, p, 'bytes=9-')).status, 416);
assert.equal((await voiceGet(env, '../x.mp4')).status, 404);
assert.deepEqual(elo(1000, 1000, 'a'), [1012, 988]);
assert.deepEqual(elo(1000, 1000, null), [1000, 1000]);
console.log('ovoz va duel reytingi: o‘tdi');
