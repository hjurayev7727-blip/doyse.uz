// Yuklovchi (dizayn/platforma-v6/ldr.js) — telefon yo'naltirish holatlari, Node vm da (brauzer paneli tgWebAppData ni olib tashlaydi).
// node test/ldr-telefon.mjs   · docs/TELEFON-YONALTIRISH.md
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const SRC = readFileSync(new URL('../dizayn/platforma-v6/ldr.js', import.meta.url), 'utf8')
  .replace('__TOLIQ__', 'platforma.T.js')
  .replace('__MEHMON__', 'mehmon.M.js');
const TOK = 'a'.repeat(32);
const PHONE = {
  w: 390,
  h: 844,
  coarse: true,
  ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1',
};
const DESK = { w: 1920, h: 1080, coarse: false, ua: 'Mozilla/5.0 (Macintosh) Chrome/131' };

function run(url, dev = PHONE, { ls = {}, ss = {} } = {}) {
  const u = new URL(url);
  const store = o => ({
    getItem: k => (k in o ? o[k] : null),
    setItem: (k, v) => {
      o[k] = String(v);
    },
    removeItem: k => {
      delete o[k];
    },
  });
  const out = { redirect: null, script: null, ls };
  const location = {
    hostname: u.hostname,
    pathname: u.pathname,
    search: u.search,
    hash: u.hash,
    replace: x => {
      out.redirect = x;
    },
  };
  const ctx = {
    location,
    URLSearchParams,
    localStorage: store(ls),
    sessionStorage: store(ss),
    navigator: { userAgent: dev.ua },
    screen: { width: dev.w, height: dev.h },
    matchMedia: q => ({ matches: q === '(pointer:coarse)' && dev.coarse }),
    history: {
      replaceState: (_s, _t, x) => {
        const n = new URL(x, u);
        location.search = n.search;
        location.hash = n.hash;
      },
    },
    document: {
      createElement: () => ({}),
      head: {
        appendChild: s => {
          out.script = s.src;
        },
      },
    },
  };
  vm.runInNewContext(SRC, ctx);
  return out;
}
const MINI = 'https://mini.doyse.uz/';
const cases = [];
const t = (name, fn) => cases.push([name, fn]);

