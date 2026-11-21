// 15.11: Mini App manzili — MINI_URL bo'lmasa eskicha doyse.uz/talaba (hech narsa o'zgarmaydi), bor bo'lsa mini.doyse.uz
import assert from 'node:assert/strict';
import { miniUrl } from '../src/util.mjs';
assert.equal(miniUrl({}), 'https://doyse.uz/talaba');
assert.equal(miniUrl(undefined, '?hub=hw'), 'https://doyse.uz/talaba?hub=hw');
assert.equal(miniUrl({ APP_URL: 'https://sinov.doyse.uz' }, '?room=AB12'), 'https://sinov.doyse.uz/talaba?room=AB12');
assert.equal(
  miniUrl({ APP_URL: 'https://doyse.uz', MINI_URL: 'https://mini.doyse.uz' }, '?prem=1'),
  'https://mini.doyse.uz?prem=1',
);
assert.equal(new URL(miniUrl({ MINI_URL: 'https://mini.doyse.uz' }, '?prem=1')).searchParams.get('prem'), '1');
console.log('mini.unit: 5/5 ✅');
