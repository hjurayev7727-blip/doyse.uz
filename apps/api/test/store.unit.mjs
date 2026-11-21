// 15.11: Store.load — 100 tadan ortiq kalit D1 cheklovidan («too many SQL variables») o'tmasligi kerak
import { Store } from '../src/store.mjs';

const kv = new Map(Array.from({ length: 250 }, (_, i) => ['k' + i, JSON.stringify(i)]));
let calls = 0;
const db = {
  prepare: () => ({
    bind: (...a) => ({
      all: async () => {
        if (a.length > 100) throw new Error('D1_ERROR: too many SQL variables');
        calls++;
        return { results: a.filter(k => kv.has(k)).map(k => ({ k, v: kv.get(k) })) };
      },
    }),
  }),
};

const S = new Store(db);
await S.load(Array.from({ length: 250 }, (_, i) => 'k' + i).concat(['yoq']));
const ok = (c, m) => {
  if (!c) {
    console.error('FAIL', m);
    process.exit(1);
  }
  console.log('ok', m);
};
ok(calls === 3, "251 kalit — 3 ta so'rov");
ok((await S.get('k0')) === 0 && (await S.get('k249')) === 249, "qiymatlar o'qildi");
ok((await S.get('yoq', 'def')) === 'def', "yo'q kalit — standart qiymat");
ok(calls === 3, "keshdan — qayta so'rov yo'q");
