// 28.11: do'stlar jamoasi chegarasi va 30 kunlik media tozalash
import assert from 'node:assert/strict';

await import('../src/index.mjs');
const { mediaPurge } = await import('../src/y9.mjs');

const day = 864e5,
  t = 100 * day,
  gone = [];
const env = {
  VID: {
    list: async ({ prefix }) => ({
      objects: [
        { key: prefix + 'eski.jpg', uploaded: new Date(t - 31 * day) },
        { key: prefix + 'yangi.jpg', uploaded: new Date(t - 2 * day) },
      ],
      truncated: false,
    }),
    delete: async keys => gone.push(...keys),
  },
};
assert.equal(await mediaPurge(env, t), 1);
assert.deepEqual(gone, ['story/eski.jpg']);
assert.equal(await mediaPurge({}, t), 0);
console.log('media tozalash: o‘tdi');
