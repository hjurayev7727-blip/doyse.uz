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
// 3 oylik Premium: 49 900 so'm / 90 kun; yillik — 18.12 dan doim (89 900), o'chirilsa oylikka tushadi
const { PLAN_DEF, planPick, planList } = await import('../src/premium.mjs');
assert.deepEqual([planPick(PLAN_DEF, 'q').price, planPick(PLAN_DEF, 'q').days], [49900, 90]);
assert.equal(
  planList(PLAN_DEF)
    .map(p => p.k)
    .join(),
  'm,q,y',
);
assert.equal(planPick(PLAN_DEF, 'y').price, 89900);
assert.equal(planPick({ ...PLAN_DEF, yr_on: 0 }, 'y').k, 'm');
assert.equal(planPick({ ...PLAN_DEF, q_on: 0 }, 'q').k, 'm');
