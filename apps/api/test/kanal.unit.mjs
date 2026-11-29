// 29.11 (DOY-0039): kanal coini 7 kundan keyin, chiqib ketganga coin yo'q. node --import ./test/_cfstub.mjs test/kanal.unit.mjs
import assert from 'node:assert/strict';
import '../src/store.mjs';
import { chnCoinDue, CHN_COIN_WAIT, CHN_TTL } from '../src/v33.mjs';

const t0 = 1_000_000_000_000;
assert.equal(chnCoinDue(null, t0, 1), '', 'kutayotgan coin yo‘q');
assert.equal(chnCoinDue({ t: t0 }, t0 + CHN_COIN_WAIT - 1, 1), 'wait', '7 kun to‘lmagan');
assert.equal(chnCoinDue({ t: t0 }, t0 + CHN_COIN_WAIT, 1), 'pay', '7 kun to‘ldi, hali a’zo');
assert.equal(chnCoinDue({ t: t0 }, t0 + 3600e3, 0), 'drop', 'muddatdan oldin chiqib ketdi');
assert.equal(chnCoinDue({ t: t0 }, t0 + CHN_COIN_WAIT * 2, 0), 'drop', 'muddatdan keyin, lekin chiqib ketgan');
assert.equal(CHN_TTL, 3600e3, 'a’zolik keshi 1 soat');
console.log('kanal.unit: 6 ok');