t('telefon, mehmon, / → mini (rejimsiz, tokensiz)', () => assert.equal(run('https://doyse.uz/').redirect, MINI));
t('telefon, kirgan → token fragmentda', () =>
  assert.equal(run('https://doyse.uz/', PHONE, { ls: { dy_web: TOK } }).redirect, MINI + '#dyw=' + TOK),
);
t("noto'g'ri token uzatilmaydi", () =>
  assert.equal(run('https://doyse.uz/', PHONE, { ls: { dy_web: 'X<y>' } }).redirect, MINI),
);
t('#/milliy → rejim=sert', () => assert.equal(run('https://doyse.uz/#/milliy/test').redirect, MINI + '?rejim=sert'));
t('?go=milliy → rejim=sert', () => assert.equal(run('https://doyse.uz/?go=milliy').redirect, MINI + '?rejim=sert'));
t('#/fanlar → rejim=fan + token', () =>
  assert.equal(
    run('https://doyse.uz/#/fanlar', PHONE, { ls: { dy_web: TOK } }).redirect,
    MINI + '?rejim=fan#dyw=' + TOK,
  ),
);
t('www.doyse.uz ham', () => assert.equal(run('https://www.doyse.uz/#/doyse').redirect, MINI + '?rejim=fan'));
t('telefon yotiq (844×390) → mini', () =>
  assert.equal(run('https://doyse.uz/', { ...PHONE, w: 844, h: 390 }).redirect, MINI),
);
t("kompyuter → sayt (to'liq bundle)", () => {
  const r = run('https://doyse.uz/', DESK, { ls: { dy_web: TOK } });
  assert.equal(r.redirect, null);
  assert.equal(r.script, '/platforma.T.js');
});
t('tor oynali kompyuter (sichqoncha) → sayt', () =>
  assert.equal(run('https://doyse.uz/', { ...DESK, w: 500, h: 900 }).redirect, null),
);
t('planshet (iPad 820×1180) → sayt', () =>
  assert.equal(run('https://doyse.uz/', { ...PHONE, w: 820, h: 1180 }).redirect, null),
);
t('Googlebot smartfon → sayt', () =>
  assert.equal(
    run('https://doyse.uz/', {
      ...PHONE,
      ua: 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X) Chrome/131 Mobile Safari/537.36 (compatible; Googlebot/2.1)',
    }).redirect,
    null,
  ),
);
t('Telegram ichki brauzeri (Telegram-Android) → mini', () =>
  assert.equal(
    run('https://doyse.uz/', {
      ...PHONE,
      ua: 'Mozilla/5.0 (Linux; Android 15) Chrome/131 Mobile Telegram-Android/12.1',
    }).redirect,
    MINI,
  ),
);
t('botdagi bir martalik havola telefonda mini ga o‘tadi', () =>
  assert.equal(
    run('https://doyse.uz/#wo=' + TOK, PHONE, { ls: { dy_web: 'b'.repeat(32) } }).redirect,
    MINI + '#wo=' + TOK,
  ),
);
t('TelegramBot preview → sayt', () =>
  assert.equal(run('https://doyse.uz/', { ...PHONE, ua: 'TelegramBot (like TwitterBot)' }).redirect, null),
);
t('Telegram WebApp (tgWebAppData, ?go=milliy) → sayt, eski oqim saqlanadi', () => {
  const ss = {},
    ls = {};
  const r = run('https://doyse.uz/?go=milliy#tgWebAppData=query_id%3D1&tgWebAppVersion=8', PHONE, { ls, ss });
  assert.equal(r.redirect, null);
  assert.equal(ss.tg_init, 'query_id=1');
  assert.equal(ls.dy_keyin, '#/milliy');
  assert.equal(r.script, '/platforma.T.js');
});
t("Telegram qayta yuklash (sessionStorage.tg_init) → sayt, tsikl yo'q", () =>
  assert.equal(run('https://doyse.uz/#/milliy', PHONE, { ss: { tg_init: 'x' } }).redirect, null),
);
t('?tgi= → sayt', () => {
  const ss = {};
  const r = run('https://doyse.uz/?tgi=abc', PHONE, { ss });
  assert.equal(r.redirect, null);
  assert.equal(ss.tg_init, 'abc');
});
t('?site=1 → sayt va eslab qolinadi', () => {
  const ls = {};
  assert.equal(run('https://doyse.uz/?site=1', PHONE, { ls }).redirect, null);
  assert.equal(ls.dy_site, '1');
  assert.equal(run('https://doyse.uz/#/fanlar', PHONE, { ls }).redirect, null);
});
t("?site=0 → tanlov o'chadi, yana mini", () => {
  const ls = { dy_site: '1' };
  assert.equal(run('https://doyse.uz/?site=0', PHONE, { ls }).redirect, MINI);
  assert.equal(ls.dy_site, undefined);
});
t('#/ustoz → sayt (ustoz studiyasi)', () => assert.equal(run('https://doyse.uz/#/ustoz').redirect, null));
t('#/live/<kod> → sayt (jonli dars QR, zanjir bosqichlari)', () =>
  assert.equal(run('https://doyse.uz/#/live/169595').redirect, null),
);
t('sinov xosti → sayt', () => assert.equal(run('https://sinov.doyse.uz/').redirect, null));
t('localStorage xato bersa → sayt (mehmon)', () => {
  const src = SRC;
  const ctx = {
    location: {
      hostname: 'doyse.uz',
      pathname: '/',
      search: '',
      hash: '',
      replace: () => {
        throw new Error('redirect');
      },
    },
    URLSearchParams,
    localStorage: {
      getItem() {
        throw new Error('ls');
      },
      setItem() {
        throw new Error('ls');
      },
      removeItem() {},
    },
    sessionStorage: { getItem: () => null, setItem() {} },
    navigator: { userAgent: PHONE.ua },
    screen: { width: 390, height: 844 },
    matchMedia: () => ({ matches: true }),
    history: { replaceState() {} },
    document: {
      createElement: () => ({}),
      head: {
        appendChild: s => {
          ctx.src = s.src;
        },
      },
    },
  };
  vm.runInNewContext(src, ctx);
  assert.equal(ctx.src, '/mehmon.M.js');
});

let fail = 0;
for (const [n, f] of cases) {
  try {
    f();
    console.log('✓', n);
  } catch (e) {
    fail++;
    console.log('✗', n, '\n ', e.message);
  }
}
console.log(fail ? `❌ ${fail}/${cases.length} xato` : `✅ ${cases.length} holat`);
process.exit(fail ? 1 : 0);
